import type { PrismaClient } from '@prisma/client';

export interface PromotionRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  discountType: string;
  discountValue: number;
  minTickets: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
  isDemo: boolean;
  sortOrder: number;
  createdAt: Date;
}

export interface PromotionsRepository {
  findActive(now?: Date): Promise<PromotionRecord[]>;
}

export class PrismaPromotionsRepository implements PromotionsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findActive(now: Date = new Date()): Promise<PromotionRecord[]> {
    return this.prisma.promotion.findMany({
      where: {
        isActive: true,
        OR: [{ startsAt: null }, { startsAt: { lte: now } }],
        AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] }],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }
}
