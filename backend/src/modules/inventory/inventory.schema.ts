import { z } from 'zod';

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
}

export const adminInventoryQuerySchema = z.object({
  eventId: z.preprocess(emptyToUndefined, z.string().uuid('Invalid event ID').optional()),
});

export const tierIdParamsSchema = z.object({
  tierId: z.string().uuid('Invalid ticket tier ID'),
});

export const createTicketTierBodySchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
  name: z.string().trim().min(1, 'Ticket type name is required').max(80),
  description: z.string().trim().max(300).default(''),
  price: z.coerce
    .number({ invalid_type_error: 'Price must be a valid number' })
    .min(0, 'Ticket price cannot be negative')
    .max(1_000_000),
  totalQuantity: z.coerce
    .number({ invalid_type_error: 'Quantity must be a whole number' })
    .int('Quantity must be a whole number')
    .min(0, 'Ticket quantity cannot be negative')
    .max(500_000),
  saleStartsAt: z.preprocess(emptyToUndefined, z.coerce.date().nullable().optional()),
  saleEndsAt: z.preprocess(emptyToUndefined, z.coerce.date().nullable().optional()),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).default(0),
  reason: z.string().trim().max(255).optional(),
});

export const updateTicketTierBodySchema = z
  .object({
    name: z.string().trim().min(1, 'Ticket type name cannot be empty').max(80).optional(),
    description: z.string().trim().max(300).optional(),
    price: z.coerce
      .number({ invalid_type_error: 'Price must be a valid number' })
      .min(0, 'Ticket price cannot be negative')
      .max(1_000_000)
      .optional(),
    totalQuantity: z.coerce
      .number({ invalid_type_error: 'Quantity must be a whole number' })
      .int('Quantity must be a whole number')
      .min(0, 'Ticket quantity cannot be negative')
      .max(500_000)
      .optional(),
    deltaQuantity: z.coerce
      .number({ invalid_type_error: 'Delta quantity must be a whole number' })
      .int('Delta quantity must be a whole number')
      .min(-500_000)
      .max(500_000)
      .optional(),
    saleStartsAt: z.preprocess(emptyToUndefined, z.coerce.date().nullable().optional()),
    saleEndsAt: z.preprocess(emptyToUndefined, z.coerce.date().nullable().optional()),
    isActive: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).optional(),
    reason: z.string().trim().max(255).optional(),
  })
  .refine(
    (data) => !(data.totalQuantity !== undefined && data.deltaQuantity !== undefined),
    { message: 'Provide either totalQuantity or deltaQuantity, not both' },
  );
