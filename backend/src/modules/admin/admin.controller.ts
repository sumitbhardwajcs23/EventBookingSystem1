import type { NextFunction, Request, Response } from 'express';
import type { BookingStatus } from '../../domain/types';
import type { AdminService } from './admin.service';

export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  listBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.query as unknown as {
        status?: BookingStatus;
        page?: number;
        limit?: number;
      };
      const result = await this.adminService.listAllBookings(query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  stats = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.adminService.getStats();
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}
