import { Router } from 'express';
import { authenticate, optionalAuthenticate, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import type { BookingsController } from '../bookings/bookings.controller';
import { bookTicketsBodySchema } from '../bookings/bookings.schema';
import type { InventoryController } from '../inventory/inventory.controller';
import type { EventsController } from './events.controller';
import {
  addSeatsBodySchema,
  createEventBodySchema,
  eventIdParamsSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventBodySchema,
} from './events.schema';

export function createEventsRouter(
  controller: EventsController,
  bookingsController?: BookingsController,
  inventoryController?: InventoryController,
): Router {
  const router = Router();

  // Public browsing routes (guests can explore events without logging in)
  router.get('/', validate({ query: listEventsQuerySchema }), controller.list);
  router.get(
    '/search',
    optionalAuthenticate,
    validate({ query: searchEventsQuerySchema }),
    controller.search,
  );
  router.get('/cities', controller.cities);
  if (inventoryController) {
    router.get(
      '/:id/tiers',
      validate({ params: eventIdParamsSchema }),
      inventoryController.listPublicTiers,
    );
  }
  router.get('/:id', validate({ params: eventIdParamsSchema }), controller.getById);

  // Admin event management routes
  router.post(
    '/',
    authenticate,
    requireRole('ADMIN'),
    validate({ body: createEventBodySchema }),
    controller.create,
  );

  router.put(
    '/:id',
    authenticate,
    requireRole('ADMIN'),
    validate({ params: eventIdParamsSchema, body: updateEventBodySchema }),
    controller.update,
  );

  router.delete(
    '/:id',
    authenticate,
    requireRole('ADMIN'),
    validate({ params: eventIdParamsSchema }),
    controller.remove,
  );

  router.post(
    '/:id/add-seats',
    authenticate,
    requireRole('ADMIN'),
    validate({
      params: eventIdParamsSchema,
      body: addSeatsBodySchema,
      bodyErrorCode: 'INVALID_SEAT_COUNT',
    }),
    controller.addSeats,
  );

  // Authenticated booking route
  if (bookingsController) {
    router.post(
      '/:id/book',
      authenticate,
      validate({
        params: eventIdParamsSchema,
        body: bookTicketsBodySchema,
        bodyErrorCode: 'INVALID_TICKET_COUNT',
      }),
      bookingsController.book,
    );
  }

  return router;
}
