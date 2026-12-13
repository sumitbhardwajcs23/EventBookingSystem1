import type { NextFunction, Request, Response } from 'express';
import type { BookingStatus, UserRole } from '../../domain/types';
import type { CategoryAnalyticsFilter, StatsRange } from './admin.repository';
import type {
  AdminService,
  CreatePromotionServiceInput,
  UpdatePromotionServiceInput,
} from './admin.service';

export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  listBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.query as unknown as {
        status?: BookingStatus;
        q?: string;
        eventId?: string;
        dateFrom?: Date;
        dateTo?: Date;
        page?: number;
        limit?: number;
      };
      const result = await this.adminService.listAllBookings(query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  stats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const range = (req.query as { range?: StatsRange }).range ?? '30d';
      const result = await this.adminService.getStats(range);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  listUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.query as unknown as {
        q?: string;
        role?: UserRole;
        isActive?: boolean;
        page?: number;
        limit?: number;
      };
      const result = await this.adminService.listUsers(query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  updateUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.adminService.updateUser(
        req.user!.userId,
        req.params.id!,
        req.body as { role?: UserRole; isActive?: boolean },
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  listPromotions = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.adminService.listPromotions();
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  getPromotionRedemptions = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.adminService.getPromotionRedemptions(req.params.id!);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  createPromotion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const created = await this.adminService.createPromotion(
        req.body as CreatePromotionServiceInput,
      );
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  };

  updatePromotion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await this.adminService.updatePromotion(
        req.params.id!,
        req.body as UpdatePromotionServiceInput,
      );
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };

  deletePromotion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.adminService.deletePromotion(req.params.id!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  categoryAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.adminService.getCategoryAnalytics(
        req.query as unknown as CategoryAnalyticsFilter,
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}
