import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { errorHandler } from '../../src/middleware/errorHandler';
import { authenticate, requireRole } from '../../src/middleware/auth';

describe('Auth middleware (authenticate & requireRole)', () => {
  const secret = process.env.JWT_SECRET!;

  function buildTestApp() {
    const app = express();
    app.get('/protected', authenticate, (req, res) => {
      res.status(200).json({ user: req.user });
    });
    app.post('/admin-only', authenticate, requireRole('ADMIN'), (_req, res) => {
      res.status(200).json({ ok: true });
    });
    app.use(errorHandler);
    return app;
  }

  it('returns 401 UNAUTHENTICATED when Authorization header is missing', async () => {
    const res = await request(buildTestApp()).get('/protected');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 401 UNAUTHENTICATED when Authorization header is malformed', async () => {
    const res = await request(buildTestApp())
      .get('/protected')
      .set('Authorization', 'Token abc');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 401 UNAUTHENTICATED for invalid JWT signature', async () => {
    const token = jwt.sign({ sub: 'user-1', role: 'USER' }, 'wrong-secret', {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const res = await request(buildTestApp())
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 401 UNAUTHENTICATED for expired JWT', async () => {
    const token = jwt.sign({ sub: 'user-1', role: 'USER' }, secret, {
      algorithm: 'HS256',
      expiresIn: -10,
    });
    const res = await request(buildTestApp())
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('attaches req.user and allows access for valid JWT', async () => {
    const token = jwt.sign({ sub: 'user-1', role: 'USER' }, secret, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const res = await request(buildTestApp())
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ userId: 'user-1', role: 'USER' });
  });

  it('returns 403 FORBIDDEN when USER accesses an ADMIN endpoint', async () => {
    const token = jwt.sign({ sub: 'user-1', role: 'USER' }, secret, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const res = await request(buildTestApp())
      .post('/admin-only')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 401 UNAUTHENTICATED when Bearer token is empty or claims are invalid', async () => {
    const emptyTokenErr = await new Promise<unknown>((resolve) => {
      const fakeReq = { header: () => 'Bearer   ' } as unknown as express.Request;
      authenticate(fakeReq, {} as express.Response, (err?: unknown) => resolve(err));
    });
    expect(emptyTokenErr).toMatchObject({ statusCode: 401, code: 'UNAUTHENTICATED' });

    const badClaims = jwt.sign({ sub: 123, role: 'SUPERADMIN' }, secret, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const badClaimsRes = await request(buildTestApp())
      .get('/protected')
      .set('Authorization', `Bearer ${badClaims}`);
    expect(badClaimsRes.status).toBe(401);
    expect(badClaimsRes.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 401 UNAUTHENTICATED when requireRole is invoked without authenticate', async () => {
    const app = express();
    app.get('/no-auth', requireRole('ADMIN'), (_req, res) => res.json({ ok: true }));
    app.use(errorHandler);

    const res = await request(app).get('/no-auth');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('allows ADMIN to access an ADMIN endpoint', async () => {
    const token = jwt.sign({ sub: 'admin-1', role: 'ADMIN' }, secret, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const res = await request(buildTestApp())
      .post('/admin-only')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
