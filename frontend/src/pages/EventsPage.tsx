import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Filter,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { fetchCategories, fetchEventCities, fetchEvents } from '../api/events';
import { CategoryList } from '../components/CategoryList';
import { EmptyState } from '../components/EmptyState';
import { EventGridSkeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import { BookingModal } from '../features/events/BookingModal';
import { EventCard } from '../features/events/EventCard';
import { FilterPanel, type FilterState } from '../features/events/FilterPanel';
import { useDebounce } from '../hooks/useDebounce';
import { useFocusTrap } from '../hooks/useFocusTrap';
import type { EventCategory, EventItem, EventSortOption } from '../types/api';

const VALID_SORTS = new Set(['date', '-date', 'price', '-price', 'trending']);

function parseFilters(params: URLSearchParams): FilterState & { page: number } {
  const sort = params.get('sort') ?? 'date';
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);

  return {
    q: params.get('q') ?? '',
    category: params.get('category') ?? '',
    city: params.get('city') ?? '',
    availableOnly: params.get('availableOnly') === 'true',
    dateFrom: params.get('dateFrom') ?? '',
    dateTo: params.get('dateTo') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    sort: VALID_SORTS.has(sort) ? (sort as EventSortOption) : 'date',
    page,
  };
}

export function EventsPage() {
  const { isAuthenticated } = useAuth();
  const { selectedCity, setSelectedCity } = useCity();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const parsed = useMemo(() => parseFilters(searchParams), [searchParams]);

  const isOffersAlias = parsed.category.toLowerCase() === 'offers';
  const effectiveCity = parsed.city || '';

  const [searchInput, setSearchInput] = useState(parsed.q);
  const debouncedSearch = useDebounce(searchInput, 300);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<FilterState>(parsed);
  const filterSheetRef = useRef<HTMLDivElement>(null);

  useFocusTrap(filterSheetRef, mobileFilterOpen, () => setMobileFilterOpen(false));

  const openMobileFilterSheet = () => {
    setDraftFilters(parsed);
    setMobileFilterOpen(true);
  };

  useEffect(() => {
    setSearchInput(parsed.q);
  }, [parsed.q]);

  useEffect(() => {
    if (parsed.city && parsed.city !== selectedCity) {
      setSelectedCity(parsed.city);
    }
  }, [parsed.city, selectedCity, setSelectedCity]);

  useEffect(() => {
    if (debouncedSearch !== searchInput) return;
    if (debouncedSearch === parsed.q) return;
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch.trim()) {
      next.set('q', debouncedSearch.trim());
    } else {
      next.delete('q');
    }
    next.delete('page');
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, searchInput, parsed.q, searchParams, setSearchParams]);

  const updateFilters = (patch: Partial<FilterState>) => {
    const next = new URLSearchParams(searchParams);
    const merged: FilterState = {
      q: parsed.q,
      category: parsed.category,
      city: parsed.city,
      availableOnly: parsed.availableOnly,
      dateFrom: parsed.dateFrom,
      dateTo: parsed.dateTo,
      minPrice: parsed.minPrice,
      maxPrice: parsed.maxPrice,
      sort: parsed.sort,
      ...patch,
    };

    const stringKeys = ['q', 'category', 'city', 'dateFrom', 'dateTo', 'minPrice', 'maxPrice'] as const;
    for (const key of stringKeys) {
      if (merged[key]) {
        next.set(key, merged[key]);
      } else {
        next.delete(key);
      }
    }
    if (patch.city !== undefined) {
      setSelectedCity(patch.city);
    }
    if (merged.availableOnly) {
      next.set('availableOnly', 'true');
    } else {
      next.delete('availableOnly');
    }
    if (merged.sort && merged.sort !== 'date') {
      next.set('sort', merged.sort);
    } else {
      next.delete('sort');
    }
    next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSelectedCity('');
    setSearchParams({});
  };

  const setPage = (page: number) => {
    const next = new URLSearchParams(searchParams);
    if (page > 1) {
      next.set('page', String(page));
    } else {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const queryParams = useMemo(
    () => ({
      q: parsed.q || undefined,
      category: !isOffersAlias && parsed.category ? parsed.category : undefined,
      featured: isOffersAlias ? true : undefined,
      city: effectiveCity || undefined,
      availableOnly: parsed.availableOnly || undefined,
      dateFrom: parsed.dateFrom || undefined,
      dateTo: parsed.dateTo || undefined,
      minPrice: parsed.minPrice || undefined,
      maxPrice: parsed.maxPrice || undefined,
      sort: parsed.sort,
      page: parsed.page,
      limit: 12,
    }),
    [parsed, isOffersAlias, effectiveCity],
  );

  const hasFilters = Boolean(
    parsed.q ||
      parsed.category ||
      parsed.city ||
      parsed.availableOnly ||
      parsed.dateFrom ||
      parsed.dateTo ||
      parsed.minPrice ||
      parsed.maxPrice,
  );

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchCategories(false),
  });

  const citiesQuery = useQuery({
    queryKey: ['events', 'cities'],
    queryFn: fetchEventCities,
  });

  const eventsQuery = useQuery({
    queryKey: ['events', queryParams],
    queryFn: () => fetchEvents(queryParams),
  });

  const handleBookClick = (event: EventItem) => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/events/${event.id}`)}&tickets=1`, {
        state: { redirectTo: `/events/${event.id}`, pendingTickets: 1, eventName: event.name },
      });
      return;
    }
    setSelectedEvent(event);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-3xl">
            Explore Events
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {effectiveCity
              ? `Discover concerts, sports, theatre and more in ${effectiveCity}.`
              : 'Discover concerts, sports matches, theatre, comedy, conferences, and workshops.'}
          </p>
        </div>

        <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white p-1 shadow-sm sm:flex dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={layoutMode === 'grid'}
            onClick={() => setLayoutMode('grid')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              layoutMode === 'grid'
                ? 'bg-primary-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Grid
          </button>
          <button
            type="button"
            aria-label="List view"
            aria-pressed={layoutMode === 'list'}
            onClick={() => setLayoutMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              layoutMode === 'list'
                ? 'bg-primary-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            List
          </button>
        </div>
      </div>

      {/* Mobile inline search bar (Desktop search bar stays inside FilterPanel below) */}
      <div className="relative lg:hidden">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <label htmlFor="mobile-explore-search" className="sr-only">
          Search events by name or venue
        </label>
        <input
          id="mobile-explore-search"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search events, venues or artists"
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-primary-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      <CategoryList
        categories={categoriesQuery.data}
        activeCategory={parsed.category}
        showAllChip
        onSelectCategory={(slug) => updateFilters({ category: slug as EventCategory | '' })}
      />

      {/* Mobile Filter & Sort Controls */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <button
          type="button"
          onClick={openMobileFilterSheet}
          aria-label="Filter"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <Filter className="h-3.5 w-3.5 text-primary-600" />
          <span>Filter</span>
          {hasFilters && (
            <span className="inline-flex h-2 w-2 rounded-full bg-primary-600" aria-hidden="true" />
          )}
        </button>

        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-xs dark:border-slate-700 dark:bg-slate-900">
          <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
          <label htmlFor="mobile-sort-select" className="sr-only">
            Sort events
          </label>
          <select
            id="mobile-sort-select"
            aria-label="Sort events"
            value={parsed.sort}
            onChange={(e) => updateFilters({ sort: e.target.value as EventSortOption })}
            className="bg-transparent font-semibold text-slate-700 focus:outline-none dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="date">Sort: Soonest</option>
            <option value="-date">Sort: Latest</option>
            <option value="price">Price: Low to High</option>
            <option value="-price">Price: High to Low</option>
            <option value="trending">Sort: Popular</option>
          </select>
        </div>
      </div>

      {isOffersAlias && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-primary-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100"
        >
          <span>Showing featured StagePass events eligible for promotional offers.</span>
          <Link
            to="/offers"
            className="font-semibold text-primary-600 underline hover:text-primary-700 dark:text-primary-400"
          >
            View Active Offers →
          </Link>
        </div>
      )}

      <div className="hidden lg:block">
        <FilterPanel
          searchText={searchInput}
          filters={parsed}
          categories={categoriesQuery.data}
          cities={citiesQuery.data}
          onSearchTextChange={setSearchInput}
          onFilterChange={updateFilters}
          onClear={clearFilters}
          hasFilters={hasFilters}
        />
      </div>

      {eventsQuery.isLoading ? (
        <EventGridSkeleton />
      ) : eventsQuery.isError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-12 text-center dark:border-rose-900 dark:bg-rose-950/40"
        >
          <AlertCircle className="h-10 w-10 text-rose-600 dark:text-rose-400" />
          <h2 className="mt-3 text-base font-semibold text-rose-900 dark:text-rose-100">
            Unable to load events
          </h2>
          <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">
            {getApiErrorMessage(eventsQuery.error)}
          </p>
          <button
            type="button"
            onClick={() => void eventsQuery.refetch()}
            className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
          >
            Try again
          </button>
        </div>
      ) : eventsQuery.data && eventsQuery.data.data.length === 0 ? (
        <EmptyState
          icon={<CalendarX2 className="h-6 w-6" />}
          title="No events match your filters"
          description="Try broadening your search keywords, city, date range, or price limits."
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
              >
                Reset filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
            <p>
              <span className="font-semibold text-primary-900 dark:text-white">
                {eventsQuery.data?.total ?? 0}
              </span>{' '}
              events found (showing {eventsQuery.data?.data.length ?? 0})
            </p>
          </div>

          <div
            className={
              layoutMode === 'list'
                ? 'grid grid-cols-1 gap-4'
                : 'grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-5 lg:grid-cols-3'
            }
          >
            {eventsQuery.data?.data.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                density="dense"
                layout={layoutMode}
                showTrendingBadge={parsed.sort === 'trending'}
                onBook={handleBookClick}
              />
            ))}
          </div>

          {eventsQuery.data && eventsQuery.data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
              <button
                type="button"
                disabled={parsed.page <= 1}
                onClick={() => setPage(parsed.page - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Page {eventsQuery.data.page} of {eventsQuery.data.totalPages}
              </span>
              <button
                type="button"
                disabled={parsed.page >= eventsQuery.data.totalPages}
                onClick={() => setPage(parsed.page + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}

      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs lg:hidden"
          role="presentation"
        >
          <div
            ref={filterSheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Filter Events"
            className="pb-safe max-h-[88dvh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-lg font-bold text-primary-900 dark:text-white">Filter Events</h2>
              <button
                type="button"
                aria-label="Close filter sheet"
                onClick={() => setMobileFilterOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="sheet-filter-city"
                  className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Select city
                </label>
                <select
                  id="sheet-filter-city"
                  aria-label="Select city"
                  value={draftFilters.city}
                  onChange={(e) => setDraftFilters((prev) => ({ ...prev, city: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">All cities</option>
                  {(citiesQuery.data ?? []).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sheet-filter-category"
                  className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Select category
                </label>
                <select
                  id="sheet-filter-category"
                  aria-label="Select category"
                  value={draftFilters.category}
                  onChange={(e) =>
                    setDraftFilters((prev) => ({
                      ...prev,
                      category: e.target.value as EventCategory | '',
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">All categories</option>
                  {(categoriesQuery.data ?? []).map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="sheet-date-from"
                    className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    From date
                  </label>
                  <input
                    id="sheet-date-from"
                    type="date"
                    value={draftFilters.dateFrom}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({ ...prev, dateFrom: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sheet-date-to"
                    className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    To date
                  </label>
                  <input
                    id="sheet-date-to"
                    type="date"
                    value={draftFilters.dateTo}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({ ...prev, dateTo: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="sheet-min-price"
                    className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Min price (₹)
                  </label>
                  <input
                    id="sheet-min-price"
                    type="number"
                    min={0}
                    placeholder="0"
                    value={draftFilters.minPrice}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({ ...prev, minPrice: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sheet-max-price"
                    className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Max price (₹)
                  </label>
                  <input
                    id="sheet-max-price"
                    type="number"
                    min={0}
                    placeholder="Any"
                    value={draftFilters.maxPrice}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={draftFilters.availableOnly}
                  onChange={(e) =>
                    setDraftFilters((prev) => ({ ...prev, availableOnly: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-primary-600"
                />
                <span>Available tickets only</span>
              </label>
            </div>

            <div className="mt-6 flex gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  clearFilters();
                  setMobileFilterOpen(false);
                }}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={() => {
                  updateFilters(draftFilters);
                  setMobileFilterOpen(false);
                }}
                className="min-h-[44px] flex-1 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-700"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      <BookingModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </div>
  );
}
