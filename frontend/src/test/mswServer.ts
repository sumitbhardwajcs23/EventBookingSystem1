import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type {
  AdminBookingItem,
  BookingItem,
  CategoryItem,
  EventItem,
  UserProfile,
} from '../types/api';

const API_BASE = 'http://localhost:4000/api';

export const mockRegularUser: UserProfile = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Asha Rao',
  email: 'asha@example.com',
  role: 'USER',
};

export const mockAdminUser: UserProfile = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Raj Admin',
  email: 'admin@example.com',
  role: 'ADMIN',
};

const defaultCategories = (): CategoryItem[] => [
  { slug: 'concert', name: 'Concerts', isActive: true, sortOrder: 1 },
  { slug: 'sports', name: 'Sports', isActive: true, sortOrder: 2 },
  { slug: 'theatre', name: 'Theatre', isActive: true, sortOrder: 3 },
  { slug: 'conference', name: 'Conferences', isActive: true, sortOrder: 4 },
  { slug: 'movies', name: 'Movies & Shows', isActive: true, sortOrder: 5 },
  { slug: 'arts', name: 'Arts & Culture', isActive: true, sortOrder: 6 },
  { slug: 'others', name: 'Others', isActive: true, sortOrder: 7 },
];

const defaultEvents = (): EventItem[] => [
  {
    id: 'e1111111-1111-4111-8111-111111111111',
    eventCode: 'CON-001',
    name: 'Indie Rock Night',
    description: 'An electrifying evening featuring top independent bands live on stage.',
    venue: 'JLN Stadium, Delhi',
    address: 'Bhishma Pitamah Marg, Pragati Vihar, New Delhi',
    city: 'Delhi',
    category: 'concert',
    imageUrl: '/images/event-concert.jpg',
    isFeatured: true,
    eventDate: new Date(Date.now() + 14 * 86400_000).toISOString(),
    ticketPrice: 1499,
    totalSeats: 200,
    seatsAvailable: 137,
  },
  {
    id: 'e2222222-2222-4222-8222-222222222222',
    eventCode: 'CON-002',
    name: 'Sufi Evening',
    description: 'Soulful acoustic Sufi melodies under warm lantern lights.',
    venue: 'Kamani Auditorium, Delhi',
    address: '1 Copernicus Marg, Mandi House, New Delhi',
    city: 'Delhi',
    category: 'concert',
    imageUrl: '/images/event-sufi.jpg',
    isFeatured: true,
    eventDate: new Date(Date.now() + 7 * 86400_000).toISOString(),
    ticketPrice: 999,
    totalSeats: 10,
    seatsAvailable: 5,
  },
  {
    id: 'e3333333-3333-4333-8333-333333333333',
    eventCode: 'SOL-001',
    name: 'Midnight Jazz Session',
    description: 'Intimate late-night jazz showcase with guest soloists.',
    venue: 'Blue Frog, Mumbai',
    address: 'Mathuradas Mills Compound, Lower Parel, Mumbai',
    city: 'Mumbai',
    category: 'concert',
    imageUrl: '/images/event-concert.jpg',
    isFeatured: false,
    eventDate: new Date(Date.now() + 10 * 86400_000).toISOString(),
    ticketPrice: 1200,
    totalSeats: 50,
    seatsAvailable: 0,
  },
  {
    id: 'e4444444-4444-4444-8444-444444444444',
    eventCode: 'PAST-001',
    name: 'Already Started Gala',
    description: 'Opening night drama performance.',
    venue: 'Prithvi Theatre, Mumbai',
    address: '20 Janki Kutir, Juhu Church Rd, Mumbai',
    city: 'Mumbai',
    category: 'theatre',
    imageUrl: '/images/event-theatre.jpg',
    isFeatured: false,
    eventDate: new Date(Date.now() - 3600_000).toISOString(),
    ticketPrice: 800,
    totalSeats: 80,
    seatsAvailable: 12,
  },
];

const defaultBookings = (): BookingItem[] => [
  {
    id: 'b1111111-1111-4111-8111-111111111111',
    eventId: 'e1111111-1111-4111-8111-111111111111',
    event: {
      name: 'Indie Rock Night',
      venue: 'JLN Stadium, Delhi',
      eventDate: new Date(Date.now() + 14 * 86400_000).toISOString(),
      eventCode: 'CON-001',
    },
    tickets: 2,
    unitPrice: 1499,
    totalPrice: 2998,
    bookedAt: new Date(Date.now() - 86400_000).toISOString(),
    status: 'confirmed',
    cancelledAt: null,
    canCancel: true,
  },
];

export const mockDb = {
  events: defaultEvents(),
  bookings: defaultBookings(),
  categories: defaultCategories(),
};

export function resetMockDb(): void {
  mockDb.events = defaultEvents();
  mockDb.bookings = defaultBookings();
  mockDb.categories = defaultCategories();
}

