import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { gigApi, userApi, orderApi, fileApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { AssetImage, Badge, StarRating, Skeleton } from '@/components/ui/Misc';
import { Modal } from '@/components/ui/Modal';
import { FileUpload } from '@/components/ui/FileUpload';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  Plus,
  Package,
  CheckCircle2,
  Star,
  Eye,
  Camera,
  Layers,
  Clock,
  TrendingUp,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import type { GigResponse, GigStatus } from '@/types/api';

export function SellerDashboardPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const [imageModalGigId, setImageModalGigId] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState('');

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['my-profile'],
    queryFn: userApi.myProfile,
  });

  const { data: gigs, isLoading: gigsLoading } = useQuery({
    queryKey: ['my-gigs', user?.id],
    queryFn: () => gigApi.getBySeller(user!.id),
    enabled: !!user?.id,
  });

  const { data: ordersPage } = useQuery({
    queryKey: ['orders-freelancer'],
    queryFn: () => orderApi.myOrdersAsFreelancer(0, 50),
  });
  const orders = ordersPage?.content;

  const updateStatusMutation = useMutation({
    mutationFn: ({ gigId, status }: { gigId: number; status: GigStatus }) =>
      gigApi.updateStatus(gigId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-gigs'] });
    },
  });

  const handleUploadGigImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageModalGigId || !selectedFile) return;
    setImageUploadError('');
    try {
      setUploadingImage(true);
      await fileApi.uploadGigImage(imageModalGigId, selectedFile);
      queryClient.invalidateQueries({ queryKey: ['my-gigs'] });
      setImageModalGigId(null);
      setSelectedFile(null);
      setPreviewUrl(null);
    } catch (error) {
      setImageUploadError(
        axios.isAxiosError(error)
          ? error.response?.data?.message ?? 'Image upload failed. Please try again.'
          : 'Image upload failed. Please try again.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const activeOrders = orders?.filter((o) =>
    ['PLACED', 'IN_PROGRESS', 'DELIVERED', 'REVISION'].includes(o.status)
  ) ?? [];

  const completedOrdersCount = profile?.completedOrders ?? 0;
  const reviewedGigs = gigs?.filter((gig) => gig.reviewCount > 0) ?? [];
  const qualityReviewCount = reviewedGigs.reduce((total, gig) => total + gig.reviewCount, 0);
  const qualityRating = qualityReviewCount > 0
    ? reviewedGigs.reduce((total, gig) => total + gig.avgRating * gig.reviewCount, 0) / qualityReviewCount
    : null;

  return (
    <div className="page-container marketplace-shell seller-dashboard">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900 tracking-tight">Seller Dashboard</h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Manage your service catalog, monitor order flow, and update listing assets
          </p>
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <Link to={`/profile/${user.id}`}>
              <Button variant="outline" size="sm">
                View Public Profile
              </Button>
            </Link>
          )}
          <Link to="/gigs/create">
            <Button size="sm">
              <Plus size={13} />
              New Service
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Performance Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
            Active Orders
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <p className="text-xl font-semibold text-neutral-900 font-mono">{activeOrders.length}</p>
            <span className="text-[11px] text-neutral-400">in execution</span>
          </div>
        </div>

        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
            Completed Orders
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <p className="text-xl font-semibold text-neutral-900 font-mono">{completedOrdersCount}</p>
            <span className="text-[11px] text-neutral-400">delivered</span>
          </div>
        </div>

        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
            Active Services
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <p className="text-xl font-semibold text-neutral-900 font-mono">
              {gigs?.filter((g) => g.status === 'ACTIVE').length ?? 0}
            </p>
            <span className="text-[11px] text-neutral-400">of {gigs?.length ?? 0} total</span>
          </div>
        </div>

        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
            Quality Rating
          </p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <p className="text-xl font-semibold text-neutral-900 font-mono">
              {qualityRating !== null ? qualityRating.toFixed(1) : '—'}
            </p>
            {qualityRating !== null && <Star size={13} className="text-amber-400 fill-amber-400" />}
            <span className="text-[11px] text-neutral-400 ml-1">
              {qualityReviewCount > 0 ? `${qualityReviewCount} reviews` : 'No reviews yet'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Gigs Catalog Table */}
      <div className="rounded-lg border border-neutral-200 bg-white overflow-hidden shadow-2xs">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 tracking-tight">Your Services</h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Published gigs and tiered packages available for discovery
            </p>
          </div>
          <Link to="/gigs/create">
            <Button variant="outline" size="sm">
              <Plus size={12} />
              Add Service
            </Button>
          </Link>
        </div>

        {gigsLoading ? (
          <div className="p-4 flex flex-col gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 py-2 border-b border-neutral-100 last:border-none">
                <Skeleton className="h-12 w-16 rounded" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-1/3 mb-1" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
                <Skeleton className="h-6 w-20" />
              </div>
            ))}
          </div>
        ) : !gigs || gigs.length === 0 ? (
          <div className="py-16 text-center">
            <Package size={28} className="mx-auto text-neutral-300 mb-2" />
            <p className="text-sm font-medium text-neutral-700">No gigs created yet</p>
            <p className="text-xs text-neutral-400 mt-1 max-w-sm mx-auto">
              Create your first gig with tiered pricing packages and cover imagery to start accepting client orders.
            </p>
            <Link to="/gigs/create" className="mt-4 inline-block">
              <Button size="sm">
                <Plus size={13} />
                Create your first gig
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {gigs.map((gig) => {
              const minPrice = Math.min(...gig.packages.map((p) => p.priceInr));
              const maxPrice = Math.max(...gig.packages.map((p) => p.priceInr));
              const priceDisplay =
                minPrice === maxPrice
                  ? formatCurrency(minPrice)
                  : `${formatCurrency(minPrice)} – ${formatCurrency(maxPrice)}`;

              return (
                <div
                  key={gig.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 hover:bg-neutral-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="relative group h-14 w-20 rounded border border-neutral-200 bg-neutral-100 overflow-hidden shrink-0">
                      {gig.thumbnailUrl ? (
                        <AssetImage
                          src={gig.thumbnailUrl}
                          alt={gig.title}
                          fallbackLabel={gig.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-[10px] text-neutral-400">
                          No cover
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setImageModalGigId(gig.id)}
                        className="absolute inset-0 bg-neutral-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                        title="Change or upload image"
                      >
                        <Camera size={13} />
                      </button>
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Link
                          to={`/gigs/${gig.id}`}
                          className="text-xs font-semibold text-neutral-900 hover:underline truncate"
                        >
                          {gig.title}
                        </Link>
                        <Badge
                          variant={
                            gig.status === 'ACTIVE'
                              ? 'success'
                              : gig.status === 'PAUSED'
                              ? 'warning'
                              : 'neutral'
                          }
                        >
                          {gig.status}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
                        <span className="font-medium text-neutral-700">{gig.categoryName}</span>
                        <span>·</span>
                        <span>{gig.packages.length} tier{gig.packages.length !== 1 ? 's' : ''}</span>
                        <span>·</span>
                        <span className="font-semibold text-neutral-800 font-mono">{priceDisplay}</span>
                        <span>·</span>
                        <StarRating value={gig.avgRating} showValue count={gig.reviewCount} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setImageModalGigId(gig.id)}
                      title="Upload image"
                    >
                      <Camera size={12} />
                      Image
                    </Button>

                    <Link to={`/gigs/${gig.id}/edit`}>
                      <Button variant="outline" size="sm" title="Edit service">
                        Edit
                      </Button>
                    </Link>

                    <Link to={`/gigs/${gig.id}`}>
                      <Button variant="outline" size="sm" title="View public page">
                        <Eye size={12} />
                        View
                      </Button>
                    </Link>

                    {gig.status === 'ACTIVE' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={updateStatusMutation.isPending}
                        onClick={() =>
                          updateStatusMutation.mutate({ gigId: gig.id, status: 'PAUSED' })
                        }
                      >
                        Pause
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={updateStatusMutation.isPending}
                        onClick={() =>
                          updateStatusMutation.mutate({ gigId: gig.id, status: 'ACTIVE' })
                        }
                      >
                        Activate
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Upload Gig Image Modal */}
      <Modal
        open={imageModalGigId !== null}
        onClose={() => {
          setImageModalGigId(null);
          setSelectedFile(null);
          setPreviewUrl(null);
        }}
        title="Upload Gig Image"
        size="sm"
      >
        <form onSubmit={handleUploadGigImage} className="flex flex-col gap-4">
          {imageUploadError && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {imageUploadError}
            </p>
          )}
          <FileUpload
            accept="image/*"
            value={previewUrl}
            onFileSelect={(file) => {
              setSelectedFile(file);
              setPreviewUrl(URL.createObjectURL(file));
            }}
            onClear={() => {
              setSelectedFile(null);
              setPreviewUrl(null);
            }}
            hint="PNG or JPG, 16:9 ratio recommended (up to 5 MB)"
          />

          <div className="flex gap-2 justify-end pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setImageModalGigId(null);
                setSelectedFile(null);
                setPreviewUrl(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={uploadingImage} disabled={!selectedFile}>
              Upload Image
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
