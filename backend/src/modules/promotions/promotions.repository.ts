import type { PrismaClient } from '@prisma/client';

export interface PromotionRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  minTickets: number;
  isActive: boolean;
  isDemo: boolean;
  sortOrder: number;
  createdAt: Date;
}

export interface PromotionsRepository {
  findActive(): Promise<PromotionRecord[]>;
}

export class PrismaPromotionsRepository implements PromotionsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findActive(): Promise<PromotionRecord[]> {
    return this.prisma.promotion.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }
}
