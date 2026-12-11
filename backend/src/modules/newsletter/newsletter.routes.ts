import { Router } from 'express';
import { validate } from '../../middleware/validate';
import type { NewsletterController } from './newsletter.controller';
import { subscribeNewsletterBodySchema } from './newsletter.schema';

export function createNewsletterRouter(controller: NewsletterController): Router {
  const router = Router();
  router.post(
    '/subscribe',
    validate({ body: subscribeNewsletterBodySchema }),
    controller.subscribe,
  );
  return router;
}
