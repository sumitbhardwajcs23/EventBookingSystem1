import type { Clock } from '../../domain/clock';
import type { BookingStatus, PaginatedResult } from '../../domain/types';
import type { AdminBookingItem, AdminRepository, AdminStats } from './admin.repository';

export class AdminService {
  constructor(
    private readonly adminRepository: AdminRepository,
    private readonly clock: Clock,
  ) {}

  async listAllBookings(input: {
    status?: BookingStatus;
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
    });
  }

  async getStats(): Promise<AdminStats> {
    return this.adminRepository.getStats(this.clock.now());
  }
}
