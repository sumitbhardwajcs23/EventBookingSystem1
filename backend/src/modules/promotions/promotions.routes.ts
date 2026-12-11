import { Router } from 'express';
import type { PromotionsController } from './promotions.controller';

export function createPromotionsRouter(controller: PromotionsController): Router {
  const router = Router();
  router.get('/', controller.list);
  return router;
}
