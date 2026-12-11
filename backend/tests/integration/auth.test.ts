import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestPrisma, resetDatabase } from '../helpers/db';

describe('Auth endpoints integration', () => {
  const prisma = createTestPrisma();
  const container = createContainer();
  const app = createApp({ container });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await container.prisma.$disconnect();
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a user, hashes password in DB, and omits passwordHash in response', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Asha Rao',
        email: 'Asha@Example.com',
        password: 'Password1',
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toEqual({
        id: expect.any(String),
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'USER',
      });
      expect(res.body.user.passwordHash).toBeUndefined();

      const dbUser = await prisma.user.findUnique({ where: { email: 'asha@example.com' } });
      expect(dbUser).not.toBeNull();
      expect(dbUser!.passwordHash).not.toBe('Password1');
      expect(dbUser!.passwordHash.startsWith('$2')).toBe(true);
    });

    it('rejects duplicate email with different casing with 409 EMAIL_EXISTS', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Asha Rao',
        email: 'asha@example.com',
        password: 'Password1',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Asha Two',
        email: 'ASHA@EXAMPLE.COM',
        password: 'Password2',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_EXISTS');
    });

    it('rejects invalid email with 400 VALIDATION_ERROR', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Asha Rao',
        email: 'not-an-email',
        password: 'Password1',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(res.body.error.details)).toBe(true);
    });

    it('rejects weak passwords (< 8 chars, no digit, or no letter) with 400 VALIDATION_ERROR', async () => {
      for (const weak of ['Abc123', 'abcdefgh', '12345678']) {
        const res = await request(app).post('/api/auth/register').send({
          name: 'Asha Rao',
          email: 'asha@example.com',
          password: weak,
        });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }
    });

    it('ignores role in payload and always creates USER', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password1',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');

      const dbUser = await prisma.user.findUnique({ where: { email: 'sneaky@example.com' } });
      expect(dbUser!.role).toBe('USER');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Asha Rao',
        email: 'asha@example.com',
        password: 'Password1',
      });
    });

    it('returns 200 with HS256 JWT and user profile for valid credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'asha@example.com',
        password: 'Password1',
      });

      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.expiresIn).toBe(3600);
      expect(res.body.user).toEqual({
        id: expect.any(String),
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'USER',
      });

      const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET!, {
        algorithms: ['HS256'],
      }) as jwt.JwtPayload;
      expect(decoded.sub).toBe(res.body.user.id);
      expect(decoded.role).toBe('USER');
    });

    it('returns the same generic 401 INVALID_CREDENTIALS for wrong password and unknown email', async () => {
      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'asha@example.com',
        password: 'WrongPassword1',
      });
      const unknownEmail = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password1',
      });

      expect(wrongPass.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPass.body.error.code).toBe('INVALID_CREDENTIALS');
      expect(unknownEmail.body.error.code).toBe('INVALID_CREDENTIALS');
      expect(wrongPass.body.error.message).toBe(unknownEmail.body.error.message);
    });
  });

  describe('Rate limiting on /api/auth/*', () => {
    it('returns 429 RATE_LIMITED after 10 attempts per minute per IP', async () => {
      const limitedApp = createApp({ container, authRateLimitMax: 10 });

      for (let i = 0; i < 10; i++) {
        await request(limitedApp).post('/api/auth/login').send({
          email: 'nobody@example.com',
          password: 'Password1',
        });
      }

      const eleventh = await request(limitedApp).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password1',
      });

      expect(eleventh.status).toBe(429);
      expect(eleventh.body.error.code).toBe('RATE_LIMITED');
    });
  });
});
