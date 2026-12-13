import { SystemClock, type Clock } from '../../domain/clock';
import { NotFoundError } from '../../domain/errors';
import { evaluatePromotionEligibility } from './promo-evaluator';
import type { PromotionsRepository } from './promotions.repository';

export interface PublicPromotion {
  id: string;
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  discountType: string;
  discountValue: number;
  maxDiscount: number | null;
  minBookingAmount: number;
  minTickets: number;
  totalUsageLimit: number | null;
  perUserUsageLimit: number | null;
  applicableCategories: string[];
  applicableCities: string[];
  applicableEventIds: string[];
  startsAt: string | null;
  expiresAt: string | null;
  isDemo: boolean;
}

export interface PromoValidationResponse {
  valid: boolean;
  promotionId: string;
  promoCode: string;
  title: string;
  discountType: string;
  discountValue: number;
  subtotal: number;
  discountAmount: number;
  finalTotal: number;
  message: string;
}

function centsToDecimal(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

export class PromotionsService {
  constructor(
    private readonly promotionsRepository: PromotionsRepository,
    private readonly clock: Clock = new SystemClock(),
  ) {}

  async listActivePromotions(): Promise<{ data: PublicPromotion[] }> {
    const rows = await this.promotionsRepository.findActive(this.clock.now());
    return {
      data: rows.map((p) => ({
        id: p.id,
        code: p.code,
        title: p.title,
        description: p.description,
        badgeText: p.badgeText,
        discountLabel: p.discountLabel,
        discountType: p.discountType,
        discountValue: p.discountValue,
        maxDiscount: p.maxDiscountCents !== null ? centsToDecimal(p.maxDiscountCents) : null,
        minBookingAmount: centsToDecimal(p.minBookingAmountCents),
        minTickets: p.minTickets,
        totalUsageLimit: p.totalUsageLimit,
        perUserUsageLimit: p.perUserUsageLimit,
        applicableCategories: p.applicableCategories,
        applicableCities: p.applicableCities,
        applicableEventIds: p.applicableEventIds,
        startsAt: p.startsAt ? p.startsAt.toISOString() : null,
        expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
        isDemo: p.isDemo,
      })),
    };
  }

  async validatePromoCode(
    userId: string | undefined,
    input: { code: string; eventId: string; tickets: number; ticketTierId?: string },
  ): Promise<PromoValidationResponse> {
    const ctx = await this.promotionsRepository.findValidationContext({
      code: input.code,
      eventId: input.eventId,
      ...(input.ticketTierId ? { ticketTierId: input.ticketTierId } : {}),
      ...(userId ? { userId } : {}),
    });

    if (!ctx.event || ctx.event.deletedAt !== null || !ctx.event.isPublished) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }

    const unitPriceCents =
      input.ticketTierId && ctx.tierPriceCents !== null
        ? ctx.tierPriceCents
        : ctx.event.priceCents;

    const subtotalCents = unitPriceCents * input.tickets;
    const evaluated = evaluatePromotionEligibility({
      promotion: ctx.promotion,
      event: ctx.event,
      tickets: input.tickets,
      subtotalCents,
      now: this.clock.now(),
      globalRedemptions: ctx.globalRedemptions,
      userRedemptions: ctx.userRedemptions,
    });

    return {
      valid: true,
      promotionId: evaluated.promotionId,
      promoCode: evaluated.promoCode,
      title: evaluated.title,
      discountType: evaluated.discountType,
      discountValue: evaluated.discountValue,
      subtotal: centsToDecimal(evaluated.subtotalCents),
      discountAmount: centsToDecimal(evaluated.discountCents),
      finalTotal: centsToDecimal(evaluated.finalTotalCents),
      message: 'Promo code applied successfully.',
    };
  }
}
