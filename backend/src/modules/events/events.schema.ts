import { z } from 'zod';

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
}

const optionalTrimmedString = z.preprocess(emptyToUndefined, z.string().trim().min(1).optional());

const optionalDate = z.preprocess(
  emptyToUndefined,
  z.coerce.date({ invalid_type_error: 'Invalid date' }).optional(),
);

const optionalEndDate = z.preprocess((value) => {
  const cleaned = emptyToUndefined(value);
  if (typeof cleaned === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(cleaned.trim())) {
    return `${cleaned.trim()}T23:59:59.999Z`;
  }
  return cleaned;
}, z.coerce.date({ invalid_type_error: 'Invalid date' }).optional());

const optionalNonNegNumber = z.preprocess(
  emptyToUndefined,
  z.coerce.number({ invalid_type_error: 'Price must be a number' }).min(0).optional(),
);

export const eventIdParamsSchema = z.object({
  id: z.string().uuid('Invalid event ID'),
});

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sort: z.enum(['date', '-date', 'price', '-price', 'trending']).default('date'),
  availableOnly: z.preprocess(
    emptyToUndefined,
    z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
  ),
});

export const searchEventsQuerySchema = listEventsQuerySchema.extend({
  q: optionalTrimmedString,
  name: optionalTrimmedString,
  venue: optionalTrimmedString,
  city: optionalTrimmedString,
  category: optionalTrimmedString,
  categories: optionalTrimmedString,
  featured: z.preprocess(
    emptyToUndefined,
    z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
  ),
  dateFrom: optionalDate,
  dateTo: optionalEndDate,
  minPrice: optionalNonNegNumber,
  maxPrice: optionalNonNegNumber,
  includePast: z.preprocess(
    emptyToUndefined,
    z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
  ),
  includeUnpublished: z.preprocess(
    emptyToUndefined,
    z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
  ),
});

export const createEventBodySchema = z.object({
  eventCode: z
    .string({ required_error: 'Event code is required' })
    .trim()
    .min(1, 'Event code is required')
    .max(30, 'Event code must be at most 30 characters'),
  name: z
    .string({ required_error: 'Event name is required' })
    .trim()
    .min(1, 'Event name is required')
    .max(150, 'Event name must be at most 150 characters'),
  description: z.string().trim().max(4000).optional(),
  venue: z
    .string({ required_error: 'Venue is required' })
    .trim()
    .min(1, 'Venue is required')
    .max(150, 'Venue must be at most 150 characters'),
  address: z.string().trim().max(255).optional(),
  city: z.string().trim().max(100).optional(),
  organizer: z.string().trim().max(120).optional(),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .toLowerCase()
    .min(1, 'Category is required')
    .max(50),
  imageUrl: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(500).nullable().optional(),
  ),
  isFeatured: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  isDemo: z.boolean().optional(),
  eventDate: z.coerce.date({ invalid_type_error: 'Invalid event date' }),
  ticketPrice: z
    .number({ invalid_type_error: 'Ticket price must be a number' })
    .min(0, 'Ticket price cannot be negative'),
  totalSeats: z
    .number({ invalid_type_error: 'Total seats must be an integer' })
    .int('Total seats must be an integer')
    .min(1, 'Total seats must be at least 1'),
});

export const updateEventBodySchema = createEventBodySchema.partial();

export const addSeatsBodySchema = z.object({
  seats: z
    .number({
      required_error: 'Seats count is required',
      invalid_type_error: 'Seats must be a positive integer',
    })
    .int('Seats must be a positive integer')
    .min(1, 'Seats must be at least 1'),
});
