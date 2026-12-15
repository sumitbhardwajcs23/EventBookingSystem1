import {
  ArrowRight,
  Calendar,
  Drama,
  Flame,
  Laugh,
  LayoutGrid,
  MapPin,
  Music,
  Palette,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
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
    case 'comedy':
      return <Laugh className="h-3.5 w-3.5 text-violet-600" />;
    case 'festivals':
      return <Sparkles className="h-3.5 w-3.5 text-fuchsia-600" />;
    case 'workshops':
      return <Wrench className="h-3.5 w-3.5 text-teal-600" />;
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
  density?: 'default' | 'dense';
  layout?: 'grid' | 'list';
  showTrendingBadge?: boolean;
}

export function EventCard({
  event,
  onBook,
  compact = false,
  density = 'default',
  layout = 'grid',
  showTrendingBadge = false,
}: EventCardProps) {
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
  const resolvedBanner = getEventBannerUrl(event);
  const [bannerUrl, setBannerUrl] = useState(resolvedBanner);
  useEffect(() => {
    setBannerUrl(resolvedBanner);
  }, [resolvedBanner]);
  const cityDisplay = getEventCityDisplay(event);
  const isTrending = showTrendingBadge && (event.seatsSold ?? 0) > 0;
  const isList = layout === 'list';
  const isDense = density === 'dense' && !isList;

  return (
    <article
      className={`group flex min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 ${
        isList ? 'flex-col sm:flex-row' : 'flex-col'
      }`}
    >
      <Link
        to={`/events/${event.id}`}
        className={`relative block overflow-hidden bg-slate-900 ${
          isList ? 'aspect-[16/9] sm:w-64 sm:shrink-0' : 'aspect-[16/9]'
        }`}
      >
        <img
          src={bannerUrl}
          alt={event.name}
          loading="lazy"
          onError={() => {
            if (bannerUrl !== categoryMeta.banner) {
              setBannerUrl(categoryMeta.banner);
            }
          }}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {isTrending && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-600/95 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
              <TrendingUp className="h-3 w-3" />
              Trending
            </span>
          )}
        </div>

        {isLowSeats && (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-2.5 py-0.5 text-xs font-bold text-white shadow">
            <Flame className="h-3 w-3" />
            Selling Fast · {event.seatsAvailable} Left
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

      <div className={`flex flex-1 flex-col justify-between ${isDense ? 'p-3 sm:p-4' : 'p-4'}`}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${categoryMeta.badgeClass}`}
            >
              <CategoryMiniIcon category={event.category} />
              <span className="truncate">{categoryMeta.label}</span>
            </span>
            {!isStarted && !isSoldOut && !isLowSeats && (
              <span className="truncate text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Available · {event.seatsAvailable} left
              </span>
            )}
          </div>

          <Link
            to={`/events/${event.id}`}
            className={`mt-2 block line-clamp-1 font-bold text-primary-900 hover:text-primary-600 dark:text-white dark:hover:text-primary-400 ${
              isDense ? 'text-sm sm:text-base' : 'text-base'
            }`}
          >
            {event.name}
          </Link>

          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {event.venue} · {cityDisplay}
            </span>
          </p>

          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{formatEventDate(event.eventDate)}</span>
          </p>

          {isList && event.description && (
            <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
              {event.description}
            </p>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2.5 sm:mt-4 sm:gap-2 sm:pt-3 dark:border-slate-800">
          <div className="min-w-0 shrink-0">
            <p className="whitespace-nowrap text-xs font-extrabold text-primary-900 sm:text-base dark:text-white">
              {formatCurrency(event.ticketPrice)}
              <span className="ml-1 hidden text-xs font-normal text-slate-500 sm:inline dark:text-slate-400">
                onwards
              </span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!compact && (
              <Link
                to={`/events/${event.id}`}
                className="hidden rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                View Details
              </Link>
            )}
            <button
              type="button"
              disabled={disabled}
              title={disabledReason}
              onClick={() => onBook(event)}
              className={`inline-flex min-h-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition sm:min-h-[36px] sm:px-3.5 sm:text-xs ${
                disabled
                  ? 'cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                  : 'bg-primary-600 text-white shadow-sm hover:bg-primary-700'
              }`}
            >
              <span>{buttonLabel}</span>
              {!disabled && <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
