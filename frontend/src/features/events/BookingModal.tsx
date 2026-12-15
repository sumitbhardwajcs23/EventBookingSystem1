import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { bookTicketsApi } from '../../api/bookings';
import { getApiErrorMessage } from '../../api/client';
import { fetchEventTiers } from '../../api/events';
import { validatePromoCodeApi } from '../../api/promotions';
import { useToast } from '../../context/ToastContext';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import type { EventItem, PromoValidationResult, TicketTierItem } from '../../types/api';
import { formatCurrency, formatEventDate, getEventBannerUrl } from '../../utils/format';

interface BookingModalProps {
  event: EventItem | null;
  onClose: () => void;
}

export function BookingModal({ event, onClose }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [selectedTierId, setSelectedTierId] = useState<string>('');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoValidationResult | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const tiersQuery = useQuery({
    queryKey: ['events', 'tiers', event?.id],
    queryFn: () => fetchEventTiers(event!.id),
    enabled: Boolean(event?.id),
  });

  const tiers: TicketTierItem[] = useMemo(() => tiersQuery.data ?? [], [tiersQuery.data]);

  useEffect(() => {
    setTickets(1);
    setSelectedTierId('');
    setPromoCodeInput('');
    setAppliedPromo(null);
    setPromoError(null);
    setErrorMsg(null);
  }, [event]);

  useEffect(() => {
    if (tiers.length > 0 && !tiers.some((t) => t.id === selectedTierId)) {
      const firstAvail = tiers.find((t) => t.availableQuantity > 0) ?? tiers[0];
      if (firstAvail) setSelectedTierId(firstAvail.id);
    }
  }, [tiers, selectedTierId]);

  useEffect(() => {
    setAppliedPromo(null);
    setPromoError(null);
  }, [tickets, selectedTierId]);

  const activeTier = tiers.find((t) => t.id === selectedTierId) ?? null;

  const validatePromoMutation = useMutation({
    mutationFn: (code: string) =>
      validatePromoCodeApi({
        code,
        eventId: event!.id,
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

  const mutation = useMutation({
    mutationFn: (count: number) =>
      bookTicketsApi(event!.id, count, {
        ...(activeTier ? { ticketTierId: activeTier.id } : {}),
        ...(appliedPromo ? { promoCode: appliedPromo.promoCode } : {}),
      }),
    onSuccess: async (booking) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-promotions'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-inventory'] }),
      ]);
      showToast(
        `Booked ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for ${booking.event.name}!`,
        'success',
      );
      onClose();
    },
    onError: (err) => {
      setErrorMsg(getApiErrorMessage(err, 'Could not complete booking.'));
    },
  });

  useFocusTrap(dialogRef, Boolean(event), () => {
    if (!mutation.isPending) onClose();
  });

  if (!event) return null;

  const effectiveAvailable = activeTier ? activeTier.availableQuantity : event.seatsAvailable;
  const effectiveUnitPrice = activeTier ? activeTier.price : event.ticketPrice;
  const maxTickets = Math.max(1, effectiveAvailable);
  const subtotal = tickets * effectiveUnitPrice;
  const discountAmount = appliedPromo ? appliedPromo.discountAmount : 0;
  const total = Math.max(0, subtotal - discountAmount);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="pb-safe max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <img
              src={getEventBannerUrl(event)}
              alt=""
              className="h-14 w-16 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <p className="font-mono text-xs text-primary-600 dark:text-primary-400">
                {event.eventCode}
              </p>
              <h2
                id="booking-modal-title"
                className="mt-0.5 truncate text-base font-bold text-slate-900 sm:text-lg dark:text-white"
              >
                {event.name}
              </h2>
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                {event.venue} · {formatEventDate(event.eventDate)}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            aria-label="Close booking dialog"
            className="min-h-[36px] min-w-[36px] shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          {tiers.length > 0 && (
            <div className="space-y-1.5">
              <label
                htmlFor="modal-tier-select"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Ticket Category
              </label>
              <select
                id="modal-tier-select"
                value={selectedTierId}
                onChange={(e) => {
                  setSelectedTierId(e.target.value);
                  setTickets(1);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {tiers.map((tier) => (
                  <option key={tier.id} value={tier.id} disabled={tier.availableQuantity <= 0}>
                    {tier.name} — {formatCurrency(tier.price)} ({tier.availableQuantity} left)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">Tickets</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {effectiveAvailable} seats available
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={tickets <= 1 || mutation.isPending}
                onClick={() => setTickets((t) => Math.max(1, t - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span
                aria-live="polite"
                className="w-6 text-center text-base font-semibold text-slate-900 dark:text-white"
              >
                {tickets}
              </span>
              <button
                type="button"
                aria-label="Increase tickets"
                disabled={tickets >= maxTickets || mutation.isPending}
                onClick={() => setTickets((t) => Math.min(maxTickets, t + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Modal promo code"
                value={promoCodeInput}
                onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                placeholder="Promo code (optional)"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              {appliedPromo ? (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedPromo(null);
                    setPromoCodeInput('');
                    setPromoError(null);
                  }}
                  className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!promoCodeInput.trim() || validatePromoMutation.isPending}
                  onClick={() => validatePromoMutation.mutate(promoCodeInput.trim())}
                  className="rounded-lg border border-primary-600 px-3 py-1 text-xs font-semibold text-primary-600 disabled:opacity-50 dark:border-primary-400 dark:text-primary-400"
                >
                  Apply
                </button>
              )}
            </div>
            {promoError && <p className="text-xs text-rose-600">{promoError}</p>}
            {appliedPromo && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {appliedPromo.message} (-{formatCurrency(discountAmount)})
              </p>
            )}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
            <span className="text-slate-600 dark:text-slate-400">
              {tickets} × {formatCurrency(effectiveUnitPrice)}
            </span>
            <span className="text-lg font-bold text-primary-700 dark:text-primary-300">
              {formatCurrency(total)}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end sm:gap-3">
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(tickets)}
            className="min-h-[44px] rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {mutation.isPending ? 'Booking...' : 'Confirm booking'}
          </button>
        </div>
      </div>
    </div>
  );
}
