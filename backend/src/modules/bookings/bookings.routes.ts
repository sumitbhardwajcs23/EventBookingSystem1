import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import type { BookingsController } from './bookings.controller';
import { bookingIdParamsSchema, myBookingsQuerySchema } from './bookings.schema';

export function createBookingsRouter(controller: BookingsController): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', validate({ query: myBookingsQuerySchema }), controller.getMyBookings);
  router.post('/:id/cancel', validate({ params: bookingIdParamsSchema }), controller.cancel);

  return router;
}
