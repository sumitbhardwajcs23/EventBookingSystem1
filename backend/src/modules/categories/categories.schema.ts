import { z } from 'zod';

export const categorySlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(50),
});

export const listCategoriesQuerySchema = z.object({
  includeInactive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export const createCategoryBodySchema = z.object({
  slug: z
    .string({ required_error: 'Category slug is required' })
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]+$/, 'Slug may contain only lowercase letters, numbers, hyphens, underscores')
    .min(2)
    .max(50),
  name: z.string({ required_error: 'Category name is required' }).trim().min(2).max(80),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const updateCategoryBodySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});
