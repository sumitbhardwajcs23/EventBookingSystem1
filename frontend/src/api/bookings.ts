import { apiClient } from './client';
import type { BookingItem, BookingStatus, PaginatedResponse } from '../types/api';

export async function bookTicketsApi(
  eventId: string,
  tickets: number,
  options?: { ticketTierId?: string; promoCode?: string },
): Promise<BookingItem> {
  const payload: { tickets: number; ticketTierId?: string; promoCode?: string } = { tickets };
  if (options?.ticketTierId) payload.ticketTierId = options.ticketTierId;
  if (options?.promoCode) payload.promoCode = options.promoCode;
  const res = await apiClient.post<BookingItem>(`/events/${eventId}/book`, payload);
  return res.data;
}

export async function fetchMyBookings(params: {
  status?: BookingStatus;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<BookingItem>> {
  const res = await apiClient.get<PaginatedResponse<BookingItem>>('/bookings/me', { params });
  return res.data;
}

export async function cancelBookingApi(bookingId: string): Promise<BookingItem> {
  const res = await apiClient.post<BookingItem>(`/bookings/${bookingId}/cancel`);
  return res.data;
}
