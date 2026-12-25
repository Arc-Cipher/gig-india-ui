import api from '@/lib/api';
import { BACKEND_URL, resolveBackendUrl } from '@/lib/env';
import type {
  ApiResponse,
  AuthResponse,
  BuyerProfileRequest,
  BuyerProfileResponse,
  CategoryResponse,
  DeliveryResponse,
  FileAssetResponse,
  FileCategory,
  FreelancerProfileResponse,
  GigPackageResponse,
  GigResponse,
  GigSearchFilter,
  GigSummaryResponse,
  NotificationResponse,
  OrderResponse,
  Page,
  PortfolioItemResponse,
  RazorpayOrderResponse,
  ReviewResponse,
  UserResponse,
} from '@/types/api';

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const authApi = {
  register: (data: { email: string; password: string; fullName: string; phone?: string; role: string }) =>
    api.post<ApiResponse<AuthResponse>>('/auth/register', data).then((r) => r.data.data),

  login: (data: { email: string; password: string }) =>
    api.post<ApiResponse<AuthResponse>>('/auth/login', data).then((r) => r.data.data),
};

// ─── Users ───────────────────────────────────────────────────────────────────

export const userApi = {
  me: () => api.get<ApiResponse<UserResponse>>('/users/me').then((r) => r.data.data),

  getById: (id: number) =>
    api.get<ApiResponse<UserResponse>>(`/users/${id}`).then((r) => r.data.data),

  getProfile: (userId: number) =>
    api.get<ApiResponse<FreelancerProfileResponse>>(`/users/${userId}/profile`).then((r) => r.data.data),

  myProfile: () =>
    api.get<ApiResponse<FreelancerProfileResponse>>('/users/me/profile').then((r) => r.data.data),

  updateProfile: (data: {
    headline?: string;
    bio?: string;
    city?: string;
    state?: string;
    skills?: string[];
    languages?: string[];
  }) =>
    api.put<ApiResponse<FreelancerProfileResponse>>('/users/me/profile', data).then((r) => r.data.data),

  getPortfolio: (userId: number) =>
    api.get<ApiResponse<PortfolioItemResponse[]>>(`/users/${userId}/portfolio`).then((r) => r.data.data),

  addPortfolioItem: (data: { title: string; description?: string; projectUrl?: string }) =>
    api.post<ApiResponse<PortfolioItemResponse>>('/users/me/portfolio', data).then((r) => r.data.data),

  deletePortfolioItem: (itemId: number) =>
    api.delete<ApiResponse<void>>(`/users/me/portfolio/${itemId}`),

  setPortfolioImage: (itemId: number, fileId: number) =>
    api.patch<ApiResponse<PortfolioItemResponse>>(`/users/me/portfolio/${itemId}/image`, { fileId }).then((r) => r.data.data),
};

// ─── Buyer Profile ───────────────────────────────────────────────────────────

export const buyerApi = {
  myProfile: () =>
    api.get<ApiResponse<BuyerProfileResponse>>('/buyer/profile').then((r) => r.data.data),

  updateProfile: (data: BuyerProfileRequest) =>
    api.put<ApiResponse<BuyerProfileResponse>>('/buyer/profile', data).then((r) => r.data.data),

  getProfile: (userId: number) =>
    api.get<ApiResponse<BuyerProfileResponse>>(`/buyer/profile/${userId}`).then((r) => r.data.data),
};

// ─── Categories ──────────────────────────────────────────────────────────────

export const categoryApi = {
  getAll: () =>
    api.get<ApiResponse<CategoryResponse[]>>('/categories').then((r) => r.data.data),

  getChildren: (id: number) =>
    api.get<ApiResponse<CategoryResponse[]>>(`/categories/${id}/children`).then((r) => r.data.data),
};

// ─── Gigs ────────────────────────────────────────────────────────────────────

export const gigApi = {
  search: (filter: GigSearchFilter, page = 0, size = 20) =>
    api
      .get<ApiResponse<Page<GigSummaryResponse>>>('/gigs/search', {
        params: { ...filter, page, size },
      })
      .then((r) => r.data.data),

  getById: (id: number) =>
    api.get<ApiResponse<GigResponse>>(`/gigs/${id}`).then((r) => r.data.data),

  getBySeller: (sellerId: number) =>
    api.get<ApiResponse<GigResponse[]>>(`/gigs/seller/${sellerId}`).then((r) => r.data.data),

  create: (data: {
    title: string;
    description?: string;
    categoryId: number;
    tags?: string[];
    thumbnailUrl?: string;
    packages: {
      tier: string;
      title: string;
      description?: string;
      priceInr: number;
      deliveryDays: number;
      revisions: number;
    }[];
  }) => api.post<ApiResponse<GigResponse>>('/gigs', data).then((r) => r.data.data),

  update: (id: number, data: {
    title: string;
    description?: string;
    categoryId: number;
    tags?: string[];
    thumbnailUrl?: string;
    packages: {
      tier: string;
      title: string;
      description?: string;
      priceInr: number;
      deliveryDays: number;
      revisions: number;
    }[];
  }) => api.put<ApiResponse<GigResponse>>(`/gigs/${id}`, data).then((r) => r.data.data),

  updateStatus: (id: number, status: string) =>
    api.patch<ApiResponse<GigResponse>>(`/gigs/${id}/status`, null, { params: { status } }).then((r) => r.data.data),

  getPackages: (gigId: number) =>
    api.get<ApiResponse<GigPackageResponse[]>>(`/gigs/${gigId}/packages`).then((r) => r.data.data),
};

// ─── Reviews ─────────────────────────────────────────────────────────────────

