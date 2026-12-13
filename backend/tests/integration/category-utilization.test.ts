import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestActor, type TestActor } from '../helpers/auth';
import { createTestPrisma, resetDatabase } from '../helpers/db';

describe('Category Utilization Analytics (Admin API)', () => {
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

  it('rejects non-admin users and handles empty database cleanly with zero utilization', async () => {
    const forbidden = await request(app)
      .get('/api/admin/analytics/categories')
      .set('Authorization', `Bearer ${user.token}`);
    expect(forbidden.status).toBe(403);

    const emptyRes = await request(app)
      .get('/api/admin/analytics/categories')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body.summary.totalEvents).toBe(0);
    expect(emptyRes.body.summary.ticketsSold).toBe(0);
    expect(emptyRes.body.summary.totalRevenue).toBe(0);
    expect(emptyRes.body.summary.overallUtilization).toBe(0);
    expect(emptyRes.body.insights).toEqual([]);
  });

  it('computes accurate category utilization, excludes cancelled bookings, handles zero capacity, and supports filters', async () => {
    const concertRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'ANA-CON',
        name: 'Rock Arena Delhi',
        venue: 'JLN Stadium',
        city: 'Delhi',
        category: 'concert',
        eventDate: futureIso(12),
        ticketPrice: 1000,
        totalSeats: 100,
      });
    const sportsRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'ANA-SPT',
        name: 'Mumbai Derby',
        venue: 'Wankhede',
        city: 'Mumbai',
        category: 'sports',
        eventDate: futureIso(14),
        ticketPrice: 500,
        totalSeats: 50,
      });

    // Zero-capacity event in theatre category
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'ANA-THR',
        name: 'Invite Only Play',
        venue: 'Prithvi',
        city: 'Mumbai',
        category: 'theatre',
        eventDate: futureIso(16),
        ticketPrice: 0,
        totalSeats: 0,
      });

    // Book 40 tickets on concert (confirmed) + 10 tickets (cancelled)
    const b1 = await request(app)
      .post(`/api/events/${concertRes.body.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 40 });
    expect(b1.status).toBe(201);

    const b2 = await request(app)
      .post(`/api/events/${concertRes.body.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 10 });
    expect(b2.status).toBe(201);
    await request(app)
      .post(`/api/bookings/${b2.body.id}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);

    // Book 10 tickets on sports
    await request(app)
      .post(`/api/events/${sportsRes.body.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 10 });

    const allRes = await request(app)
      .get('/api/admin/analytics/categories')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(allRes.status).toBe(200);

    const concertRow = allRes.body.categories.find(
      (c: { slug: string }) => c.slug === 'concert',
    );
    expect(concertRow).toBeDefined();
    expect(concertRow.totalEvents).toBe(1);
    expect(concertRow.upcomingEvents).toBe(1);
    expect(concertRow.ticketsSold).toBe(40); // Cancelled 10 excluded
    expect(concertRow.totalCapacity).toBe(100);
    expect(concertRow.availableTickets).toBe(60);
    expect(concertRow.bookingCount).toBe(1);
    expect(concertRow.totalRevenue).toBe(40000);
    expect(concertRow.utilizationPercentage).toBe(40);
    expect(concertRow.performanceStatus).toBe('Healthy');

    const theatreRow = allRes.body.categories.find(
      (c: { slug: string }) => c.slug === 'theatre',
    );
    expect(theatreRow.totalCapacity).toBe(0);
    expect(theatreRow.utilizationPercentage).toBe(0);
    expect(theatreRow.performanceStatus).toBe('No Capacity');

    expect(allRes.body.trends.length).toBeGreaterThan(0);
    expect(allRes.body.insights.length).toBeGreaterThan(0);

    // Filter by city = Mumbai -> excludes Delhi concert
    const mumbaiRes = await request(app)
      .get('/api/admin/analytics/categories?city=Mumbai')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(mumbaiRes.status).toBe(200);
    expect(mumbaiRes.body.summary.ticketsSold).toBe(10);
    expect(mumbaiRes.body.summary.totalRevenue).toBe(5000);

    // Filter by category = concert
    const concertFilterRes = await request(app)
      .get('/api/admin/analytics/categories?category=concert')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(concertFilterRes.status).toBe(200);
    expect(concertFilterRes.body.categories).toHaveLength(1);
    expect(concertFilterRes.body.categories[0].slug).toBe('concert');

    // Inverted date range rejected with 400
    const badRange = await request(app)
      .get('/api/admin/analytics/categories?dateFrom=2027-05-10&dateTo=2027-01-01')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(badRange.status).toBe(400);

    // Valid date range and upcoming/completed status filters work
    const dateFrom = new Date(Date.now() + 11 * 86400_000).toISOString();
    const dateTo = new Date(Date.now() + 15 * 86400_000).toISOString();
    const upcomingRes = await request(app)
      .get(
        `/api/admin/analytics/categories?status=upcoming&dateFrom=${encodeURIComponent(dateFrom)}&dateTo=${encodeURIComponent(dateTo)}`,
      )
      .set('Authorization', `Bearer ${admin.token}`);
    expect(upcomingRes.status).toBe(200);
    expect(upcomingRes.body.summary.totalEvents).toBe(2);

    const completedRes = await request(app)
      .get('/api/admin/analytics/categories?status=completed')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(completedRes.status).toBe(200);
    expect(completedRes.body.summary.totalEvents).toBe(0);
  });
});
