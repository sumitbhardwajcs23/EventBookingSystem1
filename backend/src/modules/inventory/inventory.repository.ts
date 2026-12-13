import type { Prisma, PrismaClient } from '@prisma/client';
import { ConflictError, NotFoundError, ValidationError } from '../../domain/errors';

export interface TicketTierDto {
  id: string;
  eventId: string;
  eventName?: string;
  eventCode?: string;
  name: string;
  description: string;
  price: number;
  totalQuantity: number;
  availableQuantity: number;
  soldQuantity: number;
  reservedQuantity: number;
  saleStartsAt: string | null;
  saleEndsAt: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryAdjustmentDto {
  id: string;
  eventId: string;
  eventName: string;
  ticketTierId: string | null;
  tierName: string | null;
  adjustedBy: string;
  actorName: string;
  action: string;
  deltaQty: number;
  previousQty: number;
  newQty: number;
  reason: string;
  createdAt: string;
}

export interface InventoryOverviewResult {
  summary: {
    totalTickets: number;
    soldTickets: number;
    availableTickets: number;
    reservedTickets: number;
    cancelledTickets: number;
    utilizationPercentage: number;
  };
  events: Array<{
    id: string;
    eventCode: string;
    name: string;
    category: string;
    city: string;
    eventDate: string;
    ticketPrice: number;
    totalSeats: number;
    seatsAvailable: number;
    tierCount: number;
  }>;
  tiers: TicketTierDto[];
  adjustments: InventoryAdjustmentDto[];
}

export interface CreateTierRepoInput {
  eventId: string;
  name: string;
  description: string;
  priceCents: number;
  totalQuantity: number;
  saleStartsAt?: Date | null;
  saleEndsAt?: Date | null;
  isActive: boolean;
  sortOrder: number;
  reason?: string;
}

export interface UpdateTierRepoInput {
  name?: string;
  description?: string;
  priceCents?: number;
  totalQuantity?: number;
  deltaQuantity?: number;
  saleStartsAt?: Date | null;
  saleEndsAt?: Date | null;
  isActive?: boolean;
  sortOrder?: number;
  reason?: string;
}

export interface InventoryRepository {
  getOverview(eventId?: string): Promise<InventoryOverviewResult>;
  listPublicEventTiers(eventId: string, now: Date): Promise<TicketTierDto[]>;
  createTier(actorId: string, input: CreateTierRepoInput): Promise<TicketTierDto>;
  updateTier(actorId: string, tierId: string, input: UpdateTierRepoInput): Promise<TicketTierDto>;
  deleteTier(actorId: string, tierId: string): Promise<void>;
}

function centsToDecimal(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

function toTierDto(row: {
  id: string;
  eventId: string;
  name: string;
  description: string;
  priceCents: number;
  totalQuantity: number;
  availableQty: number;
  soldQuantity: number;
  reservedQty: number;
  saleStartsAt: Date | null;
  saleEndsAt: Date | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  event?: { name: string; eventCode: string };
}): TicketTierDto {
  return {
    id: row.id,
    eventId: row.eventId,
    ...(row.event ? { eventName: row.event.name, eventCode: row.event.eventCode } : {}),
    name: row.name,
    description: row.description,
    price: centsToDecimal(row.priceCents),
    totalQuantity: row.totalQuantity,
    availableQuantity: row.availableQty,
    soldQuantity: row.soldQuantity,
    reservedQuantity: row.reservedQty,
    saleStartsAt: row.saleStartsAt ? row.saleStartsAt.toISOString() : null,
    saleEndsAt: row.saleEndsAt ? row.saleEndsAt.toISOString() : null,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function syncEventCapacityFromTiers(
  tx: Prisma.TransactionClient,
  eventId: string,
): Promise<void> {
  const tiers = await tx.ticketTier.findMany({
    where: { eventId },
    select: { totalQuantity: true, availableQty: true, isActive: true },
  });
  const untieredConfirmed = await tx.booking.aggregate({
    where: { eventId, status: 'CONFIRMED', ticketTierId: null },
    _sum: { tickets: true },
  });
  const untieredSold = untieredConfirmed._sum.tickets ?? 0;

  if (tiers.length > 0) {
    const tierTotal = tiers.reduce((sum, t) => sum + t.totalQuantity, 0);
    const tierAvailable = tiers
      .filter((t) => t.isActive)
      .reduce((sum, t) => sum + t.availableQty, 0);
    await tx.event.update({
      where: { id: eventId },
      data: {
        totalSeats: untieredSold + tierTotal,
        seatsAvailable: tierAvailable,
      },
    });
  } else {
    const ev = await tx.event.findUnique({
      where: { id: eventId },
      select: { totalSeats: true },
    });
    if (ev) {
      await tx.event.update({
        where: { id: eventId },
        data: {
          seatsAvailable: Math.max(0, ev.totalSeats - untieredSold),
        },
      });
    }
  }
}

export class PrismaInventoryRepository implements InventoryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getOverview(eventId?: string): Promise<InventoryOverviewResult> {
    if (eventId) {
      const target = await this.prisma.event.findFirst({
        where: { id: eventId, deletedAt: null },
        select: { id: true },
      });
      if (!target) {
        throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
      }
    }

    const [events, tiers, bookingGroups, adjustments] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where: { deletedAt: null },
        orderBy: { eventDate: 'asc' },
        select: {
          id: true,
          eventCode: true,
          name: true,
          category: true,
          city: true,
          eventDate: true,
          priceCents: true,
          totalSeats: true,
          seatsAvailable: true,
          _count: { select: { ticketTiers: true } },
        },
      }),
      this.prisma.ticketTier.findMany({
        where: eventId ? { eventId } : { event: { deletedAt: null } },
        orderBy: [{ sortOrder: 'asc' }, { priceCents: 'asc' }, { createdAt: 'asc' }],
        include: { event: { select: { name: true, eventCode: true } } },
      }),
      this.prisma.booking.groupBy({
        by: ['status'],
        where: eventId ? { eventId } : { event: { deletedAt: null } },
        orderBy: { status: 'asc' },
        _sum: { tickets: true },
      }),
      this.prisma.inventoryAdjustment.findMany({
        where: eventId ? { eventId } : { event: { deletedAt: null } },
        orderBy: { createdAt: 'desc' },
        take: 30,
        include: {
          event: { select: { name: true } },
          ticketTier: { select: { name: true } },
          actor: { select: { name: true } },
        },
      }),
    ]);

