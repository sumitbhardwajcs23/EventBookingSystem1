import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Edit3,
  PlusCircle,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getApiErrorMessage } from '../api/client';
import {
  deleteEventApi,
  fetchCategories,
  fetchEventCities,
  fetchEvents,
  updateEventApi,
} from '../api/events';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../context/ToastContext';
import { AddSeatsDialog } from '../features/admin/AddSeatsDialog';
import { EventFormModal } from '../features/admin/EventFormModal';
import type { EventItem } from '../types/api';
import {
  formatCurrency,
  formatEventDate,
  getCategoryMeta,
  getEventBannerUrl,
  getEventCityDisplay,
} from '../utils/format';

export function AdminEventsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [publishFilter, setPublishFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [page, setPage] = useState(1);

  const eventsQuery = useQuery({
    queryKey: ['events', 'admin', { page, search, categoryFilter, cityFilter }],
    queryFn: () =>
      fetchEvents({
        q: search.trim() || undefined,
        category: categoryFilter || undefined,
        city: cityFilter || undefined,
        page,
        limit: 50,
        sort: 'date',
        includePast: true,
        includeUnpublished: true,
      }),
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchCategories(false),
    staleTime: 60_000,
  });

  const citiesQuery = useQuery({
    queryKey: ['event-cities'],
    queryFn: fetchEventCities,
    staleTime: 60_000,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEventApi(id),
    onSuccess: () => {
      showToast('Event deleted from public listings.', 'success');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Failed to delete event.'), 'error');
      setDeleteTarget(null);
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: (event: EventItem) =>
      updateEventApi(event.id, { isPublished: !(event.isPublished ?? true) }),
    onSuccess: (updated) => {
      showToast(
        `${updated.name} ${updated.isPublished === false ? 'moved to draft' : 'published'}.`,
        'success',
      );
      void queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Unable to update publication status.'), 'error');
    },
  });

  const filteredEvents = useMemo(() => {
    const items = eventsQuery.data?.data ?? [];
    const term = search.trim().toLowerCase();
    return items.filter((ev) => {
      const published = ev.isPublished ?? true;
      if (publishFilter === 'published' && !published) return false;
      if (publishFilter === 'draft' && published) return false;
      if (categoryFilter && ev.category !== categoryFilter) return false;
      if (cityFilter && ev.city.toLowerCase() !== cityFilter.toLowerCase()) return false;
      if (
        term &&
        !ev.name.toLowerCase().includes(term) &&
        !ev.eventCode.toLowerCase().includes(term) &&
        !ev.venue.toLowerCase().includes(term) &&
        !ev.city.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [eventsQuery.data, search, categoryFilter, cityFilter, publishFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-primary-900 dark:text-white">
            Manage Events
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create events, control publish visibility, adjust seat inventory, and inspect capacity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700"
        >
          <CalendarPlus className="h-4 w-4" />
          Create event
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by name, code, or venue..."
            aria-label="Search events"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="">All categories</option>
          {(categoriesQuery.data ?? []).map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by city"
          value={cityFilter}
          onChange={(e) => {
            setCityFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="">All cities</option>
          {(citiesQuery.data ?? []).map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by publication status"
          value={publishFilter}
          onChange={(e) => setPublishFilter(e.target.value as 'all' | 'published' | 'draft')}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft / Unpublished</option>
        </select>
      </div>

      {eventsQuery.isLoading ? (
        <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="h-6 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-4 space-y-3">
            <div className="h-10 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-10 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      ) : eventsQuery.isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {getApiErrorMessage(eventsQuery.error, 'Unable to load events.')}
        </div>
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus className="h-6 w-6" />}
          title="No events match your filters"
          description="Create an event or adjust your search and filter criteria."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredEvents.map((event) => {
                  const catMeta = getCategoryMeta(event.category);
                  const cityDisplay = getEventCityDisplay(event);
                  const isPublished = event.isPublished ?? true;
                  const banner = getEventBannerUrl(event);
                  return (
                    <tr key={event.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                        {event.eventCode}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={banner}
                            alt={event.name}
                            className="hidden h-10 w-14 shrink-0 rounded-lg object-cover sm:block"
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-medium text-primary-900 dark:text-white">
                                {event.name}
                              </p>
                              {event.isFeatured && (
                                <span
                                  title="Featured event"
                                  className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                >
                                  <Star className="h-2.5 w-2.5 fill-current" />
                                  Featured
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {event.venue}
                              {cityDisplay ? ` • ${cityDisplay}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${catMeta.badgeClass}`}
                        >
                          {catMeta.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {formatEventDate(event.eventDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-primary-900 dark:text-white">
                        {formatCurrency(event.ticketPrice)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                        {event.seatsAvailable} / {event.totalSeats}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isPublished
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {isPublished ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={togglePublishMutation.isPending}
                            onClick={() => togglePublishMutation.mutate(event)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            {isPublished ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSeatsEvent(event)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            Add seats
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(event);
                              setFormOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(event)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {eventsQuery.data && eventsQuery.data.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page {eventsQuery.data.page} of {eventsQuery.data.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  aria-label="Previous events page"
                  className="rounded-lg border border-slate-300 p-1.5 disabled:opacity-40 dark:border-slate-700"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= eventsQuery.data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Next events page"
                  className="rounded-lg border border-slate-300 p-1.5 disabled:opacity-40 dark:border-slate-700"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <EventFormModal
        open={formOpen}
        event={editingEvent}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
      />

      <AddSeatsDialog event={seatsEvent} onClose={() => setSeatsEvent(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this event?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" (${deleteTarget.eventCode}) will be removed from public listings while preserving existing booking history.`
            : ''
        }
        confirmLabel="Delete event"
        cancelLabel="Cancel"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
