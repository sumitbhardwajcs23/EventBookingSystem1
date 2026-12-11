import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CalendarX2, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { fetchEvents } from '../api/events';
import { EmptyState } from '../components/EmptyState';
import { EventGridSkeleton } from '../components/Skeleton';
import { BookingModal } from '../features/events/BookingModal';
import { EventCard } from '../features/events/EventCard';
import { FilterPanel, type FilterState } from '../features/events/FilterPanel';
import { useDebounce } from '../hooks/useDebounce';
import type { EventCategory, EventItem, EventSortOption } from '../types/api';

const VALID_CATEGORIES = new Set(['concert', 'conference', 'sports', 'theatre']);
const VALID_SORTS = new Set(['date', '-date', 'price', '-price']);

function parseFilters(params: URLSearchParams): FilterState & { page: number } {
  const cat = params.get('category') ?? '';
  const sort = params.get('sort') ?? 'date';
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);

  return {
    q: params.get('q') ?? '',
    category: VALID_CATEGORIES.has(cat) ? (cat as EventCategory) : '',
    dateFrom: params.get('dateFrom') ?? '',
    dateTo: params.get('dateTo') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    sort: VALID_SORTS.has(sort) ? (sort as EventSortOption) : 'date',
    page,
  };
}

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const parsed = useMemo(() => parseFilters(searchParams), [searchParams]);

  const [searchInput, setSearchInput] = useState(parsed.q);
  const debouncedSearch = useDebounce(searchInput, 300);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  useEffect(() => {
    setSearchInput(parsed.q);
  }, [parsed.q]);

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
      dateFrom: parsed.dateFrom,
      dateTo: parsed.dateTo,
      minPrice: parsed.minPrice,
      maxPrice: parsed.maxPrice,
      sort: parsed.sort,
      ...patch,
    };

    const keys: Array<keyof FilterState> = [
      'q',
      'category',
      'dateFrom',
      'dateTo',
      'minPrice',
      'maxPrice',
    ];
    for (const key of keys) {
      if (merged[key]) {
        next.set(key, merged[key]);
      } else {
        next.delete(key);
      }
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
      category: parsed.category || undefined,
      dateFrom: parsed.dateFrom || undefined,
      dateTo: parsed.dateTo || undefined,
      minPrice: parsed.minPrice || undefined,
      maxPrice: parsed.maxPrice || undefined,
      sort: parsed.sort,
      page: parsed.page,
      limit: 12,
    }),
    [parsed],
  );

  const hasFilters = Boolean(
    parsed.q ||
      parsed.category ||
      parsed.dateFrom ||
      parsed.dateTo ||
      parsed.minPrice ||
      parsed.maxPrice,
  );

  const eventsQuery = useQuery({
    queryKey: ['events', queryParams],
    queryFn: () => fetchEvents(queryParams),
  });

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-primary-900 via-primary-800 to-indigo-900 px-6 py-8 text-white shadow-sm sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent-400">
              <Sparkles className="h-3.5 w-3.5" />
              Live Upcoming Events
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
              Discover &amp; book your next experience
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-indigo-100">
              Concerts, tech conferences, stadium sports, and theatre — real-time seat availability
              with instant confirmation.
            </p>
          </div>
        </div>
      </section>

      <FilterPanel
        searchText={searchInput}
        filters={parsed}
        onSearchTextChange={setSearchInput}
        onFilterChange={updateFilters}
        onClear={clearFilters}
        hasFilters={hasFilters}
      />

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
          description="Try broadening your search keywords, date range, or price limits."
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
              Showing{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {eventsQuery.data?.data.length ?? 0}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {eventsQuery.data?.total ?? 0}
              </span>{' '}
              upcoming events
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {eventsQuery.data?.data.map((event) => (
              <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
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

      <BookingModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </div>
  );
}
