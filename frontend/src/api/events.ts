import { apiClient } from './client';
import type {
  EventCategory,
  EventItem,
  EventSortOption,
  PaginatedResponse,
} from '../types/api';

export interface EventSearchParams {
  q?: string;
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  sort?: EventSortOption;
  page?: number;
  limit?: number;
  includePast?: boolean;
}

export interface EventMutationPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  eventDate: string;
  ticketPrice: number;
  totalSeats: number;
}

export function hasActiveSearchFilters(params: EventSearchParams): boolean {
  return Boolean(
    params.q ||
      params.name ||
      params.venue ||
      params.category ||
      params.dateFrom ||
      params.dateTo ||
      (params.minPrice !== undefined && params.minPrice !== '') ||
      (params.maxPrice !== undefined && params.maxPrice !== '') ||
      params.includePast,
  );
}

export async function fetchEvents(
  params: EventSearchParams,
): Promise<PaginatedResponse<EventItem>> {
  const cleanParams: Record<string, string | number | boolean> = {};
  if (params.page) cleanParams.page = params.page;
  if (params.limit) cleanParams.limit = params.limit;
  if (params.sort) cleanParams.sort = params.sort;

  if (hasActiveSearchFilters(params)) {
    if (params.q) cleanParams.q = params.q;
    if (params.name) cleanParams.name = params.name;
    if (params.venue) cleanParams.venue = params.venue;
    if (params.category) cleanParams.category = params.category;
    if (params.dateFrom) cleanParams.dateFrom = params.dateFrom;
    if (params.dateTo) cleanParams.dateTo = params.dateTo;
    if (params.minPrice !== undefined && params.minPrice !== '') {
      cleanParams.minPrice = params.minPrice;
    }
    if (params.maxPrice !== undefined && params.maxPrice !== '') {
      cleanParams.maxPrice = params.maxPrice;
    }
    if (params.includePast) cleanParams.includePast = true;

    const res = await apiClient.get<PaginatedResponse<EventItem>>('/events/search', {
      params: cleanParams,
    });
    return res.data;
  }

  const res = await apiClient.get<PaginatedResponse<EventItem>>('/events', {
    params: cleanParams,
  });
  return res.data;
}

export async function fetchEventById(id: string): Promise<EventItem> {
  const res = await apiClient.get<EventItem>(`/events/${id}`);
  return res.data;
}

export async function createEventApi(payload: EventMutationPayload): Promise<EventItem> {
  const res = await apiClient.post<EventItem>('/events', payload);
  return res.data;
}

export async function updateEventApi(
  id: string,
  payload: Partial<EventMutationPayload>,
): Promise<EventItem> {
  const res = await apiClient.put<EventItem>(`/events/${id}`, payload);
  return res.data;
}

export async function deleteEventApi(id: string): Promise<void> {
  await apiClient.delete(`/events/${id}`);
}

export async function addSeatsApi(id: string, seats: number): Promise<EventItem> {
  const res = await apiClient.post<EventItem>(`/events/${id}/add-seats`, { seats });
  return res.data;
}
