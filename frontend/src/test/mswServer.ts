import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type {
  AdminBookingItem,
  AdminPromotionItem,
  AdminUserItem,
  BookingItem,
  CategoryItem,
  EventItem,
  InventoryAdjustmentItem,
  PromotionRedemptionItem,
  TicketTierItem,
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
  { slug: 'concert', name: 'Music & Concerts', isActive: true, sortOrder: 1 },
  { slug: 'sports', name: 'Sports', isActive: true, sortOrder: 2 },
  { slug: 'theatre', name: 'Theatre', isActive: true, sortOrder: 3 },
  { slug: 'comedy', name: 'Comedy', isActive: true, sortOrder: 4 },
  { slug: 'conference', name: 'Conferences', isActive: true, sortOrder: 5 },
  { slug: 'festivals', name: 'Festivals', isActive: true, sortOrder: 6 },
  { slug: 'workshops', name: 'Workshops', isActive: true, sortOrder: 7 },
  { slug: 'arts', name: 'Arts & Culture', isActive: true, sortOrder: 8 },
];

const defaultPromotions = (): AdminPromotionItem[] => [
  {
    id: 'p1111111-1111-4111-8111-111111111111',
    code: 'EARLYBIRD15',
    title: 'Early Bird Tickets',
    description: 'Demo promotion showcasing early-access tier allocation.',
    badgeText: 'EARLY BIRD',
    discountLabel: '15% OFF (up to ₹400)',
    discountType: 'percentage',
    discountValue: 15,
    maxDiscount: 400,
    minBookingAmount: 500,
    minTickets: 1,
    totalUsageLimit: 100,
    perUserUsageLimit: 2,
    applicableCategories: [],
    applicableCities: [],
    applicableEventIds: [],
    startsAt: null,
    expiresAt: null,
    isActive: true,
    isDemo: true,
    sortOrder: 1,
    status: 'active',
    redemptionCount: 1,
    uniqueUsers: 1,
    totalDiscountGiven: 300,
    remainingUses: 99,
  },
  {
    id: 'p2222222-2222-4222-8222-222222222222',
    code: 'GROUP4PACK',
    title: 'Group Booking Privilege',
    description: 'Reserve 4 or more consecutive seats together.',
    badgeText: 'GROUP BOOKING',
    discountLabel: '10% OFF · 4+ Tickets',
    discountType: 'percentage',
    discountValue: 10,
    maxDiscount: null,
    minBookingAmount: 0,
    minTickets: 4,
    totalUsageLimit: null,
    perUserUsageLimit: null,
    applicableCategories: [],
    applicableCities: [],
    applicableEventIds: [],
    startsAt: null,
    expiresAt: null,
    isActive: true,
    isDemo: true,
    sortOrder: 2,
    status: 'active',
    redemptionCount: 0,
    uniqueUsers: 0,
    totalDiscountGiven: 0,
    remainingUses: null,
  },
];

const defaultTiers = (): TicketTierItem[] => [
  {
    id: 't1111111-1111-4111-8111-111111111111',
    eventId: 'e1111111-1111-4111-8111-111111111111',
    name: 'General Admission',
    description: 'Standard stadium access',
    price: 1499,
    totalQuantity: 150,
    availableQuantity: 107,
    soldQuantity: 43,
    reservedQuantity: 0,
    saleStartsAt: null,
    saleEndsAt: null,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 't2222222-2222-4222-8222-222222222222',
    eventId: 'e1111111-1111-4111-8111-111111111111',
    name: 'VIP Lounge',
    description: 'Front-row viewing & hospitality',
    price: 2999,
    totalQuantity: 50,
    availableQuantity: 30,
    soldQuantity: 20,
    reservedQuantity: 0,
    saleStartsAt: null,
    saleEndsAt: null,
    isActive: true,
    sortOrder: 2,
  },
];

const defaultAdjustments = (): InventoryAdjustmentItem[] => [
  {
    id: 'a1111111-1111-4111-8111-111111111111',
    eventId: 'e1111111-1111-4111-8111-111111111111',
    ticketTierId: 't1111111-1111-4111-8111-111111111111',
    ticketTierName: 'General Admission',
    actorId: mockAdminUser.id,
    actorName: mockAdminUser.name,
    deltaQuantity: 150,
    previousTotal: 0,
    newTotal: 150,
    reason: 'Initial allocation',
    createdAt: new Date(Date.now() - 2 * 86400_000).toISOString(),
  },
];

const defaultRedemptions = (): Array<PromotionRedemptionItem & { promotionId: string }> => [
  {
    id: 'r1111111-1111-4111-8111-111111111111',
    promotionId: 'p1111111-1111-4111-8111-111111111111',
    bookingId: 'b1111111-1111-4111-8111-111111111111',
    userId: mockRegularUser.id,
    userName: mockRegularUser.name,
    userEmail: mockRegularUser.email,
    eventId: 'e1111111-1111-4111-8111-111111111111',
    eventName: 'Indie Rock Night',
    discountAmount: 300,
    status: 'APPLIED',
    redeemedAt: new Date(Date.now() - 86400_000).toISOString(),
    reversedAt: null,
  },
];

