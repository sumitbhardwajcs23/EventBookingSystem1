import type { NextFunction, Request, Response } from 'express';
import type { InventoryService } from './inventory.service';

export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  overview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const eventId = (req.query as { eventId?: string }).eventId;
      const result = await this.inventoryService.getOverview(eventId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  listPublicTiers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.inventoryService.listPublicEventTiers(req.params.id!);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  createTier = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const created = await this.inventoryService.createTier(req.user!.userId, req.body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  };

  updateTier = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await this.inventoryService.updateTier(
        req.user!.userId,
        req.params.tierId!,
        req.body,
      );
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };

  deleteTier = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.inventoryService.deleteTier(req.user!.userId, req.params.tierId!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}