export const handlers = [
  http.post(`${API_BASE}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as { name: string; email: string; password: string };
    if (body.email.toLowerCase() === 'taken@example.com') {
      return HttpResponse.json(
        { error: { code: 'EMAIL_EXISTS', message: 'Email exists', details: [] } },
        { status: 409 },
      );
    }
    return HttpResponse.json(
      {
        user: {
          id: mockRegularUser.id,
          name: body.name,
          email: body.email.toLowerCase(),
          role: 'USER',
        },
      },
      { status: 201 },
    );
  }),

  http.post(`${API_BASE}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string };
    if (body.email.toLowerCase() === mockAdminUser.email && body.password === 'AdminPass1') {
      return HttpResponse.json({
        token: 'mock-admin-jwt',
        expiresIn: 3600,
        user: mockAdminUser,
      });
    }
    if (body.email.toLowerCase() === mockRegularUser.email && body.password === 'Password1') {
      return HttpResponse.json({
        token: 'mock-user-jwt',
        expiresIn: 3600,
        user: mockRegularUser,
      });
    }
    return HttpResponse.json(
      { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.', details: [] } },
      { status: 401 },
    );
  }),

  http.get(`${API_BASE}/auth/me`, ({ request }) => {
    const auth = request.headers.get('authorization');
    if (auth?.includes('mock-admin-jwt')) {
      return HttpResponse.json({ user: mockAdminUser });
    }
    if (auth?.includes('mock-user-jwt')) {
      return HttpResponse.json({ user: mockRegularUser });
    }
    return HttpResponse.json(
      { error: { code: 'UNAUTHENTICATED', message: 'Authentication required', details: [] } },
      { status: 401 },
    );
  }),

  http.get(`${API_BASE}/categories`, ({ request }) => {
    const url = new URL(request.url);
    const includeInactive = url.searchParams.get('includeInactive') === 'true';
    const data = includeInactive
      ? mockDb.categories
      : mockDb.categories.filter((c) => c.isActive);
    return HttpResponse.json({ data });
  }),

  http.post(`${API_BASE}/categories`, async ({ request }) => {
    const body = (await request.json()) as { slug: string; name: string; sortOrder?: number };
    const created: CategoryItem = {
      slug: body.slug.toLowerCase(),
      name: body.name,
      isActive: true,
      sortOrder: body.sortOrder ?? 99,
    };
    mockDb.categories.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch(`${API_BASE}/categories/:slug`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<CategoryItem>;
    const cat = mockDb.categories.find((c) => c.slug === params.slug);
    if (!cat) {
      return HttpResponse.json(
        { error: { code: 'CATEGORY_NOT_FOUND', message: 'Not found', details: [] } },
        { status: 404 },
      );
    }
    Object.assign(cat, body);
    return HttpResponse.json(cat);
  }),

  http.get(`${API_BASE}/events/cities`, () => {
    const cities = Array.from(
      new Set(mockDb.events.map((e) => e.city).filter(Boolean)),
    ).sort();
    return HttpResponse.json({ cities });
  }),

  http.get(`${API_BASE}/events`, ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') ?? '1');
    const limit = Number(url.searchParams.get('limit') ?? '12');
    const items = mockDb.events.slice((page - 1) * limit, page * limit);
    return HttpResponse.json({
      data: items,
      page,
      limit,
      total: mockDb.events.length,
      totalPages: Math.max(1, Math.ceil(mockDb.events.length / limit)),
    });
  }),

  http.get(`${API_BASE}/events/search`, ({ request }) => {
    const url = new URL(request.url);
    const q = url.searchParams.get('q')?.toLowerCase() ?? '';
    const category = url.searchParams.get('category') ?? '';
    const city = url.searchParams.get('city')?.toLowerCase() ?? '';
    const featured = url.searchParams.get('featured') === 'true';
    const minPrice = url.searchParams.get('minPrice');
    const maxPrice = url.searchParams.get('maxPrice');

    const filtered = mockDb.events.filter((e) => {
      if (
        q &&
        !e.name.toLowerCase().includes(q) &&
        !e.venue.toLowerCase().includes(q) &&
        !e.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (category && e.category !== category) return false;
      if (city && e.city.toLowerCase() !== city) return false;
      if (featured && !e.isFeatured) return false;
      if (minPrice && e.ticketPrice < Number(minPrice)) return false;
      if (maxPrice && e.ticketPrice > Number(maxPrice)) return false;
      return true;
    });

    return HttpResponse.json({
      data: filtered,
      page: 1,
      limit: 12,
      total: filtered.length,
      totalPages: 1,
    });
  }),

  http.get(`${API_BASE}/events/:id`, ({ params }) => {
    const ev = mockDb.events.find((e) => e.id === params.id);
    if (!ev) {
      return HttpResponse.json(
        { error: { code: 'EVENT_NOT_FOUND', message: 'Event not found', details: [] } },
        { status: 404 },
      );
    }
    return HttpResponse.json(ev);
  }),

  http.post(`${API_BASE}/events/:id/book`, async ({ params, request }) => {
    const body = (await request.json()) as { tickets: number };
    const event = mockDb.events.find((e) => e.id === params.id);
    if (!event) {
      return HttpResponse.json(
        { error: { code: 'EVENT_NOT_FOUND', message: 'Not found', details: [] } },
        { status: 404 },
      );
    }
    if (event.seatsAvailable < body.tickets) {
      return HttpResponse.json(
        { error: { code: 'INSUFFICIENT_SEATS', message: 'Not enough seats', details: [] } },
        { status: 409 },
      );
    }
    event.seatsAvailable -= body.tickets;
    const booking: BookingItem = {
      id: `b-${Date.now()}`,
      eventId: event.id,
      event: {
        name: event.name,
        venue: event.venue,
        eventDate: event.eventDate,
        eventCode: event.eventCode,
      },
      tickets: body.tickets,
      unitPrice: event.ticketPrice,
      totalPrice: event.ticketPrice * body.tickets,
      bookedAt: new Date().toISOString(),
      status: 'confirmed',
      cancelledAt: null,
      canCancel: true,
    };
    mockDb.bookings.unshift(booking);
    return HttpResponse.json(booking, { status: 201 });
  }),

  http.get(`${API_BASE}/bookings/me`, () => {
    return HttpResponse.json({
      data: mockDb.bookings,
      page: 1,
      limit: 12,
      total: mockDb.bookings.length,
      totalPages: 1,
    });
  }),

  http.post(`${API_BASE}/bookings/:id/cancel`, ({ params }) => {
    const booking = mockDb.bookings.find((b) => b.id === params.id);
    if (!booking) {
      return HttpResponse.json(
        { error: { code: 'BOOKING_NOT_FOUND', message: 'Not found', details: [] } },
        { status: 404 },
      );
    }
    booking.status = 'cancelled';
    booking.cancelledAt = new Date().toISOString();
    booking.canCancel = false;
    return HttpResponse.json(booking);
  }),

  http.get(`${API_BASE}/admin/stats`, () => {
    const confirmed = mockDb.bookings.filter((b) => b.status === 'confirmed');
    return HttpResponse.json({
      totalEvents: mockDb.events.length,
      upcomingEvents: mockDb.events.filter((e) => new Date(e.eventDate).getTime() > Date.now()).length,
      totalBookings: mockDb.bookings.length,
      confirmedBookings: confirmed.length,
      totalTicketsSold: confirmed.reduce((sum, b) => sum + b.tickets, 0),
      totalRevenue: confirmed.reduce((sum, b) => sum + b.totalPrice, 0),
      categoryBreakdown: [{ category: 'concert', eventCount: 3 }],
    });
  }),

  http.get(`${API_BASE}/admin/bookings`, () => {
    const items: AdminBookingItem[] = mockDb.bookings.map((b) => ({
      id: b.id,
      eventId: b.eventId,
      userId: mockRegularUser.id,
      user: {
        id: mockRegularUser.id,
        name: mockRegularUser.name,
        email: mockRegularUser.email,
      },
      event: {
        id: b.eventId,
        eventCode: b.event.eventCode,
        name: b.event.name,
        venue: b.event.venue,
        city: 'Delhi',
        eventDate: b.event.eventDate,
      },
      tickets: b.tickets,
      unitPrice: b.unitPrice,
      totalPrice: b.totalPrice,
      status: b.status,
      bookedAt: b.bookedAt,
      cancelledAt: b.cancelledAt,
    }));
    return HttpResponse.json({
      data: items,
      page: 1,
      limit: 15,
      total: items.length,
      totalPages: 1,
    });
  }),

  http.post(`${API_BASE}/events`, async ({ request }) => {
    const body = (await request.json()) as Omit<EventItem, 'id' | 'seatsAvailable'>;
    const created: EventItem = {
      ...body,
      description: body.description ?? '',
      address: body.address ?? '',
      city: body.city ?? '',
      imageUrl: body.imageUrl ?? null,
      isFeatured: Boolean(body.isFeatured),
      id: `e-${Date.now()}`,
      seatsAvailable: body.totalSeats,
    };
    mockDb.events.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.put(`${API_BASE}/events/:id`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<EventItem>;
    const idx = mockDb.events.findIndex((e) => e.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        { error: { code: 'EVENT_NOT_FOUND', message: 'Not found', details: [] } },
        { status: 404 },
      );
    }
    mockDb.events[idx] = { ...mockDb.events[idx]!, ...body };
    return HttpResponse.json(mockDb.events[idx]);
  }),

  http.delete(`${API_BASE}/events/:id`, ({ params }) => {
    mockDb.events = mockDb.events.filter((e) => e.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${API_BASE}/events/:id/add-seats`, async ({ params, request }) => {
    const body = (await request.json()) as { seats: number };
    const ev = mockDb.events.find((e) => e.id === params.id);
    if (!ev) {
      return HttpResponse.json(
        { error: { code: 'EVENT_NOT_FOUND', message: 'Not found', details: [] } },
        { status: 404 },
      );
    }
    ev.totalSeats += body.seats;
    ev.seatsAvailable += body.seats;
    return HttpResponse.json(ev);
  }),
];

export const server = setupServer(...handlers);
