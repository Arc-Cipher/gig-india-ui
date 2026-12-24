import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '@/services';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Misc';
import { formatRelativeDate, cn } from '@/lib/utils';
import { Bell, CheckCheck, Package, CreditCard, MessageSquare, Info } from 'lucide-react';
import type { NotificationResponse, NotificationType } from '@/types/api';

const NOTIF_ICONS: Record<NotificationType, typeof Bell> = {
  ORDER: Package,
  PAYMENT: CreditCard,
  MESSAGE: MessageSquare,
  REVIEW: Bell,
};

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [page, setPage] = useState(0);

  const { data: notificationsPage, isLoading } = useQuery({
    queryKey: ['notifications', page],
    queryFn: () => notificationApi.getAll(page, 20),
    refetchInterval: 15_000,
  });
  const notifications = notificationsPage?.content;

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-notifications-count'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-notifications-count'] });
    },
  });

  const handleNotificationClick = (item: NotificationResponse) => {
    if (!item.read) {
      markReadMutation.mutate(item.id);
    }
    if (item.link) {
      navigate(item.link);
    }
  };

  const unreadCount = notifications?.filter((n) => !n.read).length ?? 0;

  return (
    <div className="page-container marketplace-shell notification-page">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-semibold text-neutral-900">Notifications</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Stay updated on orders, payments, and communications</p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => markAllReadMutation.mutate()}
            loading={markAllReadMutation.isPending}
          >
            <CheckCheck size={13} />
            Mark all read
          </Button>
        )}
      </div>

      <div className="notification-list">
        {isLoading ? (
          <div className="p-4 flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2 border-b border-neutral-100 last:border-none">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-1/2 mb-1" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : !notifications || notifications.length === 0 ? (
          <div className="py-16 text-center">
            <Bell size={28} className="mx-auto text-neutral-300 mb-2" />
            <p className="text-sm font-medium text-neutral-700">No notifications</p>
            <p className="text-xs text-neutral-400 mt-0.5">We will alert you when there is activity on your account</p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {notifications.map((item) => {
              const IconComponent = NOTIF_ICONS[item.type] || Info;
              return (
                <div
                  key={item.id}
                  onClick={() => handleNotificationClick(item)}
                  className={cn(
                    'notification-item flex items-start gap-3 p-4 transition-colors cursor-pointer',
                    item.read ? 'hover:bg-neutral-50/80 bg-white' : 'is-unread bg-neutral-50/50 hover:bg-neutral-100/60'
                  )}
                >
                  <div
                    className={cn(
                      'h-8 w-8 rounded-full flex items-center justify-center shrink-0 border mt-0.5',
                      item.read
                        ? 'border-neutral-200 bg-neutral-100 text-neutral-500'
                        : 'border-neutral-300 bg-neutral-900 text-white'
                    )}
                  >
                    <IconComponent size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn('text-xs font-medium', item.read ? 'text-neutral-800' : 'text-neutral-900 font-semibold')}>
                        {item.title}
                      </p>
                      <span className="text-[10px] text-neutral-400 shrink-0">
                        {formatRelativeDate(item.createdAt)}
                      </span>
                    </div>
                    {item.body && (
                      <p className="text-xs text-neutral-600 mt-0.5 leading-relaxed">{item.body}</p>
                    )}
                  </div>
                  {!item.read && (
                    <span className="h-2 w-2 rounded-full bg-neutral-900 shrink-0 mt-1.5" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {notificationsPage && notificationsPage.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-neutral-600">
          <span>
            Page {notificationsPage.number + 1} of {notificationsPage.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={notificationsPage.number === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={notificationsPage.number + 1 >= notificationsPage.totalPages}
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
