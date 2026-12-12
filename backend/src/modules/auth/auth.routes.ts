import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import type { AuthController } from './auth.controller';
import { changePasswordBodySchema, loginBodySchema, registerBodySchema } from './auth.schema';

export function createAuthRouter(controller: AuthController, rateLimitMax: number): Router {
  const router = Router();

  router.get('/me', authenticate, controller.me);
  router.patch(
    '/password',
    authenticate,
    validate({ body: changePasswordBodySchema }),
    controller.changePassword,
  );

  const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Please try again later.',
          details: [],
        },
      });
    },
  });

  router.use(authLimiter);
  router.post('/register', validate({ body: registerBodySchema }), controller.register);
  router.post('/login', validate({ body: loginBodySchema }), controller.login);

  return router;
}
