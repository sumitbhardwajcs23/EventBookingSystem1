import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { myBookingsQuerySchema } from '../bookings/bookings.schema';
import type { AdminController } from './admin.controller';

export function createAdminRouter(controller: AdminController): Router {
  const router = Router();

  router.use(authenticate, requireRole('ADMIN'));

  router.get('/bookings', validate({ query: myBookingsQuerySchema }), controller.listBookings);
  router.get('/stats', controller.stats);

  return router;
}
