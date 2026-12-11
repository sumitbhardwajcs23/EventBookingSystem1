import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import type { EventItem } from '../../types/api';
import {
  formatCurrency,
  formatEventDate,
  getCategoryMeta,
  getEventBannerUrl,
  getEventCityDisplay,
} from '../../utils/format';

interface HeroCarouselProps {
  events: EventItem[];
  isLoading?: boolean;
  onBook: (event: EventItem) => void;
}

export function HeroCarousel({ events, isLoading = false, onBook }: HeroCarouselProps) {
  const slides = events.slice(0, 6);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (activeIndex >= slides.length && slides.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, slides.length]);

  useEffect(() => {
    if (slides.length === 0 || typeof Image === 'undefined') return;
    const current = slides[activeIndex];
    const next = slides[(activeIndex + 1) % slides.length];
    [current, next].forEach((ev) => {
      if (!ev) return;
      const img = new Image();
      img.src = getEventBannerUrl(ev);
    });
  }, [slides, activeIndex]);

  const goNext = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const goPrev = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = window.setInterval(goNext, 5000);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused, goNext]);

  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) goNext();
    else goPrev();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  };

  if (isLoading && slides.length === 0) {
    return (
      <section
        aria-label="Featured events carousel"
        className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8"
      >
        <div className="h-[360px] animate-pulse rounded-3xl bg-slate-900 sm:h-[410px] lg:h-[440px]" />
      </section>
    );
  }

  const activeEvent = slides[activeIndex];

  if (!activeEvent) {
    return (
      <section
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured events carousel"
        className="relative overflow-hidden bg-white dark:bg-slate-950"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-5xl">
            Discover Events. Book Tickets.{' '}
            <span className="text-primary-600 dark:text-primary-400">Make Memories.</span>
          </h1>
          <p className="mt-3 max-w-2xl text-base text-slate-600 dark:text-slate-300">
            Concerts, Sports, Theatre, Comedy, Conferences, Festivals, Workshops &amp; Cultural
            experiences across India.
          </p>
        </div>
      </section>
    );
  }

  const catMeta = getCategoryMeta(activeEvent.category);
  const cityDisplay = getEventCityDisplay(activeEvent);
  const isStarted = new Date(activeEvent.eventDate).getTime() <= Date.now();
  const isSoldOut = activeEvent.seatsAvailable === 0;
  const bookDisabled = isStarted || isSoldOut;

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured events carousel"
      tabIndex={0}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
      className="bg-white pb-4 pt-6 focus:outline-none dark:bg-slate-950 sm:pt-8"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-2xl">
            Discover Events. Book Tickets.{' '}
            <span className="text-primary-600 dark:text-primary-400">Make Memories.</span>
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-primary-600" />
            Featured Experiences
          </span>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-900 shadow-lg dark:border-slate-800">
          <div className="relative h-[360px] w-full bg-slate-900 sm:h-[410px] lg:h-[440px]">
            <img
              src={
                failedIds[activeEvent.id]
                  ? '/images/hero-concert.jpg'
                  : getEventBannerUrl(activeEvent)
              }
              alt={activeEvent.name}
              onError={() => {
                setFailedIds((prev) => ({ ...prev, [activeEvent.id]: true }));
              }}
              className="h-full w-full object-cover transition-opacity duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/20" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
          </div>

          <div className="absolute inset-0 flex flex-col justify-end p-6 text-white sm:p-10">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-primary-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                  {catMeta.label}
                </span>
                {activeEvent.isDemo && (
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold text-slate-100 backdrop-blur">
                    Demo Event
                  </span>
                )}
              </div>

              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                {activeEvent.name}
              </h2>

              <p className="mt-2 line-clamp-2 text-sm text-slate-200 sm:text-base">
                {activeEvent.description ||
                  `Live in ${cityDisplay} at ${activeEvent.venue}. Instant seat reservation on StagePass.`}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-200 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-blue-300" />
                  {formatEventDate(activeEvent.eventDate)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-blue-300" />
                  {activeEvent.venue} · {cityDisplay}
                </span>
                <span className="inline-flex items-center gap-1.5 font-bold text-white">
                  <Ticket className="h-4 w-4 text-amber-400" />
                  From {formatCurrency(activeEvent.ticketPrice)}
                </span>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={bookDisabled}
                  onClick={() => onBook(activeEvent)}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-slate-600"
                >
                  <span>{isStarted ? 'Started' : isSoldOut ? 'Sold Out' : 'Book Tickets'}</span>
                  {!bookDisabled && <ArrowRight className="h-4 w-4" />}
                </button>
                <Link
                  to={`/events/${activeEvent.id}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
                >
                  Explore Event
                </Link>
              </div>
            </div>
          </div>

          {slides.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous slide"
                onClick={goPrev}
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition hover:bg-white/35"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={goNext}
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition hover:bg-white/35"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <div
                role="tablist"
                aria-label="Hero slide pagination"
                className="absolute bottom-4 right-6 flex items-center gap-2"
              >
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    aria-label={`Go to slide ${idx + 1}: ${s.name}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2.5 rounded-full transition-all ${
                      idx === activeIndex ? 'w-7 bg-primary-500' : 'w-2.5 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
