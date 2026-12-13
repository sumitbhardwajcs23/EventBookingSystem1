import { apiClient } from './client';
import type {
  CategoryItem,
  EventCategory,
  EventItem,
  EventSortOption,
  PaginatedResponse,
  TicketTierItem,
} from '../types/api';

export interface EventSearchParams {
  q?: string;
  name?: string;
  venue?: string;
  city?: string;
  category?: EventCategory | '';
  categories?: string;
  featured?: boolean;
  availableOnly?: boolean;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  sort?: EventSortOption;
  page?: number;
  limit?: number;
  includePast?: boolean;
  includeUnpublished?: boolean;
}

export interface EventMutationPayload {
  eventCode: string;
  name: string;
  description?: string;
  venue: string;
  address?: string;
  city?: string;
  category: EventCategory;
  organizer?: string;
  imageUrl?: string | null;
  isFeatured?: boolean;
  isPublished?: boolean;
  isDemo?: boolean;
  eventDate: string;
  ticketPrice: number;
  totalSeats: number;
}

export function hasActiveSearchFilters(params: EventSearchParams): boolean {
  return Boolean(
    params.q ||
      params.name ||
      params.venue ||
      params.city ||
      params.category ||
      params.categories ||
      params.featured ||
      params.availableOnly ||
      params.sort === 'trending' ||
      params.dateFrom ||
      params.dateTo ||
      (params.minPrice !== undefined && params.minPrice !== '') ||
      (params.maxPrice !== undefined && params.maxPrice !== '') ||
      params.includePast ||
      params.includeUnpublished,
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
    if (params.city) cleanParams.city = params.city;
    if (params.category) cleanParams.category = params.category;
    if (params.categories) cleanParams.categories = params.categories;
    if (params.featured) cleanParams.featured = true;
    if (params.availableOnly) cleanParams.availableOnly = true;
    if (params.dateFrom) cleanParams.dateFrom = params.dateFrom;
    if (params.dateTo) cleanParams.dateTo = params.dateTo;
    if (params.minPrice !== undefined && params.minPrice !== '') {
      cleanParams.minPrice = params.minPrice;
    }
    if (params.maxPrice !== undefined && params.maxPrice !== '') {
      cleanParams.maxPrice = params.maxPrice;
    }
    if (params.includePast) cleanParams.includePast = true;
    if (params.includeUnpublished) cleanParams.includeUnpublished = true;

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

export async function fetchEventCities(): Promise<string[]> {
  const res = await apiClient.get<{ cities: string[] }>('/events/cities');
  return res.data.cities;
}

export async function fetchEventById(id: string): Promise<EventItem> {
  const res = await apiClient.get<EventItem>(`/events/${id}`);
  return res.data;
}

export async function fetchEventTiers(eventId: string): Promise<TicketTierItem[]> {
  const res = await apiClient.get<{ data: TicketTierItem[] }>(`/events/${eventId}/tiers`);
  return res.data.data;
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

export async function fetchCategories(includeInactive = false): Promise<CategoryItem[]> {
  const res = await apiClient.get<{ data: CategoryItem[] }>('/categories', {
    params: includeInactive ? { includeInactive: 'true' } : undefined,
  });
  return res.data.data;
}

export async function createCategoryApi(payload: {
  slug: string;
  name: string;
  sortOrder?: number;
}): Promise<CategoryItem> {
  const res = await apiClient.post<CategoryItem>('/categories', payload);
  return res.data;
}

export async function updateCategoryApi(
  slug: string,
  payload: { name?: string; isActive?: boolean; sortOrder?: number },
): Promise<CategoryItem> {
  const res = await apiClient.patch<CategoryItem>(`/categories/${slug}`, payload);
  return res.data;
}
