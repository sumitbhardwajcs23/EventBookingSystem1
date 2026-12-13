import type { Prisma, PrismaClient } from '@prisma/client';
import { ConflictError } from '../../domain/errors';
import type { BookingStatus, PaginatedResult, UserRole } from '../../domain/types';

export type StatsRange = '7d' | '30d' | '90d';

export interface AdminBookingItem {
  id: string;
  eventId: string;
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    city: string;
    eventDate: string;
  };
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

export interface RevenuePoint {
  label: string;
  date: string;
  revenue: number;
  bookings: number;
}

export interface TopEventMetric {
  id: string;
  name: string;
  category: string;
  eventDate: string;
  imageUrl: string | null;
  venue: string;
  city: string;
  revenue: number;
  bookingsCount: number;
  ticketsSold: number;
}

export interface InventoryCategoryMetric {
  category: string;
  avgPrice: number;
  totalSeats: number;
  availableSeats: number;
  soldSeats: number;
  salesRate: number;
}

export interface AdminStats {
  totalEvents: number;
  upcomingEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  totalTicketsSold: number;
  totalRevenue: number;
  registeredUsers: number;
  activeUsers: number;
  range: StatsRange;
  periodRevenue: number;
  previousRevenue: number;
  categoryBreakdown: Array<{ category: string; eventCount: number }>;
  revenueSeries: RevenuePoint[];
  topEvents: TopEventMetric[];
  inventorySummary: InventoryCategoryMetric[];
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  bookingsCount: number;
}

export interface AdminPromotionItem {
  id: string;
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  discountType: string;
  discountValue: number;
  maxDiscount: number | null;
  minBookingAmount: number;
  minTickets: number;
  totalUsageLimit: number | null;
  perUserUsageLimit: number | null;
  applicableCategories: string[];
  applicableCities: string[];
  applicableEventIds: string[];
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  isDemo: boolean;
  sortOrder: number;
  status: 'active' | 'scheduled' | 'expired' | 'inactive';
  redemptionCount: number;
  uniqueUsers: number;
  totalDiscountGiven: number;
  remainingUses: number | null;
  createdAt: string;
}

export interface AdminPromotionsOverview {
  summary: {
    totalOffers: number;
    activeOffers: number;
    scheduledOffers: number;
    expiredOffers: number;
    totalRedemptions: number;
    totalDiscountGiven: number;
  };
  data: AdminPromotionItem[];
}

export interface PromotionRedemptionItem {
  id: string;
  bookingId: string;
  userId: string;
  userName: string;
  userEmail: string;
  eventId: string;
  eventName: string;
  eventCode: string;
  promoCode: string;
  discountAmount: number;
  status: string;
  redeemedAt: string;
  reversedAt: string | null;
}

export interface AdminPromotionRedemptionsResult {
  promotion: AdminPromotionItem;
  data: PromotionRedemptionItem[];
}

export interface CategoryAnalyticsFilter {
  dateFrom?: Date;
  dateTo?: Date;
  category?: string;
  city?: string;
  status: 'all' | 'upcoming' | 'completed';
}

export interface CategoryUtilizationItem {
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
  averageTicketPrice: number;
  utilizationPercentage: number;
  performanceStatus: 'High Demand' | 'Healthy' | 'Underutilized' | 'No Capacity';
}

export interface CategoryAnalyticsTrendPoint {
  date: string;
  label: string;
  bookings: number;
  ticketsSold: number;
  revenue: number;
}

export interface CategoryInsightItem {
  type:
    | 'highest_selling'
    | 'highest_revenue'
    | 'most_popular'
    | 'lowest_utilization'
    | 'growing_category';
  title: string;
  description: string;
  categorySlug: string;
  categoryName: string;
}

export interface CategoryAnalyticsResult {
  summary: {
    totalEvents: number;
    upcomingEvents: number;
    completedEvents: number;
    totalCapacity: number;
    ticketsSold: number;
    availableTickets: number;
    bookingCount: number;
    totalRevenue: number;
    overallUtilization: number;
  };
  categories: CategoryUtilizationItem[];
  trends: CategoryAnalyticsTrendPoint[];
  insights: CategoryInsightItem[];
  cities: string[];
}

export interface AdminBookingsFilter {
  status?: 'CONFIRMED' | 'CANCELLED';
  q?: string;
  eventId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  page: number;
  limit: number;
}

