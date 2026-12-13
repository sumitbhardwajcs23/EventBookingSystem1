import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import type { InventoryController } from '../inventory/inventory.controller';
import {
  adminInventoryQuerySchema,
  createTicketTierBodySchema,
  tierIdParamsSchema,
  updateTicketTierBodySchema,
} from '../inventory/inventory.schema';
import type { AdminController } from './admin.controller';
import {
  adminBookingsQuerySchema,
  adminStatsQuerySchema,
  adminUserIdParamsSchema,
  adminUsersQuerySchema,
  categoryAnalyticsQuerySchema,
  createPromotionBodySchema,
  promotionIdParamsSchema,
  updateAdminUserBodySchema,
  updatePromotionBodySchema,
} from './admin.schema';

export function createAdminRouter(
  controller: AdminController,
  inventoryController?: InventoryController,
): Router {
  const router = Router();

  router.use(authenticate, requireRole('ADMIN'));

  router.get('/bookings', validate({ query: adminBookingsQuerySchema }), controller.listBookings);
  router.get('/stats', validate({ query: adminStatsQuerySchema }), controller.stats);
  router.get(
    '/analytics/categories',
    validate({ query: categoryAnalyticsQuerySchema }),
    controller.categoryAnalytics,
  );

  router.get('/users', validate({ query: adminUsersQuerySchema }), controller.listUsers);
  router.patch(
    '/users/:id',
    validate({ params: adminUserIdParamsSchema, body: updateAdminUserBodySchema }),
    controller.updateUser,
  );

  router.get('/promotions', controller.listPromotions);
  router.get(
    '/promotions/:id/redemptions',
    validate({ params: promotionIdParamsSchema }),
    controller.getPromotionRedemptions,
  );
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

  if (inventoryController) {
    router.get(
      '/inventory',
      validate({ query: adminInventoryQuerySchema }),
      inventoryController.overview,
    );
    router.post(
      '/inventory/tiers',
      validate({ body: createTicketTierBodySchema }),
      inventoryController.createTier,
    );
    router.patch(
      '/inventory/tiers/:tierId',
      validate({ params: tierIdParamsSchema, body: updateTicketTierBodySchema }),
      inventoryController.updateTier,
    );
    router.delete(
      '/inventory/tiers/:tierId',
      validate({ params: tierIdParamsSchema }),
      inventoryController.deleteTier,
    );
  }

  return router;
}
