import type { Clock } from '../../domain/clock';
import { ConflictError, NotFoundError } from '../../domain/errors';
import type { BookingStatus, PaginatedResult, UserRole } from '../../domain/types';
import type {
  AdminBookingItem,
  AdminPromotionItem,
  AdminPromotionRedemptionsResult,
  AdminPromotionsOverview,
  AdminRepository,
  AdminStats,
  AdminUserItem,
  CategoryAnalyticsFilter,
  CategoryAnalyticsResult,
  StatsRange,
} from './admin.repository';

export interface CreatePromotionServiceInput {
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxDiscount?: number | null;
  minBookingAmount: number;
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

export type UpdatePromotionServiceInput = Partial<CreatePromotionServiceInput>;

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

  async listPromotions(): Promise<AdminPromotionsOverview> {
    return this.adminRepository.listPromotions(this.clock.now());
  }

  async getPromotionRedemptions(id: string): Promise<AdminPromotionRedemptionsResult> {
    const res = await this.adminRepository.getPromotionRedemptions(id, this.clock.now());
    if (!res) {
      throw new NotFoundError('Promotion not found.', 'PROMOTION_NOT_FOUND');
    }
    return res;
  }

  async createPromotion(input: CreatePromotionServiceInput): Promise<AdminPromotionItem> {
    return this.adminRepository.createPromotion(
      {
        code: input.code,
        title: input.title,
        description: input.description,
        badgeText: input.badgeText,
        discountLabel: input.discountLabel,
        discountType: input.discountType,
        discountValue: input.discountValue,
        maxDiscountCents:
          input.maxDiscount !== undefined && input.maxDiscount !== null
            ? Math.round(input.maxDiscount * 100)
            : null,
        minBookingAmountCents: Math.round((input.minBookingAmount ?? 0) * 100),
        minTickets: input.minTickets,
        totalUsageLimit: input.totalUsageLimit ?? null,
        perUserUsageLimit: input.perUserUsageLimit ?? null,
        applicableCategories: input.applicableCategories ?? [],
        applicableCities: input.applicableCities ?? [],
        applicableEventIds: input.applicableEventIds ?? [],
        startsAt: input.startsAt ?? null,
        expiresAt: input.expiresAt ?? null,
        isActive: input.isActive,
        isDemo: input.isDemo,
        sortOrder: input.sortOrder,
      },
      this.clock.now(),
    );
  }

  async updatePromotion(id: string, input: UpdatePromotionServiceInput): Promise<AdminPromotionItem> {
    const updated = await this.adminRepository.updatePromotion(
      id,
      {
        ...(input.code !== undefined ? { code: input.code } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.badgeText !== undefined ? { badgeText: input.badgeText } : {}),
        ...(input.discountLabel !== undefined ? { discountLabel: input.discountLabel } : {}),
        ...(input.discountType !== undefined ? { discountType: input.discountType } : {}),
        ...(input.discountValue !== undefined ? { discountValue: input.discountValue } : {}),
        ...(input.maxDiscount !== undefined
          ? {
              maxDiscountCents:
                input.maxDiscount !== null ? Math.round(input.maxDiscount * 100) : null,
            }
          : {}),
        ...(input.minBookingAmount !== undefined
          ? { minBookingAmountCents: Math.round(input.minBookingAmount * 100) }
          : {}),
        ...(input.minTickets !== undefined ? { minTickets: input.minTickets } : {}),
        ...(input.totalUsageLimit !== undefined ? { totalUsageLimit: input.totalUsageLimit } : {}),
        ...(input.perUserUsageLimit !== undefined
          ? { perUserUsageLimit: input.perUserUsageLimit }
          : {}),
        ...(input.applicableCategories !== undefined
          ? { applicableCategories: input.applicableCategories }
          : {}),
        ...(input.applicableCities !== undefined ? { applicableCities: input.applicableCities } : {}),
        ...(input.applicableEventIds !== undefined
          ? { applicableEventIds: input.applicableEventIds }
          : {}),
        ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
        ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.isDemo !== undefined ? { isDemo: input.isDemo } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
      this.clock.now(),
    );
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

  async getCategoryAnalytics(filter: CategoryAnalyticsFilter): Promise<CategoryAnalyticsResult> {
    return this.adminRepository.getCategoryAnalytics(this.clock.now(), filter);
  }
}
