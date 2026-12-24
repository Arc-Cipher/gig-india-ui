import { useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { gigApi, reviewApi, orderApi, fileApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { AssetImage, StarRating, Avatar, Badge, Skeleton, Divider } from '@/components/ui/Misc';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Input';
import { FileUpload } from '@/components/ui/FileUpload';
import { createFallbackImage, formatCurrency, formatDate, cn } from '@/lib/utils';
import {
  Calendar,
  Clock,
  RefreshCw,
  Check,
  ShieldCheck,
  Camera,
  Layers,
  ArrowRight,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import type { PackageTier } from '@/types/api';

const TIER_LABEL: Record<PackageTier, string> = {
  BASIC: 'Basic',
  STANDARD: 'Standard',
  PREMIUM: 'Premium',
};

export function GigDetailPage() {
  const { id } = useParams<{ id: string }>();
  const gigId = Number(id);
  const location = useLocation();
  const { user, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [selectedTier, setSelectedTier] = useState<PackageTier>('BASIC');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [reviewPage, setReviewPage] = useState(0);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [uploadImageModal, setUploadImageModal] = useState(false);
  const [requirements, setRequirements] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [gigImageError, setGigImageError] = useState('');

  const { data: gig, isLoading: gigLoading, error: gigError, refetch: retryGig } = useQuery({
    queryKey: ['gig', gigId],
    queryFn: () => gigApi.getById(gigId),
    enabled: !!gigId,
  });

  const { data: gigImages } = useQuery({
    queryKey: ['gig-images', gigId],
    queryFn: () => fileApi.getForGig(gigId),
    enabled: !!gigId,
  });

  const { data: reviewsPage } = useQuery({
    queryKey: ['reviews', gigId, reviewPage],
    queryFn: () => reviewApi.getForGig(gigId, reviewPage, 10),
    enabled: !!gigId,
  });
  const reviews = reviewsPage?.content;

  const createOrder = useMutation({
    mutationFn: (packageId: number) =>
      orderApi.create({ gigPackageId: packageId, requirements }),
    onSuccess: (order) => {
      setOrderModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['orders-client'] });
      navigate(`/orders/${order.id}`);
    },
  });

  const handleUploadImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile) return;
    setGigImageError('');
    try {
      setUploadingImage(true);
      await fileApi.uploadGigImage(gigId, imageFile);
      queryClient.invalidateQueries({ queryKey: ['gig-images', gigId] });
      setUploadImageModal(false);
      setImageFile(null);
      setImagePreview(null);
    } catch (error) {
      setGigImageError(
        axios.isAxiosError(error)
          ? error.response?.data?.message ?? 'Image upload failed. Please try again.'
          : 'Image upload failed. Please try again.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  if (gigLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
        <Skeleton className="h-6 w-3/4 mb-4" />
        <Skeleton className="aspect-video w-full rounded-lg mb-6" />
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    );
  }

  if (!gig) {
    const notFound = !Number.isInteger(gigId) || (axios.isAxiosError(gigError) && gigError.response?.status === 404);
    return (
      <div className="page-container gig-state">
        <div className="gig-state__panel">
          <span className="gig-state__eyebrow">GigIndia marketplace</span>
          <h1>{notFound ? 'Service not found' : 'Could not load this service'}</h1>
          <p>
            {notFound
              ? 'This listing may have been removed or the link may be incorrect.'
              : 'The service could not be fetched from the backend. Check that the API is running, then retry.'}
          </p>
          {!notFound && (
            <Button variant="primary" onClick={() => void retryGig()}>
              Retry
            </Button>
          )}
          <Link to="/search" className="gig-state__link">Browse services</Link>
        </div>
      </div>
    );
  }

  // Build full images list: gig.thumbnailUrl first, plus any uploaded FileAssets
  const allImages: string[] = [];
  if (gig.thumbnailUrl) allImages.push(gig.thumbnailUrl);
  if (gigImages && gigImages.length > 0) {
    gigImages.forEach((img) => {
      if (!allImages.includes(img.url)) allImages.push(img.url);
    });
  }

  const currentDisplayImage = allImages[activeImageIndex] || allImages[0] || createFallbackImage(gig.title);
  const selectedPkg = gig.packages.find((p) => p.tier === selectedTier) ?? gig.packages[0];
  const isOwner = user?.id === gig.sellerId;
  const pageNotice = (location.state as { notice?: string } | null)?.notice;

  return (
    <div className="page-container marketplace-shell gig-detail-page">
      {pageNotice && isOwner && (
        <div className="upload-notice" role="status">
          <span>{pageNotice}</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setUploadImageModal(true);
              navigate(location.pathname, { replace: true, state: null });
            }}
          >
            Add cover photo
          </Button>
        </div>
      )}
      <div className="gig-detail-page__layout flex flex-col lg:flex-row gap-8">
        {/* Left Column: Media & Service Specs */}
        <div className="flex-1 min-w-0">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-1.5 text-xs text-neutral-500 mb-3">
            <Link to="/search" className="hover:text-neutral-900 transition-colors">
              Marketplace
            </Link>
            <span>/</span>
            <Link
              to={`/search?categoryId=${gig.categoryId}`}
              className="hover:text-neutral-900 transition-colors"
            >
              {gig.categoryName}
            </Link>
          </div>

          <h1 className="text-xl font-semibold text-neutral-900 leading-snug tracking-tight mb-4">
            {gig.title}
          </h1>

          {/* Seller Metadata Header */}
          <div className="gig-detail-page__seller flex items-center gap-3 mb-6 p-3 rounded-lg border border-neutral-200 bg-white">
            <Avatar name={gig.sellerName} size="md" />
            <div className="min-w-0">
              <Link
                to={`/profile/${gig.sellerId}`}
                className="text-xs font-semibold text-neutral-900 hover:underline block truncate"
              >
                {gig.sellerName}
              </Link>
              <div className="flex items-center gap-2 mt-0.5">
                <StarRating value={gig.avgRating} showValue count={gig.reviewCount} />
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Badge variant={gig.status === 'ACTIVE' ? 'success' : 'neutral'}>
                {gig.status}
              </Badge>
              {isOwner && (
                <>
                  <Link to={`/gigs/${gig.id}/edit`}>
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setUploadImageModal(true)}
                    title="Upload more images to this gig"
                  >
                    <Camera size={12} />
                    Add Photo
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Main Image Showcase */}
          <div className="gig-detail-page__gallery mb-6">
            <div className="gig-detail-page__cover aspect-video w-full rounded-lg border border-neutral-200 bg-neutral-100 overflow-hidden relative shadow-2xs">
              {currentDisplayImage ? (
                <AssetImage
                  src={currentDisplayImage}
                  alt={gig.title}
                  fallbackLabel={gig.title}
                  className="w-full h-full object-cover transition-all duration-200"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-neutral-400">
                  <span className="text-xs font-medium">No cover image available</span>
                </div>
              )}
            </div>

            {/* Thumbnail Rail */}
            {allImages.length > 1 && (
              <div className="flex items-center gap-2 mt-2.5 overflow-x-auto pb-1 scrollbar-thin">
                {allImages.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={cn(
                      'h-14 w-20 rounded border overflow-hidden shrink-0 transition-all cursor-pointer',
                      activeImageIndex === idx
                        ? 'border-neutral-900 ring-2 ring-neutral-900/10'
                        : 'border-neutral-200 opacity-60 hover:opacity-100'
                    )}
                  >
                    <AssetImage
                      src={imgUrl || createFallbackImage(gig.title)}
                      alt={`Thumbnail ${idx + 1}`}
                      fallbackLabel={gig.title}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* About Service */}
          <section className="mb-8 rounded-lg border border-neutral-200 bg-white p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-3">
              Service Scope & Details
            </h2>
            <p className="text-xs text-neutral-700 leading-relaxed whitespace-pre-wrap">
              {gig.description ?? 'No detailed description provided by the freelancer.'}
            </p>

            {gig.tags.length > 0 && (
              <div className="mt-4 pt-4 border-t border-neutral-100 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-neutral-400 mr-1">Skills:</span>
                {gig.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11px] text-neutral-600 font-medium"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}

            {reviewsPage && reviewsPage.totalPages > 1 && (
              <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-600">
                <span>
                  Page {reviewsPage.number + 1} of {reviewsPage.totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={reviewsPage.number === 0}
                    onClick={() => setReviewPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={reviewsPage.number + 1 >= reviewsPage.totalPages}
                    onClick={() => setReviewPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* Package Comparison Matrix */}
          {gig.packages.length > 1 && (
            <section className="mb-8 rounded-lg border border-neutral-200 bg-white p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-3">
                Package Comparison
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50/60">
                      <th className="p-2.5 font-medium text-neutral-500">Tier</th>
                      <th className="p-2.5 font-medium text-neutral-500">Package Title</th>
                      <th className="p-2.5 font-medium text-neutral-500">Turnaround</th>
                      <th className="p-2.5 font-medium text-neutral-500">Revisions</th>
                      <th className="p-2.5 font-medium text-neutral-500 text-right">Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {gig.packages.map((pkg) => (
                      <tr
                        key={pkg.tier}
                        onClick={() => setSelectedTier(pkg.tier)}
                        className={cn(
                          'cursor-pointer transition-colors',
                          selectedTier === pkg.tier
                            ? 'bg-neutral-50 font-medium text-neutral-900'
                            : 'hover:bg-neutral-50/40 text-neutral-700'
                        )}
                      >
                        <td className="p-2.5 font-semibold">
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px] uppercase border',
                              selectedTier === pkg.tier
                                ? 'bg-neutral-900 text-white border-neutral-900'
                                : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                            )}
                          >
                            {TIER_LABEL[pkg.tier]}
                          </span>
                        </td>
                        <td className="p-2.5">{pkg.title}</td>
                        <td className="p-2.5">{pkg.deliveryDays} Days</td>
                        <td className="p-2.5">
                          {pkg.revisions === 0 ? 'None' : `${pkg.revisions} Rounds`}
                        </td>
                        <td className="p-2.5 text-right font-semibold text-neutral-900 font-mono">
                          {formatCurrency(pkg.priceInr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Reviews Section */}
          <section className="rounded-lg border border-neutral-200 bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Buyer Reviews ({reviewsPage?.totalElements ?? reviews?.length ?? 0})
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <StarRating value={gig.avgRating} showValue count={gig.reviewCount} />
                </div>
              </div>
            </div>

            {!reviews || reviews.length === 0 ? (
              <p className="text-xs text-neutral-400 py-3">No client reviews submitted yet.</p>
            ) : (
              <div className="divide-y divide-neutral-100">
                {reviews.map((r) => (
                  <div key={r.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Avatar name={r.reviewerName} size="xs" />
                      <span className="text-xs font-medium text-neutral-900">{r.reviewerName}</span>
                      <StarRating value={r.rating} />
                      <span className="ml-auto text-[11px] text-neutral-400">
                        {formatDate(r.createdAt)}
                      </span>
                    </div>
                    {r.comment && (
                      <p className="text-xs text-neutral-700 pl-8 leading-relaxed">{r.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {reviewsPage && reviewsPage.totalPages > 1 && (
              <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-600">
                <span>
                  Page {reviewsPage.number + 1} of {reviewsPage.totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={reviewsPage.number === 0}
                    onClick={() => setReviewPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={reviewsPage.number + 1 >= reviewsPage.totalPages}
                    onClick={() => setReviewPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Purchase Panel */}
        <div className="lg:w-80 shrink-0">
          <div className="gig-purchase-panel sticky top-20 rounded-lg border border-neutral-200 bg-white overflow-hidden shadow-xs">
            {/* Package Tier Tabs */}
            {gig.packages.length > 1 && (
              <div className="flex border-b border-neutral-200 bg-neutral-50/60">
                {gig.packages.map((pkg) => (
                  <button
                    key={pkg.tier}
                    type="button"
                    onClick={() => setSelectedTier(pkg.tier)}
                    className={cn(
                      'flex-1 py-2.5 text-xs font-medium transition-colors cursor-pointer border-b-2 -mb-px',
                      selectedTier === pkg.tier
                        ? 'gig-tier-active border-b-2 text-emerald-800 bg-emerald-50 font-semibold'
                        : 'border-transparent text-neutral-500 hover:text-neutral-800'
                    )}
                  >
                    {TIER_LABEL[pkg.tier]}
                  </button>
                ))}
              </div>
            )}

            {selectedPkg && (
              <div className="p-5">
                <div className="flex items-baseline justify-between mb-1">
                  <span className="text-xs font-semibold text-neutral-900">{selectedPkg.title}</span>
                  <span className="text-lg font-bold text-neutral-900 font-mono">
                    {formatCurrency(selectedPkg.priceInr)}
                  </span>
                </div>

                {selectedPkg.description && (
                  <p className="text-xs text-neutral-600 mb-4 leading-relaxed mt-1">
                    {selectedPkg.description}
                  </p>
                )}

                <div className="flex flex-col gap-2 py-3 border-y border-neutral-100 my-4 text-xs text-neutral-600">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Clock size={13} className="text-neutral-400" />
                      Delivery Turnaround
                    </span>
                    <strong className="text-neutral-900 font-medium">
                      {selectedPkg.deliveryDays} Days
                    </strong>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <RefreshCw size={13} className="text-neutral-400" />
                      Revision Iterations
                    </span>
                    <strong className="text-neutral-900 font-medium">
                      {selectedPkg.revisions === 0 ? 'None' : `${selectedPkg.revisions} Rounds`}
                    </strong>
                  </div>
                </div>

                <div className="mb-4 flex items-center gap-1.5 text-[11px] text-neutral-500">
                  <ShieldCheck size={13} className="text-neutral-700 shrink-0" />
                  <span>Escrow protected with milestone release</span>
                </div>

                {isAuthenticated && user?.role === 'CLIENT' ? (
                  <Button
                    fullWidth
                    onClick={() => setOrderModalOpen(true)}
                    disabled={gig.status !== 'ACTIVE'}
                  >
                    Order Now — {formatCurrency(selectedPkg.priceInr)}
                  </Button>
                ) : !isAuthenticated ? (
                  <Link
                    to="/login"
                    state={{ from: `${location.pathname}${location.search}` }}
                    className="block"
                  >
                    <Button fullWidth>Sign in to Order</Button>
                  </Link>
                ) : (
                  <div className="rounded border border-neutral-200 bg-neutral-50 p-2.5 text-center text-xs text-neutral-500">
                    {isOwner ? 'You own this listing' : 'Only client accounts can order services'}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Place Order Modal */}
      <Modal open={orderModalOpen} onClose={() => setOrderModalOpen(false)} title="Confirm Order Placement" size="sm">
        <div className="flex flex-col gap-4">
          {selectedPkg && (
            <div className="rounded-md bg-neutral-50 border border-neutral-200 p-3 text-xs">
              <p className="font-semibold text-neutral-900">{gig.title}</p>
              <p className="text-neutral-500 mt-1">
                {TIER_LABEL[selectedPkg.tier]} Tier · {formatCurrency(selectedPkg.priceInr)} ·{' '}
                {selectedPkg.deliveryDays} days turnaround
              </p>
            </div>
          )}

          <Textarea
            label="Project Brief & Requirements (optional)"
            placeholder="Share instructions, brand references, target audience, or requirements…"
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            rows={4}
          />

          <div className="flex gap-2 justify-end pt-2">
            <Button variant="outline" size="sm" onClick={() => setOrderModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={createOrder.isPending}
              onClick={() => selectedPkg && createOrder.mutate(selectedPkg.id)}
            >
              <Check size={13} />
              Continue to Order
            </Button>
          </div>
        </div>
      </Modal>

      {/* Upload Gig Image Modal (for Seller) */}
      <Modal
        open={uploadImageModal}
        onClose={() => {
          setUploadImageModal(false);
          setImageFile(null);
          setImagePreview(null);
        }}
        title="Add Gallery Photo to Gig"
        size="sm"
      >
        <form onSubmit={handleUploadImage} className="flex flex-col gap-4">
          {gigImageError && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {gigImageError}
            </p>
          )}
          <FileUpload
            accept="image/*"
            value={imagePreview}
            onFileSelect={(file) => {
              setImageFile(file);
              setImagePreview(URL.createObjectURL(file));
            }}
            onClear={() => {
              setImageFile(null);
              setImagePreview(null);
            }}
            hint="PNG or JPG, 16:9 ratio recommended"
          />

          <div className="flex gap-2 justify-end pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setUploadImageModal(false);
                setImageFile(null);
                setImagePreview(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={uploadingImage} disabled={!imageFile}>
              Upload Photo
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
