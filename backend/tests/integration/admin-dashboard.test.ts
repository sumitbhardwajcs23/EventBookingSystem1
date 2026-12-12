import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestActor, type TestActor } from '../helpers/auth';
import { createTestPrisma, resetDatabase } from '../helpers/db';

describe('Admin Dashboard APIs (analytics, bookings search, users, promotions, settings, publish)', () => {
  const prisma = createTestPrisma();
  const container = createContainer();
  const app = createApp({ container });

  let admin: TestActor;
  let user: TestActor;

  const futureIso = (days = 10) => new Date(Date.now() + days * 86400_000).toISOString();

  beforeEach(async () => {
    await resetDatabase(prisma);
    admin = await createTestActor(prisma, {
      name: 'Raj Admin',
      email: 'admin@example.com',
      role: 'ADMIN',
      password: 'Password1',
    });
    user = await createTestActor(prisma, {
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'USER',
      password: 'Password1',
    });
  });

  afterAll(async () => {
    await container.prisma.$disconnect();
    await prisma.$disconnect();
  });

  it('returns enriched admin stats with registeredUsers, revenueSeries, topEvents, and inventorySummary', async () => {
    const forbidden = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${user.token}`);
    expect(forbidden.status).toBe(403);

    const e1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'ADM-101',
        name: 'Indie Rock Night',
        venue: 'JLN Stadium',
        city: 'Delhi',
        category: 'concert',
        eventDate: futureIso(12),
        ticketPrice: 1000,
        totalSeats: 100,
      });
    expect(e1.status).toBe(201);

    const bookRes = await request(app)
      .post(`/api/events/${e1.body.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 3 });
    expect(bookRes.status).toBe(201);

    const stats7d = await request(app)
      .get('/api/admin/stats?range=7d')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(stats7d.status).toBe(200);
    expect(stats7d.body.registeredUsers).toBe(2);
    expect(stats7d.body.activeUsers).toBe(2);
    expect(stats7d.body.totalRevenue).toBe(3000);
    expect(stats7d.body.periodRevenue).toBe(3000);
    expect(Array.isArray(stats7d.body.revenueSeries)).toBe(true);
    expect(stats7d.body.revenueSeries.length).toBe(7);
    expect(stats7d.body.topEvents[0]).toMatchObject({
      id: e1.body.id,
      name: 'Indie Rock Night',
      revenue: 3000,
      ticketsSold: 3,
    });
    expect(stats7d.body.inventorySummary[0]).toMatchObject({
      category: 'concert',
      totalSeats: 100,
      availableSeats: 97,
      soldSeats: 3,
      salesRate: 3,
    });

    const stats30d = await request(app)
      .get('/api/admin/stats?range=30d')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(stats30d.status).toBe(200);
    expect(stats30d.body.range).toBe('30d');

    const stats90d = await request(app)
      .get('/api/admin/stats?range=90d')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(stats90d.status).toBe(200);
    expect(stats90d.body.range).toBe('90d');
  });

  it('filters admin bookings by q, eventId, status, and date range', async () => {
    const e1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'ADM-201',
        name: 'Delhi Comedy Club',
        venue: 'Habitat',
        city: 'Delhi',
        category: 'comedy',
        eventDate: futureIso(10),
        ticketPrice: 500,
        totalSeats: 40,
      });
    const e2 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'ADM-202',
        name: 'Mumbai Jazz Night',
        venue: 'NCPA',
        city: 'Mumbai',
        category: 'concert',
        eventDate: futureIso(14),
        ticketPrice: 900,
        totalSeats: 40,
      });

    const b1 = await request(app)
      .post(`/api/events/${e1.body.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 2 });
    const b2 = await request(app)
      .post(`/api/events/${e2.body.id}/book`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ tickets: 1 });
    expect(b1.status).toBe(201);
    expect(b2.status).toBe(201);

    await request(app)
      .post(`/api/bookings/${b2.body.id}/cancel`)
      .set('Authorization', `Bearer ${admin.token}`);

    const byCustomer = await request(app)
      .get('/api/admin/bookings?q=asha')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(byCustomer.status).toBe(200);
    expect(byCustomer.body.total).toBe(1);
    expect(byCustomer.body.data[0].id).toBe(b1.body.id);

    const byBookingId = await request(app)
      .get(`/api/admin/bookings?q=${b1.body.id}&status=confirmed`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(byBookingId.status).toBe(200);
    expect(byBookingId.body.total).toBe(1);

    const today = new Date().toISOString().slice(0, 10);
    const byEventAndDate = await request(app)
      .get(`/api/admin/bookings?eventId=${e2.body.id}&status=cancelled&dateFrom=${today}&dateTo=${today}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(byEventAndDate.status).toBe(200);
    expect(byEventAndDate.body.total).toBe(1);
    expect(byEventAndDate.body.data[0].id).toBe(b2.body.id);
  });

  it('lists users cleanly, updates role/isActive, blocks self-modification, and denies disabled login', async () => {
    const forbidden = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${user.token}`);
    expect(forbidden.status).toBe(403);

    const listRes = await request(app)
      .get('/api/admin/users?q=asha&role=USER&isActive=true')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.total).toBe(1);
    expect(listRes.body.data[0]).toMatchObject({
      email: 'asha@example.com',
      role: 'USER',
      isActive: true,
    });
    expect(listRes.body.data[0].passwordHash).toBeUndefined();

    // Missing user returns 404
    const missingUser = await request(app)
      .patch('/api/admin/users/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });
    expect(missingUser.status).toBe(404);

    // Block self deactivation
    const selfDisable = await request(app)
      .patch(`/api/admin/users/${admin.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });
    expect(selfDisable.status).toBe(409);

    // Disable and update role on regular user
    const disableRes = await request(app)
      .patch(`/api/admin/users/${user.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false, role: 'ADMIN' });
    expect(disableRes.status).toBe(200);
    expect(disableRes.body.isActive).toBe(false);
    expect(disableRes.body.role).toBe('ADMIN');

    const inactiveFilter = await request(app)
      .get('/api/admin/users?isActive=false')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(inactiveFilter.body.total).toBe(1);

    // Disabled user cannot log in
    const disabledLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'Password1' });
    expect(disabledLogin.status).toBe(403);
    expect(disabledLogin.body.error.code).toBe('ACCOUNT_DISABLED');
  });

  it('supports Admin promotions CRUD and filters inactive/expired offers on public endpoint', async () => {
    const createRes = await request(app)
      .post('/api/admin/promotions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        code: 'EARLY25',
        title: 'Early Bird 25% Off',
        description: 'Save on advance concert tickets',
        badgeText: '25% OFF',
        discountLabel: '25% Off',
        discountType: 'percentage',
        discountValue: 25,
        minTickets: 2,
        startsAt: new Date(Date.now() - 86400_000).toISOString(),
        expiresAt: futureIso(30),
        isActive: true,
      });
    expect(createRes.status).toBe(201);
    const promoId = createRes.body.id as string;

    const dupCreate = await request(app)
      .post('/api/admin/promotions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        code: 'EARLY25',
        title: 'Duplicate Code',
        badgeText: 'DUP',
        discountLabel: '10% Off',
      });
    expect(dupCreate.status).toBe(409);

    const pubActive = await request(app).get('/api/promotions');
    expect(pubActive.status).toBe(200);
    expect(pubActive.body.data.some((p: { code: string }) => p.code === 'EARLY25')).toBe(true);

    // Deactivate offer -> disappears from public endpoint, stays visible in admin list
    const patchRes = await request(app)
      .patch(`/api/admin/promotions/${promoId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.isActive).toBe(false);

    const missingPatch = await request(app)
      .patch('/api/admin/promotions/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: true });
    expect(missingPatch.status).toBe(404);

    const pubAfter = await request(app).get('/api/promotions');
    expect(pubAfter.body.data.some((p: { code: string }) => p.code === 'EARLY25')).toBe(false);

    const adminList = await request(app)
      .get('/api/admin/promotions')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.data.some((p: { code: string }) => p.code === 'EARLY25')).toBe(true);

    const delRes = await request(app)
      .delete(`/api/admin/promotions/${promoId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(delRes.status).toBe(204);

    const missingDel = await request(app)
      .delete('/api/admin/promotions/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(missingDel.status).toBe(404);
  });

  it('allows authenticated password change and supports event unpublish/publish visibility', async () => {
    const badChange = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ currentPassword: 'WrongPass1', newPassword: 'NewPassword2' });
    expect(badChange.status).toBe(401);

    const goodChange = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ currentPassword: 'Password1', newPassword: 'NewPassword2' });
    expect(goodChange.status).toBe(200);

    const loginNew = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'NewPassword2' });
    expect(loginNew.status).toBe(200);

    // Unpublish event hides it from public listing while admin includeUnpublished still sees it
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'PUB-1',
        name: 'Draft Theatre Play',
        venue: 'Prithvi Theatre',
        city: 'Mumbai',
        category: 'theatre',
        eventDate: futureIso(8),
        ticketPrice: 600,
        totalSeats: 50,
        isPublished: false,
      });
    expect(created.status).toBe(201);
    expect(created.body.isPublished).toBe(false);

    const publicList = await request(app).get('/api/events/search');
    expect(publicList.body.data.some((e: { eventCode: string }) => e.eventCode === 'PUB-1')).toBe(
      false,
    );

    const adminEvents = await request(app)
      .get('/api/events/search?includeUnpublished=true')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminEvents.body.data.some((e: { eventCode: string }) => e.eventCode === 'PUB-1')).toBe(
      true,
    );
  });
});
