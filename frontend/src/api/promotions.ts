import { apiClient } from './client';
import type { PromotionItem } from '../types/api';

export async function fetchPromotions(): Promise<PromotionItem[]> {
  const res = await apiClient.get<{ data: PromotionItem[] }>('/promotions');
  return res.data.data;
}
