import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://postgres:postgres@localhost:5432/ticketing'),
  TEST_DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(16).default('dev-jwt-secret-change-in-production-1234'),
  JWT_EXPIRES_IN: z.string().default('1h'),
  BCRYPT_COST: z.coerce.number().int().min(10).max(12).default(10),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  ADMIN_EMAIL: z.string().email().default('admin@example.com'),
  ADMIN_PASSWORD: z.string().min(8).default('ChangeMe123'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
}

export const config = parsed.data;
export type AppConfig = typeof config;