const defaultUsers = (): AdminUserItem[] => [
  {
    id: mockAdminUser.id,
    name: mockAdminUser.name,
    email: mockAdminUser.email,
    role: 'ADMIN',
    isActive: true,
    createdAt: new Date(Date.now() - 30 * 86400_000).toISOString(),
    bookingsCount: 0,
  },
  {
    id: mockRegularUser.id,
    name: mockRegularUser.name,
    email: mockRegularUser.email,
    role: 'USER',
    isActive: true,
    createdAt: new Date(Date.now() - 10 * 86400_000).toISOString(),
    bookingsCount: 1,
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'Priya Sharma',
    email: 'priya@example.com',
    role: 'USER',
    isActive: true,
    createdAt: new Date(Date.now() - 5 * 86400_000).toISOString(),
    bookingsCount: 2,
  },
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
    organizer: 'Soundwave Touring India',
    imageUrl: '/images/event-rock.jpg',
    isFeatured: true,
    isDemo: true,
    eventDate: new Date(Date.now() + 14 * 86400_000).toISOString(),
    ticketPrice: 1499,
    totalSeats: 200,
    seatsAvailable: 137,
    seatsSold: 63,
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
    organizer: 'Ruhaniyat Collective',
    imageUrl: '/images/event-sufi.jpg',
    isFeatured: true,
    isDemo: true,
    eventDate: new Date(Date.now() + 7 * 86400_000).toISOString(),
    ticketPrice: 999,
    totalSeats: 10,
    seatsAvailable: 5,
    seatsSold: 5,
  },
  {
    id: 'e5555555-5555-4555-8555-555555555555',
    eventCode: 'SPT-001',
    name: 'International Cricket Championship',
    description: 'Floodlit T20 stadium clash between top international squads.',
    venue: 'Eden Gardens, Kolkata',
    address: 'Maidan, B.B.D. Bagh, Kolkata',
    city: 'Kolkata',
    category: 'sports',
    organizer: 'Premier Cricket Board',
    imageUrl: '/images/event-sports.jpg',
    isFeatured: true,
    isDemo: true,
    eventDate: new Date(Date.now() + 12 * 86400_000).toISOString(),
    ticketPrice: 799,
    totalSeats: 1000,
    seatsAvailable: 740,
    seatsSold: 260,
  },
  {
    id: 'e6666666-6666-4666-8666-666666666666',
    eventCode: 'CMD-001',
    name: 'Stand-up Comedy Special',
    description: '90-minute live observational stand-up comedy showcase.',
    venue: 'The Habitat, Mumbai',
    address: 'Khar West, Mumbai',
    city: 'Mumbai',
    category: 'comedy',
    organizer: 'LaughTrack Live',
    imageUrl: '/images/event-comedy.jpg',
    isFeatured: true,
    isDemo: true,
    eventDate: new Date(Date.now() + 9 * 86400_000).toISOString(),
    ticketPrice: 699,
    totalSeats: 160,
    seatsAvailable: 118,
    seatsSold: 42,
  },
  {
    id: 'e7777777-7777-4777-8777-777777777777',
    eventCode: 'CNF-001',
    name: 'India Technology Summit',
    description: 'Flagship engineering, AI systems, and cloud architecture summit.',
    venue: 'Bharat Mandapam, Delhi',
    address: 'Pragati Maidan, New Delhi',
    city: 'Delhi',
    category: 'conference',
    organizer: 'TechIndia Guild',
    imageUrl: '/images/event-conference.jpg',
    isFeatured: true,
    isDemo: true,
    eventDate: new Date(Date.now() + 20 * 86400_000).toISOString(),
    ticketPrice: 1499,
    totalSeats: 500,
    seatsAvailable: 380,
    seatsSold: 120,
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
    organizer: 'Blue Note Sessions',
    imageUrl: '/images/event-concert.jpg',
    isFeatured: false,
    isDemo: true,
    eventDate: new Date(Date.now() + 10 * 86400_000).toISOString(),
    ticketPrice: 1200,
    totalSeats: 50,
    seatsAvailable: 0,
    seatsSold: 50,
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
    organizer: 'Motley Stage Guild',
    imageUrl: '/images/event-theatre.jpg',
    isFeatured: false,
    isDemo: true,
    eventDate: new Date(Date.now() - 3600_000).toISOString(),
    ticketPrice: 800,
    totalSeats: 80,
    seatsAvailable: 12,
    seatsSold: 68,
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
  promotions: defaultPromotions(),
  tiers: defaultTiers(),
  adjustments: defaultAdjustments(),
  redemptions: defaultRedemptions(),
  users: defaultUsers(),
  newsletterEmails: new Set<string>(),
};

