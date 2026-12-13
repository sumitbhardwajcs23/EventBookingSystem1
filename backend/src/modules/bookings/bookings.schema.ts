import { z } from 'zod';

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
}

export const bookingIdParamsSchema = z.object({
  id: z.string().uuid('Invalid booking ID'),
});

export const bookTicketsBodySchema = z.object({
  tickets: z
    .number({
      required_error: 'Ticket count is required',
      invalid_type_error: 'Tickets must be an integer greater than or equal to 1',
    })
    .int('Tickets must be an integer')
    .min(1, 'Tickets must be at least 1'),
  ticketTierId: z.preprocess(emptyToUndefined, z.string().uuid('Invalid ticket tier ID').optional()),
  promoCode: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).max(40).toUpperCase().optional(),
  ),
});

export const myBookingsQuerySchema = z.object({
  status: z.preprocess(emptyToUndefined, z.enum(['confirmed', 'cancelled']).optional()),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});
