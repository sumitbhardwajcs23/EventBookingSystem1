import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  Headphones,
  Mail,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  TicketCheck,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { fetchCategories, fetchEventCities, fetchEvents } from '../api/events';
import { subscribeNewsletterApi } from '../api/newsletter';
import { fetchPromotions } from '../api/promotions';
import { EmptyState } from '../components/EmptyState';
import { SearchBar } from '../components/SearchBar';
import { EventGridSkeleton } from '../components/Skeleton';
import { CategoryCarousel } from '../components/carousel/CategoryCarousel';
import { EventCarousel } from '../components/carousel/EventCarousel';
import { FeaturedEventCarousel } from '../components/carousel/FeaturedEventCarousel';
import { HeroCarousel } from '../components/carousel/HeroCarousel';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import { BookingModal } from '../features/events/BookingModal';
import { EventCard } from '../features/events/EventCard';
import type { EventCategory, EventItem } from '../types/api';

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const { selectedCity, setSelectedCity } = useCity();
  const navigate = useNavigate();
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [nearCity, setNearCity] = useState(selectedCity);
  const prevSelectedCityRef = useRef(selectedCity);
  const [homeFilters, setHomeFilters] = useState<{
    q: string;
    dateFrom: string;
    category: string;
  }>({ q: '', dateFrom: '', category: '' });
  const [debouncedQ, setDebouncedQ] = useState('');
  const [searchBarResetKey, setSearchBarResetKey] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterFeedback, setNewsletterFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const citiesQuery = useQuery({
    queryKey: ['events', 'cities'],
    queryFn: fetchEventCities,
  });

  useEffect(() => {
    if (!homeFilters.q) {
      setDebouncedQ('');
      return;
    }
    const timer = window.setTimeout(() => setDebouncedQ(homeFilters.q), 250);
    return () => window.clearTimeout(timer);
  }, [homeFilters.q]);

  useEffect(() => {
    if (selectedCity !== prevSelectedCityRef.current) {
      prevSelectedCityRef.current = selectedCity;
      if (selectedCity) {
        setNearCity(selectedCity);
      }
      return;
    }
    if (!nearCity && citiesQuery.data && citiesQuery.data.length > 0) {
      setNearCity(citiesQuery.data[0]!);
    }
  }, [citiesQuery.data, nearCity, selectedCity]);

  const activeCity = selectedCity || undefined;

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchCategories(false),
  });

  const featuredQuery = useQuery({
    queryKey: ['events', 'hero-featured'],
    queryFn: () => fetchEvents({ featured: true, page: 1, limit: 6, sort: 'date' }),
  });

  const hasActiveHomeFilter = Boolean(
    selectedCity || debouncedQ || homeFilters.dateFrom || homeFilters.category,
  );

  const filteredHomeQuery = useQuery({
    queryKey: [
      'events',
      'home-filtered',
      selectedCity,
      debouncedQ,
      homeFilters.dateFrom,
      homeFilters.category,
    ],
    queryFn: () =>
      fetchEvents({
        q: debouncedQ || undefined,
        dateFrom: homeFilters.dateFrom
          ? new Date(`${homeFilters.dateFrom}T00:00:00`).toISOString()
          : undefined,
        city: activeCity,
        category: (homeFilters.category as EventCategory) || undefined,
        sort: 'date',
        page: 1,
        limit: 12,
      }),
    enabled: hasActiveHomeFilter,
  });

  const trendingQuery = useQuery({
    queryKey: ['events', 'trending', selectedCity],
    queryFn: () => fetchEvents({ sort: 'trending', city: activeCity, page: 1, limit: 8 }),
  });

  const upcomingQuery = useQuery({
    queryKey: ['events', 'upcoming-bookable', selectedCity],
    queryFn: () =>
      fetchEvents({ availableOnly: true, city: activeCity, sort: 'date', page: 1, limit: 8 }),
  });

  const musicQuery = useQuery({
    queryKey: ['events', 'home-concert', selectedCity],
    queryFn: () =>
      fetchEvents({ category: 'concert', city: activeCity, sort: 'date', page: 1, limit: 12 }),
  });

  const sportsQuery = useQuery({
    queryKey: ['events', 'home-sports', selectedCity],
    queryFn: () =>
      fetchEvents({ category: 'sports', city: activeCity, sort: 'date', page: 1, limit: 8 }),
  });

  const entertainmentQuery = useQuery({
    queryKey: ['events', 'home-theatre-comedy', selectedCity],
    queryFn: () =>
      fetchEvents({
        categories: 'theatre,comedy',
        city: activeCity,
        sort: 'date',
        page: 1,
        limit: 8,
      }),
  });

  const learnQuery = useQuery({
    queryKey: ['events', 'home-learn-grow', selectedCity],
    queryFn: () =>
      fetchEvents({
        categories: 'conference,workshops',
        city: activeCity,
        sort: 'date',
        page: 1,
        limit: 8,
      }),
  });

  const nearCityQuery = useQuery({
    queryKey: ['events', 'near-city', nearCity],
    queryFn: () => fetchEvents({ city: nearCity, sort: 'date', page: 1, limit: 4 }),
    enabled: Boolean(nearCity),
  });

  const promotionsQuery = useQuery({
    queryKey: ['promotions'],
    queryFn: fetchPromotions,
  });

  const newsletterMutation = useMutation({
    mutationFn: (email: string) => subscribeNewsletterApi(email),
    onSuccess: (res) => {
      setNewsletterEmail('');
      setNewsletterFeedback({
        type: 'success',
        message: res.alreadySubscribed
          ? `${res.email} is already subscribed to StagePass updates.`
          : `Subscribed to StagePass updates (${res.email})!`,
      });
    },
    onError: (err) => {
      setNewsletterFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Please enter a valid email address.'),
      });
    },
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

  const handleNewsletterSubmit = (e: FormEvent) => {
    e.preventDefault();
    setNewsletterFeedback(null);
    const trimmed = newsletterEmail.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setNewsletterFeedback({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    newsletterMutation.mutate(trimmed);
  };

  const cities = citiesQuery.data ?? [];

  const clearAllHomeFilters = () => {
    setSelectedCity('');
    setHomeFilters({ q: '', dateFrom: '', category: '' });
    setDebouncedQ('');
    setSearchBarResetKey((prev) => prev + 1);
  };

  const withCityParam = (path: string) => {
    if (!selectedCity) return path;
    const sep = path.includes('?') ? '&' : '?';
    return `${path}${sep}city=${encodeURIComponent(selectedCity)}`;
  };

  const buildExploreFilteredUrl = () => {
    const params = new URLSearchParams();
    if (debouncedQ) params.set('q', debouncedQ);
    if (homeFilters.dateFrom) params.set('dateFrom', homeFilters.dateFrom);
    if (selectedCity) params.set('city', selectedCity);
    if (homeFilters.category) params.set('category', homeFilters.category);
    const qs = params.toString();
    return qs ? `/events?${qs}` : '/events';
  };

  return (
    <div className="bg-slate-50/70 pb-14 dark:bg-slate-950">
      {/* Section 2: Interactive Hero Carousel */}
      <HeroCarousel
        events={featuredQuery.data?.data ?? []}
        isLoading={featuredQuery.isLoading}
        onBook={handleBookClick}
      />

      {/* Section 3: Advanced Event Search */}
      <section aria-label="Advanced event search" className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <SearchBar
          key={searchBarResetKey}
          cities={cities}
          categories={categoriesQuery.data}
          onLiveChange={(next) =>
            setHomeFilters({ q: next.q, dateFrom: next.dateFrom, category: next.category })
          }
        />
      </section>

      {hasActiveHomeFilter && (
        <section
          aria-label="Filtered events results"
          className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8"
        >
          <div className="rounded-3xl border border-primary-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-2xl">
                  {selectedCity ? `Filtered Events in ${selectedCity}` : 'Filtered Events'}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {filteredHomeQuery.isLoading
                    ? 'Updating matching events...'
                    : `Showing ${filteredHomeQuery.data?.total ?? 0} matching upcoming event(s)`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={clearAllHomeFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear All Filters
                </button>
                <Link
                  to={buildExploreFilteredUrl()}
                  className="inline-flex items-center gap-1 rounded-xl bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
                >
                  <span>View in Explore Events</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="mt-5">
              {filteredHomeQuery.isLoading ? (
                <EventGridSkeleton />
              ) : (filteredHomeQuery.data?.data ?? []).length === 0 ? (
                <EmptyState
                  icon={<Search className="h-5 w-5" />}
                  title="No matching events found"
                  description="Try clearing a filter or choosing All Cities to explore more events."
                  action={
                    <button
                      type="button"
                      onClick={clearAllHomeFilters}
                      className="rounded-xl bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
                    >
                      Reset Homepage Filters
                    </button>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {(filteredHomeQuery.data?.data ?? []).map((event) => (
                    <EventCard key={event.id} event={event} compact onBook={handleBookClick} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Browse by Category */}
      <CategoryCarousel categories={categoriesQuery.data} />

      {/* Section 5: Trending Events Carousel */}
      {(!selectedCity || trendingQuery.isLoading || (trendingQuery.data?.data.length ?? 0) > 0) && (
        <FeaturedEventCarousel
          events={trendingQuery.data?.data ?? []}
          isLoading={trendingQuery.isLoading}
          onBook={handleBookClick}
        />
      )}

      {/* Section 6: Upcoming Events Carousel */}
      {(!selectedCity || upcomingQuery.isLoading || (upcomingQuery.data?.data.length ?? 0) > 0) && (
        <EventCarousel
          title="Upcoming Events"
          subtitle="Plan your next unforgettable experience."
          events={upcomingQuery.data?.data ?? []}
          viewAllTo={withCityParam('/events?availableOnly=true')}
          isLoading={upcomingQuery.isLoading}
          onBook={handleBookClick}
        />
      )}

      {/* Section 7: Live Music & Concerts Carousel */}
      {(!selectedCity || musicQuery.isLoading || (musicQuery.data?.data.length ?? 0) > 0) && (
        <EventCarousel
          title="Live Music & Concerts"
          subtitle="Rock arenas, EDM nights, Sufi sessions, indie & live bands."
          events={musicQuery.data?.data ?? []}
          viewAllTo={withCityParam('/events?category=concert')}
          isLoading={musicQuery.isLoading}
          onBook={handleBookClick}
        />
      )}

      {/* Section 8: Sports & Stadium Experiences */}
      {(!selectedCity || sportsQuery.isLoading || (sportsQuery.data?.data.length ?? 0) > 0) && (
        <EventCarousel
          title="Sports & Stadium Experiences"
          subtitle="International cricket, football derbies, badminton, basketball & more."
          events={sportsQuery.data?.data ?? []}
          viewAllTo={withCityParam('/events?category=sports')}
          isLoading={sportsQuery.isLoading}
          onBook={handleBookClick}
        />
      )}

      {/* Section 9: Theatre, Comedy & Entertainment */}
      {(!selectedCity ||
        entertainmentQuery.isLoading ||
        (entertainmentQuery.data?.data.length ?? 0) > 0) && (
        <EventCarousel
          title="Theatre, Comedy & Entertainment"
          subtitle="Stand-up specials, contemporary plays, musicals & live drama."
          events={entertainmentQuery.data?.data ?? []}
          viewAllTo={withCityParam('/events?category=theatre')}
          isLoading={entertainmentQuery.isLoading}
          onBook={handleBookClick}
        />
      )}

      {/* Section 10: Conferences & Workshops */}
      {(!selectedCity || learnQuery.isLoading || (learnQuery.data?.data.length ?? 0) > 0) && (
        <EventCarousel
          title="Learn, Connect & Grow"
          subtitle="Technology summits, founder conclaves, developer meetups & workshops."
          events={learnQuery.data?.data ?? []}
          viewAllTo={withCityParam('/events?category=conference')}
          isLoading={learnQuery.isLoading}
          onBook={handleBookClick}
        />
      )}

      {/* Section 11: Discover Events Near You (Manual City Choice) */}
      <section
        aria-label="Discover Events Near You"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-2xl">
                Discover Events Near You
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Choose your city manually to explore live events happening nearby.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-primary-600" />
              <label htmlFor="near-city-select" className="sr-only">
                Select city for nearby events
              </label>
              <select
                id="near-city-select"
                aria-label="Select city for nearby events"
                value={nearCity}
                onChange={(e) => setNearCity(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-primary-900 focus:border-primary-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {cities.length === 0 && (
                  <option value="">
                    {citiesQuery.isLoading ? 'Loading cities...' : 'No cities available yet'}
                  </option>
                )}
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {nearCity && (
                <Link
                  to={`/events?city=${encodeURIComponent(nearCity)}`}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-primary-600 hover:bg-slate-50 dark:border-slate-700 dark:text-primary-400 dark:hover:bg-slate-800"
                >
                  Explore {nearCity}
                </Link>
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 lg:grid-cols-4">
            {nearCityQuery.isLoading ? (
              [1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800"
                />
              ))
            ) : (nearCityQuery.data?.data ?? []).length === 0 ? (
              <p className="col-span-full py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Select a city to view upcoming local events.
              </p>
            ) : (
              nearCityQuery.data?.data.map((event) => (
                <EventCard key={event.id} event={event} compact onBook={handleBookClick} />
              ))
            )}
          </div>
        </div>
      </section>

      {/* Section 12: Special Offers (Database-backed Promotions) */}
      <section
        id="offers"
        aria-label="Exclusive StagePass Experiences"
        className="scroll-mt-20 mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-2xl">
              Exclusive StagePass Experiences
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Promotional offers and ticket tiers configured in our platform catalog.
            </p>
          </div>
          <Link
            to="/events"
            className="text-sm font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
          >
            Browse Eligible Events →
          </Link>
        </div>

        {(promotionsQuery.data ?? []).length === 0 && !promotionsQuery.isLoading ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            No active promotions available right now.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(promotionsQuery.data ?? []).map((promo) => (
              <div
                key={promo.id}
                className="flex flex-col justify-between rounded-2xl border border-blue-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-primary-700 dark:bg-blue-950/60 dark:text-blue-300">
                      <Tag className="h-3 w-3" />
                      {promo.badgeText}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-primary-900 dark:text-white">
                    {promo.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {promo.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <span className="font-mono font-bold text-primary-600 dark:text-primary-400">
                    {promo.code}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">{promo.discountLabel}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 13: Why Choose StagePass? */}
      <section
        aria-label="Why Choose StagePass"
        className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      >
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-2xl">
            Why Choose StagePass?
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-primary-600 dark:bg-blue-950 dark:text-blue-400">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-primary-900 dark:text-white">
                  Secure Ticket Booking
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Authenticated reservations protected with atomic database transactions.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                <Activity className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-primary-900 dark:text-white">
                  Real-Time Availability
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Live seat counters verified directly against PostgreSQL inventory.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <TicketCheck className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-primary-900 dark:text-white">
                  Easy Booking Management
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  View ticket summaries and cancel eligible bookings cleanly before start time.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-950 dark:text-sky-400">
                <Headphones className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-primary-900 dark:text-white">
                  Reliable Customer Support
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Clear booking IDs, transparent pricing snapshots, and help resources.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 14: Newsletter Subscription */}
      <section
        aria-label="Newsletter signup"
        className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-indigo-50 p-6 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-lg">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary-600/10 px-3 py-1 text-xs font-bold text-primary-700 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              Event Alerts
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-primary-900 dark:text-white">
              Never Miss an Event!
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Subscribe for tour announcements, newly added cities, and upcoming StagePass shows.
            </p>
          </div>

          <div className="w-full max-w-md">
            <form onSubmit={handleNewsletterSubmit} className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="newsletter-email" className="sr-only">
                Newsletter email address
              </label>
              <div className="relative flex-1">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="newsletter-email"
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-primary-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={newsletterMutation.isPending}
                className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:opacity-60"
              >
                {newsletterMutation.isPending ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>

            {newsletterFeedback && (
              <p
                role={newsletterFeedback.type === 'error' ? 'alert' : 'status'}
                className={`mt-2 text-xs font-medium ${
                  newsletterFeedback.type === 'error'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {newsletterFeedback.message}
              </p>
            )}
          </div>
        </div>
      </section>

      <BookingModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </div>
  );
}
