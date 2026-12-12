import type { Clock } from '../../domain/clock';
import { ConflictError, NotFoundError } from '../../domain/errors';
import type { BookingStatus, PaginatedResult, UserRole } from '../../domain/types';
import type {
  AdminBookingItem,
  AdminPromotionItem,
  AdminRepository,
  AdminStats,
  AdminUserItem,
  CreatePromotionRepoInput,
  StatsRange,
  UpdatePromotionRepoInput,
} from './admin.repository';

export class AdminService {
  constructor(
    private readonly adminRepository: AdminRepository,
    private readonly clock: Clock,
  ) {}

  async listAllBookings(input: {
    status?: BookingStatus;
    q?: string;
    eventId?: string;
    dateFrom?: Date;
    dateTo?: Date;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<AdminBookingItem>> {
    const page = input.page ?? 1;
    const limit = Math.min(Math.max(input.limit ?? 20, 1), 50);
    const dbStatus = input.status
      ? input.status === 'confirmed'
        ? 'CONFIRMED'
        : 'CANCELLED'
      : undefined;

    return this.adminRepository.findAllBookings({
      page,
      limit,
      ...(dbStatus ? { status: dbStatus } : {}),
      ...(input.q ? { q: input.q } : {}),
      ...(input.eventId ? { eventId: input.eventId } : {}),
      ...(input.dateFrom ? { dateFrom: input.dateFrom } : {}),
      ...(input.dateTo ? { dateTo: input.dateTo } : {}),
    });
  }

  async getStats(range: StatsRange = '30d'): Promise<AdminStats> {
    return this.adminRepository.getStats(this.clock.now(), range);
  }

  async listUsers(input: {
    q?: string;
    role?: UserRole;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<AdminUserItem>> {
    const page = input.page ?? 1;
    const limit = Math.min(Math.max(input.limit ?? 20, 1), 50);
    return this.adminRepository.findAllUsers({
      page,
      limit,
      ...(input.q ? { q: input.q } : {}),
      ...(input.role ? { role: input.role } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    });
  }

  async updateUser(
    actorId: string,
    targetUserId: string,
    input: { role?: UserRole; isActive?: boolean },
  ): Promise<AdminUserItem> {
    if (actorId === targetUserId) {
      throw new ConflictError(
        'Administrators cannot deactivate or demote their own account.',
        'CANNOT_MODIFY_SELF',
      );
    }
    const updated = await this.adminRepository.updateUser(targetUserId, input);
    if (!updated) {
      throw new NotFoundError('User not found.', 'USER_NOT_FOUND');
    }
    return updated;
  }

  async listPromotions(): Promise<{ data: AdminPromotionItem[] }> {
    const data = await this.adminRepository.listPromotions();
    return { data };
  }

  async createPromotion(input: CreatePromotionRepoInput): Promise<AdminPromotionItem> {
    return this.adminRepository.createPromotion(input);
  }

  async updatePromotion(id: string, input: UpdatePromotionRepoInput): Promise<AdminPromotionItem> {
    const updated = await this.adminRepository.updatePromotion(id, input);
    if (!updated) {
      throw new NotFoundError('Promotion not found.', 'PROMOTION_NOT_FOUND');
    }
    return updated;
  }

  async deletePromotion(id: string): Promise<void> {
    const deleted = await this.adminRepository.deletePromotion(id);
    if (!deleted) {
      throw new NotFoundError('Promotion not found.', 'PROMOTION_NOT_FOUND');
    }
  }
}
