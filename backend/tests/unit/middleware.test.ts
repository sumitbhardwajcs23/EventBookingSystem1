import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { SystemClock } from '../../src/domain/clock';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../src/domain/errors';
import { errorHandler } from '../../src/middleware/errorHandler';
import { requestIdMiddleware } from '../../src/middleware/requestId';
import { validate } from '../../src/middleware/validate';

describe('Core middleware and domain utilities', () => {
  it('SystemClock returns current Date', () => {
    const clock = new SystemClock();
    expect(clock.now()).toBeInstanceOf(Date);
  });

  it('AppError subclasses set expected defaults and codes', () => {
    expect(new ValidationError().statusCode).toBe(400);
    expect(new UnauthorizedError().statusCode).toBe(401);
    expect(new ForbiddenError().statusCode).toBe(403);
    expect(new NotFoundError().statusCode).toBe(404);
    expect(new ConflictError('dup', 'DUP').statusCode).toBe(409);
  });

  it('requestIdMiddleware uses incoming X-Request-Id or generates a UUID', async () => {
    const app = express();
    app.use(requestIdMiddleware);
    app.get('/id', (req, res) => res.json({ requestId: req.requestId }));

    const generated = await request(app).get('/id');
    expect(generated.headers['x-request-id']).toBeTruthy();

    const custom = await request(app).get('/id').set('X-Request-Id', 'req-123');
    expect(custom.headers['x-request-id']).toBe('req-123');
    expect(custom.body.requestId).toBe('req-123');
  });

  it('errorHandler returns 500 INTERNAL_ERROR without leaking unexpected error message', async () => {
    const app = express();
    app.get('/boom', () => {
      throw new Error('sensitive database connection string');
    });
    app.use(errorHandler);

    const res = await request(app).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred.',
        details: [],
      },
    });
  });

  it('validate middleware validates params and query and forwards unexpected errors', async () => {
    const app = express();
    app.use(express.json());
    app.get(
      '/items/:id',
      validate({
        params: z.object({ id: z.string().uuid() }),
        query: z.object({ page: z.coerce.number().int().min(1) }),
      }),
      (req, res) => res.json({ params: req.params, query: req.query }),
    );
    app.use(errorHandler);

    const badParams = await request(app).get('/items/not-a-uuid?page=1');
    expect(badParams.status).toBe(400);
    expect(badParams.body.error.code).toBe('VALIDATION_ERROR');

    const ok = await request(app).get('/items/550e8400-e29b-41d4-a716-446655440000?page=2');
    expect(ok.status).toBe(200);
    expect(ok.body.query.page).toBe(2);

    const boomSchema = {
      parse: () => {
        throw new Error('non-zod failure');
      },
    } as unknown as z.ZodTypeAny;
    const errApp = express();
    errApp.get('/err', validate({ query: boomSchema }), (_req, res) => res.json({ ok: true }));
    errApp.use(errorHandler);
    const errRes = await request(errApp).get('/err');
    expect(errRes.status).toBe(500);

    const rootApp = express();
    rootApp.use(express.json());
    rootApp.post('/root', validate({ body: z.object({ a: z.string() }).refine(() => false, { message: 'bad' }) }), (_req, res) => res.json({ ok: true }));
    rootApp.use(errorHandler);
    const rootRes = await request(rootApp).post('/root').send({ a: 'x' });
    expect(rootRes.status).toBe(400);
    expect(rootRes.body.error.details[0].field).toBe('root');
  });
});
