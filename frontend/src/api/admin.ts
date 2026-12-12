import { apiClient } from './client';
import type {
  AdminBookingItem,
  AdminPromotionItem,
  AdminStats,
  AdminStatsRange,
  AdminUserItem,
  BookingStatus,
  PaginatedResponse,
  UserRole,
} from '../types/api';

export interface AdminBookingsFilterParams {
  status?: BookingStatus | '';
  q?: string;
  eventId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export async function fetchAdminBookings(
  params: AdminBookingsFilterParams,
): Promise<PaginatedResponse<AdminBookingItem>> {
  const cleanParams: Record<string, string | number> = {};
  if (params.status) cleanParams.status = params.status;
  if (params.q) cleanParams.q = params.q;
  if (params.eventId) cleanParams.eventId = params.eventId;
  if (params.dateFrom) cleanParams.dateFrom = params.dateFrom;
  if (params.dateTo) cleanParams.dateTo = params.dateTo;
  if (params.page) cleanParams.page = params.page;
  if (params.limit) cleanParams.limit = params.limit;

  const res = await apiClient.get<PaginatedResponse<AdminBookingItem>>('/admin/bookings', {
    params: cleanParams,
  });
  return res.data;
}

export async function fetchAdminStats(range: AdminStatsRange = '30d'): Promise<AdminStats> {
  const res = await apiClient.get<AdminStats>('/admin/stats', { params: { range } });
  return res.data;
}

export async function fetchAdminUsers(params: {
  q?: string;
  role?: UserRole | '';
  isActive?: '' | 'true' | 'false';
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<AdminUserItem>> {
  const cleanParams: Record<string, string | number> = {};
  if (params.q) cleanParams.q = params.q;
  if (params.role) cleanParams.role = params.role;
  if (params.isActive) cleanParams.isActive = params.isActive;
  if (params.page) cleanParams.page = params.page;
  if (params.limit) cleanParams.limit = params.limit;

  const res = await apiClient.get<PaginatedResponse<AdminUserItem>>('/admin/users', {
    params: cleanParams,
  });
  return res.data;
}

export async function updateAdminUserApi(
  id: string,
  payload: { role?: UserRole; isActive?: boolean },
): Promise<AdminUserItem> {
  const res = await apiClient.patch<AdminUserItem>(`/admin/users/${id}`, payload);
  return res.data;
}

export async function fetchAdminPromotions(): Promise<AdminPromotionItem[]> {
  const res = await apiClient.get<{ data: AdminPromotionItem[] }>('/admin/promotions');
  return res.data.data;
}

export interface AdminPromotionPayload {
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  discountType?: 'PERCENT' | 'FLAT' | 'PERK';
  discountValue?: number;
  minTickets?: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive?: boolean;
  isDemo?: boolean;
  sortOrder?: number;
}

export async function createAdminPromotionApi(
  payload: AdminPromotionPayload,
): Promise<AdminPromotionItem> {
  const res = await apiClient.post<AdminPromotionItem>('/admin/promotions', payload);
  return res.data;
}

export async function updateAdminPromotionApi(
  id: string,
  payload: Partial<AdminPromotionPayload>,
): Promise<AdminPromotionItem> {
  const res = await apiClient.patch<AdminPromotionItem>(`/admin/promotions/${id}`, payload);
  return res.data;
}

export async function deleteAdminPromotionApi(id: string): Promise<void> {
  await apiClient.delete(`/admin/promotions/${id}`);
}
