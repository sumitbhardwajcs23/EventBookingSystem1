import { apiClient } from './client';
import type { NewsletterSubscribeResponse } from '../types/api';

export async function subscribeNewsletterApi(
  email: string,
): Promise<NewsletterSubscribeResponse> {
  const res = await apiClient.post<NewsletterSubscribeResponse>('/newsletter/subscribe', {
    email,
  });
  return res.data;
}
