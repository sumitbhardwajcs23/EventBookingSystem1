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
  minTickets: number;
  startsAt: string | null;
  expiresAt: string | null;
  isDemo: boolean;
}

export class PromotionsService {
  constructor(private readonly promotionsRepository: PromotionsRepository) {}

  async listActivePromotions(): Promise<{ data: PublicPromotion[] }> {
    const rows = await this.promotionsRepository.findActive(new Date());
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
        minTickets: p.minTickets,
        startsAt: p.startsAt ? p.startsAt.toISOString() : null,
        expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
        isDemo: p.isDemo,
      })),
    };
  }
}
