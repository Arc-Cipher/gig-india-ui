import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createFallbackImage(label: string): string {
  const escapedLabel = label
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/\s+/g, ' ')
    .trim();
  const displayLabel = escapedLabel.length > 28 ? `${escapedLabel.slice(0, 25)}...` : escapedLabel || 'GigIndia';
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520">
      <defs>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#f3f4f6"/>
          <stop offset="100%" stop-color="#e2e8f0"/>
        </linearGradient>
      </defs>
      <rect width="800" height="520" fill="url(#g)"/>
      <rect x="56" y="56" width="688" height="408" rx="20" fill="#ffffff" opacity="0.82"/>
      <path d="M214 327c21-55 66-97 127-118s128-12 181 28 86 108 112 170H100c12-35 30-57 114-80z" fill="#dbeafe"/>
      <circle cx="288" cy="208" r="58" fill="#dbeafe"/>
      <text x="400" y="285" text-anchor="middle" font-size="30" font-family="Arial, Helvetica, sans-serif" fill="#0f172a" font-weight="700">${displayLabel}</text>
      <text x="400" y="324" text-anchor="middle" font-size="18" font-family="Arial, Helvetica, sans-serif" fill="#475569">Service preview unavailable</text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateStr));
}

export function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateStr);
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length).trimEnd() + '…';
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: 'Awaiting Payment',
  PLACED: 'Placed',
  IN_PROGRESS: 'In Progress',
  DELIVERED: 'Delivered',
  REVISION: 'Revision',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const ORDER_STATUS_COLOR: Record<string, string> = {
  PENDING_PAYMENT: 'text-amber-700 bg-amber-50 border-amber-200',
  PLACED: 'text-blue-700 bg-blue-50 border-blue-200',
  IN_PROGRESS: 'text-blue-700 bg-blue-50 border-blue-200',
  DELIVERED: 'text-violet-700 bg-violet-50 border-violet-200',
  REVISION: 'text-orange-700 bg-orange-50 border-orange-200',
  COMPLETED: 'text-green-700 bg-green-50 border-green-200',
  CANCELLED: 'text-neutral-600 bg-neutral-100 border-neutral-200',
};
