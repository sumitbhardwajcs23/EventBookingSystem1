import type { Clock } from '../../domain/clock';
import type {
  InventoryOverviewResult,
  InventoryRepository,
  TicketTierDto,
} from './inventory.repository';

export class InventoryService {
  constructor(
    private readonly inventoryRepository: InventoryRepository,
    private readonly clock: Clock,
  ) {}

  async getOverview(eventId?: string): Promise<InventoryOverviewResult> {
    return this.inventoryRepository.getOverview(eventId);
  }

  async listPublicEventTiers(eventId: string): Promise<{ data: TicketTierDto[] }> {
    const data = await this.inventoryRepository.listPublicEventTiers(eventId, this.clock.now());
    return { data };
  }

  async createTier(
    actorId: string,
    input: {
      eventId: string;
      name: string;
      description: string;
      price: number;
      totalQuantity: number;
      saleStartsAt?: Date | null;
      saleEndsAt?: Date | null;
      isActive: boolean;
      sortOrder: number;
      reason?: string;
    },
  ): Promise<TicketTierDto> {
    return this.inventoryRepository.createTier(actorId, {
      eventId: input.eventId,
      name: input.name,
      description: input.description,
      priceCents: Math.round(input.price * 100),
      totalQuantity: input.totalQuantity,
      ...(input.saleStartsAt !== undefined ? { saleStartsAt: input.saleStartsAt } : {}),
      ...(input.saleEndsAt !== undefined ? { saleEndsAt: input.saleEndsAt } : {}),
      isActive: input.isActive,
      sortOrder: input.sortOrder,
      ...(input.reason !== undefined ? { reason: input.reason } : {}),
    });
  }

  async updateTier(
    actorId: string,
    tierId: string,
    input: {
      name?: string;
      description?: string;
      price?: number;
      totalQuantity?: number;
      deltaQuantity?: number;
      saleStartsAt?: Date | null;
      saleEndsAt?: Date | null;
      isActive?: boolean;
      sortOrder?: number;
      reason?: string;
    },
  ): Promise<TicketTierDto> {
    return this.inventoryRepository.updateTier(actorId, tierId, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.price !== undefined ? { priceCents: Math.round(input.price * 100) } : {}),
      ...(input.totalQuantity !== undefined ? { totalQuantity: input.totalQuantity } : {}),
      ...(input.deltaQuantity !== undefined ? { deltaQuantity: input.deltaQuantity } : {}),
      ...(input.saleStartsAt !== undefined ? { saleStartsAt: input.saleStartsAt } : {}),
      ...(input.saleEndsAt !== undefined ? { saleEndsAt: input.saleEndsAt } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.reason !== undefined ? { reason: input.reason } : {}),
    });
  }

  async deleteTier(actorId: string, tierId: string): Promise<void> {
    return this.inventoryRepository.deleteTier(actorId, tierId);
  }
}
