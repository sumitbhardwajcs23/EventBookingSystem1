import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ChevronLeft, ChevronRight, Ticket, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBookingApi, fetchMyBookings } from '../api/bookings';
import { getApiErrorMessage } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { BookingListSkeleton } from '../components/Skeleton';
import { useToast } from '../context/ToastContext';
import { BookingCard } from '../features/bookings/BookingCard';
import { useFocusTrap } from '../hooks/useFocusTrap';
import type { BookingItem, BookingStatus } from '../types/api';
import { formatCurrency, formatEventDate } from '../utils/format';

type BookingFilterTab = 'all' | 'confirmed' | 'cancelled' | 'upcoming' | 'past';

export function MyBookingsPage() {
  const [activeTab, setActiveTab] = useState<BookingFilterTab>('all');
  const [page, setPage] = useState(1);
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);
  const [selectedDetails, setSelectedDetails] = useState<BookingItem | null>(null);
  const detailsDialogRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  useFocusTrap(detailsDialogRef, Boolean(selectedDetails), () => setSelectedDetails(null));

  const apiStatus: BookingStatus | undefined =
    activeTab === 'confirmed' || activeTab === 'cancelled' ? activeTab : undefined;

  const bookingsQuery = useQuery({
    queryKey: ['bookings', 'me', { status: apiStatus, page }],
    queryFn: () => fetchMyBookings({ status: apiStatus, page, limit: 20 }),
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => cancelBookingApi(bookingId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['events'] }),
      ]);
      showToast('Booking cancelled and seats restored.', 'success');
      setBookingToCancel(null);
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Could not cancel booking.'), 'error');
      setBookingToCancel(null);
    },
  });

  const filteredBookings = useMemo(() => {
    const rows = bookingsQuery.data?.data ?? [];
    const now = Date.now();
    if (activeTab === 'upcoming') {
      return rows.filter((b) => new Date(b.event.eventDate).getTime() > now);
    }
    if (activeTab === 'past') {
      return rows.filter((b) => new Date(b.event.eventDate).getTime() <= now);
    }
    return rows;
  }, [bookingsQuery.data, activeTab]);

  const tabs: Array<{ label: string; value: BookingFilterTab }> = [
    { label: 'All', value: 'all' },
    { label: 'Confirmed', value: 'confirmed' },
    { label: 'Cancelled', value: 'cancelled' },
    { label: 'Upcoming', value: 'upcoming' },
    { label: 'Past', value: 'past' },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary-900 dark:text-white">
            My Tickets &amp; Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            View your ticket history, inspect booking receipts, and cancel confirmed bookings before
            start time.
          </p>
        </div>

        <div className="no-scrollbar flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {tabs.map((tab) => {
            const active = activeTab === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setActiveTab(tab.value);
                  setPage(1);
                }}
                className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition sm:px-3 sm:py-1.5 sm:text-sm ${
                  active
                    ? 'bg-primary-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {bookingsQuery.isLoading ? (
        <BookingListSkeleton />
      ) : bookingsQuery.isError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-12 text-center dark:border-rose-900 dark:bg-rose-950/40"
        >
          <AlertCircle className="h-10 w-10 text-rose-600 dark:text-rose-400" />
          <h2 className="mt-3 text-base font-semibold text-rose-900 dark:text-rose-100">
            Unable to load bookings
          </h2>
          <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">
            {getApiErrorMessage(bookingsQuery.error)}
          </p>
        </div>
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="No bookings found"
          description="You haven't booked any tickets matching this filter yet."
          action={
            <Link
              to="/events"
              className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
            >
              Browse upcoming events
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {filteredBookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onRequestCancel={setBookingToCancel}
                onViewDetails={setSelectedDetails}
              />
            ))}
          </div>

          {bookingsQuery.data && bookingsQuery.data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Page {bookingsQuery.data.page} of {bookingsQuery.data.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= bookingsQuery.data.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}

      {selectedDetails && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="presentation"
        >
          <div
            ref={detailsDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-details-title"
            className="pb-safe max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2
                id="booking-details-title"
                className="text-lg font-bold text-primary-900 dark:text-white"
              >
                Booking Details
              </h2>
              <button
                type="button"
                aria-label="Close booking details"
                onClick={() => setSelectedDetails(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              <p>
                <span className="font-semibold text-primary-900 dark:text-white">Booking ID:</span>{' '}
                <span className="font-mono text-xs">{selectedDetails.id}</span>
              </p>
              <p>
                <span className="font-semibold text-primary-900 dark:text-white">Event:</span>{' '}
                {selectedDetails.event.name} ({selectedDetails.event.eventCode})
              </p>
              <p>
                <span className="font-semibold text-primary-900 dark:text-white">Venue:</span>{' '}
                {selectedDetails.event.venue}
              </p>
              <p>
                <span className="font-semibold text-primary-900 dark:text-white">Event Date:</span>{' '}
                {formatEventDate(selectedDetails.event.eventDate)}
              </p>
              <p>
                <span className="font-semibold text-primary-900 dark:text-white">Booked At:</span>{' '}
                {formatEventDate(selectedDetails.bookedAt)}
              </p>
              <p>
                <span className="font-semibold text-primary-900 dark:text-white">Tickets:</span>{' '}
                {selectedDetails.tickets} × {formatCurrency(selectedDetails.unitPrice)}
                {selectedDetails.ticketTierName ? ` (${selectedDetails.ticketTierName})` : ''}
              </p>
              {selectedDetails.promoCode && selectedDetails.discountAmount ? (
                <p>
                  <span className="font-semibold text-primary-900 dark:text-white">
                    Promo Discount ({selectedDetails.promoCode}):
                  </span>{' '}
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                    -{formatCurrency(selectedDetails.discountAmount)}
                  </span>
                </p>
              ) : null}
              <p>
                <span className="font-semibold text-primary-900 dark:text-white">Total Amount:</span>{' '}
                <span className="font-bold text-primary-600 dark:text-primary-400">
                  {formatCurrency(selectedDetails.totalPrice)}
                </span>
              </p>
              <p className="capitalize">
                <span className="font-semibold text-primary-900 dark:text-white">Status:</span>{' '}
                {selectedDetails.status}
              </p>
              {selectedDetails.cancelledAt && (
                <p>
                  <span className="font-semibold text-primary-900 dark:text-white">
                    Cancelled At:
                  </span>{' '}
                  {formatEventDate(selectedDetails.cancelledAt)}
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Link
                to={`/events/${selectedDetails.eventId}`}
                onClick={() => setSelectedDetails(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                Open Event
              </Link>
              <button
                type="button"
                onClick={() => setSelectedDetails(null)}
                className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(bookingToCancel)}
        title="Cancel this booking?"
        description={
          bookingToCancel
            ? `Are you sure you want to cancel ${bookingToCancel.tickets} ticket(s) for ${bookingToCancel.event.name}?`
            : ''
        }
        confirmLabel="Yes, cancel booking"
        cancelLabel="Keep booking"
        isLoading={cancelMutation.isPending}
        onConfirm={() => bookingToCancel && cancelMutation.mutate(bookingToCancel.id)}
        onCancel={() => setBookingToCancel(null)}
      />
    </div>
  );
}