export function resetMockDb(): void {
  mockDb.events = defaultEvents();
  mockDb.bookings = defaultBookings();
  mockDb.categories = defaultCategories();
  mockDb.promotions = defaultPromotions();
  mockDb.tiers = defaultTiers();
  mockDb.adjustments = defaultAdjustments();
  mockDb.redemptions = defaultRedemptions();
  mockDb.users = defaultUsers();
  mockDb.newsletterEmails = new Set<string>();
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

  http.patch(`${API_BASE}/auth/password`, async ({ request }) => {
    const auth = request.headers.get('authorization');
    if (!auth) {
      return HttpResponse.json(
        { error: { code: 'UNAUTHENTICATED', message: 'Authentication required', details: [] } },
        { status: 401 },
      );
    }
    const body = (await request.json()) as { currentPassword: string; newPassword: string };
    const expected = auth.includes('mock-admin-jwt') ? 'AdminPass1' : 'Password1';
    if (body.currentPassword !== expected) {
      return HttpResponse.json(
        {
          error: {
            code: 'INVALID_CURRENT_PASSWORD',
            message: 'Current password is incorrect.',
            details: [],
          },
        },
        { status: 400 },
      );
    }
    return HttpResponse.json({ message: 'Password updated successfully.' });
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

  http.get(`${API_BASE}/promotions`, () => {
    return HttpResponse.json({ data: mockDb.promotions.filter((p) => p.isActive) });
  }),

  http.post(`${API_BASE}/newsletter/subscribe`, async ({ request }) => {
    const body = (await request.json()) as { email: string };
    const normalized = body.email.trim().toLowerCase();
    const alreadySubscribed = mockDb.newsletterEmails.has(normalized);
    mockDb.newsletterEmails.add(normalized);
    return HttpResponse.json(
      {
        id: 'n1111111-1111-4111-8111-111111111111',
        email: normalized,
        subscribedAt: new Date().toISOString(),
        alreadySubscribed,
      },
      { status: alreadySubscribed ? 200 : 201 },
    );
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
    const availableOnly = url.searchParams.get('availableOnly') === 'true';
    const base = availableOnly ? mockDb.events.filter((e) => e.seatsAvailable > 0) : mockDb.events;
    const items = base.slice((page - 1) * limit, page * limit);
    return HttpResponse.json({
      data: items,
      page,
      limit,
      total: base.length,
      totalPages: Math.max(1, Math.ceil(base.length / limit)),
    });
  }),

  http.get(`${API_BASE}/events/search`, ({ request }) => {
    const url = new URL(request.url);
    const q = url.searchParams.get('q')?.toLowerCase() ?? '';
    const category = url.searchParams.get('category') ?? '';
    const categories = (url.searchParams.get('categories') ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const city = url.searchParams.get('city')?.toLowerCase() ?? '';
    const featured = url.searchParams.get('featured') === 'true';
    const availableOnly = url.searchParams.get('availableOnly') === 'true';
    const includeUnpublished = url.searchParams.get('includeUnpublished') === 'true';
    const sort = url.searchParams.get('sort') ?? 'date';
    const minPrice = url.searchParams.get('minPrice');
    const maxPrice = url.searchParams.get('maxPrice');

    const filtered = mockDb.events.filter((e) => {
      if (!includeUnpublished && e.isPublished === false) return false;
      if (
        q &&
        !e.name.toLowerCase().includes(q) &&
        !e.venue.toLowerCase().includes(q) &&
        !e.city.toLowerCase().includes(q) &&
        !(e.organizer ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      if (categories.length > 0 && !categories.includes(e.category.toLowerCase())) return false;
      if (categories.length === 0 && category && e.category !== category) return false;
      if (city && e.city.toLowerCase() !== city) return false;
      if (featured && !e.isFeatured) return false;
      if (availableOnly && e.seatsAvailable <= 0) return false;
      if (minPrice && e.ticketPrice < Number(minPrice)) return false;
      if (maxPrice && e.ticketPrice > Number(maxPrice)) return false;
      return true;
    });

    if (sort === 'trending') {
      filtered.sort((a, b) => (b.seatsSold ?? 0) - (a.seatsSold ?? 0));
    }

    return HttpResponse.json({
      data: filtered,
      page: 1,
      limit: 12,
      total: filtered.length,
      totalPages: 1,
    });
  }),

  http.get(`${API_BASE}/events/:id/tiers`, ({ params }) => {
    const ev = mockDb.events.find((e) => e.id === params.id);
    if (!ev) {
      return HttpResponse.json(
        { error: { code: 'EVENT_NOT_FOUND', message: 'Event not found', details: [] } },
        { status: 404 },
      );
    }
    const tiers = mockDb.tiers.filter((t) => t.eventId === params.id && t.isActive);
    return HttpResponse.json({ data: tiers });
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

  http.post(`${API_BASE}/promotions/validate`, async ({ request }) => {
    const body = (await request.json()) as {
      code: string;
      eventId: string;
      tickets: number;
      ticketTierId?: string;
    };
    const ev = mockDb.events.find((e) => e.id === body.eventId);
    if (!ev) {
      return HttpResponse.json(
        { error: { code: 'EVENT_NOT_FOUND', message: 'Event not found', details: [] } },
        { status: 404 },
      );
    }
    const promo = mockDb.promotions.find(
      (p) => p.code.toLowerCase() === body.code.trim().toLowerCase(),
    );
    if (!promo) {
      return HttpResponse.json(
        { error: { code: 'INVALID_PROMO_CODE', message: 'Invalid promo code.', details: [] } },
        { status: 404 },
      );
    }
    if (!promo.isActive) {
      return HttpResponse.json(
        {
          error: {
            code: 'PROMO_INACTIVE',
            message: 'This offer is currently inactive.',
            details: [],
          },
        },
        { status: 409 },
      );
    }
    if (promo.expiresAt && new Date(promo.expiresAt).getTime() < Date.now()) {
      return HttpResponse.json(
        { error: { code: 'PROMO_EXPIRED', message: 'Offer expired.', details: [] } },
        { status: 409 },
      );
    }
    if (body.tickets < promo.minTickets) {
      return HttpResponse.json(
        {
          error: {
            code: 'PROMO_MIN_TICKETS',
            message: `Minimum ${promo.minTickets} ticket(s) required for this offer.`,
            details: [],
          },
        },
        { status: 409 },
      );
    }
    const tier = body.ticketTierId ? mockDb.tiers.find((t) => t.id === body.ticketTierId) : null;
    const unitPrice = tier ? tier.price : ev.ticketPrice;
    const subtotal = unitPrice * body.tickets;
    if (subtotal < promo.minBookingAmount) {
      return HttpResponse.json(
        {
          error: {
            code: 'PROMO_MIN_AMOUNT',
            message: 'Minimum booking amount not met.',
            details: [],
          },
        },
        { status: 409 },
      );
    }
    let discountAmount =
      promo.discountType === 'fixed'
        ? promo.discountValue
        : Number(((subtotal * promo.discountValue) / 100).toFixed(2));
    if (promo.maxDiscount !== null && promo.maxDiscount !== undefined) {
      discountAmount = Math.min(discountAmount, promo.maxDiscount);
    }
    discountAmount = Math.min(discountAmount, subtotal);
    const finalTotal = Number(Math.max(0, subtotal - discountAmount).toFixed(2));

    return HttpResponse.json({
      valid: true,
      promotionId: promo.id,
      promoCode: promo.code,
      title: promo.title,
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      subtotal,
      discountAmount,
      finalTotal,
      message: 'Promo code applied successfully.',
    });
  }),

  http.post(`${API_BASE}/events/:id/book`, async ({ params, request }) => {
    const body = (await request.json()) as {
      tickets: number;
      ticketTierId?: string;
      promoCode?: string;
    };
    const event = mockDb.events.find((e) => e.id === params.id);
    if (!event) {
      return HttpResponse.json(
        { error: { code: 'EVENT_NOT_FOUND', message: 'Not found', details: [] } },
        { status: 404 },
      );
    }
    const tier = body.ticketTierId ? mockDb.tiers.find((t) => t.id === body.ticketTierId) : null;
    if (tier) {
      if (!tier.isActive || tier.availableQuantity < body.tickets) {
        return HttpResponse.json(
          { error: { code: 'INSUFFICIENT_SEATS', message: 'Not enough tier seats', details: [] } },
          { status: 409 },
        );
      }
      tier.availableQuantity -= body.tickets;
      tier.soldQuantity += body.tickets;
    }
    if (event.seatsAvailable < body.tickets) {
      return HttpResponse.json(
        { error: { code: 'INSUFFICIENT_SEATS', message: 'Not enough seats', details: [] } },
        { status: 409 },
      );
    }
    event.seatsAvailable -= body.tickets;
    event.seatsSold = (event.seatsSold ?? 0) + body.tickets;
    const unitPrice = tier ? tier.price : event.ticketPrice;
    const subtotal = unitPrice * body.tickets;
    let discountAmount = 0;
    let appliedPromoCode: string | null = null;
    if (body.promoCode) {
      const promo = mockDb.promotions.find(
        (p) => p.code.toLowerCase() === body.promoCode!.trim().toLowerCase() && p.isActive,
      );
      if (promo) {
        appliedPromoCode = promo.code;
        discountAmount =
          promo.discountType === 'fixed'
            ? promo.discountValue
            : Number(((subtotal * promo.discountValue) / 100).toFixed(2));
        if (promo.maxDiscount !== null && promo.maxDiscount !== undefined) {
          discountAmount = Math.min(discountAmount, promo.maxDiscount);
        }
        discountAmount = Math.min(discountAmount, subtotal);
        promo.redemptionCount = (promo.redemptionCount ?? 0) + 1;
        promo.totalDiscountGiven = (promo.totalDiscountGiven ?? 0) + discountAmount;
      }
    }
    const totalPrice = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
    const booking: BookingItem = {
      id: `b-${Date.now()}`,
      eventId: event.id,
      event: {
        name: event.name,
        venue: event.venue,
        eventDate: event.eventDate,
        eventCode: event.eventCode,
      },
      ticketTierId: tier?.id ?? null,
      ticketTierName: tier?.name ?? null,
      promoCode: appliedPromoCode,
      tickets: body.tickets,
      unitPrice,
      subtotal,
      discountAmount,
      totalPrice,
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

  http.get(`${API_BASE}/admin/stats`, ({ request }) => {
    const url = new URL(request.url);
    const rangeParam = url.searchParams.get('range');
    const range: '7d' | '30d' | '90d' =
      rangeParam === '7d' || rangeParam === '90d' ? rangeParam : '30d';
    const confirmed = mockDb.bookings.filter((b) => b.status === 'confirmed');
    const totalRevenue = confirmed.reduce((sum, b) => sum + b.totalPrice, 0);
    const totalTicketsSold = confirmed.reduce((sum, b) => sum + b.tickets, 0);

    const bucketCount = range === '7d' ? 7 : 6;
    const revenueSeries = Array.from({ length: bucketCount }, (_, i) => {
      const dt = new Date(Date.now() - (bucketCount - 1 - i) * 86400_000);
      return {
        date: dt.toISOString().slice(0, 10),
        label: dt.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        revenue: i === bucketCount - 1 ? totalRevenue : 0,
        bookings: i === bucketCount - 1 ? confirmed.length : 0,
      };
    });

    const catMap = new Map<
      string,
      {
        eventCount: number;
        totalSeats: number;
        seatsAvailable: number;
        priceSum: number;
      }
    >();
    for (const ev of mockDb.events) {
      const prev = catMap.get(ev.category) ?? {
        eventCount: 0,
        totalSeats: 0,
        seatsAvailable: 0,
        priceSum: 0,
      };
      catMap.set(ev.category, {
        eventCount: prev.eventCount + 1,
        totalSeats: prev.totalSeats + ev.totalSeats,
        seatsAvailable: prev.seatsAvailable + ev.seatsAvailable,
        priceSum: prev.priceSum + ev.ticketPrice,
      });
    }

    const inventorySummary = Array.from(catMap.entries()).map(([category, agg]) => ({
      category,
      totalSeats: agg.totalSeats,
      availableSeats: agg.seatsAvailable,
      soldSeats: Math.max(0, agg.totalSeats - agg.seatsAvailable),
      avgPrice: Math.round(agg.priceSum / agg.eventCount),
      salesRate:
        agg.totalSeats > 0
          ? Math.round(((agg.totalSeats - agg.seatsAvailable) / agg.totalSeats) * 100)
          : 0,
    }));

    return HttpResponse.json({
      totalEvents: mockDb.events.length,
      upcomingEvents: mockDb.events.filter((e) => new Date(e.eventDate).getTime() > Date.now())
        .length,
      totalBookings: mockDb.bookings.length,
      confirmedBookings: confirmed.length,
      totalTicketsSold,
      totalRevenue,
      registeredUsers: mockDb.users.length,
      activeUsers: mockDb.users.filter((u) => u.isActive).length,
      range,
      periodRevenue: totalRevenue,
      previousRevenue: 0,
      categoryBreakdown: Array.from(catMap.entries()).map(([category, agg]) => ({
        category,
        eventCount: agg.eventCount,
      })),
      revenueSeries,
      topEvents: mockDb.events.slice(0, 4).map((ev) => ({
        id: ev.id,
        name: ev.name,
        category: ev.category,
        eventDate: ev.eventDate,
        venue: ev.venue,
        city: ev.city,
        imageUrl: ev.imageUrl,
        ticketsSold: ev.seatsSold ?? ev.totalSeats - ev.seatsAvailable,
        revenue: (ev.seatsSold ?? ev.totalSeats - ev.seatsAvailable) * ev.ticketPrice,
        bookingsCount: confirmed.filter((b) => b.eventId === ev.id).length,
      })),
      inventorySummary,
    });
  }),

  http.get(`${API_BASE}/admin/bookings`, ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get('status') ?? '';
    const q = url.searchParams.get('q')?.toLowerCase() ?? '';
    const eventId = url.searchParams.get('eventId') ?? '';

    const items: AdminBookingItem[] = mockDb.bookings
      .map((b) => {
        const ev = mockDb.events.find((e) => e.id === b.eventId);
        return {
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
            city: ev?.city ?? 'Delhi',
            eventDate: b.event.eventDate,
          },
          tickets: b.tickets,
          unitPrice: b.unitPrice,
          totalPrice: b.totalPrice,
          status: b.status,
          bookedAt: b.bookedAt,
          cancelledAt: b.cancelledAt,
        };
      })
      .filter((item) => {
        if (status && item.status !== status) return false;
        if (eventId && item.eventId !== eventId) return false;
        if (
          q &&
          !item.id.toLowerCase().includes(q) &&
          !item.user.name.toLowerCase().includes(q) &&
          !item.user.email.toLowerCase().includes(q) &&
          !item.event.name.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
    return HttpResponse.json({
      data: items,
      page: 1,
      limit: 15,
      total: items.length,
      totalPages: 1,
    });
  }),

  http.get(`${API_BASE}/admin/users`, ({ request }) => {
    const url = new URL(request.url);
    const q = url.searchParams.get('q')?.toLowerCase() ?? '';
    const role = url.searchParams.get('role') ?? '';
    const isActive = url.searchParams.get('isActive') ?? '';
    const filtered = mockDb.users.filter((u) => {
      if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) {
        return false;
      }
      if (role && u.role !== role) return false;
      if (isActive === 'true' && !u.isActive) return false;
      if (isActive === 'false' && u.isActive) return false;
      return true;
    });
    return HttpResponse.json({
      data: filtered,
      page: 1,
      limit: 15,
      total: filtered.length,
      totalPages: 1,
    });
  }),

  http.patch(`${API_BASE}/admin/users/:id`, async ({ params, request }) => {
    if (params.id === mockAdminUser.id) {
      return HttpResponse.json(
        {
          error: {
            code: 'CANNOT_MODIFY_SELF',
            message: 'You cannot change your own role or active status.',
            details: [],
          },
        },
        { status: 409 },
      );
    }
    const body = (await request.json()) as { role?: 'USER' | 'ADMIN'; isActive?: boolean };
    const user = mockDb.users.find((u) => u.id === params.id);
    if (!user) {
      return HttpResponse.json(
        { error: { code: 'USER_NOT_FOUND', message: 'User not found', details: [] } },
        { status: 404 },
      );
    }
    if (body.role !== undefined) user.role = body.role;
    if (body.isActive !== undefined) user.isActive = body.isActive;
    return HttpResponse.json(user);
  }),

  http.get(`${API_BASE}/admin/promotions`, () => {
    const activeOffers = mockDb.promotions.filter((p) => p.status === 'active' || p.isActive).length;
    const scheduledOffers = mockDb.promotions.filter((p) => p.status === 'scheduled').length;
    const expiredOffers = mockDb.promotions.filter((p) => p.status === 'expired').length;
    const totalRedemptions = mockDb.promotions.reduce(
      (sum, p) => sum + (p.redemptionCount ?? 0),
      0,
    );
    const totalDiscountGiven = mockDb.promotions.reduce(
      (sum, p) => sum + (p.totalDiscountGiven ?? 0),
      0,
    );
    return HttpResponse.json({
      summary: {
        totalOffers: mockDb.promotions.length,
        activeOffers,
        scheduledOffers,
        expiredOffers,
        totalRedemptions,
        totalDiscountGiven,
      },
      data: mockDb.promotions,
    });
  }),

  http.get(`${API_BASE}/admin/promotions/:id/redemptions`, ({ params }) => {
    const promo = mockDb.promotions.find((p) => p.id === params.id);
    if (!promo) {
      return HttpResponse.json(
        { error: { code: 'PROMOTION_NOT_FOUND', message: 'Not found', details: [] } },
        { status: 404 },
      );
    }
    return HttpResponse.json({
      promotion: promo,
      data: mockDb.redemptions.filter((r) => r.promotionId === promo.id),
    });
  }),

  http.post(`${API_BASE}/admin/promotions`, async ({ request }) => {
    const body = (await request.json()) as Partial<AdminPromotionItem> & {
      code: string;
      title: string;
      description: string;
      badgeText: string;
      discountLabel: string;
    };
    const created: AdminPromotionItem = {
      id: `p-${Date.now()}`,
      code: body.code.toUpperCase(),
      title: body.title,
      description: body.description,
      badgeText: body.badgeText,
      discountLabel: body.discountLabel,
      discountType: body.discountType ?? 'percentage',
      discountValue: body.discountValue ?? 0,
      maxDiscount: body.maxDiscount ?? null,
      minBookingAmount: body.minBookingAmount ?? 0,
      minTickets: body.minTickets ?? 1,
      totalUsageLimit: body.totalUsageLimit ?? null,
      perUserUsageLimit: body.perUserUsageLimit ?? null,
      applicableCategories: body.applicableCategories ?? [],
      applicableCities: body.applicableCities ?? [],
      applicableEventIds: body.applicableEventIds ?? [],
      startsAt: body.startsAt ?? null,
      expiresAt: body.expiresAt ?? null,
      isActive: body.isActive ?? true,
      isDemo: body.isDemo ?? false,
      sortOrder: body.sortOrder ?? 10,
      status: body.isActive === false ? 'inactive' : 'active',
      redemptionCount: 0,
      uniqueUsers: 0,
      totalDiscountGiven: 0,
      remainingUses: body.totalUsageLimit ?? null,
    };
    mockDb.promotions.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.get(`${API_BASE}/admin/inventory`, ({ request }) => {
    const url = new URL(request.url);
    const eventId = url.searchParams.get('eventId') ?? '';
    const relevantTiers = eventId
      ? mockDb.tiers.filter((t) => t.eventId === eventId)
      : mockDb.tiers;
    const relevantAdjustments = eventId
      ? mockDb.adjustments.filter((a) => a.eventId === eventId)
      : mockDb.adjustments;
    const totalTickets = relevantTiers.reduce((s, t) => s + t.totalQuantity, 0);
    const soldTickets = relevantTiers.reduce((s, t) => s + t.soldQuantity, 0);
    const availableTickets = relevantTiers.reduce((s, t) => s + t.availableQuantity, 0);
    const reservedTickets = relevantTiers.reduce((s, t) => s + t.reservedQuantity, 0);
    const utilizationPercentage =
      totalTickets > 0 ? Number(((soldTickets / totalTickets) * 100).toFixed(1)) : 0;

    return HttpResponse.json({
      summary: {
        totalTickets,
        soldTickets,
        availableTickets,
        reservedTickets,
        cancelledTickets: mockDb.bookings.filter((b) => b.status === 'cancelled').length,
        utilizationPercentage,
      },
      events: mockDb.events.map((ev) => ({
        id: ev.id,
        eventCode: ev.eventCode,
        name: ev.name,
        category: ev.category,
        city: ev.city,
        eventDate: ev.eventDate,
        ticketPrice: ev.ticketPrice,
        totalSeats: ev.totalSeats,
        seatsAvailable: ev.seatsAvailable,
        tierCount: mockDb.tiers.filter((t) => t.eventId === ev.id).length,
      })),
      tiers: relevantTiers,
      adjustments: relevantAdjustments,
    });
  }),

  http.post(`${API_BASE}/admin/inventory/tiers`, async ({ request }) => {
    const body = (await request.json()) as {
      eventId: string;
      name: string;
      description?: string;
      price: number;
      totalQuantity: number;
      isActive?: boolean;
      sortOrder?: number;
      reason?: string;
    };
    const created: TicketTierItem = {
      id: `t-${Date.now()}`,
      eventId: body.eventId,
      name: body.name,
      description: body.description ?? '',
      price: body.price,
      totalQuantity: body.totalQuantity,
      availableQuantity: body.totalQuantity,
      soldQuantity: 0,
      reservedQuantity: 0,
      saleStartsAt: null,
      saleEndsAt: null,
      isActive: body.isActive ?? true,
      sortOrder: body.sortOrder ?? 10,
    };
    mockDb.tiers.push(created);
    mockDb.adjustments.unshift({
      id: `a-${Date.now()}`,
      eventId: body.eventId,
      ticketTierId: created.id,
      ticketTierName: created.name,
      actorId: mockAdminUser.id,
      actorName: mockAdminUser.name,
      deltaQuantity: body.totalQuantity,
      previousTotal: 0,
      newTotal: body.totalQuantity,
      reason: body.reason ?? 'Created ticket category',
      createdAt: new Date().toISOString(),
    });
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch(`${API_BASE}/admin/inventory/tiers/:tierId`, async ({ params, request }) => {
    const body = (await request.json()) as {
      name?: string;
      description?: string;
      price?: number;
      totalQuantity?: number;
      deltaQuantity?: number;
      isActive?: boolean;
      reason?: string;
    };
    const tier = mockDb.tiers.find((t) => t.id === params.tierId);
    if (!tier) {
      return HttpResponse.json(
        { error: { code: 'TIER_NOT_FOUND', message: 'Not found', details: [] } },
        { status: 404 },
      );
    }
    const previousTotal = tier.totalQuantity;
    const nextTotal =
      body.totalQuantity !== undefined
        ? body.totalQuantity
        : body.deltaQuantity !== undefined
          ? tier.totalQuantity + body.deltaQuantity
          : tier.totalQuantity;
    if (nextTotal < tier.soldQuantity) {
      return HttpResponse.json(
        {
          error: {
            code: 'INVALID_INVENTORY_ADJUSTMENT',
            message: 'Cannot reduce inventory below sold quantity.',
            details: [],
          },
        },
        { status: 409 },
      );
    }
    const delta = nextTotal - previousTotal;
    if (body.name !== undefined) tier.name = body.name;
    if (body.description !== undefined) tier.description = body.description;
    if (body.price !== undefined) tier.price = body.price;
    if (body.isActive !== undefined) tier.isActive = body.isActive;
    tier.totalQuantity = nextTotal;
    tier.availableQuantity = Math.max(0, nextTotal - tier.soldQuantity);
    if (delta !== 0) {
      mockDb.adjustments.unshift({
        id: `a-${Date.now()}`,
        eventId: tier.eventId,
        ticketTierId: tier.id,
        ticketTierName: tier.name,
        actorId: mockAdminUser.id,
        actorName: mockAdminUser.name,
        deltaQuantity: delta,
        previousTotal,
        newTotal: nextTotal,
        reason: body.reason ?? 'Admin adjustment',
        createdAt: new Date().toISOString(),
      });
    }
    return HttpResponse.json(tier);
  }),

  http.delete(`${API_BASE}/admin/inventory/tiers/:tierId`, ({ params }) => {
    const tier = mockDb.tiers.find((t) => t.id === params.tierId);
    if (!tier) {
      return HttpResponse.json(
        { error: { code: 'TIER_NOT_FOUND', message: 'Not found', details: [] } },
        { status: 404 },
      );
    }
    if (tier.soldQuantity > 0) {
      return HttpResponse.json(
        {
          error: {
            code: 'TIER_HAS_SALES',
            message: 'Sold tickets cannot be silently deleted.',
            details: [],
          },
        },
        { status: 409 },
      );
    }
    mockDb.tiers = mockDb.tiers.filter((t) => t.id !== params.tierId);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API_BASE}/admin/analytics/categories`, ({ request }) => {
    const url = new URL(request.url);
    const category = url.searchParams.get('category') ?? '';
    const city = url.searchParams.get('city')?.toLowerCase() ?? '';
    const status = url.searchParams.get('status') ?? 'all';
    const dateFrom = url.searchParams.get('dateFrom');
    const dateTo = url.searchParams.get('dateTo');
    const nowMs = Date.now();

    const filteredEvents = mockDb.events.filter((ev) => {
      if (category && ev.category !== category) return false;
      if (city && ev.city.toLowerCase() !== city) return false;
      const evMs = new Date(ev.eventDate).getTime();
      if (status === 'upcoming' && evMs <= nowMs) return false;
      if (status === 'completed' && evMs > nowMs) return false;
      if (dateFrom && evMs < new Date(dateFrom).getTime()) return false;
      if (dateTo && evMs > new Date(dateTo).getTime()) return false;
      return true;
    });

    const catMap = new Map<
      string,
      {
        slug: string;
        name: string;
        totalEvents: number;
        upcomingEvents: number;
        completedEvents: number;
        totalCapacity: number;
        ticketsSold: number;
        availableTickets: number;
        bookingCount: number;
        totalRevenue: number;
        priceSum: number;
      }
    >();

    for (const c of mockDb.categories) {
      if (!category || c.slug === category) {
        catMap.set(c.slug, {
          slug: c.slug,
          name: c.name,
          totalEvents: 0,
          upcomingEvents: 0,
          completedEvents: 0,
          totalCapacity: 0,
          ticketsSold: 0,
          availableTickets: 0,
          bookingCount: 0,
          totalRevenue: 0,
          priceSum: 0,
        });
      }
    }

    for (const ev of filteredEvents) {
      const bucket = catMap.get(ev.category) ?? {
        slug: ev.category,
        name: ev.category,
        totalEvents: 0,
        upcomingEvents: 0,
        completedEvents: 0,
        totalCapacity: 0,
        ticketsSold: 0,
        availableTickets: 0,
        bookingCount: 0,
        totalRevenue: 0,
        priceSum: 0,
      };
      bucket.totalEvents += 1;
      if (new Date(ev.eventDate).getTime() > nowMs) bucket.upcomingEvents += 1;
      else bucket.completedEvents += 1;
      bucket.totalCapacity += ev.totalSeats;
      bucket.availableTickets += ev.seatsAvailable;
      bucket.priceSum += ev.ticketPrice;
      const evBookings = mockDb.bookings.filter(
        (b) => b.eventId === ev.id && b.status === 'confirmed',
      );
      const soldFromBookings = evBookings.reduce((s, b) => s + b.tickets, 0);
      const sold = soldFromBookings > 0 ? soldFromBookings : Math.max(0, ev.totalSeats - ev.seatsAvailable);
      const rev =
        evBookings.reduce((s, b) => s + b.totalPrice, 0) ||
        sold * ev.ticketPrice;
      bucket.ticketsSold += sold;
      bucket.bookingCount += evBookings.length;
      bucket.totalRevenue += rev;
      catMap.set(ev.category, bucket);
    }

    const categories = Array.from(catMap.values()).map((b) => {
      const utilizationPercentage =
        b.totalCapacity > 0
          ? Number(Math.min(100, (b.ticketsSold / b.totalCapacity) * 100).toFixed(1))
          : 0;
      const performanceStatus =
        b.totalCapacity === 0
          ? 'No Capacity'
          : utilizationPercentage >= 75
            ? 'High Demand'
            : utilizationPercentage >= 35
              ? 'Healthy'
              : 'Needs Promotion';
      return {
        slug: b.slug,
        name: b.name,
        totalEvents: b.totalEvents,
        upcomingEvents: b.upcomingEvents,
        completedEvents: b.completedEvents,
        totalCapacity: b.totalCapacity,
        ticketsSold: b.ticketsSold,
        availableTickets: b.availableTickets,
        bookingCount: b.bookingCount,
        totalRevenue: b.totalRevenue,
        averageTicketPrice: b.totalEvents > 0 ? Math.round(b.priceSum / b.totalEvents) : 0,
        utilizationPercentage,
        performanceStatus,
      };
    });

    const totalCapacity = categories.reduce((s, c) => s + c.totalCapacity, 0);
    const ticketsSold = categories.reduce((s, c) => s + c.ticketsSold, 0);
    const topRev = [...categories].sort((a, b) => b.totalRevenue - a.totalRevenue)[0];
    const insights =
      topRev && topRev.totalRevenue > 0
        ? [
            {
              type: 'top_revenue',
              title: 'Highest Revenue Category',
              description: `${topRev.name} generated ${topRev.totalRevenue} across ${topRev.totalEvents} events.`,
              categorySlug: topRev.slug,
              categoryName: topRev.name,
            },
          ]
        : [];

    return HttpResponse.json({
      summary: {
        totalEvents: filteredEvents.length,
        upcomingEvents: filteredEvents.filter((e) => new Date(e.eventDate).getTime() > nowMs).length,
        completedEvents: filteredEvents.filter((e) => new Date(e.eventDate).getTime() <= nowMs).length,
        totalCapacity,
        ticketsSold,
        availableTickets: categories.reduce((s, c) => s + c.availableTickets, 0),
        bookingCount: categories.reduce((s, c) => s + c.bookingCount, 0),
        totalRevenue: categories.reduce((s, c) => s + c.totalRevenue, 0),
        overallUtilization:
          totalCapacity > 0 ? Number(((ticketsSold / totalCapacity) * 100).toFixed(1)) : 0,
      },
      categories,
      trends: [
        {
          date: new Date().toISOString().slice(0, 10),
          label: 'Today',
          bookings: mockDb.bookings.filter((b) => b.status === 'confirmed').length,
          ticketsSold,
          revenue: categories.reduce((s, c) => s + c.totalRevenue, 0),
        },
      ],
      insights,
      cities: Array.from(new Set(mockDb.events.map((e) => e.city).filter(Boolean))).sort(),
    });
  }),

  http.patch(`${API_BASE}/admin/promotions/:id`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<AdminPromotionItem>;
    const promo = mockDb.promotions.find((p) => p.id === params.id);
    if (!promo) {
      return HttpResponse.json(
        { error: { code: 'PROMOTION_NOT_FOUND', message: 'Not found', details: [] } },
        { status: 404 },
      );
    }
    Object.assign(promo, body);
    return HttpResponse.json(promo);
  }),

  http.delete(`${API_BASE}/admin/promotions/:id`, ({ params }) => {
    mockDb.promotions = mockDb.promotions.filter((p) => p.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${API_BASE}/events`, async ({ request }) => {
    const body = (await request.json()) as Omit<EventItem, 'id' | 'seatsAvailable'>;
    const created: EventItem = {
      ...body,
      description: body.description ?? '',
      address: body.address ?? '',
      city: body.city ?? '',
      organizer: body.organizer ?? 'StagePass Live',
      imageUrl: body.imageUrl ?? null,
      isFeatured: Boolean(body.isFeatured),
      isPublished: body.isPublished ?? true,
      isDemo: Boolean(body.isDemo),
      id: `e-${Date.now()}`,
      seatsAvailable: body.totalSeats,
      seatsSold: 0,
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
