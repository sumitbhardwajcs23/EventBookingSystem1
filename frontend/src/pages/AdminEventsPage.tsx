import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Edit3,
  IndianRupee,
  Layers,
  PlusCircle,
  Star,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { fetchAdminBookings, fetchAdminStats } from '../api/admin';
import { getApiErrorMessage } from '../api/client';
import {
  createCategoryApi,
  deleteEventApi,
  fetchCategories,
  fetchEvents,
  updateCategoryApi,
} from '../api/events';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../context/ToastContext';
import { AddSeatsDialog } from '../features/admin/AddSeatsDialog';
import { EventFormModal } from '../features/admin/EventFormModal';
import type { BookingStatus, CategoryItem, EventItem } from '../types/api';
import {
  formatCurrency,
  formatEventDate,
  getCategoryMeta,
  getEventCityDisplay,
} from '../utils/format';

type AdminTab = 'events' | 'bookings' | 'categories';

export function AdminEventsPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('events');
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  const [bookingsPage, setBookingsPage] = useState(1);
  const [bookingStatusFilter, setBookingStatusFilter] = useState<BookingStatus | ''>('');

  const [newSlug, setNewSlug] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [catError, setCatError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const statsQuery = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchAdminStats,
  });

  const eventsQuery = useQuery({
    queryKey: ['events', 'admin'],
    queryFn: () => fetchEvents({ includePast: true, page: 1, limit: 50, sort: 'date' }),
  });

  const adminBookingsQuery = useQuery({
    queryKey: ['admin-bookings', bookingsPage, bookingStatusFilter],
    queryFn: () =>
      fetchAdminBookings({
        status: bookingStatusFilter || undefined,
        page: bookingsPage,
        limit: 15,
      }),
    enabled: activeTab === 'bookings',
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'admin'],
    queryFn: () => fetchCategories(true),
    enabled: activeTab === 'categories',
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEventApi(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-stats'] }),
      ]);
      showToast('Event deleted.', 'success');
      setDeleteTarget(null);
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Failed to delete event.'), 'error');
      setDeleteTarget(null);
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: () =>
      createCategoryApi({
        slug: newSlug.trim().toLowerCase(),
        name: newCatName.trim(),
        sortOrder: (categoriesQuery.data?.length ?? 7) + 1,
      }),
    onSuccess: async (created) => {
      setNewSlug('');
      setNewCatName('');
      setCatError(null);
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
      showToast(`Category "${created.name}" created.`, 'success');
    },
    onError: (err) => {
      setCatError(getApiErrorMessage(err, 'Failed to create category.'));
    },
  });

  const toggleCategoryMutation = useMutation({
    mutationFn: (cat: CategoryItem) => updateCategoryApi(cat.slug, { isActive: !cat.isActive }),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
      showToast(
        `${updated.name} is now ${updated.isActive ? 'active' : 'hidden'}.`,
        'success',
      );
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Failed to update category.'), 'error');
    },
  });

  const handleCreateCategory = (e: FormEvent) => {
    e.preventDefault();
    setCatError(null);
    if (!newSlug.trim() || !newCatName.trim()) {
      setCatError('Both slug and category name are required.');
      return;
    }
    createCategoryMutation.mutate();
  };

  const tabButtonClass = (tab: AdminTab) =>
    `inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
      activeTab === tab
        ? 'bg-primary-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
    }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary-900 dark:text-white">Manage Events</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Monitor live ticket sales, manage events, review bookings, and configure categories.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700"
        >
          <CalendarPlus className="h-4 w-4" />
          Create event
        </button>
      </div>

      {/* Admin Stats Cards */}
      {statsQuery.data && (
        <section aria-label="Platform statistics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Upcoming / Total Events</span>
              <BarChart3 className="h-4 w-4 text-primary-600 dark:text-primary-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-primary-900 dark:text-white">
              {statsQuery.data.upcomingEvents}{' '}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                / {statsQuery.data.totalEvents}
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Confirmed Bookings</span>
              <Users className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-primary-900 dark:text-white">
              {statsQuery.data.confirmedBookings}{' '}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                / {statsQuery.data.totalBookings} total
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Tickets Sold</span>
              <Ticket className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-primary-900 dark:text-white">
              {statsQuery.data.totalTicketsSold.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Confirmed Revenue</span>
              <IndianRupee className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-primary-900 dark:text-white">
              {formatCurrency(statsQuery.data.totalRevenue)}
            </p>
          </div>
        </section>
      )}

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'events'}
          onClick={() => setActiveTab('events')}
          className={tabButtonClass('events')}
        >
          <CalendarPlus className="h-4 w-4" />
          Events
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'bookings'}
          onClick={() => setActiveTab('bookings')}
          className={tabButtonClass('bookings')}
        >
          <Ticket className="h-4 w-4" />
          All Bookings
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'categories'}
          onClick={() => setActiveTab('categories')}
          className={tabButtonClass('categories')}
        >
          <Layers className="h-4 w-4" />
          Categories
        </button>
      </div>

      {/* EVENTS TAB */}
      {activeTab === 'events' && (
        <>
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
          ) : eventsQuery.data && eventsQuery.data.data.length === 0 ? (
            <EmptyState
              icon={<CalendarPlus className="h-6 w-6" />}
              title="No events yet"
              description="Create your first event to start selling tickets."
            />
          ) : (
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
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {eventsQuery.data?.data.map((event) => {
                    const catMeta = getCategoryMeta(event.category);
                    const cityDisplay = getEventCityDisplay(event);
                    return (
                      <tr
                        key={event.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                          {event.eventCode}
                        </td>
                        <td className="px-4 py-3">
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
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${catMeta.badgeClass}`}
                          >
                            {catMeta.label}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                          {formatEventDate(event.eventDate)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-primary-900 dark:text-white">
                          {formatCurrency(event.ticketPrice)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                          {event.seatsAvailable} / {event.totalSeats}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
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
          )}
        </>
      )}

      {/* ALL BOOKINGS TAB */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="admin-booking-status"
                className="text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Status:
              </label>
              <select
                id="admin-booking-status"
                value={bookingStatusFilter}
                onChange={(e) => {
                  setBookingStatusFilter(e.target.value as BookingStatus | '');
                  setBookingsPage(1);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="">All bookings</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {adminBookingsQuery.isLoading ? (
            <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="h-6 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-4 h-24 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ) : adminBookingsQuery.isError ? (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {getApiErrorMessage(adminBookingsQuery.error, 'Unable to load bookings.')}
            </div>
          ) : adminBookingsQuery.data && adminBookingsQuery.data.data.length === 0 ? (
            <EmptyState
              icon={<Ticket className="h-6 w-6" />}
              title="No bookings found"
              description="Customer bookings will appear here once tickets are reserved."
            />
          ) : (
            <>
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Booking ID</th>
                      <th className="px-4 py-3">Attendee</th>
                      <th className="px-4 py-3">Event</th>
                      <th className="px-4 py-3">Tickets</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Booked</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {adminBookingsQuery.data?.data.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                          {b.id.slice(0, 8)}...
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-primary-900 dark:text-white">
                            {b.user.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {b.user.email}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-primary-900 dark:text-white">
                            {b.event.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {b.event.eventCode} • {b.event.venue}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-primary-900 dark:text-white">
                          {b.tickets}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-primary-900 dark:text-white">
                          {formatCurrency(b.totalPrice)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                              b.status === 'confirmed'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {formatEventDate(b.bookedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {adminBookingsQuery.data && adminBookingsQuery.data.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Page {adminBookingsQuery.data.page} of {adminBookingsQuery.data.totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={bookingsPage <= 1}
                      onClick={() => setBookingsPage((p) => p - 1)}
                      aria-label="Previous bookings page"
                      className="rounded-lg border border-slate-300 p-1.5 text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={bookingsPage >= adminBookingsQuery.data.totalPages}
                      onClick={() => setBookingsPage((p) => p + 1)}
                      aria-label="Next bookings page"
                      className="rounded-lg border border-slate-300 p-1.5 text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* CATEGORIES TAB */}
      {activeTab === 'categories' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-primary-900 dark:text-white">Add Category</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Create a new event category available across search and event creation.
            </p>

            {catError && (
              <div
                role="alert"
                className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
              >
                {catError}
              </div>
            )}

            <form onSubmit={handleCreateCategory} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="cat-slug"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Slug (lowercase)
                </label>
                <input
                  id="cat-slug"
                  type="text"
                  placeholder="e.g. workshops"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="cat-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Display name
                </label>
                <input
                  id="cat-name"
                  type="text"
                  placeholder="e.g. Workshops"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={createCategoryMutation.isPending}
                className="w-full rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
              >
                {createCategoryMutation.isPending ? 'Adding...' : 'Add category'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Visibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {(categoriesQuery.data ?? []).map((cat) => (
                  <tr key={cat.slug} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                      {cat.slug}
                    </td>
                    <td className="px-4 py-3 font-medium text-primary-900 dark:text-white">
                      {cat.name}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          cat.isActive
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {cat.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={toggleCategoryMutation.isPending}
                        onClick={() => toggleCategoryMutation.mutate(cat)}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {cat.isActive ? 'Hide' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
