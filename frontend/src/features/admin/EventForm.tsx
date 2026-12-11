import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { getApiErrorMessage } from '../../api/client';
import { createEventApi, fetchCategories, updateEventApi } from '../../api/events';
import { useToast } from '../../context/ToastContext';
import type { CategoryItem, EventItem } from '../../types/api';

const DEFAULT_CATEGORY_OPTIONS: CategoryItem[] = [
  { slug: 'concert', name: 'Music & Concerts', isActive: true, sortOrder: 1 },
  { slug: 'sports', name: 'Sports', isActive: true, sortOrder: 2 },
  { slug: 'theatre', name: 'Theatre', isActive: true, sortOrder: 3 },
  { slug: 'comedy', name: 'Comedy', isActive: true, sortOrder: 4 },
  { slug: 'conference', name: 'Conferences', isActive: true, sortOrder: 5 },
  { slug: 'festivals', name: 'Festivals', isActive: true, sortOrder: 6 },
  { slug: 'workshops', name: 'Workshops', isActive: true, sortOrder: 7 },
  { slug: 'arts', name: 'Arts & Culture', isActive: true, sortOrder: 8 },
];

const eventFormSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(30),
  name: z.string().trim().min(1, 'Event name is required').max(150),
  description: z.string().trim().max(2000).optional(),
  venue: z.string().trim().min(1, 'Venue is required').max(150),
  address: z.string().trim().max(255).optional(),
  city: z.string().trim().max(100).optional(),
  organizer: z.string().trim().max(120).optional(),
  category: z.string().trim().min(1, 'Category is required'),
  imageUrl: z.string().trim().max(500).optional(),
  isFeatured: z.boolean().optional(),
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

interface EventFormProps {
  event: EventItem | null;
  onSuccess?: (saved: EventItem) => void;
  onCancel?: () => void;
  cancelLabel?: string;
}

export function EventForm({ event, onSuccess, onCancel, cancelLabel = 'Cancel' }: EventFormProps) {
  const isEditing = Boolean(event);
  const [serverError, setServerError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'admin'],
    queryFn: () => fetchCategories(true),
  });

  const categories =
    categoriesQuery.data && categoriesQuery.data.length > 0
      ? categoriesQuery.data
      : DEFAULT_CATEGORY_OPTIONS;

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
      description: '',
      venue: '',
      address: '',
      city: '',
      organizer: 'StagePass Live',
      category: 'concert',
      imageUrl: '',
      isFeatured: false,
      eventDateLocal: '',
      ticketPrice: 0,
      totalSeats: 100,
    },
  });

  useEffect(() => {
    setServerError(null);
    if (event) {
      reset({
        eventCode: event.eventCode,
        name: event.name,
        description: event.description ?? '',
        venue: event.venue,
        address: event.address ?? '',
        city: event.city ?? '',
        organizer: event.organizer ?? 'StagePass Live',
        category: event.category,
        imageUrl: event.imageUrl ?? '',
        isFeatured: Boolean(event.isFeatured),
        eventDateLocal: toDateTimeLocal(event.eventDate),
        ticketPrice: event.ticketPrice,
        totalSeats: event.totalSeats,
      });
    } else {
      reset({
        eventCode: '',
        name: '',
        description: '',
        venue: '',
        address: '',
        city: '',
        organizer: 'StagePass Live',
        category: 'concert',
        imageUrl: '',
        isFeatured: false,
        eventDateLocal: '',
        ticketPrice: 0,
        totalSeats: 100,
      });
    }
  }, [event, reset]);

  const mutation = useMutation({
    mutationFn: async (values: EventFormValues) => {
      const payload = {
        eventCode: values.eventCode,
        name: values.name,
        description: values.description ?? '',
        venue: values.venue,
        address: values.address ?? '',
        city: values.city ?? '',
        organizer: values.organizer || 'StagePass Live',
        category: values.category,
        imageUrl: values.imageUrl ? values.imageUrl : null,
        isFeatured: Boolean(values.isFeatured),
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
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-stats'] }),
        queryClient.invalidateQueries({ queryKey: ['event', saved.id] }),
      ]);
      showToast(
        isEditing ? `Updated "${saved.name}".` : `Created "${saved.name}".`,
        'success',
      );
      onSuccess?.(saved);
    },
    onError: (err) => {
      setServerError(getApiErrorMessage(err, 'Unable to save event.'));
    },
  });

  const inputClass =
    'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white';

  return (
    <div>
      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
        >
          {serverError}
        </div>
      )}

      <form
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
        noValidate
        className="space-y-4"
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
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.category.message}
              </p>
            )}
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
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="evt-description"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Description
          </label>
          <textarea
            id="evt-description"
            rows={3}
            placeholder="Describe the artists, highlights, and what attendees can expect..."
            {...register('description')}
            className={inputClass}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              htmlFor="evt-city"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              City
            </label>
            <input
              id="evt-city"
              type="text"
              placeholder="e.g. Delhi, Mumbai, Bengaluru"
              {...register('city')}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="evt-organizer"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Organizer
          </label>
          <input
            id="evt-organizer"
            type="text"
            placeholder="e.g. Soundwave Touring India"
            {...register('organizer')}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="evt-address"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Venue address
          </label>
          <input
            id="evt-address"
            type="text"
            placeholder="Full street address for attendees"
            {...register('address')}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

          <div>
            <label
              htmlFor="evt-image"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Banner image URL
            </label>
            <input
              id="evt-image"
              type="text"
              placeholder="/images/event-concert.jpg or https://..."
              {...register('imageUrl')}
              className={inputClass}
            />
          </div>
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

        <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            {...register('isFeatured')}
            className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
          />
          Feature this event in Popular Events on the homepage
        </label>

        <div className="flex justify-end gap-3 pt-2">
          {onCancel && (
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={onCancel}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {cancelLabel}
            </button>
          )}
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
  );
}
