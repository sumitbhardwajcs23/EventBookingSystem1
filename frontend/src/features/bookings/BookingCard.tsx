import { Calendar, MapPin, Ticket } from 'lucide-react';
import type { BookingItem } from '../../types/api';
import { formatCurrency, formatEventDate } from '../../utils/format';

interface BookingCardProps {
  booking: BookingItem;
  onRequestCancel: (booking: BookingItem) => void;
}

export function BookingCard({ booking, onRequestCancel }: BookingCardProps) {
  const isConfirmed = booking.status === 'confirmed';

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {booking.event.eventCode}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                isConfirmed
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {booking.status}
            </span>
          </div>
          <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
            {booking.event.name}
          </h2>
        </div>

        <div className="text-right">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total paid</p>
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            {formatCurrency(booking.totalPrice)}
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-3">
        <p className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="truncate">{booking.event.venue}</span>
        </p>
        <p className="flex items-center gap-2">
          <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
          <span>{formatEventDate(booking.event.eventDate)}</span>
        </p>
        <p className="flex items-center gap-2">
          <Ticket className="h-4 w-4 shrink-0 text-slate-400" />
          <span>
            {booking.tickets} × {formatCurrency(booking.unitPrice)}
          </span>
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <span>
            Booking ID: <span className="font-mono">{booking.id.slice(0, 8)}</span>
          </span>
          <span>Booked: {formatEventDate(booking.bookedAt)}</span>
          {booking.cancelledAt && (
            <span>Cancelled: {formatEventDate(booking.cancelledAt)}</span>
          )}
        </div>

        {booking.canCancel && (
          <button
            type="button"
            onClick={() => onRequestCancel(booking)}
            className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
          >
            Cancel booking
          </button>
        )}
      </div>
    </article>
  );
}
