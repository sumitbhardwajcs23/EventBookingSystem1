import { X } from 'lucide-react';
import { useRef } from 'react';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import type { AdminBookingItem } from '../../types/api';
import { formatCurrency, formatEventDate } from '../../utils/format';

interface BookingDetailsModalProps {
  booking: AdminBookingItem | null;
  onClose: () => void;
}

export function BookingDetailsModal({ booking, onClose }: BookingDetailsModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, Boolean(booking), onClose);

  if (!booking) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-details-title"
        className="pb-safe max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Booking Details
            </p>
            <h2
              id="booking-details-title"
              className="mt-0.5 font-mono text-sm font-bold text-primary-900 dark:text-white"
            >
              {booking.id}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Customer</dt>
            <dd className="mt-0.5 font-semibold text-primary-900 dark:text-white">
              {booking.user.name}
            </dd>
            <dd className="text-xs text-slate-600 dark:text-slate-300">{booking.user.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Status</dt>
            <dd className="mt-1">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                  booking.status === 'confirmed'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {booking.status}
              </span>
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Event</dt>
            <dd className="mt-0.5 font-semibold text-primary-900 dark:text-white">
              {booking.event.name}
            </dd>
            <dd className="text-xs text-slate-600 dark:text-slate-300">
              {booking.event.eventCode} • {booking.event.venue}
              {booking.event.city ? ` (${booking.event.city})` : ''}
            </dd>
            <dd className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Event date: {formatEventDate(booking.event.eventDate)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Tickets</dt>
            <dd className="mt-0.5 font-semibold text-primary-900 dark:text-white">
              {booking.tickets} × {formatCurrency(booking.unitPrice)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Amount</dt>
            <dd className="mt-0.5 text-base font-bold text-indigo-700 dark:text-indigo-300">
              {formatCurrency(booking.totalPrice)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Booked On</dt>
            <dd className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
              {formatEventDate(booking.bookedAt)}
            </dd>
          </div>
          {booking.cancelledAt && (
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Cancelled On
              </dt>
              <dd className="mt-0.5 text-xs text-rose-600 dark:text-rose-300">
                {formatEventDate(booking.cancelledAt)}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-6 flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
