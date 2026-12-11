import { apiClient } from './client';
import type { BookingItem, BookingStatus, PaginatedResponse } from '../types/api';

export async function bookTicketsApi(eventId: string, tickets: number): Promise<BookingItem> {
  const res = await apiClient.post<BookingItem>(`/events/${eventId}/book`, { tickets });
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
