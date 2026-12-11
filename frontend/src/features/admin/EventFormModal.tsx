import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { getApiErrorMessage } from '../../api/client';
import { createEventApi, updateEventApi } from '../../api/events';
import { useToast } from '../../context/ToastContext';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import type { EventItem } from '../../types/api';

const eventFormSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(30),
  name: z.string().trim().min(1, 'Event name is required').max(150),
  venue: z.string().trim().min(1, 'Venue is required').max(150),
  category: z.enum(['concert', 'conference', 'sports', 'theatre']),
  eventDateLocal: z.string().min(1, 'Date & time is required'),
  ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative'),
  totalSeats: z.coerce.number().int('Total seats must be an integer').min(1, 'Minimum 1 seat'),
});

type EventFormValues = z.infer<typeof eventFormSchema>;

function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface EventFormModalProps {
  open: boolean;
  event: EventItem | null;
  onClose: () => void;
}

export function EventFormModal({ open, event, onClose }: EventFormModalProps) {
  const isEditing = Boolean(event);
  const [serverError, setServerError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      eventCode: '',
      name: '',
      venue: '',
      category: 'concert',
      eventDateLocal: '',
      ticketPrice: 0,
      totalSeats: 100,
    },
  });

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    if (event) {
      reset({
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        category: event.category,
        eventDateLocal: toDateTimeLocal(event.eventDate),
        ticketPrice: event.ticketPrice,
        totalSeats: event.totalSeats,
      });
    } else {
      reset({
        eventCode: '',
        name: '',
        venue: '',
        category: 'concert',
        eventDateLocal: '',
        ticketPrice: 0,
        totalSeats: 100,
      });
    }
  }, [open, event, reset]);

  const mutation = useMutation({
    mutationFn: async (values: EventFormValues) => {
      const payload = {
        eventCode: values.eventCode,
        name: values.name,
        venue: values.venue,
        category: values.category,
        eventDate: new Date(values.eventDateLocal).toISOString(),
        ticketPrice: values.ticketPrice,
        totalSeats: values.totalSeats,
      };
      if (event) {
        return updateEventApi(event.id, payload);
      }
      return createEventApi(payload);
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast(
        isEditing ? `Updated "${saved.name}".` : `Created "${saved.name}".`,
        'success',
      );
      onClose();
    },
    onError: (err) => {
      setServerError(getApiErrorMessage(err, 'Unable to save event.'));
    },
  });

  useFocusTrap(dialogRef, open, () => {
    if (!mutation.isPending) onClose();
  });

  if (!open) return null;

  const inputClass =
    'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between">
          <h2 id="event-form-title" className="text-lg font-bold text-slate-900 dark:text-white">
            {isEditing ? 'Edit event' : 'Create event'}
          </h2>
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            aria-label="Close event form"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          >
            {serverError}
          </div>
        )}

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          noValidate
          className="mt-4 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="evt-code"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Event code
              </label>
              <input id="evt-code" type="text" {...register('eventCode')} className={inputClass} />
              {errors.eventCode && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.eventCode.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="evt-category"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Category
              </label>
              <select id="evt-category" {...register('category')} className={inputClass}>
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="evt-name"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Event name
            </label>
            <input id="evt-name" type="text" {...register('name')} className={inputClass} />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="evt-venue"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Venue
            </label>
            <input id="evt-venue" type="text" {...register('venue')} className={inputClass} />
            {errors.venue && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.venue.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="evt-date"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Date &amp; time
            </label>
            <input
              id="evt-date"
              type="datetime-local"
              {...register('eventDateLocal')}
              className={inputClass}
            />
            {errors.eventDateLocal && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.eventDateLocal.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="evt-price"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Ticket price (₹)
              </label>
              <input
                id="evt-price"
                type="number"
                step="0.01"
                min={0}
                {...register('ticketPrice')}
                className={inputClass}
              />
              {errors.ticketPrice && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.ticketPrice.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="evt-seats"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Total seats
              </label>
              <input
                id="evt-seats"
                type="number"
                min={1}
                {...register('totalSeats')}
                className={inputClass}
              />
              {errors.totalSeats && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.totalSeats.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-lg bg-primary-600 px-5 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
            >
              {mutation.isPending ? 'Saving...' : 'Save event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
