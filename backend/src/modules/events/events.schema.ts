import { z } from 'zod';
import { EVENT_CATEGORIES } from '../../domain/types';

export const eventIdParamsSchema = z.object({
  id: z.string().uuid('Invalid event ID'),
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
  venue: z
    .string({ required_error: 'Venue is required' })
    .trim()
    .min(1, 'Venue is required')
    .max(150, 'Venue must be at most 150 characters'),
  category: z.enum(EVENT_CATEGORIES, {
    errorMap: () => ({ message: 'Category must be one of: concert, conference, sports, theatre' }),
  }),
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
