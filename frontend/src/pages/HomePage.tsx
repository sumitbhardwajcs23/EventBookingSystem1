import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Headphones,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { fetchCategories, fetchEventCities, fetchEvents } from '../api/events';
import { CategoryList } from '../components/CategoryList';
import { HeroSection } from '../components/HeroSection';
import { EventGridSkeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import { BookingModal } from '../features/events/BookingModal';
import { EventCard } from '../features/events/EventCard';
import type { EventItem } from '../types/api';

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const citiesQuery = useQuery({
    queryKey: ['events', 'cities'],
    queryFn: fetchEventCities,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchCategories(false),
  });

  const popularQuery = useQuery({
    queryKey: ['events', 'popular'],
    queryFn: () => fetchEvents({ featured: true, page: 1, limit: 5, sort: 'date' }),
  });

  const handleBookClick = (event: EventItem) => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/events/${event.id}`)}&tickets=1`, {
        state: { redirectTo: `/events/${event.id}`, pendingTickets: 1, eventName: event.name },
      });
      return;
    }
    setSelectedEvent(event);
  };

  return (
    <div className="bg-slate-50/70 pb-14 dark:bg-slate-950">
      <HeroSection cities={citiesQuery.data ?? []} />

      <div className="mt-2">
        <CategoryList categories={categoriesQuery.data} />
      </div>

      {/* Popular Events */}
      <section
        aria-labelledby="popular-events-heading"
        className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="flex items-center justify-between gap-4">
          <h2
            id="popular-events-heading"
            className="text-xl font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-2xl"
          >
            Popular Events
          </h2>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
          >
            <span>View All Events</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5">
          {popularQuery.isLoading ? (
            <EventGridSkeleton />
          ) : popularQuery.isError ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center dark:border-rose-900 dark:bg-rose-950/40"
            >
              <AlertCircle className="h-9 w-9 text-rose-600" />
              <h3 className="mt-2 text-base font-semibold text-rose-900 dark:text-rose-100">
                Unable to load events
              </h3>
              <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">
                {getApiErrorMessage(popularQuery.error)}
              </p>
              <button
                type="button"
                onClick={() => void popularQuery.refetch()}
                className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {popularQuery.data?.data.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  compact
                  onBook={handleBookClick}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Offers & Benefits Strip */}
      <section
        aria-label="Offers and platform benefits"
        className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 via-indigo-50/70 to-white p-5 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:to-slate-900 lg:col-span-5">
            <div className="flex items-center gap-4">
              <img
                src="/images/offers-gift.jpg"
                alt="StagePass offers"
                className="h-16 w-16 rounded-xl object-cover shadow-sm"
              />
              <div>
                <h2 className="text-lg font-bold text-primary-900 dark:text-white">
                  Get the Best Deals
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Exclusive offers, early access and more!
                </p>
              </div>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-primary-600 dark:hover:bg-primary-700"
            >
              <span>Explore Offers</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-4 lg:col-span-7">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary-600 dark:bg-blue-950/60 dark:text-blue-400">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-primary-900 dark:text-white">
                  Secure &amp; Reliable
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Your data is safe with us
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-950/60 dark:text-amber-400">
                <Zap className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-primary-900 dark:text-white">
                  Instant Booking
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Quick and hassle-free
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                <Headphones className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-primary-900 dark:text-white">
                  24/7 Support
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  We&apos;re here to help
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-950/60 dark:text-amber-400">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-primary-900 dark:text-white">
                  Exclusive Offers
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Early access &amp; member perks
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <BookingModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </div>
  );
}
