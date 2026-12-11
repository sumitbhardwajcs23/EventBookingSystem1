import { Calendar, Drama, MapPin, Mic2, Music, Trophy, Users } from 'lucide-react';
import type { EventCategory, EventItem } from '../../types/api';
import { CATEGORY_META, formatCurrency, formatEventDate } from '../../utils/format';

function CategoryIcon({ category }: { category: EventCategory }) {
  switch (category) {
    case 'concert':
      return <Music className="h-3.5 w-3.5" />;
    case 'conference':
      return <Mic2 className="h-3.5 w-3.5" />;
    case 'sports':
      return <Trophy className="h-3.5 w-3.5" />;
    case 'theatre':
      return <Drama className="h-3.5 w-3.5" />;
  }
}

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const isStarted = new Date(event.eventDate).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable === 0;
  const isLowSeats = event.seatsAvailable > 0 && event.seatsAvailable <= 10;
  const disabled = isStarted || isSoldOut;

  const buttonLabel = isStarted ? 'Started' : isSoldOut ? 'Sold out' : 'Book Tickets';
  const disabledReason = isStarted
    ? 'This event has already started'
    : isSoldOut
      ? 'No seats remaining for this event'
      : undefined;

  const categoryMeta = CATEGORY_META[event.category];

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${categoryMeta.badgeClass}`}
          >
            <CategoryIcon category={event.category} />
            {categoryMeta.label}
          </span>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-semibold leading-snug text-slate-900 dark:text-white">
          {event.name}
        </h2>

        <div className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formatEventDate(event.eventDate)}</span>
          </p>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              {event.seatsAvailable} / {event.totalSeats} seats available
            </span>
            {isLowSeats && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                Only {event.seatsAvailable} left
              </span>
            )}
            {isSoldOut && (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-900/50 dark:text-rose-300">
                Sold out
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Per ticket</p>
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            {formatCurrency(event.ticketPrice)}
          </p>
        </div>

        <button
          type="button"
          disabled={disabled}
          title={disabledReason}
          onClick={() => onBook(event)}
          className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
