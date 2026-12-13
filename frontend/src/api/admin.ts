import { apiClient } from './client';
import type {
  AdminBookingItem,
  AdminPromotionItem,
  AdminPromotionsOverview,
  AdminStats,
  AdminStatsRange,
  AdminUserItem,
  BookingStatus,
  CategoryUtilizationAnalytics,
  InventoryOverview,
  PaginatedResponse,
  PromotionRedemptionItem,
  TicketTierItem,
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
  const res = await apiClient.get<AdminPromotionsOverview>('/admin/promotions');
  return res.data.data;
}

export async function fetchAdminPromotionsOverview(): Promise<AdminPromotionsOverview> {
  const res = await apiClient.get<AdminPromotionsOverview>('/admin/promotions');
  return res.data;
}

export async function fetchPromotionRedemptions(
  id: string,
): Promise<{ promotion: AdminPromotionItem; data: PromotionRedemptionItem[] }> {
  const res = await apiClient.get<{
    promotion: AdminPromotionItem;
    data: PromotionRedemptionItem[];
  }>(`/admin/promotions/${id}/redemptions`);
  return res.data;
}

export interface AdminPromotionPayload {
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
  maxDiscount?: number | null;
  minBookingAmount?: number;
  minTickets?: number;
  totalUsageLimit?: number | null;
  perUserUsageLimit?: number | null;
  applicableCategories?: string[];
  applicableCities?: string[];
  applicableEventIds?: string[];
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

export interface TicketTierCreatePayload {
  eventId: string;
  name: string;
  description?: string;
  price: number;
  totalQuantity: number;
  saleStartsAt?: string | null;
  saleEndsAt?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  reason?: string;
}

export interface TicketTierUpdatePayload {
  name?: string;
  description?: string;
  price?: number;
  totalQuantity?: number;
  deltaQuantity?: number;
  saleStartsAt?: string | null;
  saleEndsAt?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  reason?: string;
}

export async function fetchAdminInventory(eventId?: string): Promise<InventoryOverview> {
  const res = await apiClient.get<InventoryOverview>('/admin/inventory', {
    params: eventId ? { eventId } : undefined,
  });
  return res.data;
}

export async function createTicketTierApi(
  payload: TicketTierCreatePayload,
): Promise<TicketTierItem> {
  const res = await apiClient.post<TicketTierItem>('/admin/inventory/tiers', payload);
  return res.data;
}

export async function updateTicketTierApi(
  tierId: string,
  payload: TicketTierUpdatePayload,
): Promise<TicketTierItem> {
  const res = await apiClient.patch<TicketTierItem>(`/admin/inventory/tiers/${tierId}`, payload);
  return res.data;
}

export async function deleteTicketTierApi(tierId: string): Promise<void> {
  await apiClient.delete(`/admin/inventory/tiers/${tierId}`);
}

export interface CategoryAnalyticsFilterParams {
  dateFrom?: string;
  dateTo?: string;
  category?: string;
  city?: string;
  status?: 'all' | 'upcoming' | 'completed';
}

export async function fetchCategoryUtilizationAnalytics(
  params: CategoryAnalyticsFilterParams = {},
): Promise<CategoryUtilizationAnalytics> {
  const cleanParams: Record<string, string> = {};
  if (params.dateFrom) cleanParams.dateFrom = params.dateFrom;
  if (params.dateTo) cleanParams.dateTo = params.dateTo;
  if (params.category) cleanParams.category = params.category;
  if (params.city) cleanParams.city = params.city;
  if (params.status) cleanParams.status = params.status;

  const res = await apiClient.get<CategoryUtilizationAnalytics>('/admin/analytics/categories', {
    params: cleanParams,
  });
  return res.data;
}
