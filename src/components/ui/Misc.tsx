import { useEffect, useState, type ImgHTMLAttributes } from 'react';
import api from '@/lib/api';
import { BACKEND_URL } from '@/lib/env';
import { cn, createFallbackImage } from '@/lib/utils';

interface AssetImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallbackLabel?: string;
}

export function AssetImage({ src, alt = '', fallbackLabel, className, onError, ...props }: AssetImageProps) {
  const [assetUrl, setAssetUrl] = useState<{ source: string; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const normalizedSrc = src && BACKEND_URL && src.startsWith(BACKEND_URL)
    ? src.slice(BACKEND_URL.length)
    : src;
  const isProtectedAsset = normalizedSrc?.startsWith('/api/files/');

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | undefined;
    setFailed(false);
    setAssetUrl(null);

    if (!normalizedSrc?.startsWith('/api/files/')) {
      return () => {
        cancelled = true;
      };
    }

    const endpoint = normalizedSrc.startsWith('/api/') ? normalizedSrc.slice(4) : normalizedSrc;
    api.get<Blob>(endpoint, { responseType: 'blob' })
      .then(({ data }) => {
        objectUrl = URL.createObjectURL(data);
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setAssetUrl({ source: src!, url: objectUrl });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src, normalizedSrc]);

  const displaySrc = failed || !src
    ? createFallbackImage(fallbackLabel || alt)
    : isProtectedAsset
      ? assetUrl?.source === src ? assetUrl.url : createFallbackImage(fallbackLabel || alt)
      : src;

  return (
    <img
      {...props}
      src={displaySrc}
      alt={alt}
      className={className}
      onError={(event) => {
        setFailed(true);
        onError?.(event);
      }}
    />
  );
}

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  className?: string;
}

const variants = {
  default: 'bg-neutral-100 text-neutral-700 border-neutral-200',
  success: 'bg-green-50 text-green-700 border-green-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  neutral: 'bg-neutral-100 text-neutral-500 border-neutral-200',
};

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium border',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const avatarSizes = {
  xs: 'h-6 w-6 text-xs',
  sm: 'h-8 w-8 text-sm',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
};

export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  if (src) {
    return (
      <AssetImage
        src={src}
        alt={name}
        fallbackLabel={name}
        className={cn('rounded-full object-cover shrink-0', avatarSizes[size], className)}
      />
    );
  }
  return (
    <div
      aria-label={name}
      className={cn(
        'rounded-full bg-neutral-200 text-neutral-600 font-medium flex items-center justify-center shrink-0 select-none',
        avatarSizes[size],
        className
      )}
    >
      {initials}
    </div>
  );
}

interface StarRatingProps {
  value: number;
  max?: number;
  size?: 'sm' | 'md';
  showValue?: boolean;
  count?: number;
}

export function StarRating({ value, max = 5, size = 'sm', showValue, count }: StarRatingProps) {
  const starSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  return (
    <span className="inline-flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <svg
          key={i}
          className={cn(starSize, i < Math.round(value) ? 'text-amber-400' : 'text-neutral-200')}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.966a1 1 0 00.95.69h4.171c.969 0 1.372 1.24.588 1.81l-3.376 2.453a1 1 0 00-.364 1.118l1.286 3.966c.3.921-.755 1.688-1.54 1.118l-3.376-2.453a1 1 0 00-1.175 0L6.026 18.048c-.784.57-1.838-.197-1.54-1.118l1.286-3.966a1 1 0 00-.364-1.118L2.032 9.393c-.784-.57-.38-1.81.588-1.81h4.171a1 1 0 00.95-.69L9.049 2.927z" />
        </svg>
      ))}
      {showValue && (
        <span className="ml-1 text-xs text-neutral-600 font-medium">
          {value.toFixed(1)}
          {count !== undefined && <span className="text-neutral-400 font-normal"> ({count})</span>}
        </span>
      )}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={cn('animate-spin text-neutral-400', className)}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded bg-neutral-200', className)} />;
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn('border-neutral-200', className)} />;
}

import React from 'react';
