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
  maxDiscountCents: number | null;
  minBookingAmountCents: number;
  minTickets: number;
  totalUsageLimit: number | null;
  perUserUsageLimit: number | null;
  applicableCategories: string[];
  applicableCities: string[];
  applicableEventIds: string[];
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
  isDemo: boolean;
  sortOrder: number;
  createdAt: Date;
}

export interface PromoValidationContext {
  promotion: PromotionRecord | null;
  event: {
    id: string;
    category: string;
    city: string;
    priceCents: number;
    deletedAt: Date | null;
    isPublished: boolean;
  } | null;
  tierPriceCents: number | null;
  globalRedemptions: number;
  userRedemptions: number | null;
}

export interface PromotionsRepository {
  findActive(now?: Date): Promise<PromotionRecord[]>;
  findValidationContext(input: {
    code: string;
    eventId: string;
    ticketTierId?: string;
    userId?: string;
  }): Promise<PromoValidationContext>;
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

  async findValidationContext(input: {
    code: string;
    eventId: string;
    ticketTierId?: string;
    userId?: string;
  }): Promise<PromoValidationContext> {
    const [promotion, event, tier] = await this.prisma.$transaction([
      this.prisma.promotion.findFirst({
        where: { code: { equals: input.code.trim(), mode: 'insensitive' } },
      }),
      this.prisma.event.findUnique({
        where: { id: input.eventId },
        select: {
          id: true,
          category: true,
          city: true,
          priceCents: true,
          deletedAt: true,
          isPublished: true,
        },
      }),
      input.ticketTierId
        ? this.prisma.ticketTier.findFirst({
            where: { id: input.ticketTierId, eventId: input.eventId },
            select: { priceCents: true },
          })
        : this.prisma.ticketTier.findFirst({ where: { id: '00000000-0000-0000-0000-000000000000' }, select: { priceCents: true } }),
    ]);

    if (!promotion) {
      return {
        promotion: null,
        event,
        tierPriceCents: tier?.priceCents ?? null,
        globalRedemptions: 0,
        userRedemptions: input.userId ? 0 : null,
      };
    }

    const [globalRedemptions, userRedemptions] = await this.prisma.$transaction([
      this.prisma.promotionRedemption.count({
        where: { promotionId: promotion.id, status: 'APPLIED' },
      }),
      input.userId
        ? this.prisma.promotionRedemption.count({
            where: { promotionId: promotion.id, userId: input.userId, status: 'APPLIED' },
          })
        : this.prisma.promotionRedemption.count({
            where: { id: '00000000-0000-0000-0000-000000000000' },
          }),
    ]);

    return {
      promotion,
      event,
      tierPriceCents: input.ticketTierId ? (tier?.priceCents ?? null) : null,
      globalRedemptions,
      userRedemptions: input.userId ? userRedemptions : null,
    };
  }
}
