import { PrismaClient } from '@prisma/client';

export function createTestPrisma(): PrismaClient {
  const url =
    process.env.TEST_DATABASE_URL ??
    process.env.DATABASE_URL ??
    'postgresql://postgres:postgres@localhost:5432/ticketing_test';

  return new PrismaClient({
    datasources: {
      db: { url },
    },
  });
}

export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "promotion_redemptions", "inventory_adjustments", "ticket_tiers", "bookings", "events", "users", "promotions", "newsletter_subscriptions" RESTART IDENTITY CASCADE',
  );
}
