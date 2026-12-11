import { apiClient } from './client';
import type { AdminBookingItem, AdminStats, BookingStatus, PaginatedResponse } from '../types/api';

export async function fetchAdminBookings(params: {
  status?: BookingStatus;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<AdminBookingItem>> {
  const res = await apiClient.get<PaginatedResponse<AdminBookingItem>>('/admin/bookings', {
    params,
  });
  return res.data;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const res = await apiClient.get<AdminStats>('/admin/stats');
  return res.data;
}
