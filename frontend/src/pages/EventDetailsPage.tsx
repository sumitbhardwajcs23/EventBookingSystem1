import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { bookTicketsApi } from '../api/bookings';
import { getApiErrorMessage } from '../api/client';
import { fetchEventById, fetchEventTiers } from '../api/events';
import { validatePromoCodeApi } from '../api/promotions';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFocusTrap } from '../hooks/useFocusTrap';
import type { BookingItem, PromoValidationResult, TicketTierItem } from '../types/api';
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getCategoryMeta,
  getEventBannerUrl,
  getEventCityDisplay,
} from '../utils/format';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const initialTicketsParam = Number(
    searchParams.get('tickets') ??
      (location.state as { pendingTickets?: number } | null)?.pendingTickets ??
      1,
  );
  const [tickets, setTickets] = useState(
    Number.isInteger(initialTicketsParam) && initialTicketsParam >= 1 ? initialTicketsParam : 1,
  );
  const [selectedTierId, setSelectedTierId] = useState<string>('');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoValidationResult | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const mobileSheetRef = useRef<HTMLDivElement>(null);

  useFocusTrap(mobileSheetRef, mobileSheetOpen, () => setMobileSheetOpen(false));

  const eventQuery = useQuery({
    queryKey: ['events', 'detail', id],
    queryFn: () => fetchEventById(id!),
    enabled: Boolean(id),
    refetchOnMount: 'always',
  });

  const tiersQuery = useQuery({
    queryKey: ['events', 'tiers', id],
    queryFn: () => fetchEventTiers(id!),
    enabled: Boolean(id),
    refetchOnMount: 'always',
  });

  const tiers: TicketTierItem[] = useMemo(() => tiersQuery.data ?? [], [tiersQuery.data]);

  useEffect(() => {
    if (tiers.length > 0 && !tiers.some((t) => t.id === selectedTierId)) {
      const firstAvail = tiers.find((t) => t.availableQuantity > 0) ?? tiers[0];
      if (firstAvail) setSelectedTierId(firstAvail.id);
    }
  }, [tiers, selectedTierId]);

  const activeTier = tiers.find((t) => t.id === selectedTierId) ?? null;

  useEffect(() => {
    const avail = activeTier ? activeTier.availableQuantity : (eventQuery.data?.seatsAvailable ?? 0);
    if (avail > 0) {
      setTickets((prev) => Math.min(Math.max(1, prev), avail));
    }
  }, [eventQuery.data, activeTier]);

  useEffect(() => {
    setAppliedPromo(null);
    setPromoError(null);
  }, [tickets, selectedTierId]);

  const validatePromoMutation = useMutation({
    mutationFn: (code: string) =>
      validatePromoCodeApi({
        code,
        eventId: id!,
        tickets,
        ...(activeTier ? { ticketTierId: activeTier.id } : {}),
      }),
    onSuccess: (res) => {
      setPromoError(null);
      setAppliedPromo(res);
    },
    onError: (err) => {
      setAppliedPromo(null);
      setPromoError(getApiErrorMessage(err, 'Invalid promo code.'));
    },
  });

  const bookMutation = useMutation({
    mutationFn: (count: number) =>
      bookTicketsApi(id!, count, {
        ...(activeTier ? { ticketTierId: activeTier.id } : {}),
        ...(appliedPromo ? { promoCode: appliedPromo.promoCode } : {}),
      }),
    onSuccess: async (booking) => {
      setBookingError(null);
      setMobileSheetOpen(false);
      setConfirmedBooking(booking);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-promotions'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-inventory'] }),
      ]);
      showToast(
        `Confirmed ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for ${booking.event.name}!`,
        'success',
      );
    },
    onError: (err) => {
      setBookingError(getApiErrorMessage(err, 'Unable to complete booking.'));
    },
  });

  if (eventQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="animate-pulse space-y-6">
          <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-8 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <AlertCircle className="mx-auto h-12 w-12 text-rose-500" />
        <h1 className="mt-4 text-2xl font-bold text-primary-900 dark:text-white">
          Event not found
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {eventQuery.error
            ? getApiErrorMessage(eventQuery.error)
            : 'This event may have been removed.'}
        </p>
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
      </div>
    );
  }

  const event = eventQuery.data;
  const effectiveAvailable = activeTier ? activeTier.availableQuantity : event.seatsAvailable;
  const effectiveUnitPrice = activeTier ? activeTier.price : event.ticketPrice;
  const isStarted = new Date(event.eventDate).getTime() <= Date.now();
  const isSoldOut = effectiveAvailable === 0;
  const unavailable = isStarted || isSoldOut;
  const statusLabel = isStarted
    ? 'Started'
    : isSoldOut
      ? 'Sold Out'
      : effectiveAvailable <= 10
        ? `Selling Fast · ${effectiveAvailable} left`
        : 'Available for Booking';

  const catMeta = getCategoryMeta(event.category);
  const cityDisplay = getEventCityDisplay(event);
  const subtotal = tickets * effectiveUnitPrice;
  const discountAmount = appliedPromo ? appliedPromo.discountAmount : 0;
  const finalPayable = Math.max(0, subtotal - discountAmount);

  const handleBookNow = () => {
    setBookingError(null);
    if (!isAuthenticated) {
      navigate(
        `/login?redirect=${encodeURIComponent(`/events/${event.id}`)}&tickets=${tickets}`,
        {
          state: {
            redirectTo: `/events/${event.id}`,
            pendingTickets: tickets,
            eventName: event.name,
          },
        },
      );
      return;
    }
    bookMutation.mutate(tickets);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6 sm:pt-8 lg:px-8 lg:pb-10">
      <Link
        to="/events"
        className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-primary-600 dark:text-slate-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all events
      </Link>

      <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:mt-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative h-56 w-full bg-slate-900 sm:h-80 lg:h-96">
          <img
            src={getEventBannerUrl(event)}
            alt={event.name}
            onError={(e) => {
              e.currentTarget.src = catMeta.banner;
            }}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4 text-white">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-primary-600 px-3 py-0.5 text-xs font-semibold">
                  {catMeta.label}
                </span>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-mono text-xs backdrop-blur">
                  {event.eventCode}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
                {event.name}
              </h1>
            </div>

            <span
              className={`rounded-full px-3.5 py-1 text-xs font-bold shadow ${
                isSoldOut
                  ? 'bg-rose-600 text-white'
                  : isStarted
                    ? 'bg-slate-700 text-white'
                    : 'bg-emerald-500 text-white'
              }`}
            >
              {statusLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-5 sm:space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-primary-900 dark:text-white">
              About This Event
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              {event.description ||
                `Join us live for ${event.name} at ${event.venue}, ${cityDisplay}. Instant e-ticket confirmation upon booking.`}
            </p>
          </section>

          <div className="flex items-center justify-between rounded-2xl border border-blue-100 bg-blue-50/90 px-4 py-3.5 text-sm lg:hidden dark:border-blue-900/60 dark:bg-blue-950/40">
            <span className="inline-flex items-center gap-2 font-semibold text-primary-900 dark:text-blue-100">
              <Ticket className="h-4 w-4 text-primary-600 dark:text-primary-400" />
              Available Tickets
            </span>
            <span className="text-base font-extrabold text-primary-600 dark:text-primary-300">
              {effectiveAvailable.toLocaleString('en-IN')}
            </span>
          </div>

          <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Date &amp; Day
                </p>
                <p className="mt-0.5 text-sm font-semibold text-primary-900 dark:text-white">
                  {formatEventDate(event.eventDate)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Start Time
                </p>
                <p className="mt-0.5 text-sm font-semibold text-primary-900 dark:text-white">
                  {formatEventTime(event.eventDate)} Local Time
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Venue &amp; City
                </p>
                <p className="mt-0.5 text-sm font-semibold text-primary-900 dark:text-white">
                  {event.venue} · {cityDisplay}
                </p>
                {event.address && (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {event.address}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Organizer
                </p>
                <p className="mt-0.5 text-sm font-semibold text-primary-900 dark:text-white">
                  {event.organizer || 'StagePass Live'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Seat Capacity
                </p>
                <p className="mt-0.5 text-sm font-semibold text-primary-900 dark:text-white">
                  {event.seatsAvailable} available of {event.totalSeats} total seats
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Ticket Price
                </p>
                <p className="mt-0.5 text-sm font-semibold text-primary-900 dark:text-white">
                  {formatCurrency(event.ticketPrice)} per ticket
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-primary-600">
              <Sparkles className="h-5 w-5" />
              <h2 className="text-lg font-bold text-primary-900 dark:text-white">
                Event Highlights
              </h2>
            </div>
            <ul className="mt-3 grid grid-cols-1 gap-2 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2">
              <li>• Real-time atomic seat locking upon confirmation</li>
              <li>• Transparent ticket price snapshot at booking time</li>
              <li>• Instant booking ID &amp; history in My Bookings</li>
              <li>• Eligible cancellation supported before event start</li>
            </ul>
          </section>
        </div>

        <aside className={confirmedBooking ? 'lg:col-span-5' : 'hidden lg:col-span-5 lg:block'}>
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-primary-900 dark:text-white">
              Ticket Selection &amp; Summary
            </h2>

            {confirmedBooking ? (
              <div className="mt-4 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <p className="font-bold">Booking Confirmed!</p>
                </div>
                <div className="space-y-1.5 text-sm text-emerald-900 dark:text-emerald-100">
                  <p>
                    Booking ID: <span className="font-mono font-semibold">{confirmedBooking.id}</span>
                  </p>
                  <p>Event: {confirmedBooking.event.name}</p>
                  <p>
                    Date &amp; Venue: {formatEventDate(confirmedBooking.event.eventDate)} ·{' '}
                    {confirmedBooking.event.venue}
                  </p>
                  <p>Tickets: {confirmedBooking.tickets}</p>
                  {confirmedBooking.ticketTierName && (
                    <p>Ticket Category: {confirmedBooking.ticketTierName}</p>
                  )}
                  <p>Unit Price: {formatCurrency(confirmedBooking.unitPrice)}</p>
                  {confirmedBooking.promoCode && confirmedBooking.discountAmount ? (
                    <p>
                      Promo ({confirmedBooking.promoCode}): -
                      {formatCurrency(confirmedBooking.discountAmount)}
                    </p>
                  ) : null}
                  <p className="font-bold">
                    Total Price: {formatCurrency(confirmedBooking.totalPrice)}
                  </p>
                  <p className="capitalize">Status: {confirmedBooking.status}</p>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    to="/my-bookings"
                    className="flex-1 rounded-xl bg-primary-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-primary-700"
                  >
                    View My Bookings
                  </Link>
                  <Link
                    to="/events"
                    className="rounded-xl border border-emerald-300 px-3 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:text-emerald-100"
                  >
                    Continue Exploring
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {bookingError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
                  >
                    {bookingError}
                  </div>
                )}

                <div className="mt-5 space-y-4">
                  {tiers.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <span>Select Ticket Category</span>
                        {activeTier && (
                          <span
                            data-testid="selected-tier-name"
                            className="font-bold normal-case text-primary-600 dark:text-primary-400"
                          >
                            {activeTier.name}
                          </span>
                        )}
                      </div>
                      <div className="space-y-2">
                        {tiers.map((tier) => {
                          const selected = activeTier?.id === tier.id;
                          const tierSoldOut = tier.availableQuantity <= 0;
                          return (
                            <button
                              key={tier.id}
                              type="button"
                              disabled={tierSoldOut}
                              onClick={() => setSelectedTierId(tier.id)}
                              className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                                selected
                                  ? 'border-primary-600 bg-primary-50/70 ring-1 ring-primary-600 dark:border-primary-400 dark:bg-primary-950/30'
                                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950'
                              } disabled:cursor-not-allowed disabled:opacity-50`}
                            >
                              <div className="min-w-0 pr-3">
                                <p className="text-sm font-bold text-primary-900 dark:text-white">
                                  {tier.name}
                                </p>
                                {tier.description && (
                                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                    {tier.description}
                                  </p>
                                )}
                                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                  {tierSoldOut ? 'Sold out' : `${tier.availableQuantity} available`}
                                </p>
                              </div>
                              <span className="shrink-0 text-sm font-extrabold text-primary-700 dark:text-primary-300">
                                {formatCurrency(tier.price)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Ticket Price</span>
                    <span className="font-bold text-primary-900 dark:text-white">
                      {formatCurrency(effectiveUnitPrice)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Available Tickets</span>
                    <span className="font-bold text-primary-900 dark:text-white">
                      {effectiveAvailable}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                    <div>
                      <p className="text-sm font-semibold text-primary-900 dark:text-white">
                        Ticket Quantity
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Max {effectiveAvailable} available
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        aria-label="Decrease tickets"
                        disabled={unavailable || tickets <= 1 || bookMutation.isPending}
                        onClick={() => setTickets((t) => Math.max(1, t - 1))}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span
                        data-testid="selected-tickets-count"
                        aria-live="polite"
                        className="w-6 text-center text-base font-bold text-primary-900 dark:text-white"
                      >
                        {tickets}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase tickets"
                        disabled={
                          unavailable ||
                          tickets >= effectiveAvailable ||
                          bookMutation.isPending
                        }
                        onClick={() => setTickets((t) => Math.min(effectiveAvailable, t + 1))}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                    <div>
                      <label
                        htmlFor="checkout-promo-code"
                        className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                      >
                        Promo code
                      </label>
                      <div className="mt-1.5 flex gap-2">
                        <input
                          id="checkout-promo-code"
                          type="text"
                          value={promoCodeInput}
                          onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                          placeholder="Enter promo code"
                          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-primary-900 placeholder:font-sans placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                        {appliedPromo ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAppliedPromo(null);
                              setPromoCodeInput('');
                              setPromoError(null);
                            }}
                            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                          >
                            Remove
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!promoCodeInput.trim() || validatePromoMutation.isPending}
                            onClick={() => validatePromoMutation.mutate(promoCodeInput.trim())}
                            className="rounded-xl border border-primary-600 px-4 py-2 text-xs font-semibold text-primary-600 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-primary-400 dark:text-primary-400"
                          >
                            {validatePromoMutation.isPending ? 'Checking...' : 'Apply'}
                          </button>
                        )}
                      </div>
                      {promoError && (
                        <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {promoError}
                        </p>
                      )}
                      {appliedPromo && (
                        <p className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          {appliedPromo.message} ({appliedPromo.promoCode})
                        </p>
                      )}
                    </div>

                    <div className="flex justify-between pt-2 text-slate-600 dark:text-slate-400">
                      <span>Event</span>
                      <span className="max-w-[200px] truncate font-medium text-primary-900 dark:text-white">
                        {event.name}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>
                        Subtotal ({tickets} × {formatCurrency(effectiveUnitPrice)})
                      </span>
                      <span>{formatCurrency(subtotal)}</span>
                    </div>
                    {appliedPromo && (
                      <div className="flex justify-between font-medium text-emerald-700 dark:text-emerald-400">
                        <span>Discount ({appliedPromo.promoCode})</span>
                        <span data-testid="promo-discount-amount">
                          -{formatCurrency(discountAmount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-extrabold text-primary-900 dark:text-white">
                      <span>Total Payable</span>
                      <span className="text-primary-600 dark:text-primary-400">
                        {formatCurrency(finalPayable)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={unavailable || bookMutation.isPending}
                    onClick={handleBookNow}
                    className="w-full rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800"
                  >
                    {isStarted
                      ? 'Event Started'
                      : isSoldOut
                        ? 'Sold Out'
                        : bookMutation.isPending
                          ? 'Processing Booking...'
                          : isAuthenticated
                            ? 'Book Tickets'
                            : 'Login to Book Tickets'}
                  </button>

                  {!isAuthenticated && !unavailable && (
                    <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                      You will return right back to this event with {tickets} ticket
                      {tickets > 1 ? 's' : ''} selected after signing in.
                    </p>
                  )}

                  <div className="flex items-center justify-center gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                    <ShieldCheck className="h-4 w-4 text-primary-600" />
                    <span>Instant seat reservation with real-time availability lock</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Booking Bar (positioned above MobileBottomNav) */}
      <div
        data-testid="mobile-sticky-booking-bar"
        className="bottom-above-mobile-nav fixed inset-x-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-6px_24px_-8px_rgba(15,23,42,0.16)] backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        <div className="mx-auto flex max-w-lg items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">From</p>
            <p className="truncate text-lg font-extrabold text-primary-900 dark:text-white">
              {formatCurrency(effectiveUnitPrice)}
            </p>
          </div>
          <button
            type="button"
            disabled={unavailable}
            onClick={() => setMobileSheetOpen(true)}
            className="min-h-[44px] min-w-[156px] rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800"
          >
            {isStarted ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Select Tickets'}
          </button>
        </div>
      </div>

      {/* Mobile Ticket Selection Bottom Sheet */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs lg:hidden"
          role="presentation"
        >
          <div
            ref={mobileSheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Select tickets"
            className="pb-safe max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-primary-900 dark:text-white">Book Tickets</h2>
              <button
                type="button"
                aria-label="Close ticket sheet"
                disabled={bookMutation.isPending}
                onClick={() => setMobileSheetOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <img
                src={getEventBannerUrl(event)}
                alt=""
                className="h-16 w-20 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-primary-900 dark:text-white">
                  {event.name}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{formatEventDate(event.eventDate)}</span>
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {event.venue}, {cityDisplay}
                  </span>
                </p>
              </div>
            </div>

            {bookingError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
              >
                {bookingError}
              </div>
            )}

            <div className="mt-4 space-y-4">
              {tiers.length > 0 && (
                <div>
                  <label
                    htmlFor="sheet-tier-select"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Ticket Category
                  </label>
                  <select
                    id="sheet-tier-select"
                    value={selectedTierId}
                    onChange={(e) => setSelectedTierId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {tiers.map((tier) => (
                      <option key={tier.id} value={tier.id} disabled={tier.availableQuantity <= 0}>
                        {tier.name} — {formatCurrency(tier.price)} ({tier.availableQuantity} left)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <h3 className="text-sm font-bold text-primary-900 dark:text-white">Ticket Details</h3>
                <div className="mt-2.5 flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">
                    Ticket Price (per ticket)
                  </span>
                  <span className="font-bold text-primary-900 dark:text-white">
                    {formatCurrency(effectiveUnitPrice)}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Quantity</span>
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-2 py-1 dark:border-slate-700">
                    <button
                      type="button"
                      aria-label="Decrease tickets"
                      disabled={unavailable || tickets <= 1 || bookMutation.isPending}
                      onClick={() => setTickets((t) => Math.max(1, t - 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold text-primary-900 dark:text-white">
                      {tickets}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase tickets"
                      disabled={
                        unavailable || tickets >= effectiveAvailable || bookMutation.isPending
                      }
                      onClick={() => setTickets((t) => Math.min(effectiveAvailable, t + 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>
                    Subtotal ({tickets} × {formatCurrency(effectiveUnitPrice)})
                  </span>
                  <span className="font-semibold text-primary-900 dark:text-white">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                {appliedPromo && (
                  <div className="flex justify-between font-medium text-emerald-700 dark:text-emerald-400">
                    <span>Discount ({appliedPromo.promoCode})</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold text-primary-900 dark:text-white">
                  <span>Total</span>
                  <span className="text-primary-600 dark:text-primary-400">
                    {formatCurrency(finalPayable)}
                  </span>
                </div>
              </div>

              {!isAuthenticated && !unavailable && (
                <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                  Sign in to book your tickets.
                </p>
              )}

              <button
                type="button"
                disabled={unavailable || bookMutation.isPending}
                onClick={handleBookNow}
                className="min-h-[48px] w-full rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800"
              >
                {isStarted
                  ? 'Event Started'
                  : isSoldOut
                    ? 'Sold Out'
                    : bookMutation.isPending
                      ? 'Processing Booking...'
                      : isAuthenticated
                        ? 'Confirm Booking'
                        : 'Continue to Login'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
