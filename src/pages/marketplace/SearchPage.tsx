import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { categoryApi, gigApi } from '@/services';
import { Button } from '@/components/ui/Button';
import { AssetImage, StarRating, Skeleton } from '@/components/ui/Misc';
import { createFallbackImage, formatCurrency, cn } from '@/lib/utils';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { GigSummaryResponse } from '@/types/api';

function GigCard({ gig }: { gig: GigSummaryResponse }) {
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

        <div className="flex items-center gap-1 pt-1">
          <StarRating value={gig.avgRating} showValue count={gig.reviewCount} />
        </div>

        <div className="marketplace-card__price-row">
          <span className="marketplace-card__price-label">Starting at</span>
          <span className="marketplace-card__price">{formatCurrency(gig.startingPriceInr)}</span>
        </div>
      </div>
    </Link>
  );
}

function GigCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm">
      <Skeleton className="aspect-[5/3.4] w-full" />
      <div className="flex flex-col gap-2 p-3.5">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-28 mt-3" />
      </div>
    </div>
  );
}

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const query = searchParams.get('query') ?? '';
  const categoryId = searchParams.get('categoryId') ? Number(searchParams.get('categoryId')) : undefined;
  const maxDeliveryDays = searchParams.get('maxDeliveryDays')
    ? Number(searchParams.get('maxDeliveryDays'))
    : undefined;
  const maxPriceInr = searchParams.get('maxPriceInr') ? Number(searchParams.get('maxPriceInr')) : undefined;
  const minRating = searchParams.get('minRating') ? Number(searchParams.get('minRating')) : undefined;

  const [localQuery, setLocalQuery] = useState(query);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryApi.getAll,
    staleTime: 60_000,
  });

  const { data: results, isLoading, isError, refetch } = useQuery({
    queryKey: ['gig-search', query, categoryId, maxDeliveryDays, maxPriceInr, minRating],
    queryFn: () => gigApi.search({ query, categoryId, maxDeliveryDays, maxPriceInr, minRating }),
    staleTime: 30_000,
  });

  useEffect(() => {
    setLocalQuery(query);
  }, [query]);

  const applySearch = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams(searchParams);
    if (localQuery.trim()) p.set('query', localQuery.trim());
    else p.delete('query');
    setSearchParams(p);
  };

  const setFilter = (key: string, val: string | undefined) => {
    const p = new URLSearchParams(searchParams);
    if (val) p.set(key, val);
    else p.delete(key);
    setSearchParams(p);
  };

  const clearFilters = () => {
    setSearchParams(query ? { query } : {});
  };

  const hasFilters = Boolean(categoryId || maxDeliveryDays || maxPriceInr || minRating);

  return (
    <div className="page-container marketplace-shell search-page">
      {/* Search Header */}
      <div className="flex flex-col gap-4 mb-6">
        <form onSubmit={applySearch} className="search-page__form flex gap-2 max-w-2xl">
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
            />
            <input
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Search services by keyword, tech, or deliverable…"
              className="h-10 w-full rounded-md border border-neutral-300 bg-white pl-10 pr-4 text-xs placeholder-neutral-400 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 outline-none transition-colors"
            />
          </div>
          <Button type="submit" size="md" className="h-10 px-5">
            Search
          </Button>
          <Button
            type="button"
            variant={filtersOpen ? 'secondary' : 'outline'}
            size="md"
            onClick={() => setFiltersOpen((o) => !o)}
            className="h-10"
          >
            <SlidersHorizontal size={13} />
            Filters
            {hasFilters && (
              <span className="ml-1 flex h-4 w-4 items-center justify-center rounded-full bg-neutral-900 text-white text-[9px] font-bold">
                {[categoryId, maxDeliveryDays, maxPriceInr, minRating].filter(Boolean).length}
              </span>
            )}
          </Button>
        </form>

        {/* Category Horizontal Pill Strip */}
        <div className="search-page__categories flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          <button
            type="button"
            onClick={() => setFilter('categoryId', undefined)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer',
              !categoryId
                ? 'bg-neutral-900 text-white border-neutral-900 shadow-2xs'
                : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900'
            )}
          >
            All Services
          </button>
          {categories?.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter('categoryId', String(cat.id))}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer',
                categoryId === cat.id
                  ? 'bg-neutral-900 text-white border-neutral-900 shadow-2xs'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900'
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Expandable Advanced Filters Box */}
      {filtersOpen && (
        <div className="search-filter-panel mb-6 rounded-lg border border-neutral-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-neutral-100">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Filter Options
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-neutral-500 hover:text-neutral-900 transition-colors flex items-center gap-1"
              >
                <X size={12} />
                Reset all filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-neutral-700">Delivery Turnaround</label>
              <select
                className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs text-neutral-800 outline-none focus:border-neutral-900"
                value={maxDeliveryDays ?? ''}
                onChange={(e) => setFilter('maxDeliveryDays', e.target.value || undefined)}
              >
                <option value="">Any turnaround</option>
                <option value="1">Express (up to 24 hours)</option>
                <option value="3">Up to 3 days</option>
                <option value="7">Up to 7 days</option>
                <option value="14">Up to 14 days</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-neutral-700">Maximum Budget</label>
              <select
                className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs text-neutral-800 outline-none focus:border-neutral-900"
                value={maxPriceInr ?? ''}
                onChange={(e) => setFilter('maxPriceInr', e.target.value || undefined)}
              >
                <option value="">Any budget</option>
                <option value="1000">Under ₹1,000</option>
                <option value="3000">Under ₹3,000</option>
                <option value="5000">Under ₹5,000</option>
                <option value="10000">Under ₹10,000</option>
                <option value="25000">Under ₹25,000</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-neutral-700">Minimum Rating</label>
              <select
                className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs text-neutral-800 outline-none focus:border-neutral-900"
                value={minRating ?? ''}
                onChange={(e) => setFilter('minRating', e.target.value || undefined)}
              >
                <option value="">Any rating</option>
                <option value="4.5">4.5 & higher</option>
                <option value="4.0">4.0 & higher</option>
                <option value="3.5">3.5 & higher</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Results Header */}
      <div className="search-results-header flex items-center justify-between mb-4">
        <p className="text-xs text-neutral-600">
          {isLoading ? (
            <Skeleton className="h-4 w-32 inline-block" />
          ) : (
            <>
              Showing <strong className="text-neutral-900 font-semibold">{results?.totalElements ?? 0}</strong>{' '}
              available service{results?.totalElements !== 1 ? 's' : ''}
              {query && (
                <>
                  {' '}
                  matching &ldquo;<span className="text-neutral-900 font-medium">{query}</span>&rdquo;
                </>
              )}
            </>
          )}
        </p>
      </div>

      {/* Results Grid */}
      {isError ? (
        <div className="search-error" role="alert">
          <div>
            <h2>Search is temporarily unavailable</h2>
            <p>Check the connection and retry. Your search and filters are still saved in the URL.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Retry search</Button>
        </div>
      ) : isLoading ? (
        <div className="marketplace-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <GigCardSkeleton key={i} />
          ))}
        </div>
      ) : results?.content.length === 0 ? (
        <div className="rounded-lg border border-neutral-200 bg-white py-16 px-4 text-center shadow-sm">
          <p className="text-sm font-semibold text-neutral-900">No services match your criteria</p>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
            Try broadening your search keywords or clearing delivery and price filters.
          </p>
          {hasFilters && (
            <div className="mt-4">
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear active filters
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="marketplace-grid">
          {results?.content.map((gig) => (
            <GigCard key={gig.id} gig={gig} />
          ))}
        </div>
      )}
    </div>
  );
}
