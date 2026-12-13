import { Router } from 'express';
import { optionalAuthenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import type { PromotionsController } from './promotions.controller';
import { validatePromoBodySchema } from './promotions.schema';

export function createPromotionsRouter(controller: PromotionsController): Router {
  const router = Router();
  router.get('/', controller.list);
  router.post(
    '/validate',
    optionalAuthenticate,
    validate({ body: validatePromoBodySchema }),
    controller.validate,
  );
  return router;
}