export interface AdminUsersFilter {
  q?: string;
  role?: UserRole;
  isActive?: boolean;
  page: number;
  limit: number;
}

export interface CreatePromotionRepoInput {
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxDiscountCents?: number | null;
  minBookingAmountCents: number;
  minTickets: number;
  totalUsageLimit?: number | null;
  perUserUsageLimit?: number | null;
  applicableCategories: string[];
  applicableCities: string[];
  applicableEventIds: string[];
  startsAt?: Date | null;
  expiresAt?: Date | null;
  isActive: boolean;
  isDemo: boolean;
  sortOrder: number;
}

export interface UpdatePromotionRepoInput {
  code?: string;
  title?: string;
  description?: string;
  badgeText?: string;
  discountLabel?: string;
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
  maxDiscountCents?: number | null;
  minBookingAmountCents?: number;
  minTickets?: number;
  totalUsageLimit?: number | null;
  perUserUsageLimit?: number | null;
  applicableCategories?: string[];
  applicableCities?: string[];
  applicableEventIds?: string[];
  startsAt?: Date | null;
  expiresAt?: Date | null;
  isActive?: boolean;
  isDemo?: boolean;
  sortOrder?: number;
}

export interface AdminRepository {
  findAllBookings(input: AdminBookingsFilter): Promise<PaginatedResult<AdminBookingItem>>;
  getStats(now: Date, range?: StatsRange): Promise<AdminStats>;
  findAllUsers(input: AdminUsersFilter): Promise<PaginatedResult<AdminUserItem>>;
  updateUser(
    id: string,
    input: { role?: UserRole; isActive?: boolean },
  ): Promise<AdminUserItem | null>;
  listPromotions(now: Date): Promise<AdminPromotionsOverview>;
  getPromotionRedemptions(
    id: string,
    now: Date,
  ): Promise<AdminPromotionRedemptionsResult | null>;
  createPromotion(input: CreatePromotionRepoInput, now: Date): Promise<AdminPromotionItem>;
  updatePromotion(
    id: string,
    input: UpdatePromotionRepoInput,
    now: Date,
  ): Promise<AdminPromotionItem | null>;
  deletePromotion(id: string): Promise<boolean>;
  getCategoryAnalytics(
    now: Date,
    filter: CategoryAnalyticsFilter,
  ): Promise<CategoryAnalyticsResult>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function buildRevenueSeries(
  rows: Array<{ bookedAt: Date; totalPriceCents: number }>,
  now: Date,
  range: StatsRange,
): RevenuePoint[] {
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const bucketSizeDays = range === '7d' ? 1 : range === '30d' ? 3 : 9;
  const bucketCount = Math.ceil(days / bucketSizeDays);

  const endDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const startMs = endDay.getTime() - (days - 1) * 86400_000;

  const buckets: RevenuePoint[] = Array.from({ length: bucketCount }, (_, idx) => {
    const bucketStart = new Date(startMs + idx * bucketSizeDays * 86400_000);
    const label = bucketStart.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
    return {
      label,
      date: bucketStart.toISOString().slice(0, 10),
      revenue: 0,
      bookings: 0,
    };
  });

  for (const row of rows) {
    const dayIndex = Math.floor((row.bookedAt.getTime() - startMs) / 86400_000);
    const clampedIdx = Math.min(Math.max(Math.floor(dayIndex / bucketSizeDays), 0), bucketCount - 1);
    const bucket = buckets[clampedIdx];
    if (bucket) {
      bucket.revenue = Number((bucket.revenue + row.totalPriceCents / 100).toFixed(2));
      bucket.bookings += 1;
    }
  }

  return buckets;
}

function computePromoStatus(
  row: { isActive: boolean; startsAt: Date | null; expiresAt: Date | null },
  now: Date,
): 'active' | 'scheduled' | 'expired' | 'inactive' {
  if (!row.isActive) return 'inactive';
  if (row.expiresAt && row.expiresAt.getTime() < now.getTime()) return 'expired';
  if (row.startsAt && row.startsAt.getTime() > now.getTime()) return 'scheduled';
  return 'active';
}

function toPromotionItem(
  row: {
    id: string;
    code: string;
    title: string;
    description: string;
    badgeText: string;
    discountLabel: string;
    discountType: string;
    discountValue: number;
    maxDiscountCents: number | null;
    minBookingAmountCents: number;
    minTickets: number;
    totalUsageLimit: number | null;
    perUserUsageLimit: number | null;
    applicableCategories: string[];
    applicableCities: string[];
    applicableEventIds: string[];
    startsAt: Date | null;
    expiresAt: Date | null;
    isActive: boolean;
    isDemo: boolean;
    sortOrder: number;
    createdAt: Date;
  },
  now: Date,
  metrics?: { redemptionCount: number; uniqueUsers: number; totalDiscountCents: number },
): AdminPromotionItem {
  const redemptionCount = metrics?.redemptionCount ?? 0;
  const uniqueUsers = metrics?.uniqueUsers ?? 0;
  const totalDiscountGiven = Number(((metrics?.totalDiscountCents ?? 0) / 100).toFixed(2));
  const remainingUses =
    row.totalUsageLimit !== null ? Math.max(0, row.totalUsageLimit - redemptionCount) : null;

  return {
    id: row.id,
    code: row.code,
    title: row.title,
    description: row.description,
    badgeText: row.badgeText,
    discountLabel: row.discountLabel,
    discountType: row.discountType,
    discountValue: row.discountValue,
    maxDiscount: row.maxDiscountCents !== null ? Number((row.maxDiscountCents / 100).toFixed(2)) : null,
    minBookingAmount: Number((row.minBookingAmountCents / 100).toFixed(2)),
    minTickets: row.minTickets,
    totalUsageLimit: row.totalUsageLimit,
    perUserUsageLimit: row.perUserUsageLimit,
    applicableCategories: row.applicableCategories ?? [],
    applicableCities: row.applicableCities ?? [],
    applicableEventIds: row.applicableEventIds ?? [],
    startsAt: row.startsAt ? row.startsAt.toISOString() : null,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    isActive: row.isActive,
    isDemo: row.isDemo,
    sortOrder: row.sortOrder,
    status: computePromoStatus(row, now),
    redemptionCount,
    uniqueUsers,
    totalDiscountGiven,
    remainingUses,
    createdAt: row.createdAt.toISOString(),
  };
}

export class PrismaAdminRepository implements AdminRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findAllBookings(input: AdminBookingsFilter): Promise<PaginatedResult<AdminBookingItem>> {
    const conditions: Prisma.BookingWhereInput[] = [];
    if (input.status) conditions.push({ status: input.status });
    if (input.eventId) conditions.push({ eventId: input.eventId });
    if (input.dateFrom) conditions.push({ bookedAt: { gte: input.dateFrom } });
    if (input.dateTo) conditions.push({ bookedAt: { lte: input.dateTo } });
    if (input.q) {
      const q = input.q.trim();
      const orFilters: Prisma.BookingWhereInput[] = [
        { user: { name: { contains: q, mode: 'insensitive' } } },
        { user: { email: { contains: q, mode: 'insensitive' } } },
        { event: { name: { contains: q, mode: 'insensitive' } } },
        { event: { eventCode: { contains: q, mode: 'insensitive' } } },
      ];
      if (UUID_REGEX.test(q)) {
        orFilters.push({ id: q });
      }
      conditions.push({ OR: orFilters });
    }