export const reviewApi = {
  getForGig: (gigId: number, page = 0, size = 10) =>
    api.get<ApiResponse<Page<ReviewResponse>>>(`/reviews/gig/${gigId}`, { params: { page, size } }).then((r) => r.data.data),

  create: (data: { orderId: number; rating: number; comment?: string }) =>
    api.post<ApiResponse<ReviewResponse>>('/reviews', data).then((r) => r.data.data),
};

// ─── Orders ──────────────────────────────────────────────────────────────────

export const orderApi = {
  create: (data: { gigPackageId: number; requirements?: string }) =>
    api.post<ApiResponse<OrderResponse>>('/orders', data).then((r) => r.data.data),

  getById: (id: number) =>
    api.get<ApiResponse<OrderResponse>>(`/orders/${id}`).then((r) => r.data.data),

  myOrdersAsClient: (page = 0, size = 20) =>
    api.get<ApiResponse<Page<OrderResponse>>>('/orders/my/client', { params: { page, size } }).then((r) => r.data.data),

  myOrdersAsFreelancer: (page = 0, size = 20) =>
    api.get<ApiResponse<Page<OrderResponse>>>('/orders/my/freelancer', { params: { page, size } }).then((r) => r.data.data),

  start: (id: number) =>
    api.patch<ApiResponse<OrderResponse>>(`/orders/${id}/start`).then((r) => r.data.data),

  deliver: (id: number, data: { message?: string; fileUrl?: string }) =>
    api.post<ApiResponse<DeliveryResponse>>(`/orders/${id}/deliver`, data).then((r) => r.data.data),

  getDeliveries: (id: number) =>
    api.get<ApiResponse<DeliveryResponse[]>>(`/orders/${id}/deliveries`).then((r) => r.data.data),

  requestRevision: (id: number, data: { message: string }) =>
    api.post<ApiResponse<OrderResponse>>(`/orders/${id}/request-revision`, data).then((r) => r.data.data),

  complete: (id: number) =>
    api.patch<ApiResponse<OrderResponse>>(`/orders/${id}/complete`).then((r) => r.data.data),

  cancel: (id: number) =>
    api.patch<ApiResponse<OrderResponse>>(`/orders/${id}/cancel`).then((r) => r.data.data),
};

// ─── Payments ────────────────────────────────────────────────────────────────

export const paymentApi = {
  confirmTestPayment: (orderId: number) =>
    api.post<ApiResponse<void>>(`/payments/${orderId}/test-confirm`).then((r) => r.data),

  createRazorpayOrder: (orderId: number) =>
    api.post<ApiResponse<RazorpayOrderResponse>>(`/payments/${orderId}/razorpay-order`).then((r) => r.data.data),

  verify: (orderId: number, data: { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }) =>
    api.post<ApiResponse<void>>(`/payments/${orderId}/verify`, data).then((r) => r.data),
};

// ─── Chat ────────────────────────────────────────────────────────────────────

export const chatApi = {
  history: (orderId: number, page = 0, size = 50) =>
    api.get<ApiResponse<Page<{ id: number; senderId: number; senderName: string; content: string; createdAt: string }>>>(
      `/chat/orders/${orderId}/messages`,
      { params: { page, size } }
    ).then((r) => r.data.data),
};

// ─── Notifications ───────────────────────────────────────────────────────────

export const notificationApi = {
  getAll: (page = 0, size = 20) =>
    api.get<ApiResponse<Page<NotificationResponse>>>('/notifications', { params: { page, size } }).then((r) => r.data.data),

  unreadCount: () =>
    api.get<ApiResponse<{ count: number }>>('/notifications/unread-count').then((r) => r.data.data.count),

  markRead: (id: number) =>
    api.patch<ApiResponse<void>>(`/notifications/${id}/read`),

  markAllRead: () =>
    api.patch<ApiResponse<void>>('/notifications/read-all'),
};

// ─── Files ───────────────────────────────────────────────────────────────────

export const fileApi = {
  uploadUserFile: (category: FileCategory, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api
      .post<ApiResponse<FileAssetResponse>>(`/files/me?category=${category}`, form)
      .then((r) => r.data.data);
  },

  uploadGigImage: (gigId: number, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api
      .post<ApiResponse<FileAssetResponse>>(`/files/gigs/${gigId}`, form)
      .then((r) => r.data.data);
  },

  uploadDeliveryFile: (orderId: number, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api
      .post<ApiResponse<FileAssetResponse>>(`/files/orders/${orderId}`, form)
      .then((r) => r.data.data);
  },

  getForUser: (userId: number, category: FileCategory) =>
    api.get<ApiResponse<FileAssetResponse[]>>(`/files/users/${userId}?category=${category}`).then((r) => r.data.data),

  getForGig: (gigId: number) =>
    api.get<ApiResponse<FileAssetResponse[]>>(`/files/gigs/${gigId}`).then((r) => r.data.data),

  download: async (url: string) => {
    const match = url.match(/\/api\/files\/(\d+)\/content/);
    if (match) {
      const signed = await api
        .get<ApiResponse<{ url: string }>>(`/files/${match[1]}/signed-url`)
        .then((r) => r.data.data.url);
      return { signedUrl: signed };
    }
    const stripped = BACKEND_URL && url.startsWith(BACKEND_URL) ? url.slice(BACKEND_URL.length) : url;
    const endpoint = stripped.startsWith('/api/') ? stripped.slice(4) : stripped;
    const response = await api.get<Blob>(endpoint, { responseType: 'blob' });
    const disposition = response.headers['content-disposition'] as string | undefined;
    const fileName = disposition?.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i)?.[1];
    return { blob: response.data, fileName };
  },

  contentUrl: (id: number) => resolveBackendUrl(`/api/files/${id}/content`),

  delete: (id: number) => api.delete<ApiResponse<void>>(`/files/${id}`),
};
