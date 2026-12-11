import type { PromotionsRepository } from './promotions.repository';

export interface PublicPromotion {
  id: string;
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  minTickets: number;
  isDemo: boolean;
}

export class PromotionsService {
  constructor(private readonly promotionsRepository: PromotionsRepository) {}

  async listActivePromotions(): Promise<{ data: PublicPromotion[] }> {
    const rows = await this.promotionsRepository.findActive();
    return {
      data: rows.map((p) => ({
        id: p.id,
        code: p.code,
        title: p.title,
        description: p.description,
        badgeText: p.badgeText,
        discountLabel: p.discountLabel,
        minTickets: p.minTickets,
        isDemo: p.isDemo,
      })),
    };
  }
}
