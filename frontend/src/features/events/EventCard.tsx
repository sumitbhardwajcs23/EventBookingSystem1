import {
  ArrowRight,
  Calendar,
  Clapperboard,
  Drama,
  Flame,
  LayoutGrid,
  MapPin,
  Music,
  Palette,
  Trophy,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EventCategory, EventItem } from '../../types/api';
import {
  formatCurrency,
  formatEventDate,
  getCategoryMeta,
  getEventBannerUrl,
  getEventCityDisplay,
} from '../../utils/format';

function CategoryMiniIcon({ category }: { category: EventCategory }) {
  switch (category.toLowerCase()) {
    case 'concert':
      return <Music className="h-3.5 w-3.5 text-primary-600" />;
    case 'conference':
      return <Users className="h-3.5 w-3.5 text-indigo-600" />;
    case 'sports':
      return <Trophy className="h-3.5 w-3.5 text-amber-600" />;
    case 'theatre':
      return <Drama className="h-3.5 w-3.5 text-rose-600" />;
    case 'movies':
      return <Clapperboard className="h-3.5 w-3.5 text-sky-600" />;
    case 'arts':
      return <Palette className="h-3.5 w-3.5 text-orange-600" />;
    default:
      return <LayoutGrid className="h-3.5 w-3.5 text-slate-500" />;
  }
}

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  compact?: boolean;
}

export function EventCard({ event, onBook, compact = false }: EventCardProps) {
  const isStarted = new Date(event.eventDate).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable === 0;
  const isLowSeats = event.seatsAvailable > 0 && event.seatsAvailable <= 10;
  const disabled = isStarted || isSoldOut;

  const buttonLabel = isStarted ? 'Started' : isSoldOut ? 'Sold Out' : 'Book Now';
  const disabledReason = isStarted
    ? 'This event has already started'
    : isSoldOut
      ? 'No seats remaining for this event'
      : undefined;

  const categoryMeta = getCategoryMeta(event.category);
  const bannerUrl = getEventBannerUrl(event);
  const cityDisplay = getEventCityDisplay(event);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <Link to={`/events/${event.id}`} className="relative block aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img
          src={bannerUrl}
          alt={event.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        {isLowSeats && (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-2.5 py-0.5 text-xs font-bold text-white shadow">
            <Flame className="h-3 w-3" />
            {event.seatsAvailable} Left
          </span>
        )}
        {isSoldOut && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white shadow">
            Sold Out
          </span>
        )}
        {isStarted && !isSoldOut && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-slate-800/90 px-2.5 py-0.5 text-xs font-semibold text-white shadow">
            Completed
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <Link
            to={`/events/${event.id}`}
            className="line-clamp-1 text-base font-bold text-primary-900 hover:text-primary-600 dark:text-white dark:hover:text-primary-400"
          >
            {event.name}
          </Link>

          <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
            <p className="flex items-center gap-1.5">
              <CategoryMiniIcon category={event.category} />
              <span className="truncate font-medium">
                {categoryMeta.label} · {cityDisplay}
              </span>
            </p>
            <p className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{formatEventDate(event.eventDate)}</span>
            </p>
            {!compact && (
              <p className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">
                  {event.venue} · {event.seatsAvailable} / {event.totalSeats} seats
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div>
            <p className="text-sm font-extrabold text-primary-900 dark:text-white">
              {formatCurrency(event.ticketPrice)}{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                onwards
              </span>
            </p>
            {!compact && (
              <Link
                to={`/events/${event.id}`}
                className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
              >
                View Details
              </Link>
            )}
          </div>

          <button
            type="button"
            disabled={disabled}
            title={disabledReason}
            onClick={() => onBook(event)}
            className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
          >
            <span>{buttonLabel}</span>
            {!disabled && <ArrowRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </article>
  );
}
