import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import type { EventsController } from './events.controller';
import {
  addSeatsBodySchema,
  createEventBodySchema,
  eventIdParamsSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventBodySchema,
} from './events.schema';

export function createEventsRouter(controller: EventsController): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/', validate({ query: listEventsQuerySchema }), controller.list);
  router.get('/search', validate({ query: searchEventsQuerySchema }), controller.search);
  router.get('/:id', validate({ params: eventIdParamsSchema }), controller.getById);

  router.post(
    '/',
    requireRole('ADMIN'),
    validate({ body: createEventBodySchema }),
    controller.create,
  );

  router.put(
    '/:id',
    requireRole('ADMIN'),
    validate({ params: eventIdParamsSchema, body: updateEventBodySchema }),
    controller.update,
  );

  router.delete(
    '/:id',
    requireRole('ADMIN'),
    validate({ params: eventIdParamsSchema }),
    controller.remove,
  );

  router.post(
    '/:id/add-seats',
    requireRole('ADMIN'),
    validate({
      params: eventIdParamsSchema,
      body: addSeatsBodySchema,
      bodyErrorCode: 'INVALID_SEAT_COUNT',
    }),
    controller.addSeats,
  );

  return router;
}
