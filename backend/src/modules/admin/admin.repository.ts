import type { PrismaClient } from '@prisma/client';
import type { BookingStatus, PaginatedResult } from '../../domain/types';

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

export interface AdminStats {
  totalEvents: number;
  upcomingEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  totalTicketsSold: number;
  totalRevenue: number;
  categoryBreakdown: Array<{ category: string; eventCount: number }>;
}

export interface AdminRepository {
  findAllBookings(input: {
    status?: 'CONFIRMED' | 'CANCELLED';
    page: number;
    limit: number;
  }): Promise<PaginatedResult<AdminBookingItem>>;
  getStats(now: Date): Promise<AdminStats>;
}

export class PrismaAdminRepository implements AdminRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findAllBookings(input: {
    status?: 'CONFIRMED' | 'CANCELLED';
    page: number;
    limit: number;
  }): Promise<PaginatedResult<AdminBookingItem>> {
    const where = input.status ? { status: input.status } : {};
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

  async getStats(now: Date): Promise<AdminStats> {
    const [
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings,
      confirmedAgg,
      categoryGroups,
    ] = await this.prisma.$transaction([
      this.prisma.event.count({ where: { deletedAt: null } }),
      this.prisma.event.count({ where: { deletedAt: null, eventDate: { gt: now } } }),
      this.prisma.booking.count(),
      this.prisma.booking.count({ where: { status: 'CONFIRMED' } }),
      this.prisma.booking.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: { tickets: true, totalPriceCents: true },
      }),
      this.prisma.event.groupBy({
        by: ['category'],
        where: { deletedAt: null },
        _count: { _all: true },
        orderBy: { category: 'asc' },
      }),
    ]);

    return {
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings,
      totalTicketsSold: confirmedAgg._sum.tickets ?? 0,
      totalRevenue: Number((((confirmedAgg._sum.totalPriceCents ?? 0) as number) / 100).toFixed(2)),
      categoryBreakdown: categoryGroups.map((g) => ({
        category: g.category,
        eventCount: (g._count as { _all: number })._all,
      })),
    };
  }
}