    const where: Prisma.BookingWhereInput = conditions.length > 0 ? { AND: conditions } : {};
    const skip = (input.page - 1) * input.limit;

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
        skip,
        take: input.limit,
        include: {
          user: { select: { id: true, name: true, email: true } },
          event: {
            select: {
              id: true,
              eventCode: true,
              name: true,
              venue: true,
              city: true,
              eventDate: true,
            },
          },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return {
      data: rows.map((row) => ({
        id: row.id,
        eventId: row.eventId,
        userId: row.userId,
        user: row.user,
        event: {
          ...row.event,
          eventDate: row.event.eventDate.toISOString(),
        },
        tickets: row.tickets,
        unitPrice: Number((row.unitPriceCents / 100).toFixed(2)),
        totalPrice: Number((row.totalPriceCents / 100).toFixed(2)),
        status: row.status === 'CONFIRMED' ? 'confirmed' : 'cancelled',
        bookedAt: row.bookedAt.toISOString(),
        cancelledAt: row.cancelledAt ? row.cancelledAt.toISOString() : null,
      })),
      page: input.page,
      limit: input.limit,
      total,
      totalPages: Math.ceil(total / input.limit),
    };
  }

  async getStats(now: Date, range: StatsRange = '30d'): Promise<AdminStats> {
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    const periodStart = new Date(now.getTime() - days * 86400_000);
    const prevStart = new Date(periodStart.getTime() - days * 86400_000);

    const [
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings,
      confirmedAgg,
      periodAgg,
      prevAgg,
      registeredUsers,
      activeUsers,
      categoryGroups,
      periodBookings,
      topEventGroups,
      activeEvents,
    ] = await this.prisma.$transaction([
      this.prisma.event.count({ where: { deletedAt: null } }),
      this.prisma.event.count({ where: { deletedAt: null, eventDate: { gt: now } } }),
      this.prisma.booking.count(),
      this.prisma.booking.count({ where: { status: 'CONFIRMED' } }),
      this.prisma.booking.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: { tickets: true, totalPriceCents: true },
      }),
      this.prisma.booking.aggregate({
        where: { status: 'CONFIRMED', bookedAt: { gte: periodStart } },
        _sum: { totalPriceCents: true },
      }),
      this.prisma.booking.aggregate({
        where: { status: 'CONFIRMED', bookedAt: { gte: prevStart, lt: periodStart } },
        _sum: { totalPriceCents: true },
      }),
      this.prisma.user.count(),
      this.prisma.user.count({ where: { isActive: true } }),
      this.prisma.event.groupBy({
        by: ['category'],
        where: { deletedAt: null },
        _count: { _all: true },
        orderBy: { category: 'asc' },
      }),
      this.prisma.booking.findMany({
        where: { status: 'CONFIRMED', bookedAt: { gte: periodStart } },
        select: { bookedAt: true, totalPriceCents: true },
        orderBy: { bookedAt: 'asc' },
      }),
      this.prisma.booking.groupBy({
        by: ['eventId'],
        where: { status: 'CONFIRMED' },
        _sum: { totalPriceCents: true, tickets: true },
        _count: { _all: true },
        orderBy: { _sum: { totalPriceCents: 'desc' } },
        take: 5,
      }),
      this.prisma.event.findMany({
        where: { deletedAt: null },
        select: {
          category: true,
          priceCents: true,
          totalSeats: true,
          seatsAvailable: true,
        },
      }),
    ]);

