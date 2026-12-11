import { z } from 'zod';

export const subscribeNewsletterBodySchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address')
    .max(255, 'Email must be at most 255 characters'),
});
