import { z } from 'zod';

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
}

export const adminStatsQuerySchema = z.object({
  range: z.enum(['7d', '30d', '90d']).default('30d'),
});

export const adminBookingsQuerySchema = z.object({
  status: z.preprocess(emptyToUndefined, z.enum(['confirmed', 'cancelled']).optional()),
  q: z.preprocess(emptyToUndefined, z.string().trim().min(1).max(150).optional()),
  eventId: z.preprocess(emptyToUndefined, z.string().uuid('Invalid event ID').optional()),
  dateFrom: z.preprocess(emptyToUndefined, z.coerce.date().optional()),
  dateTo: z.preprocess((value) => {
    const cleaned = emptyToUndefined(value);
    if (typeof cleaned === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(cleaned.trim())) {
      return `${cleaned.trim()}T23:59:59.999Z`;
    }
    return cleaned;
  }, z.coerce.date().optional()),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const adminUsersQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().min(1).max(150).optional()),
  role: z.preprocess(emptyToUndefined, z.enum(['USER', 'ADMIN']).optional()),
  isActive: z.preprocess(
    emptyToUndefined,
    z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
  ),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const adminUserIdParamsSchema = z.object({
  id: z.string().uuid('Invalid user ID'),
});

export const updateAdminUserBodySchema = z
  .object({
    role: z.enum(['USER', 'ADMIN']).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((v) => v.role !== undefined || v.isActive !== undefined, {
    message: 'At least one field (role or isActive) is required',
  });

export const promotionIdParamsSchema = z.object({
  id: z.string().uuid('Invalid promotion ID'),
});

export const createPromotionBodySchema = z
  .object({
    code: z.string().trim().min(2, 'Code must be at least 2 characters').max(40).toUpperCase(),
    title: z.string().trim().min(2, 'Title is required').max(120),
    description: z.string().trim().max(500).default(''),
    badgeText: z.string().trim().min(1, 'Badge text is required').max(50),
    discountLabel: z.string().trim().min(1, 'Discount label is required').max(60),
    discountType: z.enum(['percentage', 'fixed']).default('percentage'),
    discountValue: z.coerce.number().int().min(0).max(100000).default(0),
    maxDiscount: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(1_000_000).nullable().optional()),
    minBookingAmount: z.coerce.number().min(0).max(1_000_000).default(0),
    minTickets: z.coerce.number().int().min(1).max(100).default(1),
    totalUsageLimit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(1_000_000).nullable().optional()),
    perUserUsageLimit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(10_000).nullable().optional()),
    applicableCategories: z.array(z.string().trim().toLowerCase().min(1)).default([]),
    applicableCities: z.array(z.string().trim().min(1)).default([]),
    applicableEventIds: z.array(z.string().uuid('Invalid event ID')).default([]),
    startsAt: z.preprocess(emptyToUndefined, z.coerce.date().nullable().optional()),
    expiresAt: z.preprocess(emptyToUndefined, z.coerce.date().nullable().optional()),
    isActive: z.boolean().default(true),
    isDemo: z.boolean().default(false),
    sortOrder: z.coerce.number().int().min(0).default(0),
  })
  .refine(
    (v) => !(v.discountType === 'percentage' && v.discountValue > 100),
    { message: 'Percentage discount cannot exceed 100%', path: ['discountValue'] },
  )
  .refine(
    (v) => !(v.startsAt && v.expiresAt && v.startsAt.getTime() > v.expiresAt.getTime()),
    { message: 'Start date cannot be after expiry date', path: ['expiresAt'] },
  );

export const updatePromotionBodySchema = z
  .object({
    code: z.string().trim().min(2).max(40).toUpperCase().optional(),
    title: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(500).optional(),
    badgeText: z.string().trim().min(1).max(50).optional(),
    discountLabel: z.string().trim().min(1).max(60).optional(),
    discountType: z.enum(['percentage', 'fixed']).optional(),
    discountValue: z.coerce.number().int().min(0).max(100000).optional(),
    maxDiscount: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(1_000_000).nullable().optional()),
    minBookingAmount: z.coerce.number().min(0).max(1_000_000).optional(),
    minTickets: z.coerce.number().int().min(1).max(100).optional(),
    totalUsageLimit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(1_000_000).nullable().optional()),
    perUserUsageLimit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(10_000).nullable().optional()),
    applicableCategories: z.array(z.string().trim().toLowerCase().min(1)).optional(),
    applicableCities: z.array(z.string().trim().min(1)).optional(),
    applicableEventIds: z.array(z.string().uuid('Invalid event ID')).optional(),
    startsAt: z.preprocess(emptyToUndefined, z.coerce.date().nullable().optional()),
    expiresAt: z.preprocess(emptyToUndefined, z.coerce.date().nullable().optional()),
    isActive: z.boolean().optional(),
    isDemo: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).optional(),
  })
  .refine(
    (v) => !(v.discountType === 'percentage' && v.discountValue !== undefined && v.discountValue > 100),
    { message: 'Percentage discount cannot exceed 100%', path: ['discountValue'] },
  );

export const categoryAnalyticsQuerySchema = z
  .object({
    dateFrom: z.preprocess(emptyToUndefined, z.coerce.date().optional()),
    dateTo: z.preprocess((value) => {
      const cleaned = emptyToUndefined(value);
      if (typeof cleaned === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(cleaned.trim())) {
        return `${cleaned.trim()}T23:59:59.999Z`;
      }
      return cleaned;
    }, z.coerce.date().optional()),
    category: z.preprocess(emptyToUndefined, z.string().trim().toLowerCase().min(1).max(50).optional()),
    city: z.preprocess(emptyToUndefined, z.string().trim().min(1).max(100).optional()),
    status: z.preprocess(
      emptyToUndefined,
      z.enum(['all', 'upcoming', 'completed']).default('all'),
    ),
  })
  .refine((v) => !(v.dateFrom && v.dateTo && v.dateFrom.getTime() > v.dateTo.getTime()), {
    message: 'dateFrom cannot be after dateTo',
    path: ['dateTo'],
  });
