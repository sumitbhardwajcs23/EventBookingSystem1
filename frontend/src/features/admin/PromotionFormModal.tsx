import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  createAdminPromotionApi,
  updateAdminPromotionApi,
  type AdminPromotionPayload,
} from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import type { AdminPromotionItem } from '../../types/api';

const optionalPositiveInt = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().int().min(1, 'Must be at least 1').nullable(),
);

const optionalNonNegNumber = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().min(0, 'Cannot be negative').nullable(),
);

const promoSchema = z.object({
  code: z.string().trim().min(2, 'Promo code is required').max(40),
  title: z.string().trim().min(2, 'Title is required').max(140),
  description: z.string().trim().min(2, 'Description is required').max(500),
  badgeText: z.string().trim().min(2, 'Badge text is required').max(60),
  discountLabel: z.string().trim().min(2, 'Discount label is required').max(80),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.coerce.number().int().min(0, 'Discount value must be 0 or more'),
  maxDiscount: optionalNonNegNumber,
  minBookingAmount: z.coerce.number().min(0, 'Minimum booking amount cannot be negative').default(0),
  minTickets: z.coerce.number().int().min(1, 'Minimum tickets must be at least 1'),
  totalUsageLimit: optionalPositiveInt,
  perUserUsageLimit: optionalPositiveInt,
  applicableCategoriesCsv: z.string().optional(),
  applicableCitiesCsv: z.string().optional(),
  startsAtLocal: z.string().optional(),
  expiresAtLocal: z.string().optional(),
  isActive: z.boolean(),
});

type PromoFormValues = z.infer<typeof promoSchema>;

