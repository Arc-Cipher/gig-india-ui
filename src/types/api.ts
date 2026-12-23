// ─── Core domain types matching the Spring Boot API ─────────────────────────

export type Role = 'CLIENT' | 'FREELANCER' | 'ADMIN';
export type GigStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED';
export type PackageTier = 'BASIC' | 'STANDARD' | 'PREMIUM';
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PLACED'
  | 'IN_PROGRESS'
  | 'DELIVERED'
  | 'REVISION'
  | 'COMPLETED'
  | 'CANCELLED';
export type PaymentStatus = 'CREATED' | 'PAID' | 'FAILED';
export type EscrowStatus = 'NOT_HELD' | 'HELD' | 'RELEASED' | 'REFUNDED';
export type NotificationType = 'ORDER' | 'PAYMENT' | 'MESSAGE' | 'REVIEW';
export type FileCategory = 'AVATAR' | 'PORTFOLIO_IMAGE' | 'PORTFOLIO_DOC' | 'GIG_IMAGE' | 'DELIVERY_FILE';

// ─── API Wrapper ─────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface ErrorResponse {
  message: string;
  status: number;
  path: string;
  fieldErrors?: Record<string, string>;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

// ─── Identity ────────────────────────────────────────────────────────────────

export interface UserResponse {
  id: number;
  email?: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: UserResponse;
}

export interface FreelancerProfileResponse {
  id: number;
  userId: number;
  fullName: string;
  headline?: string;
  bio?: string;
  city?: string;
  state?: string;
  skills: string[];
  languages: string[];
  avgRating: number;
  completedOrders: number;
}

export interface BuyerProfileResponse {
  id: number;
  userId: number;
  fullName: string;
  email?: string;
  phone?: string;
  companyName?: string;
  industry?: string;
  website?: string;
  description?: string;
  city?: string;
  state?: string;
  country?: string;
  gstNumber?: string;
}

export interface BuyerProfileRequest {
  companyName?: string;
  industry?: string;
  website?: string;
  description?: string;
  city?: string;
  state?: string;
  country?: string;
  gstNumber?: string;
}

export interface PortfolioItemResponse {
  id: number;
  title: string;
  description?: string;
  imageUrl?: string;
  projectUrl?: string;
  createdAt: string;
}

// ─── Marketplace ─────────────────────────────────────────────────────────────

export interface CategoryResponse {
  id: number;
  name: string;
  slug: string;
  parentId?: number;
}

export interface GigPackageResponse {
  id: number;
  tier: PackageTier;
  title: string;
  description?: string;
  priceInr: number;
  deliveryDays: number;
  revisions: number;
}

export interface GigResponse {
  id: number;
  sellerId: number;
  sellerName: string;
  categoryId: number;
  categoryName: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  status: GigStatus;
  tags: string[];
  avgRating: number;
  reviewCount: number;
  packages: GigPackageResponse[];
  createdAt: string;
}

export interface GigSummaryResponse {
  id: number;
  sellerId: number;
  sellerName: string;
  categoryId: number;
  categoryName: string;
  title: string;
  thumbnailUrl?: string;
  avgRating: number;
  reviewCount: number;
  startingPriceInr: number;
  createdAt: string;
}

export interface ReviewResponse {
  id: number;
  gigId: number;
  orderId: number;
  reviewerName: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

// ─── Orders ──────────────────────────────────────────────────────────────────

export interface OrderResponse {
  id: number;
  gigId: number;
  gigTitle: string;
  gigPackageId: number;
  packageTitle: string;
  clientId: number;
  clientName: string;
  freelancerId: number;
  freelancerName: string;
  status: OrderStatus;
  amountInr: number;
  requirements?: string;
  revisionsRemaining: number;
  deliveryDueAt: string;
  completedAt?: string;
  createdAt: string;
}

export interface DeliveryResponse {
  id: number;
  orderId: number;
  message?: string;
  fileUrl?: string;
  createdAt: string;
}

export interface RazorpayOrderResponse {
  orderId: number;
  razorpayOrderId: string;
  amountInPaise: number;
  currency: string;
  keyId: string;
}

// ─── Communication ───────────────────────────────────────────────────────────

export interface ChatMessageResponse {
  id: number;
  orderId: number;
  senderId: number;
  senderName: string;
  content: string;
  readAt?: string;
  createdAt: string;
}

export interface NotificationResponse {
  id: number;
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

// ─── Files ───────────────────────────────────────────────────────────────────

export interface FileAssetResponse {
  id: number;
  category: FileCategory;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
}

// ─── Search Filters ──────────────────────────────────────────────────────────

export interface GigSearchFilter {
  query?: string;
  categoryId?: number;
  minPriceInr?: number;
  maxPriceInr?: number;
  maxDeliveryDays?: number;
  minRating?: number;
}