    const scopedEvents = eventId ? events.filter((e) => e.id === eventId) : events;
    const totalTickets = scopedEvents.reduce((sum, e) => sum + e.totalSeats, 0);
    const tieredEventIds = new Set(tiers.map((t) => t.eventId));
    const tierAvailableSum = tiers.reduce((sum, t) => sum + t.availableQty, 0);
    const untieredAvailableSum = scopedEvents
      .filter((e) => !tieredEventIds.has(e.id))
      .reduce((sum, e) => sum + e.seatsAvailable, 0);
    const availableTickets = tierAvailableSum + untieredAvailableSum;
    const reservedTickets = tiers.reduce((sum, t) => sum + t.reservedQty, 0);

    let soldTickets = 0;
    let cancelledTickets = 0;
    for (const grp of bookingGroups) {
      const qty = grp._sum?.tickets ?? 0;
      if (grp.status === 'CONFIRMED') soldTickets += qty;
      else if (grp.status === 'CANCELLED') cancelledTickets += qty;
    }

    const utilizationPercentage =
      totalTickets > 0 ? Number(((soldTickets / totalTickets) * 100).toFixed(2)) : 0;

    return {
      summary: {
        totalTickets,
        soldTickets,
        availableTickets,
        reservedTickets,
        cancelledTickets,
        utilizationPercentage,
      },
      events: events.map((ev) => ({
        id: ev.id,
        eventCode: ev.eventCode,
        name: ev.name,
        category: ev.category,
        city: ev.city,
        eventDate: ev.eventDate.toISOString(),
        ticketPrice: centsToDecimal(ev.priceCents),
        totalSeats: ev.totalSeats,
        seatsAvailable: ev.seatsAvailable,
        tierCount: ev._count.ticketTiers,
      })),
      tiers: tiers.map(toTierDto),
      adjustments: adjustments.map((a) => ({
        id: a.id,
        eventId: a.eventId,
        eventName: a.event.name,
        ticketTierId: a.ticketTierId,
        tierName: a.ticketTier?.name ?? null,
        adjustedBy: a.adjustedBy,
        actorName: a.actor.name,
        action: a.action,
        deltaQty: a.deltaQty,
        previousQty: a.previousQty,
        newQty: a.newQty,
        reason: a.reason,
        createdAt: a.createdAt.toISOString(),
      })),
    };
  }

  async listPublicEventTiers(eventId: string, now: Date): Promise<TicketTierDto[]> {
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null, isPublished: true },
      select: { id: true },
    });
    if (!event) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }

    const tiers = await this.prisma.ticketTier.findMany({
      where: {
        eventId,
        isActive: true,
        AND: [
          { OR: [{ saleStartsAt: null }, { saleStartsAt: { lte: now } }] },
          { OR: [{ saleEndsAt: null }, { saleEndsAt: { gte: now } }] },
        ],
      },
      orderBy: [{ sortOrder: 'asc' }, { priceCents: 'asc' }, { createdAt: 'asc' }],
    });

    return tiers.map(toTierDto);
  }

  async createTier(actorId: string, input: CreateTierRepoInput): Promise<TicketTierDto> {
    if (
      input.saleStartsAt &&
      input.saleEndsAt &&
      input.saleStartsAt.getTime() > input.saleEndsAt.getTime()
    ) {
      throw new ValidationError(
        'Sale start date cannot be after sale end date.',
        [{ field: 'saleEndsAt', message: 'Sale end date must be after start date' }],
        'INVALID_SALE_WINDOW',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const eventRows = await tx.$queryRaw<Array<{ id: string; deleted_at: Date | null }>>`
        SELECT id, deleted_at FROM events WHERE id = ${input.eventId}::uuid FOR UPDATE
      `;
      const ev = eventRows[0];
      if (!ev || ev.deleted_at !== null) {
        throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
      }

      const duplicate = await tx.ticketTier.findFirst({
        where: { eventId: input.eventId, name: { equals: input.name, mode: 'insensitive' } },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictError(
          `Ticket category "${input.name}" already exists for this event.`,
          'TIER_NAME_EXISTS',
        );
      }

      const created = await tx.ticketTier.create({
        data: {
          eventId: input.eventId,
          name: input.name,
          description: input.description,
          priceCents: input.priceCents,
          totalQuantity: input.totalQuantity,
          availableQty: input.totalQuantity,
          soldQuantity: 0,
          reservedQty: 0,
          saleStartsAt: input.saleStartsAt ?? null,
          saleEndsAt: input.saleEndsAt ?? null,
          isActive: input.isActive,
          sortOrder: input.sortOrder,
        },
        include: { event: { select: { name: true, eventCode: true } } },
      });

      await tx.inventoryAdjustment.create({
        data: {
          eventId: input.eventId,
          ticketTierId: created.id,
          adjustedBy: actorId,
          action: 'CREATE_TIER',
          deltaQty: input.totalQuantity,
          previousQty: 0,
          newQty: input.totalQuantity,
          reason: input.reason ?? `Created ${input.name} ticket category`,
        },
      });

      await syncEventCapacityFromTiers(tx, input.eventId);

      return toTierDto(created);
    });
  }

  async updateTier(
    actorId: string,
    tierId: string,
    input: UpdateTierRepoInput,
  ): Promise<TicketTierDto> {
    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{
          id: string;
          event_id: string;
          name: string;
          price_cents: number;
          total_quantity: number;
          available_qty: number;
          sold_quantity: number;
          reserved_qty: number;
          is_active: boolean;
          sale_starts_at: Date | null;
          sale_ends_at: Date | null;
        }>
      >`
        SELECT id, event_id, name, price_cents, total_quantity, available_qty, sold_quantity, reserved_qty, is_active, sale_starts_at, sale_ends_at
        FROM ticket_tiers
        WHERE id = ${tierId}::uuid
        FOR UPDATE
      `;
      const current = locked[0];
      if (!current) {
        throw new NotFoundError('Ticket category not found.', 'TIER_NOT_FOUND');
      }

      if (input.name && input.name.toLowerCase() !== current.name.toLowerCase()) {
        const dup = await tx.ticketTier.findFirst({
          where: {
            eventId: current.event_id,
            name: { equals: input.name, mode: 'insensitive' },
            NOT: { id: tierId },
          },
          select: { id: true },
        });
        if (dup) {
          throw new ConflictError(
            `Ticket category "${input.name}" already exists for this event.`,
            'TIER_NAME_EXISTS',
          );
        }
      }

      const nextStart =
        input.saleStartsAt !== undefined ? input.saleStartsAt : current.sale_starts_at;
      const nextEnd = input.saleEndsAt !== undefined ? input.saleEndsAt : current.sale_ends_at;
      if (nextStart && nextEnd && nextStart.getTime() > nextEnd.getTime()) {
        throw new ValidationError(
          'Sale start date cannot be after sale end date.',
          [{ field: 'saleEndsAt', message: 'Sale end date must be after start date' }],
          'INVALID_SALE_WINDOW',
        );
      }

      const nextTotalQty =
        input.deltaQuantity !== undefined
          ? current.total_quantity + input.deltaQuantity
          : input.totalQuantity !== undefined
            ? input.totalQuantity
            : current.total_quantity;

      if (nextTotalQty < 0) {
        throw new ValidationError(
          'Ticket quantity cannot be negative.',
          [{ field: 'totalQuantity', message: 'Quantity cannot be negative' }],
          'INVALID_QUANTITY',
        );
      }

      const committed = current.sold_quantity + current.reserved_qty;
      if (nextTotalQty < committed) {
        throw new ConflictError(
          `Cannot reduce quantity below ${committed} sold/reserved tickets.`,
          'SEATS_BELOW_SOLD',
        );
      }

      const nextAvailableQty = nextTotalQty - committed;
      const deltaQty = nextTotalQty - current.total_quantity;

      const updated = await tx.ticketTier.update({
        where: { id: tierId },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.priceCents !== undefined ? { priceCents: input.priceCents } : {}),
          ...(input.saleStartsAt !== undefined ? { saleStartsAt: input.saleStartsAt } : {}),
          ...(input.saleEndsAt !== undefined ? { saleEndsAt: input.saleEndsAt } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
          totalQuantity: nextTotalQty,
          availableQty: nextAvailableQty,
        },
        include: { event: { select: { name: true, eventCode: true } } },
      });

      const action =
        deltaQty > 0
          ? 'ADD_STOCK'
          : deltaQty < 0
            ? 'ADJUST_STOCK'
            : input.priceCents !== undefined && input.priceCents !== current.price_cents
              ? 'UPDATE_PRICE'
              : input.isActive !== undefined && input.isActive !== current.is_active
                ? 'TOGGLE_ACTIVE'
                : 'EDIT_TIER';

      await tx.inventoryAdjustment.create({
        data: {
          eventId: current.event_id,
          ticketTierId: tierId,
          adjustedBy: actorId,
          action,
          deltaQty,
          previousQty: current.total_quantity,
          newQty: nextTotalQty,
          reason: input.reason ?? `${action} on ${updated.name}`,
        },
      });

      await syncEventCapacityFromTiers(tx, current.event_id);

      return toTierDto(updated);
    });
  }

  async deleteTier(actorId: string, tierId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{
          id: string;
          event_id: string;
          name: string;
          total_quantity: number;
          sold_quantity: number;
          reserved_qty: number;
        }>
      >`
        SELECT id, event_id, name, total_quantity, sold_quantity, reserved_qty
        FROM ticket_tiers
        WHERE id = ${tierId}::uuid
        FOR UPDATE
      `;
      const current = locked[0];
      if (!current) {
        throw new NotFoundError('Ticket category not found.', 'TIER_NOT_FOUND');
      }

      if (current.sold_quantity > 0 || current.reserved_qty > 0) {
        throw new ConflictError(
          'Ticket categories with sold or reserved tickets cannot be deleted. Disable sales instead.',
          'TIER_HAS_SALES',
        );
      }

      await tx.inventoryAdjustment.create({
        data: {
          eventId: current.event_id,
          ticketTierId: null,
          adjustedBy: actorId,
          action: 'DELETE_TIER',
          deltaQty: -current.total_quantity,
          previousQty: current.total_quantity,
          newQty: 0,
          reason: `Deleted unsold tier "${current.name}"`,
        },
      });

      await tx.ticketTier.delete({ where: { id: tierId } });
      await syncEventCapacityFromTiers(tx, current.event_id);
    });
  }
}
