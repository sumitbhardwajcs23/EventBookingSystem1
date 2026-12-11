import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';

describe('GET /api/health', () => {
  const container = createContainer();
  const app = createApp({ container });

  afterAll(async () => {
    await container.prisma.$disconnect();
  });

  it('returns 200 with { status: "ok" }', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('returns 404 NOT_FOUND for unknown endpoints', async () => {
    const defaultApp = createApp();
    const response = await request(defaultApp).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
