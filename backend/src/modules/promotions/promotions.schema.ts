import { z } from 'zod';

export const validatePromoBodySchema = z.object({
  code: z.string({ required_error: 'Promo code is required' }).trim().min(1, 'Promo code is required').max(40).toUpperCase(),
  eventId: z.string().uuid('Invalid event ID'),
  tickets: z.coerce.number().int().min(1, 'Tickets must be at least 1').default(1),
  ticketTierId: z.string().uuid('Invalid ticket tier ID').optional(),
});