    const topEventIds = topEventGroups.map((g) => g.eventId);
    const topEventRows =
      topEventIds.length > 0
        ? await this.prisma.event.findMany({
            where: { id: { in: topEventIds } },
            select: {
              id: true,
              name: true,
              category: true,
              eventDate: true,
              imageUrl: true,
              venue: true,
              city: true,
            },
          })
        : [];
    const topMap = new Map(topEventRows.map((ev) => [ev.id, ev]));

    const topEvents: TopEventMetric[] = topEventGroups
      .map((grp) => {
        const ev = topMap.get(grp.eventId);
        if (!ev) return null;
        return {
          id: ev.id,
          name: ev.name,
          category: ev.category,
          eventDate: ev.eventDate.toISOString(),
          imageUrl: ev.imageUrl,
          venue: ev.venue,
          city: ev.city,
          revenue: Number((((grp._sum?.totalPriceCents ?? 0) as number) / 100).toFixed(2)),
          bookingsCount: (grp._count as { _all: number })._all,
          ticketsSold: grp._sum?.tickets ?? 0,
        };
      })
      .filter((x): x is TopEventMetric => x !== null);

    // Aggregate inventory summary by category cleanly
    const invAcc = new Map<
      string,
      { priceSum: number; count: number; totalSeats: number; availableSeats: number }
    >();
    for (const ev of activeEvents) {
      const cur = invAcc.get(ev.category) ?? {
        priceSum: 0,
        count: 0,
        totalSeats: 0,
        availableSeats: 0,
      };
      cur.priceSum += ev.priceCents;
      cur.count += 1;
      cur.totalSeats += ev.totalSeats;
      cur.availableSeats += ev.seatsAvailable;
      invAcc.set(ev.category, cur);
    }

