import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { createTicketTierApi, updateTicketTierApi } from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import type { InventoryOverviewEvent, TicketTierItem } from '../../types/api';

const PRESET_TYPES = [
  'General Admission',
  'Standard',
  'Premium',
  'VIP',
  'Early Bird',
  'Student',
  'Group Package',
];

const tierSchema = z.object({
  eventId: z.string().min(1, 'Event is required'),
  name: z.string().trim().min(2, 'Ticket type name is required').max(80),
  description: z.string().trim().max(300).optional(),
  price: z.coerce.number().min(0, 'Ticket price cannot be negative'),
  totalQuantity: z.coerce.number().int().min(0, 'Total quantity cannot be negative'),
  saleStartsAtLocal: z.string().optional(),
  saleEndsAtLocal: z.string().optional(),
  isActive: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).default(0),
  reason: z.string().trim().max(240).optional(),
});

type TierFormValues = z.infer<typeof tierSchema>;

function toDateInput(iso: string | null): string {
  return iso ? iso.slice(0, 10) : '';
}

interface TicketTierFormModalProps {
  open: boolean;
  events: InventoryOverviewEvent[];
  defaultEventId: string;
  tier: TicketTierItem | null;
  onClose: () => void;
}

export function TicketTierFormModal({
  open,
  events,
  defaultEventId,
  tier,
  onClose,
}: TicketTierFormModalProps) {
  const isEdit = Boolean(tier);
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [serverError, setServerError] = useState('');

  useFocusTrap(dialogRef, open, onClose);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<TierFormValues>({
    resolver: zodResolver(tierSchema),
    defaultValues: {
      eventId: defaultEventId,
      name: '',
      description: '',
      price: 999,
      totalQuantity: 50,
      saleStartsAtLocal: '',
      saleEndsAtLocal: '',
      isActive: true,
      sortOrder: 0,
      reason: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    setServerError('');
    if (tier) {
      reset({
        eventId: tier.eventId,
        name: tier.name,
        description: tier.description ?? '',
        price: tier.price,
        totalQuantity: tier.totalQuantity,
        saleStartsAtLocal: toDateInput(tier.saleStartsAt),
        saleEndsAtLocal: toDateInput(tier.saleEndsAt),
        isActive: tier.isActive,
        sortOrder: tier.sortOrder,
        reason: '',
      });
    } else {
      reset({
        eventId: defaultEventId || (events[0]?.id ?? ''),
        name: '',
        description: '',
        price: 999,
        totalQuantity: 50,
        saleStartsAtLocal: '',
        saleEndsAtLocal: '',
        isActive: true,
        sortOrder: 0,
        reason: 'Initial category allocation',
      });
    }
  }, [open, tier, defaultEventId, events, reset]);

  const mutation = useMutation({
    mutationFn: (values: TierFormValues) => {
      const saleStartsAt = values.saleStartsAtLocal
        ? `${values.saleStartsAtLocal}T00:00:00.000Z`
        : null;
      const saleEndsAt = values.saleEndsAtLocal
        ? `${values.saleEndsAtLocal}T23:59:59.999Z`
        : null;

      if (isEdit && tier) {
        return updateTicketTierApi(tier.id, {
          name: values.name.trim(),
          description: values.description?.trim() ?? '',
          price: values.price,
          totalQuantity: values.totalQuantity,
          saleStartsAt,
          saleEndsAt,
          isActive: values.isActive,
          sortOrder: values.sortOrder,
          reason: values.reason?.trim() || 'Admin category update',
        });
      }

      return createTicketTierApi({
        eventId: values.eventId,
        name: values.name.trim(),
        description: values.description?.trim() ?? '',
        price: values.price,
        totalQuantity: values.totalQuantity,
        saleStartsAt,
        saleEndsAt,
        isActive: values.isActive,
        sortOrder: values.sortOrder,
        reason: values.reason?.trim() || 'Created ticket category',
      });
    },
    onSuccess: () => {
      showToast(
        isEdit ? 'Ticket category updated successfully.' : 'Ticket category created successfully.',
        'success',
      );
      void queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      onClose();
    },
    onError: (err) => {
      setServerError(getApiErrorMessage(err, 'Unable to save ticket category.'));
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
        aria-labelledby="tier-modal-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 id="tier-modal-title" className="text-lg font-bold text-primary-900 dark:text-white">
            {isEdit ? 'Edit Ticket Category' : 'Create Ticket Category'}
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

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="mt-4 space-y-3"
          noValidate
        >
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
            >
              {serverError}
            </div>
          )}

          {!isEdit && (
            <div>
              <label
                htmlFor="tier-event"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Event
              </label>
              <select
                id="tier-event"
                {...register('eventId')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.eventCode} — {ev.name} ({ev.city || 'Online'})
                  </option>
                ))}
              </select>
              {errors.eventId && (
                <p className="mt-1 text-xs text-rose-600">{errors.eventId.message}</p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="tier-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Ticket Type Name
            </label>
            <input
              id="tier-name"
              type="text"
              placeholder="e.g. VIP Lounge, General Admission, Early Bird"
              {...register('name')}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {PRESET_TYPES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setValue('name', preset, { shouldValidate: true })}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-primary-50 hover:text-primary-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {preset}
                </button>
              ))}
            </div>
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>

          <div>
            <label
              htmlFor="tier-description"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Ticket Description
            </label>
            <textarea
              id="tier-description"
              rows={2}
              placeholder="Perks, seating zone, or entry privileges..."
              {...register('description')}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tier-price"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Ticket Price (₹)
              </label>
              <input
                id="tier-price"
                type="number"
                min={0}
                step="1"
                {...register('price')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {errors.price && <p className="mt-1 text-xs text-rose-600">{errors.price.message}</p>}
            </div>

            <div>
              <label
                htmlFor="tier-quantity"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Total Quantity
              </label>
              <input
                id="tier-quantity"
                type="number"
                min={tier?.soldQuantity ?? 0}
                step="1"
                {...register('totalQuantity')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {tier && (
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Minimum {tier.soldQuantity} (already sold)
                </p>
              )}
              {errors.totalQuantity && (
                <p className="mt-1 text-xs text-rose-600">{errors.totalQuantity.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tier-sale-starts"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Sale Start Date
              </label>
              <input
                id="tier-sale-starts"
                type="date"
                {...register('saleStartsAtLocal')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="tier-sale-ends"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Sale End Date
              </label>
              <input
                id="tier-sale-ends"
                type="date"
                {...register('saleEndsAtLocal')}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tier-reason"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Adjustment Reason
            </label>
            <input
              id="tier-reason"
              type="text"
              placeholder="e.g. Added VIP stage-side seating"
              {...register('reason')}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              {...register('isActive')}
              className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
            />
            Enable ticket sales for this category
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
              className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 disabled:opacity-60"
            >
              {mutation.isPending ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
