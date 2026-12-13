import type { NextFunction, Request, Response } from 'express';
import type { PromotionsService } from './promotions.service';

export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  list = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.promotionsService.listActivePromotions();
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  validate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.promotionsService.validatePromoCode(
        req.user?.userId,
        req.body as { code: string; eventId: string; tickets: number; ticketTierId?: string },
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}
