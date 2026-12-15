import { useEffect, useState } from 'react';
import { Calendar, Eye, MapPin, Ticket } from 'lucide-react';
import type { BookingItem } from '../../types/api';
import { formatCurrency, formatEventDate, getBannerFromEventCode } from '../../utils/format';

interface BookingCardProps {
  booking: BookingItem;
  onRequestCancel: (booking: BookingItem) => void;
  onViewDetails?: (booking: BookingItem) => void;
}

export function BookingCard({ booking, onRequestCancel, onViewDetails }: BookingCardProps) {
  const isConfirmed = booking.status === 'confirmed';
  const defaultPoster = getBannerFromEventCode(booking.event.eventCode);
  const [posterUrl, setPosterUrl] = useState(defaultPoster);

  useEffect(() => {
    setPosterUrl(defaultPoster);
  }, [defaultPoster]);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row">
      <div className="aspect-[16/9] bg-slate-900 sm:aspect-auto sm:w-48 sm:shrink-0">
        <img
          src={posterUrl}
          alt={booking.event.name}
          loading="lazy"
          onError={() => setPosterUrl('/images/event-concert.jpg')}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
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
              <h2 className="mt-1 text-lg font-semibold text-primary-900 dark:text-white">
                {booking.event.name}
              </h2>
            </div>

            <div className="text-right">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total amount</p>
              <p className="text-lg font-bold text-primary-900 dark:text-white">
                {formatCurrency(booking.totalPrice)}
              </p>
              {booking.promoCode && booking.discountAmount ? (
                <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  Saved {formatCurrency(booking.discountAmount)} ({booking.promoCode})
                </p>
              ) : null}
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
                {booking.ticketTierName ? ` · ${booking.ticketTierName}` : ''}
              </span>
            </p>
          </div>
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

          <div className="flex w-full items-center gap-2 sm:w-auto">
            {onViewDetails && (
              <button
                type="button"
                onClick={() => onViewDetails(booking)}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 px-2.5 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none sm:px-3 sm:text-xs dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Eye className="h-3.5 w-3.5 shrink-0" />
                View Booking Details
              </button>
            )}
            {booking.canCancel && (
              <button
                type="button"
                onClick={() => onRequestCancel(booking)}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center whitespace-nowrap rounded-xl border border-rose-200 px-2.5 py-2 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 sm:flex-none sm:px-3 sm:text-xs dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
              >
                Cancel booking
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
