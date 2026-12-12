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
  minTickets: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  isDemo: boolean;
  sortOrder: number;
  createdAt: string;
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
  minTickets: number;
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
  minTickets?: number;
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
  listPromotions(): Promise<AdminPromotionItem[]>;
  createPromotion(input: CreatePromotionRepoInput): Promise<AdminPromotionItem>;
  updatePromotion(id: string, input: UpdatePromotionRepoInput): Promise<AdminPromotionItem | null>;
  deletePromotion(id: string): Promise<boolean>;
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

function toPromotionItem(row: {
  id: string;
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  discountType: string;
  discountValue: number;
  minTickets: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
  isDemo: boolean;
  sortOrder: number;
  createdAt: Date;
}): AdminPromotionItem {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    description: row.description,
    badgeText: row.badgeText,
    discountLabel: row.discountLabel,
    discountType: row.discountType,
    discountValue: row.discountValue,
    minTickets: row.minTickets,
    startsAt: row.startsAt ? row.startsAt.toISOString() : null,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    isActive: row.isActive,
    isDemo: row.isDemo,
    sortOrder: row.sortOrder,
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

  async listPromotions(): Promise<AdminPromotionItem[]> {
    const rows = await this.prisma.promotion.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    return rows.map(toPromotionItem);
  }

  async createPromotion(input: CreatePromotionRepoInput): Promise<AdminPromotionItem> {
    const existing = await this.prisma.promotion.findUnique({
      where: { code: input.code },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictError(`Promotion code "${input.code}" already exists.`, 'PROMOTION_CODE_EXISTS');
    }
    const created = await this.prisma.promotion.create({ data: input });
    return toPromotionItem(created);
  }

  async updatePromotion(
    id: string,
    input: UpdatePromotionRepoInput,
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
    return toPromotionItem(updated);
  }

  async deletePromotion(id: string): Promise<boolean> {
    const existing = await this.prisma.promotion.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return false;
    await this.prisma.promotion.delete({ where: { id } });
    return true;
  }
}
