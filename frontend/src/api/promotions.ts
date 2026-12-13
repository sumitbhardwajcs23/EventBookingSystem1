import { apiClient } from './client';
import type { PromotionItem, PromoValidationResult } from '../types/api';

export async function fetchPromotions(): Promise<PromotionItem[]> {
  const res = await apiClient.get<{ data: PromotionItem[] }>('/promotions');
  return res.data.data;
}

export async function validatePromoCodeApi(payload: {
  code: string;
  eventId: string;
  tickets: number;
  ticketTierId?: string;
}): Promise<PromoValidationResult> {
  const res = await apiClient.post<PromoValidationResult>('/promotions/validate', payload);
  return res.data;
}
