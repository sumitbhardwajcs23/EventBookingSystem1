import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ChevronLeft, ChevronRight, Ticket } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBookingApi, fetchMyBookings } from '../api/bookings';
import { getApiErrorMessage } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { BookingListSkeleton } from '../components/Skeleton';
import { useToast } from '../context/ToastContext';
import { BookingCard } from '../features/bookings/BookingCard';
import type { BookingItem, BookingStatus } from '../types/api';

export function MyBookingsPage() {
  const [statusFilter, setStatusFilter] = useState<BookingStatus | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const bookingsQuery = useQuery({
    queryKey: ['bookings', 'me', { status: statusFilter, page }],
    queryFn: () => fetchMyBookings({ status: statusFilter, page, limit: 10 }),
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

  const tabs: Array<{ label: string; value: BookingStatus | undefined }> = [
    { label: 'All', value: undefined },
    { label: 'Confirmed', value: 'confirmed' },
    { label: 'Cancelled', value: 'cancelled' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            View your ticket history and cancel confirmed bookings before an event starts.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {tabs.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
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
      ) : bookingsQuery.data && bookingsQuery.data.data.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="No bookings found"
          description="You haven't booked any tickets matching this filter yet."
          action={
            <Link
              to="/"
              className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
            >
              Browse upcoming events
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {bookingsQuery.data?.data.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onRequestCancel={setBookingToCancel}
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
