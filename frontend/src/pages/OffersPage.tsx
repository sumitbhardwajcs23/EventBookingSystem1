import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, Check, Copy, Sparkles, Tag } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { fetchEvents } from '../api/events';
import { fetchPromotions } from '../api/promotions';
import { EmptyState } from '../components/EmptyState';
import { EventGridSkeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BookingModal } from '../features/events/BookingModal';
import { EventCard } from '../features/events/EventCard';
import type { EventItem } from '../types/api';
import { formatCurrency } from '../utils/format';

export function OffersPage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const promotionsQuery = useQuery({
    queryKey: ['promotions'],
    queryFn: fetchPromotions,
  });

  const featuredEventsQuery = useQuery({
    queryKey: ['events', 'offers-featured'],
    queryFn: () => fetchEvents({ featured: true, availableOnly: true, page: 1, limit: 6 }),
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
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-indigo-50 p-6 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-600/10 px-3 py-1 text-xs font-bold text-primary-700 dark:text-blue-300">
          <Sparkles className="h-3.5 w-3.5" />
          StagePass Promotions
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-4xl">
          Exclusive StagePass Offers
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
          Active platform offers configured in our database catalog. Eligibility rules apply to
          qualifying upcoming events.
        </p>
      </div>

      <section aria-label="Active offers list">
        {promotionsQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : promotionsQuery.isError ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center dark:border-rose-900 dark:bg-rose-950/40"
          >
            <AlertCircle className="h-9 w-9 text-rose-600" />
            <h2 className="mt-2 text-base font-semibold text-rose-900 dark:text-rose-100">
              Unable to load offers
            </h2>
            <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">
              {getApiErrorMessage(promotionsQuery.error)}
            </p>
          </div>
        ) : (promotionsQuery.data ?? []).length === 0 ? (
          <EmptyState
            icon={<Tag className="h-6 w-6" />}
            title="No active offers available right now"
            description="Check back soon for early-bird allocations and group packages, or explore all live events."
            action={
              <Link
                to="/events"
                className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
              >
                Explore All Events
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {promotionsQuery.data?.map((promo) => (
              <article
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
                  <h2 className="mt-3 text-base font-bold text-primary-900 dark:text-white">
                    {promo.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {promo.description}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex flex-wrap gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {promo.minBookingAmount && promo.minBookingAmount > 0 ? (
                      <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                        Min {formatCurrency(promo.minBookingAmount)}
                      </span>
                    ) : null}
                    {promo.minTickets > 1 && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                        {promo.minTickets}+ tickets
                      </span>
                    )}
                    {(promo.applicableCategories ?? []).map((cat) => (
                      <span
                        key={cat}
                        className="rounded bg-slate-100 px-2 py-0.5 capitalize dark:bg-slate-800"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-primary-600 dark:text-primary-400">
                      {promo.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(promo.code);
                        setCopiedCode(promo.code);
                        showToast(`Promo code ${promo.code} copied!`, 'success');
                        setTimeout(() => setCopiedCode(null), 2000);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                    >
                      {copiedCode === promo.code ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy Code
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {promo.discountLabel}
                  </p>
                  <Link
                    to="/events?availableOnly=true"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-700"
                  >
                    <span>Browse Eligible Events</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Featured bookable events">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-primary-900 dark:text-white sm:text-2xl">
              Featured Events Open for Booking
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Reserve tickets directly from live inventory.
            </p>
          </div>
          <Link
            to="/events?availableOnly=true"
            className="text-sm font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
          >
            View All →
          </Link>
        </div>

        <div className="mt-5">
          {featuredEventsQuery.isLoading ? (
            <EventGridSkeleton />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {(featuredEventsQuery.data?.data ?? []).map((event) => (
                <EventCard key={event.id} event={event} onBook={handleBookClick} />
              ))}
            </div>
          )}
        </div>
      </section>

      <BookingModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </div>
  );
}
