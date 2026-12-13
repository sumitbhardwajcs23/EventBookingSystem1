import { ConflictError, NotFoundError } from '../../domain/errors';

export interface EvaluablePromotion {
  id: string;
  code: string;
  title: string;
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
}

export interface EvaluableEvent {
  id: string;
  category: string;
  city: string;
}

export interface PromoEvaluationResult {
  promotionId: string;
  promoCode: string;
  title: string;
  discountType: string;
  discountValue: number;
  subtotalCents: number;
  discountCents: number;
  finalTotalCents: number;
}

export function evaluatePromotionEligibility(params: {
  promotion: EvaluablePromotion | null;
  event: EvaluableEvent;
  tickets: number;
  subtotalCents: number;
  now: Date;
  globalRedemptions: number;
  userRedemptions: number | null;
}): PromoEvaluationResult {
  const { promotion, event, tickets, subtotalCents, now, globalRedemptions, userRedemptions } =
    params;

  if (!promotion) {
    throw new NotFoundError('Invalid promo code.', 'INVALID_PROMO_CODE');
  }

  if (!promotion.isActive) {
    throw new ConflictError('This offer is currently inactive.', 'PROMO_INACTIVE');
  }

  if (promotion.startsAt && promotion.startsAt.getTime() > now.getTime()) {
    throw new ConflictError('This offer is not active yet.', 'PROMO_NOT_STARTED');
  }

  if (promotion.expiresAt && promotion.expiresAt.getTime() < now.getTime()) {
    throw new ConflictError('Offer expired.', 'PROMO_EXPIRED');
  }

  if (
    promotion.applicableEventIds.length > 0 &&
    !promotion.applicableEventIds.includes(event.id)
  ) {
    throw new ConflictError('Offer not applicable to this event.', 'PROMO_NOT_APPLICABLE');
  }

  if (
    promotion.applicableCategories.length > 0 &&
    !promotion.applicableCategories.some(
      (cat) => cat.toLowerCase() === event.category.toLowerCase(),
    )
  ) {
    throw new ConflictError('Offer not applicable to this event.', 'PROMO_NOT_APPLICABLE');
  }

  if (
    promotion.applicableCities.length > 0 &&
    !promotion.applicableCities.some(
      (city) => city.toLowerCase() === event.city.toLowerCase(),
    )
  ) {
    throw new ConflictError('Offer not applicable to this event.', 'PROMO_NOT_APPLICABLE');
  }

  if (tickets < promotion.minTickets) {
    throw new ConflictError(
      `Minimum ${promotion.minTickets} ticket(s) required for this offer.`,
      'PROMO_MIN_TICKETS',
    );
  }

  if (subtotalCents < promotion.minBookingAmountCents) {
    throw new ConflictError('Minimum booking amount not met.', 'PROMO_MIN_AMOUNT');
  }

  if (promotion.totalUsageLimit !== null && globalRedemptions >= promotion.totalUsageLimit) {
    throw new ConflictError('Usage limit reached.', 'PROMO_USAGE_LIMIT_REACHED');
  }

  if (
    promotion.perUserUsageLimit !== null &&
    userRedemptions !== null &&
    userRedemptions >= promotion.perUserUsageLimit
  ) {
    throw new ConflictError('Usage limit reached.', 'PROMO_USER_LIMIT_REACHED');
  }

  let rawDiscountCents = 0;
  if (promotion.discountType === 'fixed') {
    rawDiscountCents = Math.max(0, promotion.discountValue * 100);
  } else {
    rawDiscountCents = Math.floor((subtotalCents * Math.max(0, promotion.discountValue)) / 100);
  }

  if (promotion.maxDiscountCents !== null && promotion.maxDiscountCents >= 0) {
    rawDiscountCents = Math.min(rawDiscountCents, promotion.maxDiscountCents);
  }

  const discountCents = Math.min(subtotalCents, Math.max(0, rawDiscountCents));
  const finalTotalCents = Math.max(0, subtotalCents - discountCents);

  return {
    promotionId: promotion.id,
    promoCode: promotion.code,
    title: promotion.title,
    discountType: promotion.discountType,
    discountValue: promotion.discountValue,
    subtotalCents,
    discountCents,
    finalTotalCents,
  };
}