    const inventorySummary: InventoryCategoryMetric[] = Array.from(invAcc.entries())
      .map(([category, v]) => {
        const soldSeats = Math.max(0, v.totalSeats - v.availableSeats);
        const salesRate = v.totalSeats > 0 ? Math.round((soldSeats / v.totalSeats) * 100) : 0;
        return {
          category,
          avgPrice: Number((v.priceSum / Math.max(v.count, 1) / 100).toFixed(2)),
          totalSeats: v.totalSeats,
          availableSeats: v.availableSeats,
          soldSeats,
          salesRate,
        };
      })
      .sort((a, b) => b.totalSeats - a.totalSeats);

    return {
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings,
      totalTicketsSold: confirmedAgg._sum.tickets ?? 0,
      totalRevenue: Number((((confirmedAgg._sum.totalPriceCents ?? 0) as number) / 100).toFixed(2)),
      registeredUsers,
      activeUsers,
      range,
      periodRevenue: Number((((periodAgg._sum.totalPriceCents ?? 0) as number) / 100).toFixed(2)),
      previousRevenue: Number((((prevAgg._sum.totalPriceCents ?? 0) as number) / 100).toFixed(2)),
      categoryBreakdown: categoryGroups.map((g) => ({
        category: g.category,
        eventCount: (g._count as { _all: number })._all,
      })),
      revenueSeries: buildRevenueSeries(periodBookings, now, range),
      topEvents,
      inventorySummary,
    };
  }

  async findAllUsers(input: AdminUsersFilter): Promise<PaginatedResult<AdminUserItem>> {
    const conditions: Prisma.UserWhereInput[] = [];
    if (input.role) conditions.push({ role: input.role });
    if (input.isActive !== undefined) conditions.push({ isActive: input.isActive });
    if (input.q) {
      const q = input.q.trim();
      conditions.push({
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
        ],
      });
    }
    const where: Prisma.UserWhereInput = conditions.length > 0 ? { AND: conditions } : {};
    const skip = (input.page - 1) * input.limit;

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: input.limit,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: { select: { bookings: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: rows.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
        createdAt: u.createdAt.toISOString(),
        bookingsCount: u._count.bookings,
      })),
      page: input.page,
      limit: input.limit,
      total,
      totalPages: Math.ceil(total / input.limit),
    };
  }

  async updateUser(
    id: string,
    input: { role?: UserRole; isActive?: boolean },
  ): Promise<AdminUserItem | null> {
    const existing = await this.prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return null;

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { bookings: true } },
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      isActive: updated.isActive,
      createdAt: updated.createdAt.toISOString(),
      bookingsCount: updated._count.bookings,
    };
  }

  async listPromotions(now: Date): Promise<AdminPromotionsOverview> {
    const [rows, redemptions] = await this.prisma.$transaction([
      this.prisma.promotion.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prisma.promotionRedemption.findMany({
        where: { status: 'APPLIED' },
        select: { promotionId: true, userId: true, discountAmountCents: true },
      }),
    ]);

    const metricsMap = new Map<
      string,
      { redemptionCount: number; users: Set<string>; totalDiscountCents: number }
    >();
    let totalRedemptions = 0;
    let totalDiscountCents = 0;
    for (const r of redemptions) {
      totalRedemptions += 1;
      totalDiscountCents += r.discountAmountCents;
      const cur = metricsMap.get(r.promotionId) ?? {
        redemptionCount: 0,
        users: new Set<string>(),
        totalDiscountCents: 0,
      };
      cur.redemptionCount += 1;
      cur.users.add(r.userId);
      cur.totalDiscountCents += r.discountAmountCents;
      metricsMap.set(r.promotionId, cur);
    }

    const items = rows.map((row) => {
      const m = metricsMap.get(row.id);
      return toPromotionItem(
        row,
        now,
        m
          ? {
              redemptionCount: m.redemptionCount,
              uniqueUsers: m.users.size,
              totalDiscountCents: m.totalDiscountCents,
            }
          : undefined,
      );
    });

    return {
      summary: {
        totalOffers: items.length,
        activeOffers: items.filter((p) => p.status === 'active').length,
        scheduledOffers: items.filter((p) => p.status === 'scheduled').length,
        expiredOffers: items.filter((p) => p.status === 'expired').length,
        totalRedemptions,
        totalDiscountGiven: Number((totalDiscountCents / 100).toFixed(2)),
      },
      data: items,
    };
  }

  async getPromotionRedemptions(
    id: string,
    now: Date,
  ): Promise<AdminPromotionRedemptionsResult | null> {
    const promo = await this.prisma.promotion.findUnique({ where: { id } });
    if (!promo) return null;

    const redemptions = await this.prisma.promotionRedemption.findMany({
      where: { promotionId: id },
      orderBy: { redeemedAt: 'desc' },
      take: 100,
      include: {
        user: { select: { name: true, email: true } },
        event: { select: { name: true, eventCode: true } },
      },
    });

    const applied = redemptions.filter((r) => r.status === 'APPLIED');
    const uniqueUsers = new Set(applied.map((r) => r.userId)).size;
    const totalDiscountCents = applied.reduce((s, r) => s + r.discountAmountCents, 0);

    return {
      promotion: toPromotionItem(promo, now, {
        redemptionCount: applied.length,
        uniqueUsers,
        totalDiscountCents,
      }),
      data: redemptions.map((r) => ({
        id: r.id,
        bookingId: r.bookingId,
        userId: r.userId,
        userName: r.user.name,
        userEmail: r.user.email,
        eventId: r.eventId,
        eventName: r.event.name,
        eventCode: r.event.eventCode,
        promoCode: r.promoCode,
        discountAmount: Number((r.discountAmountCents / 100).toFixed(2)),
        status: r.status.toLowerCase(),
        redeemedAt: r.redeemedAt.toISOString(),
        reversedAt: r.reversedAt ? r.reversedAt.toISOString() : null,
      })),
    };
  }

  async createPromotion(
    input: CreatePromotionRepoInput,
    now: Date,
  ): Promise<AdminPromotionItem> {
    const existing = await this.prisma.promotion.findUnique({
      where: { code: input.code },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictError(`Promotion code "${input.code}" already exists.`, 'PROMOTION_CODE_EXISTS');
    }
    const created = await this.prisma.promotion.create({ data: input });
    return toPromotionItem(created, now);
  }

  async updatePromotion(
    id: string,
    input: UpdatePromotionRepoInput,
    now: Date,
  ): Promise<AdminPromotionItem | null> {
    const existing = await this.prisma.promotion.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return null;

    if (input.code) {
      const conflict = await this.prisma.promotion.findUnique({
        where: { code: input.code },
        select: { id: true },
      });
      if (conflict && conflict.id !== id) {
        throw new ConflictError(`Promotion code "${input.code}" already exists.`, 'PROMOTION_CODE_EXISTS');
      }
    }

    const updated = await this.prisma.promotion.update({
      where: { id },
      data: input,
    });
    return toPromotionItem(updated, now);
  }

  async deletePromotion(id: string): Promise<boolean> {
    const existing = await this.prisma.promotion.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return false;
    await this.prisma.promotion.delete({ where: { id } });
    return true;
  }

  async getCategoryAnalytics(
    now: Date,
    filter: CategoryAnalyticsFilter,
  ): Promise<CategoryAnalyticsResult> {
    const eventWhere: Prisma.EventWhereInput = { deletedAt: null };
    if (filter.category) {
      eventWhere.category = filter.category.toLowerCase();
    }
    if (filter.city) {
      eventWhere.city = { equals: filter.city, mode: 'insensitive' };
    }
    if (filter.status === 'upcoming') {
      eventWhere.eventDate = { gt: now };
    } else if (filter.status === 'completed') {
      eventWhere.eventDate = { lte: now };
    }

    const [configuredCats, matchingEvents, cityRows] = await this.prisma.$transaction([
      this.prisma.eventCategoryConfig.findMany({
        orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
      }),
      this.prisma.event.findMany({
        where: eventWhere,
        select: {
          id: true,
          category: true,
          eventDate: true,
          priceCents: true,
          totalSeats: true,
          seatsAvailable: true,
        },
      }),
      this.prisma.event.findMany({
        where: { deletedAt: null, city: { not: '' } },
        distinct: ['city'],
        select: { city: true },
        orderBy: { city: 'asc' },
      }),
    ]);

    const matchingEventIds = matchingEvents.map((e) => e.id);
    const bookingWhere: Prisma.BookingWhereInput = {
      status: 'CONFIRMED',
      eventId: { in: matchingEventIds },
      ...(filter.dateFrom || filter.dateTo
        ? {
            bookedAt: {
              ...(filter.dateFrom ? { gte: filter.dateFrom } : {}),
              ...(filter.dateTo ? { lte: filter.dateTo } : {}),
            },
          }
        : {}),
    };

    const confirmedBookings =
      matchingEventIds.length > 0
        ? await this.prisma.booking.findMany({
            where: bookingWhere,
            select: {
              eventId: true,
              tickets: true,
              totalPriceCents: true,
              bookedAt: true,
            },
          })
        : [];

    const eventCatMap = new Map(matchingEvents.map((e) => [e.id, e.category.toLowerCase()]));
    const catNameMap = new Map(configuredCats.map((c) => [c.slug.toLowerCase(), c.name]));

    const slugs = new Set<string>();
    if (filter.category) {
      slugs.add(filter.category.toLowerCase());
    } else {
      configuredCats.forEach((c) => slugs.add(c.slug.toLowerCase()));
      matchingEvents.forEach((e) => slugs.add(e.category.toLowerCase()));
    }

    const categories: CategoryUtilizationItem[] = [];
    for (const slug of slugs) {
      const catEvents = matchingEvents.filter((e) => e.category.toLowerCase() === slug);
      const totalEvents = catEvents.length;
      const upcomingEvents = catEvents.filter((e) => e.eventDate.getTime() > now.getTime()).length;
      const completedEvents = totalEvents - upcomingEvents;
      const totalCapacity = catEvents.reduce((sum, e) => sum + e.totalSeats, 0);
      const availableTickets = catEvents.reduce((sum, e) => sum + e.seatsAvailable, 0);
      const avgPriceCents =
        totalEvents > 0
          ? catEvents.reduce((sum, e) => sum + e.priceCents, 0) / totalEvents
          : 0;

      const catBookings = confirmedBookings.filter((b) => eventCatMap.get(b.eventId) === slug);
      const bookingCount = catBookings.length;
      const ticketsSold = catBookings.reduce((sum, b) => sum + b.tickets, 0);
      const totalRevenueCents = catBookings.reduce((sum, b) => sum + b.totalPriceCents, 0);

      const utilizationPercentage =
        totalCapacity > 0 ? Number(((ticketsSold / totalCapacity) * 100).toFixed(2)) : 0;
      const performanceStatus: CategoryUtilizationItem['performanceStatus'] =
        totalCapacity === 0
          ? 'No Capacity'
          : utilizationPercentage >= 70
            ? 'High Demand'
            : utilizationPercentage >= 30
              ? 'Healthy'
              : 'Underutilized';

      categories.push({
        slug,
        name: catNameMap.get(slug) ?? slug.charAt(0).toUpperCase() + slug.slice(1),
        totalEvents,
        upcomingEvents,
        completedEvents,
        totalCapacity,
        ticketsSold,
        availableTickets,
        bookingCount,
        totalRevenue: Number((totalRevenueCents / 100).toFixed(2)),
        averageTicketPrice: Number((avgPriceCents / 100).toFixed(2)),
        utilizationPercentage,
        performanceStatus,
      });
    }

    const totalEvents = categories.reduce((s, c) => s + c.totalEvents, 0);
    const upcomingEvents = categories.reduce((s, c) => s + c.upcomingEvents, 0);
    const completedEvents = categories.reduce((s, c) => s + c.completedEvents, 0);
    const totalCapacity = categories.reduce((s, c) => s + c.totalCapacity, 0);
    const ticketsSold = categories.reduce((s, c) => s + c.ticketsSold, 0);
    const availableTickets = categories.reduce((s, c) => s + c.availableTickets, 0);
    const bookingCount = categories.reduce((s, c) => s + c.bookingCount, 0);
    const totalRevenue = Number(
      categories.reduce((s, c) => s + c.totalRevenue, 0).toFixed(2),
    );
    const overallUtilization =
      totalCapacity > 0 ? Number(((ticketsSold / totalCapacity) * 100).toFixed(2)) : 0;

    // Build trend buckets across window
    const endDate = filter.dateTo ?? now;
    const startDate =
      filter.dateFrom ?? new Date(endDate.getTime() - 13 * 86400_000);
    const totalDays = Math.max(
      1,
      Math.min(90, Math.ceil((endDate.getTime() - startDate.getTime()) / 86400_000) + 1),
    );
    const bucketCount = Math.min(totalDays, 10);
    const bucketSpanMs = Math.max(86400_000, Math.ceil((totalDays * 86400_000) / bucketCount));

    const trends: CategoryAnalyticsTrendPoint[] = Array.from({ length: bucketCount }, (_, i) => {
      const dt = new Date(startDate.getTime() + i * bucketSpanMs);
      return {
        date: dt.toISOString().slice(0, 10),
        label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
        bookings: 0,
        ticketsSold: 0,
        revenue: 0,
      };
    });

    for (const b of confirmedBookings) {
      const offset = b.bookedAt.getTime() - startDate.getTime();
      const idx = Math.min(Math.max(Math.floor(offset / bucketSpanMs), 0), bucketCount - 1);
      const pt = trends[idx];
      if (pt) {
        pt.bookings += 1;
        pt.ticketsSold += b.tickets;
        pt.revenue = Number((pt.revenue + b.totalPriceCents / 100).toFixed(2));
      }
    }

    // Data-verified insights (never fabricated when empty)
    const insights: CategoryInsightItem[] = [];
    const activeCats = categories.filter((c) => c.totalEvents > 0);
    const withSales = activeCats.filter((c) => c.ticketsSold > 0);
    if (withSales.length > 0) {
      const topSelling = [...withSales].sort((a, b) => b.ticketsSold - a.ticketsSold)[0]!;
      insights.push({
        type: 'highest_selling',
        title: 'Highest Ticket-Selling Category',
        description: `${topSelling.name} leads with ${topSelling.ticketsSold} ticket(s) sold.`,
        categorySlug: topSelling.slug,
        categoryName: topSelling.name,
      });

      const topRevenue = [...withSales].sort((a, b) => b.totalRevenue - a.totalRevenue)[0]!;
      insights.push({
        type: 'highest_revenue',
        title: 'Highest Revenue Category',
        description: `${topRevenue.name} generated ₹${topRevenue.totalRevenue.toLocaleString('en-IN')} in confirmed revenue.`,
        categorySlug: topRevenue.slug,
        categoryName: topRevenue.name,
      });

      const mostPopular = [...withSales].sort((a, b) => b.bookingCount - a.bookingCount)[0]!;
      insights.push({
        type: 'most_popular',
        title: 'Most Popular Category',
        description: `${mostPopular.name} recorded ${mostPopular.bookingCount} confirmed booking(s).`,
        categorySlug: mostPopular.slug,
        categoryName: mostPopular.name,
      });
    }

    const withCapacity = activeCats.filter((c) => c.totalCapacity > 0);
    if (withCapacity.length > 0 && bookingCount > 0) {
      const lowest = [...withCapacity].sort(
        (a, b) => a.utilizationPercentage - b.utilizationPercentage,
      )[0]!;
      insights.push({
        type: 'lowest_utilization',
        title: 'Lowest Utilization Category',
        description: `${lowest.name} is currently at ${lowest.utilizationPercentage}% capacity utilization.`,
        categorySlug: lowest.slug,
        categoryName: lowest.name,
      });
    }

    const midTime = startDate.getTime() + (endDate.getTime() - startDate.getTime()) / 2;
    const growthCandidates = activeCats
      .map((cat) => {
        const catBks = confirmedBookings.filter((b) => eventCatMap.get(b.eventId) === cat.slug);
        const firstHalf = catBks.filter((b) => b.bookedAt.getTime() < midTime).length;
        const secondHalf = catBks.filter((b) => b.bookedAt.getTime() >= midTime).length;
        return { cat, delta: secondHalf - firstHalf, secondHalf };
      })
      .filter((x) => x.delta > 0 && x.secondHalf > 0)
      .sort((a, b) => b.delta - a.delta);

    if (growthCandidates.length > 0 && confirmedBookings.some((b) => b.bookedAt.getTime() < midTime)) {
      const topGrower = growthCandidates[0]!;
      insights.push({
        type: 'growing_category',
        title: 'Rising Booking Momentum',
        description: `${topGrower.cat.name} gained +${topGrower.delta} booking(s) in the second half of the selected window.`,
        categorySlug: topGrower.cat.slug,
        categoryName: topGrower.cat.name,
      });
    }

    return {
      summary: {
        totalEvents,
        upcomingEvents,
        completedEvents,
        totalCapacity,
        ticketsSold,
        availableTickets,
        bookingCount,
        totalRevenue,
        overallUtilization,
      },
      categories,
      trends,
      insights,
      cities: cityRows.map((c) => c.city),
    };
  }
}
