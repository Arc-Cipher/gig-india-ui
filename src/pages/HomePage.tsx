import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { categoryApi, gigApi } from '@/services';
import { Button } from '@/components/ui/Button';
import { AssetImage, StarRating, Skeleton } from '@/components/ui/Misc';
import { createFallbackImage, formatCurrency } from '@/lib/utils';
import {
  Search,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Clock,
  MessageSquare,
  Sparkles,
  Layers,
  Briefcase,
} from 'lucide-react';
import type { GigSummaryResponse } from '@/types/api';

function GigPreviewCard({ gig }: { gig: GigSummaryResponse }) {
  const imageSrc = gig.thumbnailUrl || createFallbackImage(gig.title);

  return (
    <Link to={`/gigs/${gig.id}`} className="marketplace-card group">
      <div className="marketplace-card__media">
        <AssetImage
          src={imageSrc}
          alt={gig.title}
          fallbackLabel={gig.title}
          loading="lazy"
          className="marketplace-card__image"
        />
      </div>

      <div className="marketplace-card__content">
        <div className="marketplace-card__meta">
          <span className="marketplace-card__seller">{gig.sellerName}</span>
          <span>{gig.categoryName}</span>
        </div>

        <h3 className="marketplace-card__title">{gig.title}</h3>

        <div className="flex items-center justify-between gap-3 pt-1">
          <StarRating value={gig.avgRating} showValue count={gig.reviewCount} />
          <div className="text-right">
            <div className="text-[10px] text-neutral-400">Starting at</div>
            <div className="text-sm font-bold text-neutral-900">{formatCurrency(gig.startingPriceInr)}</div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [gigPage, setGigPage] = useState(0);

  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryApi.getAll,
    staleTime: 60_000,
  });

  const { data: gigsData, isLoading: gigsLoading } = useQuery({
    queryKey: ['home-gigs', gigPage],
    queryFn: () => gigApi.search({}, gigPage, 8),
    staleTime: 30_000,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/search?query=${encodeURIComponent(query.trim())}`);
    } else {
      navigate('/search');
    }
  };

  const gigs = gigsData?.content ?? [];

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="home-hero border-b border-neutral-200/80 py-16 sm:py-20">
        <div className={`page-container home-hero__layout${gigsLoading || gigs.length > 0 ? ' has-featured' : ''}`}>
          <div className="home-hero__copy max-w-2xl">
            <div className="pill-badge mb-5 bg-neutral-100 text-neutral-700 border-neutral-200">
              <Sparkles size={12} className="text-emerald-700" />
              <span>India&apos;s Freelance Marketplace</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 leading-tight">
              Hire vetted freelance professionals for your milestones.
            </h1>

            <p className="mt-3 text-sm text-neutral-600 leading-relaxed max-w-xl">
              Connect directly with verified software engineers, designers, and domain specialists.
              Milestone tracking with built-in escrow payment security.
            </p>

            {/* Direct Search Input */}
            <form onSubmit={handleSearch} className="mt-6 flex flex-col sm:flex-row gap-2 max-w-lg">
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search marketplace services by keyword…"
                  className="h-10 w-full rounded-md border border-neutral-300 bg-white pl-10 pr-3 text-xs placeholder-neutral-400 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 outline-none transition-colors"
                />
              </div>
              <Button type="submit" size="md" className="h-10 px-5">
                Search
              </Button>
            </form>

            {/* Dynamic Category Chips from Database */}
            {categories && categories.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[11px] text-neutral-400 mr-1">Categories:</span>
                {categories.slice(0, 5).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate(`/search?categoryId=${c.id}`)}
                    className="category-chip rounded border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11px] text-neutral-600 hover:text-neutral-900 hover:border-neutral-300 transition-colors"
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {gigsLoading ? (
            <div className="home-featured home-featured--loading" aria-hidden="true">
              <Skeleton className="home-featured__image" />
              <div className="home-featured__loading-copy">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ) : gigs[0] ? (
            <Link to={`/gigs/${gigs[0].id}`} className="home-featured">
              <AssetImage
                src={gigs[0].thumbnailUrl || createFallbackImage(gigs[0].title)}
                alt={gigs[0].title}
                fallbackLabel={gigs[0].title}
                className="home-featured__image"
              />
              <span className="home-featured__corner" aria-hidden="true">
                <ArrowUpRight size={19} />
              </span>
              <div className="home-featured__caption">
                <div className="home-featured__meta">
                  <span>{gigs[0].categoryName}</span>
                  <span>From {formatCurrency(gigs[0].startingPriceInr)}</span>
                </div>
                <h2>{gigs[0].title}</h2>
                <div className="home-featured__seller">
                  <span>{gigs[0].sellerName}</span>
                  <StarRating value={gigs[0].avgRating} showValue count={gigs[0].reviewCount} />
                </div>
              </div>
            </Link>
          ) : null}
        </div>
      </section>

      {/* Categories Grid */}
      <section className="home-categories py-12 border-b border-neutral-200/80 bg-neutral-50/50">
        <div className="page-container">
          <div className="section-header">
            <div>
              <p className="section-header__eyebrow">Find your discipline</p>
              <h2 className="section-header__title">Explore categories</h2>
              <p className="section-header__subtitle">Browse live services across technical and creative fields</p>
            </div>
            <Link
              to="/search"
              className="text-xs font-medium text-neutral-700 hover:text-neutral-900 flex items-center gap-1 transition-colors"
            >
              Browse all <ArrowRight size={12} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {categoriesLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="surface-card p-4">
                  <Skeleton className="h-5 w-5 rounded mb-2" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              ))
            ) : categories && categories.length > 0 ? (
              categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/search?categoryId=${cat.id}`}
                  className="category-tile"
                >
                  <div className="category-icon p-1.5 rounded mb-2">
                    <Briefcase size={16} />
                  </div>
                  <span className="text-xs font-semibold text-neutral-900 line-clamp-1">
                    {cat.name}
                  </span>
                </Link>
              ))
            ) : (
              <div className="col-span-full py-8 text-center text-xs text-neutral-400">
                No categories available
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Featured Services from Database */}
      <section className="home-services py-12 border-b border-neutral-200/80 bg-white">
        <div className="page-container">
          <div className="section-header">
            <div>
              <p className="section-header__eyebrow">Open for projects</p>
              <h2 className="section-header__title">Services from independent talent</h2>
              <p className="section-header__subtitle">Current listings from sellers on GigIndia</p>
            </div>
            <Link
              to="/search"
              className="text-xs font-medium text-neutral-700 hover:text-neutral-900 flex items-center gap-1 transition-colors"
            >
              View catalog <ArrowRight size={12} />
            </Link>
          </div>

          {gigsLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="surface-card p-3">
                  <Skeleton className="aspect-video w-full rounded mb-3" />
                  <Skeleton className="h-3 w-1/2 mb-1.5" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
            </div>
          ) : gigs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50 p-10 text-center">
              <p className="text-xs font-medium text-neutral-700">No services currently published</p>
              <p className="text-xs text-neutral-400 mt-1">Publish a service listing to see it here.</p>
              <Link to="/sell" className="mt-3 inline-block">
                <Button size="sm">Create a service</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="marketplace-grid">
                {gigs.map((gig) => (
                  <GigPreviewCard key={gig.id} gig={gig} />
                ))}
              </div>
              {(gigsData?.totalPages ?? 0) > 1 && (
                <nav className="home-pagination" aria-label="Marketplace pages">
                  <span>Page {gigPage + 1} of {gigsData?.totalPages}</span>
                  <div className="home-pagination__pages">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={gigPage === 0}
                      onClick={() => setGigPage((page) => Math.max(0, page - 1))}
                      aria-label="Previous services page"
                    >
                      Previous
                    </Button>
                    {Array.from({ length: gigsData?.totalPages ?? 0 }, (_, index) => index).map((page) => (
                      <button
                        key={page}
                        type="button"
                        className={`home-pagination__number${page === gigPage ? ' is-current' : ''}`}
                        aria-current={page === gigPage ? 'page' : undefined}
                        onClick={() => setGigPage(page)}
                      >
                        {page + 1}
                      </button>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={gigPage + 1 >= (gigsData?.totalPages ?? 1)}
                      onClick={() => setGigPage((page) => Math.min((gigsData?.totalPages ?? 1) - 1, page + 1))}
                      aria-label="Next services page"
                    >
                      Next
                    </Button>
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </section>

      {/* Platform Architecture Transparency */}
      <section className="home-workflow py-12 bg-neutral-50/60">
        <div className="page-container">
          <div className="section-header">
            <div>
              <p className="section-header__eyebrow">How work moves</p>
              <h2 className="section-header__title">Clear milestones, both sides in sync</h2>
              <p className="section-header__subtitle">Each project moves from payment to delivery with room for review</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="surface-card p-5">
              <div className="mb-2.5 text-neutral-900">
                <ShieldCheck size={18} />
              </div>
              <h3 className="text-xs font-semibold text-neutral-900 uppercase tracking-wide">
                Escrow Guarantee
              </h3>
              <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                Client funds are held in escrow via Razorpay until the completed deliverable is inspected and formally accepted.
              </p>
            </div>

            <div className="surface-card p-5">
              <div className="mb-2.5 text-neutral-900">
                <MessageSquare size={18} />
              </div>
              <h3 className="text-xs font-semibold text-neutral-900 uppercase tracking-wide">
                STOMP Workspace Chat
              </h3>
              <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                Direct WebSocket connection per order topic with requirement snapshots and revision message logging.
              </p>
            </div>

            <div className="surface-card p-5">
              <div className="mb-2.5 text-neutral-900">
                <Clock size={18} />
              </div>
              <h3 className="text-xs font-semibold text-neutral-900 uppercase tracking-wide">
                Turnaround Milestones
              </h3>
              <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                Explicit delivery deadlines with built-in revision tracking and legal state transitions.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
