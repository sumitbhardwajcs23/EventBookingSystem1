import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Eye, Search, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchAdminBookings } from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { fetchEvents } from '../../api/events';
import { EmptyState } from '../../components/EmptyState';
import { BookingDetailsModal } from '../../features/admin/BookingDetailsModal';
import type { AdminBookingItem, BookingStatus } from '../../types/api';
import { formatCurrency, formatEventDate } from '../../utils/format';

export function AdminBookingsPage() {
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<BookingStatus | ''>('');
  const [eventIdFilter, setEventIdFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [selectedBooking, setSelectedBooking] = useState<AdminBookingItem | null>(null);

  useEffect(() => {
    const paramQ = searchParams.get('q') ?? '';
    if (paramQ) {
      setQ(paramQ);
      setPage(1);
    }
  }, [searchParams]);

  const eventsQuery = useQuery({
    queryKey: ['admin-bookings-events-filter'],
    queryFn: () => fetchEvents({ page: 1, limit: 50, includePast: true, includeUnpublished: true }),
    staleTime: 60_000,
  });

  const bookingsQuery = useQuery({
    queryKey: ['admin-bookings-list', { q, statusFilter, eventIdFilter, dateFrom, dateTo, page }],
    queryFn: () =>
      fetchAdminBookings({
        q: q.trim() || undefined,
        status: statusFilter || undefined,
        eventId: eventIdFilter || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page,
        limit: 15,
      }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-primary-900 dark:text-white">
          Bookings Management
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Search, inspect, and audit customer ticket reservations across all events.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search bookings by ID, customer, or event..."
            aria-label="Search bookings"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <select
          aria-label="Filter bookings by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as BookingStatus | '');
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="">All statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          aria-label="Filter bookings by event"
          value={eventIdFilter}
          onChange={(e) => {
            setEventIdFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="">All events</option>
          {(eventsQuery.data?.data ?? []).map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
      </div>

      {bookingsQuery.isLoading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      ) : bookingsQuery.isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {getApiErrorMessage(bookingsQuery.error, 'Unable to load bookings.')}
        </div>
      ) : !bookingsQuery.data || bookingsQuery.data.data.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="No bookings found"
          description="Try clearing or adjusting your search query or filters."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Tickets</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Booking Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {bookingsQuery.data.data.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                      #{b.id.slice(0, 8)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-primary-900 dark:text-white">
                        {b.event.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {b.event.eventCode} • {b.event.city}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-primary-900 dark:text-white">{b.user.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{b.user.email}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium">{b.tickets}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-primary-900 dark:text-white">
                      {formatCurrency(b.totalPrice)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          b.status === 'confirmed'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {formatEventDate(b.bookedAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(b)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {bookingsQuery.data.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page {bookingsQuery.data.page} of {bookingsQuery.data.totalPages} (
                {bookingsQuery.data.total} total)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  aria-label="Previous bookings page"
                  className="rounded-lg border border-slate-300 p-1.5 disabled:opacity-40 dark:border-slate-700"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= bookingsQuery.data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Next bookings page"
                  className="rounded-lg border border-slate-300 p-1.5 disabled:opacity-40 dark:border-slate-700"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <BookingDetailsModal booking={selectedBooking} onClose={() => setSelectedBooking(null)} />
    </div>
  );
}
