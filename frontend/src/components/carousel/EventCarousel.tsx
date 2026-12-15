import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { EventCard } from '../../features/events/EventCard';
import type { EventItem } from '../../types/api';

interface EventCarouselProps {
  title: string;
  subtitle?: string;
  events: EventItem[];
  viewAllTo?: string;
  isLoading?: boolean;
  showTrendingBadge?: boolean;
  onBook: (event: EventItem) => void;
}

export function EventCarousel({
  title,
  subtitle,
  events,
  viewAllTo,
  isLoading = false,
  showTrendingBadge = false,
  onBook,
}: EventCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByDirection = (direction: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(280, Math.floor(el.clientWidth * 0.75));
    if (typeof el.scrollBy === 'function') {
      el.scrollBy({ left: direction === 'right' ? distance : -distance, behavior: 'smooth' });
    } else {
      el.scrollLeft += direction === 'right' ? distance : -distance;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollByDirection('right');
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollByDirection('left');
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-2xl">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`Scroll ${title} left`}
            onClick={() => scrollByDirection('left')}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:inline-flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={`Scroll ${title} right`}
            onClick={() => scrollByDirection('right')}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:inline-flex"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {viewAllTo && (
            <Link
              to={viewAllTo}
              className="ml-1 inline-flex items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
            >
              <span>View All</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No upcoming events currently listed in this section.
        </div>
      ) : (
        <div
          ref={trackRef}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-label={title}
          className="no-scrollbar mt-4 flex min-w-0 snap-x snap-mandatory gap-4 overflow-x-auto pb-2 focus:outline-none"
        >
          {events.map((event) => (
            <div
              key={event.id}
              className="w-[68%] min-w-[228px] shrink-0 snap-start min-[480px]:w-[56%] sm:w-[calc(50%-8px)] lg:w-[calc(25%-12px)]"
            >
              <EventCard
                event={event}
                compact
                showTrendingBadge={showTrendingBadge}
                onBook={onBook}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
