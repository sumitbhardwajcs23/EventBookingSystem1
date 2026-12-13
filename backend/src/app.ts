import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { config } from './config';
import { createContainer, type Container } from './container';
import { NotFoundError } from './domain/errors';
import { errorHandler } from './middleware/errorHandler';
import { requestIdMiddleware } from './middleware/requestId';
import { createAdminRouter } from './modules/admin/admin.routes';
import { createAuthRouter } from './modules/auth/auth.routes';
import { createBookingsRouter } from './modules/bookings/bookings.routes';
import { createCategoriesRouter } from './modules/categories/categories.routes';
import { createEventsRouter } from './modules/events/events.routes';
import { createNewsletterRouter } from './modules/newsletter/newsletter.routes';
import { createPromotionsRouter } from './modules/promotions/promotions.routes';
import { logger } from './utils/logger';

export interface CreateAppOptions {
  container?: Container;
  authRateLimitMax?: number;
}

export function createApp(options: CreateAppOptions = {}) {
  const container = options.container ?? createContainer();
  const authRateLimitMax =
    options.authRateLimitMax ?? (config.NODE_ENV === 'test' ? 1000 : 10);

  const app = express();
  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin: config.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  if (config.NODE_ENV !== 'test') {
    app.use(
      pinoHttp({
        logger,
        genReqId: (req) => req.requestId ?? '',
      }),
    );
  }

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(container.authController, authRateLimitMax));
  app.use('/api/categories', createCategoriesRouter(container.categoriesController));
  app.use(
    '/api/events',
    createEventsRouter(
      container.eventsController,
      container.bookingsController,
      container.inventoryController,
    ),
  );
  app.use('/api/bookings', createBookingsRouter(container.bookingsController));
  app.use('/api/admin', createAdminRouter(container.adminController, container.inventoryController));
  app.use('/api/promotions', createPromotionsRouter(container.promotionsController));
  app.use('/api/newsletter', createNewsletterRouter(container.newsletterController));

  app.use((_req, _res, next) => {
    next(new NotFoundError('Endpoint not found', 'NOT_FOUND'));
  });

  app.use(errorHandler);

  return app;
}
