import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { orderApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { Badge } from '@/components/ui/Misc';
import { Skeleton } from '@/components/ui/Misc';
import { formatCurrency, formatDate, ORDER_STATUS_COLOR, ORDER_STATUS_LABEL } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { OrderResponse } from '@/types/api';

function OrderRow({ order }: { order: OrderResponse }) {
  const { user } = useAuthStore();
  const isClient = user?.role === 'CLIENT';
  const counterpart = isClient ? order.freelancerName : order.clientName;

  return (
    <Link
      to={`/orders/${order.id}`}
      className="order-row flex items-center gap-4 px-4 py-3 hover:bg-neutral-50 transition-colors border-b border-neutral-100 last:border-none"
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-neutral-900 truncate">{order.gigTitle}</p>
        <p className="text-xs text-neutral-500 mt-0.5">
          {isClient ? 'Seller' : 'Client'}: {counterpart} · {order.packageTitle}
        </p>
      </div>
      <div className="hidden sm:flex flex-col items-end gap-1 shrink-0">
        <span
          className={cn(
            'inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium border',
            ORDER_STATUS_COLOR[order.status]
          )}
        >
          {ORDER_STATUS_LABEL[order.status]}
        </span>
        <span className="text-xs text-neutral-400">{formatDate(order.createdAt)}</span>
      </div>
      <span className="text-sm font-semibold text-neutral-900 shrink-0">
        {formatCurrency(order.amountInr)}
      </span>
    </Link>
  );
}

const STATUS_FILTERS = ['All', 'Needs action', 'Active', 'Completed', 'Cancelled'] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

function filterOrders(orders: OrderResponse[], filter: StatusFilter, isClient: boolean): OrderResponse[] {
  if (filter === 'All') return orders;
  if (filter === 'Needs action') {
    return orders.filter((order) => isClient
      ? ['PENDING_PAYMENT', 'DELIVERED'].includes(order.status)
      : ['PLACED', 'REVISION'].includes(order.status));
  }
  if (filter === 'Active')
    return orders.filter((o) =>
      ['PLACED', 'IN_PROGRESS', 'DELIVERED', 'REVISION', 'PENDING_PAYMENT'].includes(o.status)
    );
  if (filter === 'Completed') return orders.filter((o) => o.status === 'COMPLETED');
  if (filter === 'Cancelled') return orders.filter((o) => o.status === 'CANCELLED');
  return orders;
}

export function DashboardPage() {
  const { user } = useAuthStore();
  const isClient = user?.role === 'CLIENT';
  const [filter, setFilter] = useState<StatusFilter>('All');
  const [page, setPage] = useState(0);

  const { data: ordersPage, isLoading, isError, refetch } = useQuery({
    queryKey: isClient ? ['orders-client', page] : ['orders-freelancer', page],
    queryFn: () => (isClient ? orderApi.myOrdersAsClient(page, 20) : orderApi.myOrdersAsFreelancer(page, 20)),
    staleTime: 30_000,
  });

  const orders = ordersPage?.content;
  const filtered = filterOrders(orders ?? [], filter, isClient);
  const totalOrders = ordersPage?.totalElements ?? 0;
  const activeOrders = orders?.filter((order) =>
    ['PENDING_PAYMENT', 'PLACED', 'IN_PROGRESS', 'DELIVERED', 'REVISION'].includes(order.status)
  ).length ?? 0;
  const completedOrders = orders?.filter((order) => order.status === 'COMPLETED').length ?? 0;
  const needsAction = filterOrders(orders ?? [], 'Needs action', isClient).length;

  return (
    <div className="page-container marketplace-shell order-dashboard">
      <div className="section-header">
        <div>
          <h1 className="section-header__title">Orders</h1>
          <p className="section-header__subtitle">
            {isClient ? 'Services you have purchased' : 'Work assigned to you'}
          </p>
        </div>
        {isClient && (
          <Link
            to="/search"
            className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 transition-colors"
          >
            Browse services
          </Link>
        )}
      </div>

      <div className="dashboard-metrics" aria-label="Order summary">
        <div className="dashboard-metric"><span>Total orders</span><strong>{totalOrders}</strong></div>
        <div className="dashboard-metric"><span>Active</span><strong>{activeOrders}</strong></div>
        <div className="dashboard-metric"><span>Completed</span><strong>{completedOrders}</strong></div>
        <button
          type="button"
          className="dashboard-metric dashboard-metric--attention dashboard-metric--clickable"
          onClick={() => setFilter('Needs action')}
          aria-label={`Show ${needsAction} orders that need your action`}
        >
          <span>Needs your action</span>
          <strong>{needsAction}</strong>
          <small>{isClient ? 'Pay or review a delivery' : 'Start work or deliver a revision'}</small>
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-0.5 mb-4 border-b border-neutral-200">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'px-3 py-2 text-xs font-medium transition-colors border-b-2 -mb-px',
              filter === f
                ? 'border-neutral-900 text-neutral-900'
                : 'border-transparent text-neutral-500 hover:text-neutral-900'
            )}
          >
            {f}
            {f !== 'All' && orders && (
              <span className="ml-1 text-neutral-400 font-normal">
                ({filterOrders(orders, f, isClient).length})
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="surface-card overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-3 border-b border-neutral-100">
                <div className="flex-1">
                  <Skeleton className="h-4 w-3/4 mb-1.5" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-5 w-20" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="text-sm font-semibold text-neutral-800">Orders could not be loaded</p>
            <p className="max-w-md text-xs text-neutral-500">Check that the backend is available, then try again.</p>
            <Button size="sm" variant="outline" onClick={() => void refetch()}>Retry</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-sm font-medium text-neutral-700">No orders yet</p>
            <p className="text-xs text-neutral-400">
              {isClient ? 'Browse services to get started' : 'Orders will appear here when clients buy your gigs'}
            </p>
            {isClient && (
              <Link
                to="/search"
                className="mt-2 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 transition-colors"
              >
                Browse services
              </Link>
            )}
          </div>
        ) : (
          <div>
            {filtered.map((o) => <OrderRow key={o.id} order={o} />)}
          </div>
        )}
      </div>

      {ordersPage && ordersPage.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-neutral-600">
          <span>
            Page {ordersPage.number + 1} of {ordersPage.totalPages} ({ordersPage.totalElements} orders)
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={ordersPage.number === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={ordersPage.number + 1 >= ordersPage.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
