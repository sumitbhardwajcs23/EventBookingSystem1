import { Router } from 'express';
import { authenticate, optionalAuthenticate, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import type { CategoriesController } from './categories.controller';
import {
  categorySlugParamsSchema,
  createCategoryBodySchema,
  listCategoriesQuerySchema,
  updateCategoryBodySchema,
} from './categories.schema';

export function createCategoriesRouter(controller: CategoriesController): Router {
  const router = Router();

  router.get(
    '/',
    optionalAuthenticate,
    validate({ query: listCategoriesQuerySchema }),
    controller.list,
  );

  router.post(
    '/',
    authenticate,
    requireRole('ADMIN'),
    validate({ body: createCategoryBodySchema }),
    controller.create,
  );

  router.patch(
    '/:slug',
    authenticate,
    requireRole('ADMIN'),
    validate({ params: categorySlugParamsSchema, body: updateCategoryBodySchema }),
    controller.update,
  );

  return router;
}