function toDateInput(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

interface PromotionFormModalProps {
  open: boolean;
  promotion: AdminPromotionItem | null;
  onClose: () => void;
}

export function PromotionFormModal({ open, promotion, onClose }: PromotionFormModalProps) {
  const isEdit = Boolean(promotion);
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [serverError, setServerError] = useState('');

  useFocusTrap(dialogRef, open, onClose);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PromoFormValues>({
    resolver: zodResolver(promoSchema),
    defaultValues: {
      code: '',
      title: '',
      description: '',
      badgeText: '',
      discountLabel: '',
      discountType: 'percentage',
      discountValue: 10,
      maxDiscount: null,
      minBookingAmount: 0,
      minTickets: 1,
      totalUsageLimit: null,
      perUserUsageLimit: null,
      applicableCategoriesCsv: '',
      applicableCitiesCsv: '',
      startsAtLocal: '',
      expiresAtLocal: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    setServerError('');
    if (promotion) {
      reset({
        code: promotion.code,
        title: promotion.title,
        description: promotion.description,
        badgeText: promotion.badgeText,
        discountLabel: promotion.discountLabel,
        discountType: promotion.discountType === 'fixed' ? 'fixed' : 'percentage',
        discountValue: promotion.discountValue,
        maxDiscount: promotion.maxDiscount ?? null,
        minBookingAmount: promotion.minBookingAmount ?? 0,
        minTickets: promotion.minTickets,
        totalUsageLimit: promotion.totalUsageLimit ?? null,
        perUserUsageLimit: promotion.perUserUsageLimit ?? null,
        applicableCategoriesCsv: (promotion.applicableCategories ?? []).join(', '),
        applicableCitiesCsv: (promotion.applicableCities ?? []).join(', '),
        startsAtLocal: toDateInput(promotion.startsAt),
        expiresAtLocal: toDateInput(promotion.expiresAt),
        isActive: promotion.isActive,
      });
    } else {
      reset({
        code: '',
        title: '',
        description: '',
        badgeText: '',
        discountLabel: '',
        discountType: 'percentage',
        discountValue: 10,
        maxDiscount: null,
        minBookingAmount: 0,
        minTickets: 1,
        totalUsageLimit: null,
        perUserUsageLimit: null,
        applicableCategoriesCsv: '',
        applicableCitiesCsv: '',
        startsAtLocal: '',
        expiresAtLocal: '',
        isActive: true,
      });
    }
  }, [open, promotion, reset]);

  const mutation = useMutation({
    mutationFn: (values: PromoFormValues) => {
      const parseCsv = (raw?: string) =>
        (raw ?? '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

      const payload: AdminPromotionPayload = {
        code: values.code.trim().toUpperCase(),
        title: values.title.trim(),
        description: values.description.trim(),
        badgeText: values.badgeText.trim(),
        discountLabel: values.discountLabel.trim(),
        discountType: values.discountType,
        discountValue: values.discountValue,
        maxDiscount: values.maxDiscount ?? null,
        minBookingAmount: values.minBookingAmount ?? 0,
        minTickets: values.minTickets,
        totalUsageLimit: values.totalUsageLimit ?? null,
        perUserUsageLimit: values.perUserUsageLimit ?? null,
        applicableCategories: parseCsv(values.applicableCategoriesCsv).map((s) => s.toLowerCase()),
        applicableCities: parseCsv(values.applicableCitiesCsv),
        startsAt: values.startsAtLocal ? `${values.startsAtLocal}T00:00:00.000Z` : null,
        expiresAt: values.expiresAtLocal ? `${values.expiresAtLocal}T23:59:59.999Z` : null,
        isActive: values.isActive,
      };
      return isEdit && promotion
        ? updateAdminPromotionApi(promotion.id, payload)
        : createAdminPromotionApi(payload);
    },
    onSuccess: () => {
      showToast(isEdit ? 'Offer updated successfully.' : 'Offer created successfully.', 'success');
      void queryClient.invalidateQueries({ queryKey: ['admin-promotions'] });
      void queryClient.invalidateQueries({ queryKey: ['promotions'] });
      onClose();
    },
    onError: (err) => {
      setServerError(getApiErrorMessage(err, 'Unable to save offer.'));
    },
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="promo-modal-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 id="promo-modal-title" className="text-lg font-bold text-primary-900 dark:text-white">
            {isEdit ? 'Edit Offer' : 'Create Offer'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="mt-4 space-y-3" noValidate>
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
            >
              {serverError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="promo-code"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Promo code
              </label>
              <input
                id="promo-code"
                type="text"
                placeholder="e.g. EARLYBIRD15"
                {...register('code')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {errors.code && <p className="mt-1 text-xs text-rose-600">{errors.code.message}</p>}
            </div>

            <div>
              <label
                htmlFor="promo-badge"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Badge text
              </label>
              <input
                id="promo-badge"
                type="text"
                placeholder="e.g. EARLY BIRD"
                {...register('badgeText')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {errors.badgeText && (
                <p className="mt-1 text-xs text-rose-600">{errors.badgeText.message}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="promo-title"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Title
            </label>
            <input
              id="promo-title"
              type="text"
              placeholder="e.g. Early Bird Privilege"
              {...register('title')}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>}
          </div>

          <div>
            <label
              htmlFor="promo-description"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Description
            </label>
            <textarea
              id="promo-description"
              rows={2}
              placeholder="Describe the promotion eligibility and terms."
              {...register('description')}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="promo-type"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Discount type
              </label>
              <select
                id="promo-type"
                {...register('discountType')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="percentage">Percent (%)</option>
                <option value="fixed">Fixed (INR)</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="promo-value"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Value
              </label>
              <input
                id="promo-value"
                type="number"
                min={0}
                {...register('discountValue')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="promo-min-tickets"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Min tickets
              </label>
              <input
                id="promo-min-tickets"
                type="number"
                min={1}
                {...register('minTickets')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="promo-max-discount"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Maximum discount (₹)
              </label>
              <input
                id="promo-max-discount"
                type="number"
                min={0}
                placeholder="Optional cap (e.g. 500)"
                {...register('maxDiscount')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="promo-min-amount"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Minimum booking amount (₹)
              </label>
              <input
                id="promo-min-amount"
                type="number"
                min={0}
                placeholder="0"
                {...register('minBookingAmount')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="promo-usage-limit"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Total usage limit
              </label>
              <input
                id="promo-usage-limit"
                type="number"
                min={1}
                placeholder="Unlimited"
                {...register('totalUsageLimit')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="promo-per-user-limit"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Per-user limit
              </label>
              <input
                id="promo-per-user-limit"
                type="number"
                min={1}
                placeholder="Unlimited"
                {...register('perUserUsageLimit')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="promo-categories"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Applicable categories (comma-separated)
              </label>
              <input
                id="promo-categories"
                type="text"
                placeholder="e.g. concert, sports (blank = all)"
                {...register('applicableCategoriesCsv')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="promo-cities"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Applicable cities (comma-separated)
              </label>
              <input
                id="promo-cities"
                type="text"
                placeholder="e.g. Delhi, Mumbai (blank = all)"
                {...register('applicableCitiesCsv')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="promo-label"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Discount label
            </label>
            <input
              id="promo-label"
              type="text"
              placeholder="e.g. 15% OFF on 2+ Tickets"
              {...register('discountLabel')}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            {errors.discountLabel && (
              <p className="mt-1 text-xs text-rose-600">{errors.discountLabel.message}</p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="promo-starts"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Start date
              </label>
              <input
                id="promo-starts"
                type="date"
                {...register('startsAtLocal')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="promo-expires"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Expiry date
              </label>
              <input
                id="promo-expires"
                type="date"
                {...register('expiresAtLocal')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              {...register('isActive')}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Activate this promotion on public offers
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {mutation.isPending ? 'Saving...' : 'Save Offer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
