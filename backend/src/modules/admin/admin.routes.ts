import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import type { AdminController } from './admin.controller';
import {
  adminBookingsQuerySchema,
  adminStatsQuerySchema,
  adminUserIdParamsSchema,
  adminUsersQuerySchema,
  createPromotionBodySchema,
  promotionIdParamsSchema,
  updateAdminUserBodySchema,
  updatePromotionBodySchema,
} from './admin.schema';

export function createAdminRouter(controller: AdminController): Router {
  const router = Router();

  router.use(authenticate, requireRole('ADMIN'));

  router.get('/bookings', validate({ query: adminBookingsQuerySchema }), controller.listBookings);
  router.get('/stats', validate({ query: adminStatsQuerySchema }), controller.stats);

  router.get('/users', validate({ query: adminUsersQuerySchema }), controller.listUsers);
  router.patch(
    '/users/:id',
    validate({ params: adminUserIdParamsSchema, body: updateAdminUserBodySchema }),
    controller.updateUser,
  );

  router.get('/promotions', controller.listPromotions);
  router.post('/promotions', validate({ body: createPromotionBodySchema }), controller.createPromotion);
  router.patch(
    '/promotions/:id',
    validate({ params: promotionIdParamsSchema, body: updatePromotionBodySchema }),
    controller.updatePromotion,
  );
  router.delete(
    '/promotions/:id',
    validate({ params: promotionIdParamsSchema }),
    controller.deletePromotion,
  );

  return router;
}
