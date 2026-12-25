import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { orderApi, chatApi, reviewApi, paymentApi, fileApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { Avatar, Badge, Spinner, Skeleton } from '@/components/ui/Misc';
import { Modal } from '@/components/ui/Modal';
import { FileUpload } from '@/components/ui/FileUpload';
import {
  cn,
  formatCurrency,
  formatDate,
  formatRelativeDate,
  ORDER_STATUS_COLOR,
  ORDER_STATUS_LABEL,
} from '@/lib/utils';
import {
  Send,
  Check,
  RefreshCw,
  X,
  Star,
  CreditCard,
  Download,
  FileCheck,
  Clock,
  ArrowLeft,
  File,
  ShieldCheck,
  FlaskConical,
} from 'lucide-react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { BACKEND_URL, WS_ENDPOINT } from '@/lib/env';
import type { DeliveryResponse } from '@/types/api';

interface ChatMsg {
  id: number;
  senderId: number;
  senderName: string;
  content: string;
  createdAt: string;
}

function ChatPanel({ orderId, currentUserId }: { orderId: number; currentUserId: number }) {
  const { token } = useAuthStore();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState('');
  const stompRef = useRef<Client | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load history
  const { data: historyPage, isLoading, isError: historyError, refetch: retryHistory } = useQuery({
    queryKey: ['chat', orderId],
    queryFn: () => chatApi.history(orderId, 0, 50),
  });

  useEffect(() => {
    if (historyPage?.content) {
      setMessages((previous) => {
        const byId = new Map((historyPage.content as ChatMsg[]).map((message) => [message.id, message]));
        previous.forEach((message) => byId.set(message.id, message));
        return [...byId.values()].sort((first, second) => first.createdAt.localeCompare(second.createdAt));
      });
    }
  }, [historyPage]);

  // WebSocket
  useEffect(() => {
    const client = new Client({
      webSocketFactory: () => new SockJS(WS_ENDPOINT),
      connectHeaders: { Authorization: `Bearer ${token}` },
      onConnect: () => {
        setConnected(true);
        setConnectionError('');
        client.subscribe(`/topic/orders/${orderId}/chat`, (msg) => {
          const body = JSON.parse(msg.body) as ChatMsg;
          setMessages((previous) => previous.some((message) => message.id === body.id)
            ? previous
            : [...previous, body].sort((first, second) => first.createdAt.localeCompare(second.createdAt)));
        });
      },
      onDisconnect: () => setConnected(false),
      onStompError: (frame) => {
        setConnected(false);
        setConnectionError(frame.headers.message || 'Chat connection was rejected.');
      },
      onWebSocketError: () => {
        setConnected(false);
        setConnectionError('Live chat is unavailable. Retrying connection…');
      },
    });
    client.activate();
    stompRef.current = client;
    return () => {
      client.deactivate();
    };
  }, [orderId, token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!input.trim() || !stompRef.current?.connected) return;
    stompRef.current.publish({
      destination: `/app/orders/${orderId}/chat`,
      body: JSON.stringify({ content: input.trim() }),
    });
    setInput('');
  };

  return (
    <div className="chat-panel flex flex-col h-full bg-white">
      <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200">
        <div className="flex items-center gap-2">
          <p className="text-xs font-semibold text-neutral-900 uppercase tracking-wide">Workspace Chat</p>
          <span
            className={cn('h-1.5 w-1.5 rounded-full', connected ? 'bg-emerald-500' : 'bg-neutral-300')}
            title={connected ? 'Live WebSocket Connected' : 'Connecting…'}
          />
        </div>
        <span className="text-[10px] text-neutral-400">{connected ? 'Live' : 'Connecting'}</span>
      </div>

      {connectionError && (
        <p role="status" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
          {connectionError}
        </p>
      )}

      <div className="chat-panel__feed flex-1 overflow-y-auto p-4 flex flex-col gap-3 scrollbar-thin bg-neutral-50/30">
        {isLoading && (
          <div className="flex justify-center py-4">
            <Spinner className="h-4 w-4" />
          </div>
        )}

        {historyError && (
          <div className="chat-history-error" role="alert">
            <p>Saved messages could not be loaded.</p>
            <Button variant="outline" size="sm" onClick={() => void retryHistory()}>Retry</Button>
          </div>
        )}

        {messages.length === 0 && !isLoading && !historyError && (
          <div className="py-8 text-center text-xs text-neutral-400">
            No messages yet. Send a note to align on deliverables.
          </div>
        )}

        {messages.map((msg) => {
          const isMe = msg.senderId === currentUserId;
          return (
            <div key={msg.id} className={cn('flex gap-2', isMe && 'flex-row-reverse')}>
              <Avatar name={msg.senderName} size="xs" className="shrink-0 mt-0.5" />
              <div className={cn('max-w-[78%]', isMe && 'items-end flex flex-col')}>
                <div
                  className={cn(
                    'chat-message-bubble rounded-lg px-3 py-2 text-xs leading-relaxed',
                    isMe
                      ? 'chat-message-bubble--mine bg-neutral-900 text-white rounded-tr-xs'
                      : 'bg-white border border-neutral-200 text-neutral-800 rounded-tl-xs shadow-2xs'
                  )}
                >
                  {msg.content}
                </div>
                <span className="text-[10px] text-neutral-400 mt-0.5 px-1">
                  {formatRelativeDate(msg.createdAt)}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="flex items-end gap-2 p-3 border-t border-neutral-200 bg-white">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Message regarding this milestone…"
          rows={1}
          className="flex-1 resize-none rounded-md border border-neutral-300 px-3 py-2 text-xs text-neutral-900 placeholder-neutral-400 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 outline-none max-h-24 overflow-y-auto"
        />
        <button
          onClick={sendMessage}
          disabled={!input.trim() || !connected}
          className="h-8 w-8 flex items-center justify-center rounded-md bg-neutral-900 text-white hover:bg-neutral-800 transition-colors disabled:opacity-40 cursor-pointer"
          title="Send message"
        >
          <Send size={13} />
        </button>
      </div>
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [deliverModal, setDeliverModal] = useState(false);
  const [revisionModal, setRevisionModal] = useState(false);
  const [reviewModal, setReviewModal] = useState(false);
  const [deliverMsg, setDeliverMsg] = useState('');
  const [deliverFile, setDeliverFile] = useState<File | null>(null);
  const [deliverFileUrl, setDeliverFileUrl] = useState<string | null>(null);
  const [revisionMsg, setRevisionMsg] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [deliveryDownloadError, setDeliveryDownloadError] = useState('');

  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  const { data: order, isLoading, error: orderError, refetch: retryOrder } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => orderApi.getById(orderId),
    enabled: !!orderId,
    refetchInterval: 15_000,
  });

  const { data: deliveries } = useQuery({
    queryKey: ['order-deliveries', orderId],
    queryFn: () => orderApi.getDeliveries(orderId),
    enabled: !!orderId,
  });

  const { data: gigReviewsPage } = useQuery({
    queryKey: ['reviews', order?.gigId],
    queryFn: () => reviewApi.getForGig(order!.gigId, 0, 50),
    enabled: !!order?.gigId,
  });

  const hasReviewedOrder = gigReviewsPage?.content.some((review) => review.orderId === orderId) ?? false;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['order', orderId] });
    queryClient.invalidateQueries({ queryKey: ['order-deliveries', orderId] });
    queryClient.invalidateQueries({ queryKey: ['orders-client'] });
    queryClient.invalidateQueries({ queryKey: ['orders-freelancer'] });
  };

  const startMut = useMutation({ mutationFn: () => orderApi.start(orderId), onSuccess: invalidate });

  const testPaymentMut = useMutation({
    mutationFn: () => paymentApi.confirmTestPayment(orderId),
    onSuccess: invalidate,
    onError: () => setPayError('Local test payment failed. Check that test mode is enabled and retry.'),
  });

  const deliverMut = useMutation({
    mutationFn: async () => {
      let finalFileUrl = deliverFileUrl;
      if (deliverFile) {
        const asset = await fileApi.uploadDeliveryFile(orderId, deliverFile);
        finalFileUrl = asset.url;
      }
      return orderApi.deliver(orderId, {
        message: deliverMsg.trim() || undefined,
        fileUrl: finalFileUrl || undefined,
      });
    },
    onSuccess: () => {
      setDeliverModal(false);
      setDeliverMsg('');
      setDeliverFile(null);
      setDeliverFileUrl(null);
      invalidate();
    },
  });

  const revisionMut = useMutation({
    mutationFn: () => orderApi.requestRevision(orderId, { message: revisionMsg }),
    onSuccess: () => {
      setRevisionModal(false);
      setRevisionMsg('');
      invalidate();
    },
  });

  const completeMut = useMutation({ mutationFn: () => orderApi.complete(orderId), onSuccess: invalidate });

  const cancelMut = useMutation({
    mutationFn: () => orderApi.cancel(orderId),
    onSuccess: () => {
      invalidate();
      navigate('/dashboard');
    },
  });

  const reviewMut = useMutation({
    mutationFn: () => reviewApi.create({ orderId, rating: reviewRating, comment: reviewComment }),
    onSuccess: () => {
      setReviewModal(false);
      setReviewError('');
      invalidate();
      if (order) queryClient.invalidateQueries({ queryKey: ['reviews', order.gigId] });
    },
    onError: (error) => {
      const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
      setReviewError(message || 'Review could not be posted. Please try again.');
    },
  });

  const downloadDelivery = async (url: string) => {
    setDeliveryDownloadError('');
    const isInternalFile = url.startsWith('/api/files/')
      || (BACKEND_URL && url.startsWith(`${BACKEND_URL}/api/files/`));
    if (!isInternalFile) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const result = await fileApi.download(url);
      if ('signedUrl' in result && result.signedUrl) {
        window.open(result.signedUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      if ('blob' in result && result.blob) {
        const blobUrl = URL.createObjectURL(result.blob);
        const anchor = document.createElement('a');
        anchor.href = blobUrl;
        anchor.download = result.fileName || `order-${orderId}-deliverable`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      }
    } catch {
      setDeliveryDownloadError('Could not download this deliverable. Check your access and try again.');
    }
  };

  const handlePay = async () => {
    try {
      setPaying(true);
      setPayError('');
      const rzpOrder = await paymentApi.createRazorpayOrder(orderId);

      const RazorpayConstructor = (
        window as unknown as {
          Razorpay?: new (options: unknown) => { open: () => void };
        }
      ).Razorpay;

      if (RazorpayConstructor) {
        const rzp = new RazorpayConstructor({
          key: rzpOrder.keyId,
          amount: rzpOrder.amountInPaise,
          currency: rzpOrder.currency,
          name: 'GigIndia Escrow',
          description: `Milestone Payment for Order #${orderId}`,
          order_id: rzpOrder.razorpayOrderId,
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              await paymentApi.verify(orderId, {
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });
              invalidate();
            } catch {
              setPayError('Payment verification signature check failed.');
            }
          },
          prefill: {
            name: user?.fullName,
            email: user?.email,
          },
          theme: {
            color: '#171717',
          },
        });
        rzp.open();
      } else {
        setPayError('Razorpay checkout SDK failed to load. Please refresh.');
      }
    } catch {
      setPayError('Could not create payment session. Please check your credentials.');
    } finally {
      setPaying(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        <Skeleton className="h-5 w-48 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Skeleton className="h-64 w-full rounded-lg" />
          </div>
          <div>
            <Skeleton className="h-64 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    const notFound = !Number.isInteger(orderId) || (axios.isAxiosError(orderError) && orderError.response?.status === 404);
    const message = axios.isAxiosError(orderError)
      ? orderError.response?.data?.message
      : undefined;
    return (
      <div className="page-container gig-state">
        <div className="gig-state__panel">
          <span className="gig-state__eyebrow">Order workspace</span>
          <h1>{notFound ? 'Order not found' : 'Could not load this order'}</h1>
          <p>
            {notFound
              ? 'This order may not exist or your account may not be a participant.'
              : message || 'The order service could not be reached. Check the backend connection and retry.'}
          </p>
          {!notFound && (
            <Button variant="primary" onClick={() => void retryOrder()}>
              Retry
            </Button>
          )}
          <Link to="/dashboard" className="gig-state__link">Back to orders</Link>
        </div>
      </div>
    );
  }

  const isClient = user?.id === order.clientId;
  const isFreelancer = user?.id === order.freelancerId;
  const status = order.status;
  const orderStages = ['PENDING_PAYMENT', 'PLACED', 'IN_PROGRESS', 'DELIVERED', 'COMPLETED'] as const;
  const activeStage = status === 'REVISION'
    ? orderStages.indexOf('IN_PROGRESS')
    : orderStages.indexOf(status as (typeof orderStages)[number]);

  return (
    <div className="page-container marketplace-shell order-detail-page">
      {/* Top Breadcrumb & Status */}
      <div className="order-page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="rounded-md border border-neutral-200 bg-white p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50 transition-colors"
            title="Back to orders"
          >
            <ArrowLeft size={14} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-medium text-neutral-500">Order #{order.id}</span>
              <span className="text-neutral-300">·</span>
              <Link to={`/gigs/${order.gigId}`} className="text-xs text-neutral-600 hover:underline">
                View Gig
              </Link>
            </div>
            <h1 className="text-lg font-semibold text-neutral-900 tracking-tight leading-snug">
              {order.gigTitle}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={cn(
              'inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium border uppercase tracking-wider',
              ORDER_STATUS_COLOR[status]
            )}
          >
            {ORDER_STATUS_LABEL[status]}
          </span>
          <span className="text-base font-semibold text-neutral-900">
            {formatCurrency(order.amountInr)}
          </span>
        </div>
      </div>

      <section className="surface-card order-progress mb-6" aria-label="Order progress">
        <div className="order-progress__heading">
          <div>
            <p className="section-header__eyebrow">{isClient ? 'Client workspace' : isFreelancer ? 'Seller workspace' : 'Order workspace'}</p>
            <h2 className="text-sm font-semibold text-neutral-900">Order journey</h2>
          </div>
          {status === 'REVISION' && <span className="pill-badge">Revision requested</span>}
        </div>
        {status === 'CANCELLED' ? (
          <p className="order-progress__cancelled">This order was cancelled.</p>
        ) : (
          <ol className="order-progress__steps">
            {[
              ['PENDING_PAYMENT', 'Payment'],
              ['PLACED', 'Seller starts'],
              ['IN_PROGRESS', 'Work underway'],
              ['DELIVERED', 'Client review'],
              ['COMPLETED', 'Complete'],
            ].map(([stage, label], index) => (
              <li
                key={stage}
                className={cn(
                  'order-progress__step',
                  index < activeStage && 'is-complete',
                  index === activeStage && 'is-current'
                )}
                aria-current={index === activeStage ? 'step' : undefined}
              >
                <span className="order-progress__marker">{index < activeStage ? <Check size={12} /> : index + 1}</span>
                <span>{label}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {payError && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {payError}
        </div>
      )}

      {/* Main Grid: Details on Left, STOMP Chat on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Metadata Grid Card */}
          <div className="surface-card p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-3">
              Order Specification
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs py-2 border-y border-neutral-100">
              <div>
                <p className="text-neutral-500 mb-0.5">Client</p>
                <p className="font-medium text-neutral-900">{order.clientName}</p>
              </div>
              <div>
                <p className="text-neutral-500 mb-0.5">Freelancer</p>
                <p className="font-medium text-neutral-900">{order.freelancerName}</p>
              </div>
              <div>
                <p className="text-neutral-500 mb-0.5">Placed On</p>
                <p className="font-medium text-neutral-900">{formatDate(order.createdAt)}</p>
              </div>
              <div>
                <p className="text-neutral-500 mb-0.5">Delivery Deadline</p>
                <p className="font-medium text-neutral-900 flex items-center gap-1">
                  <Clock size={12} className="text-neutral-400" />
                  {formatDate(order.deliveryDueAt)}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-neutral-600">
              <span>Package: <strong className="text-neutral-900 font-medium">{order.packageTitle}</strong></span>
              <span>Revisions Allowed: <strong className="text-neutral-900 font-medium">{order.revisionsRemaining} remaining</strong></span>
            </div>

            {order.requirements && (
              <div className="mt-4 pt-4 border-t border-neutral-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
                  Client Requirements
                </p>
                <p className="text-xs text-neutral-700 whitespace-pre-wrap leading-relaxed bg-neutral-50/60 p-3 rounded border border-neutral-200/60">
                  {order.requirements}
                </p>
              </div>
            )}
          </div>

          {/* Deliveries & Handover History */}
          <div className="surface-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                <FileCheck size={13} />
                Deliverables & Submissions
              </h2>
              <span className="text-xs text-neutral-400">
                {deliveries?.length ?? 0} submission{deliveries?.length !== 1 ? 's' : ''}
              </span>
            </div>

            {!deliveries || deliveries.length === 0 ? (
              <div className="rounded border border-dashed border-neutral-200 p-6 text-center text-xs text-neutral-400 bg-neutral-50/40">
                No delivery packages submitted yet. Work in progress.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {deliveries.map((d, index) => (
                  <div
                    key={d.id}
                    className="rounded-md border border-neutral-200 bg-neutral-50/50 p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-neutral-900">
                        Delivery #{index + 1}
                      </span>
                      <span className="text-[11px] text-neutral-400">{formatDate(d.createdAt)}</span>
                    </div>

                    {d.message && (
                      <p className="text-xs text-neutral-700 whitespace-pre-wrap leading-relaxed">
                        {d.message}
                      </p>
                    )}

                    {d.fileUrl && (
                      <div className="mt-2 pt-2 border-t border-neutral-200/60 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-neutral-700">
                          <File size={14} className="text-neutral-500" />
                          <span className="font-medium">Attached Delivery File</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void downloadDelivery(d.fileUrl!)}
                          className="download-deliverable inline-flex items-center gap-1 text-xs font-medium text-neutral-900 bg-white border border-neutral-200 hover:bg-neutral-50 rounded px-2.5 py-1 transition-colors"
                        >
                          <Download size={12} />
                          Download Deliverable
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {deliveryDownloadError && (
              <p role="alert" className="mt-3 text-xs text-red-700">{deliveryDownloadError}</p>
            )}
          </div>

          {/* Action Control Bar */}
          <div className="surface-card order-action-panel p-4 flex flex-wrap items-center gap-2">
            {isClient && status === 'PENDING_PAYMENT' && (
              <>
                <Button size="sm" onClick={handlePay} loading={paying}>
                  <CreditCard size={13} />
                  Pay {formatCurrency(order.amountInr)} with Razorpay
                </Button>
                {import.meta.env.DEV && (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={testPaymentMut.isPending}
                    onClick={() => testPaymentMut.mutate()}
                  >
                    <FlaskConical size={13} />
                    Simulate payment (local test)
                  </Button>
                )}
              </>
            )}

            {isFreelancer && status === 'PLACED' && (
              <Button size="sm" onClick={() => startMut.mutate()} loading={startMut.isPending}>
                <Check size={13} />
                Start Work
              </Button>
            )}

            {isFreelancer && (status === 'IN_PROGRESS' || status === 'REVISION') && (
              <Button size="sm" onClick={() => setDeliverModal(true)}>
                <Check size={13} />
                Submit Delivery
              </Button>
            )}

            {isClient && status === 'DELIVERED' && (
              <>
                <Button size="sm" onClick={() => completeMut.mutate()} loading={completeMut.isPending}>
                  <Check size={13} />
                  Accept & Complete Order
                </Button>
                {order.revisionsRemaining > 0 && (
                  <Button size="sm" variant="outline" onClick={() => setRevisionModal(true)}>
                    <RefreshCw size={13} />
                    Request Revision ({order.revisionsRemaining} left)
                  </Button>
                )}
              </>
            )}

            {isClient && status === 'COMPLETED' && (
              hasReviewedOrder ? (
                <span className="review-submitted"><Check size={13} /> Review submitted</span>
              ) : (
                <Button size="sm" variant="outline" onClick={() => { setReviewError(''); setReviewModal(true); }}>
                  <Star size={13} />
                  Write Review
                </Button>
              )
            )}

            {((isClient && ['PENDING_PAYMENT', 'PLACED', 'IN_PROGRESS'].includes(status) && (!deliveries || deliveries.length === 0))
              || (isFreelancer && ['PENDING_PAYMENT', 'PLACED', 'IN_PROGRESS', 'DELIVERED', 'REVISION'].includes(status))) && (
              <Button
                size="sm"
                variant="ghost"
                className="text-red-600 hover:bg-red-50 ml-auto"
                onClick={() => {
                  if (window.confirm('Cancel this order? Any captured payment will be refunded.')) {
                    cancelMut.mutate();
                  }
                }}
                loading={cancelMut.isPending}
              >
                <X size={13} />
                Cancel Order
              </Button>
            )}
          </div>
        </div>

        {/* Right Workspace STOMP Chat */}
        <div
          className="surface-card rounded-lg overflow-hidden flex flex-col shadow-xs"
          style={{ height: 560 }}
        >
          {user && <ChatPanel orderId={orderId} currentUserId={user.id} />}
        </div>
      </div>

      {/* Deliver Submission Modal with File Upload */}
      <Modal open={deliverModal} onClose={() => setDeliverModal(false)} title="Submit Work Handover" size="md">
        <div className="flex flex-col gap-4">
          <Textarea
            label="Handover Notes / Summary"
            value={deliverMsg}
            onChange={(e) => setDeliverMsg(e.target.value)}
            rows={4}
            placeholder="Explain what has been completed, provide any usage instructions or change notes…"
          />

          <FileUpload
            label="Attach Deliverable File (ZIP, PDF, Code, Assets)"
            accept="*/*"
            value={deliverFileUrl}
            previewType="file"
            onFileSelect={(file) => {
              setDeliverFile(file);
              setDeliverFileUrl(file.name);
            }}
            onClear={() => {
              setDeliverFile(null);
              setDeliverFileUrl(null);
            }}
            hint="Upload finalized deliverable (up to 5 MB)"
          />

          <div className="flex gap-2 justify-end pt-2">
            <Button variant="outline" size="sm" onClick={() => setDeliverModal(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={deliverMut.isPending}
              onClick={() => deliverMut.mutate()}
              disabled={!deliverMsg.trim() && !deliverFile}
            >
              <Check size={13} />
              Submit to Client
            </Button>
          </div>
        </div>
      </Modal>

      {/* Request Revision Modal */}
      <Modal open={revisionModal} onClose={() => setRevisionModal(false)} title="Request Revision" size="sm">
        <div className="flex flex-col gap-4">
          <Textarea
            label="Revision Details"
            value={revisionMsg}
            onChange={(e) => setRevisionMsg(e.target.value)}
            rows={4}
            placeholder="Specify clearly what changes or adjustments are required…"
            required
          />
          <div className="flex gap-2 justify-end pt-2">
            <Button variant="outline" size="sm" onClick={() => setRevisionModal(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={revisionMut.isPending}
              onClick={() => revisionMut.mutate()}
              disabled={!revisionMsg.trim()}
            >
              <RefreshCw size={13} />
              Submit Revision Request
            </Button>
          </div>
        </div>
      </Modal>

      {/* Review Modal */}
      <Modal open={reviewModal} onClose={() => setReviewModal(false)} title="Review Freelancer" size="sm">
        <div className="flex flex-col gap-4">
          {reviewError && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {reviewError}
            </p>
          )}
          <div>
            <p className="text-xs font-medium text-neutral-700 mb-2">Overall Rating</p>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    size={22}
                    className={cn(
                      'transition-colors',
                      n <= reviewRating ? 'text-amber-400 fill-amber-400' : 'text-neutral-300'
                    )}
                  />
                </button>
              ))}
            </div>
          </div>

          <Textarea
            label="Feedback & Testimonial (optional)"
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            rows={3}
            placeholder="Share feedback on communication, speed, and output quality…"
          />

          <div className="flex gap-2 justify-end pt-2">
            <Button variant="outline" size="sm" onClick={() => setReviewModal(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={reviewMut.isPending} onClick={() => reviewMut.mutate()}>
              Post Review
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
