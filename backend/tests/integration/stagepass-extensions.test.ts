import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestActor, type TestActor } from '../helpers/auth';
import { createTestPrisma, resetDatabase } from '../helpers/db';

describe('StagePass public browsing, profile, categories, and admin APIs', () => {
  const prisma = createTestPrisma();
  const container = createContainer();
  const app = createApp({ container });

  let admin: TestActor;
  let user: TestActor;

  const futureIso = (days = 7) => new Date(Date.now() + days * 86400_000).toISOString();

  beforeEach(async () => {
    await resetDatabase(prisma);
    await prisma.eventCategoryConfig.deleteMany({
      where: {
        slug: {
          notIn: [
            'concert',
            'sports',
            'theatre',
            'comedy',
            'conference',
            'festivals',
            'workshops',
            'arts',
            'movies',
            'others',
          ],
        },
      },
    });
    admin = await createTestActor(prisma, {
      name: 'Raj Admin',
      email: 'admin@example.com',
      role: 'ADMIN',
    });
    user = await createTestActor(prisma, {
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'USER',
    });
  });

  afterAll(async () => {
    await container.prisma.$disconnect();
    await prisma.$disconnect();
  });

  it('allows anonymous visitors to browse events, search by city, view details, and list cities', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'CON-STAGE-1',
        name: 'Indie Rock Night',
        description: 'Live indie rock concert under stadium lights.',
        venue: 'JLN Stadium',
        address: 'Pragati Vihar, New Delhi 110003',
        city: 'Delhi',
        category: 'concert',
        imageUrl: '/images/event-concert.jpg',
        isFeatured: true,
        eventDate: futureIso(10),
        ticketPrice: 999,
        totalSeats: 100,
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body).toMatchObject({
      description: 'Live indie rock concert under stadium lights.',
      address: 'Pragati Vihar, New Delhi 110003',
      city: 'Delhi',
      imageUrl: '/images/event-concert.jpg',
      isFeatured: true,
    });

    const listRes = await request(app).get('/api/events');
    expect(listRes.status).toBe(200);
    expect(listRes.body.total).toBe(1);

    const searchCity = await request(app).get('/api/events/search?city=Delhi&featured=true');
    expect(searchCity.status).toBe(200);
    expect(searchCity.body.total).toBe(1);

    const citiesRes = await request(app).get('/api/events/cities');
    expect(citiesRes.status).toBe(200);
    expect(citiesRes.body.cities).toEqual(['Delhi']);

    const detailRes = await request(app).get(`/api/events/${createRes.body.id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.city).toBe('Delhi');

    // includePast=true still requires ADMIN
    const guestPast = await request(app).get('/api/events/search?includePast=true');
    expect(guestPast.status).toBe(401);

    const userPast = await request(app)
      .get('/api/events/search?includePast=true')
      .set('Authorization', `Bearer ${user.token}`);
    expect(userPast.status).toBe(403);
  });

  it('returns current user profile from GET /api/auth/me', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${user.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user).toEqual({
      id: user.id,
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'USER',
    });
  });

  it('lists public categories and lets ADMIN create/toggle categories', async () => {
    const publicCats = await request(app).get('/api/categories');
    expect(publicCats.status).toBe(200);
    expect(publicCats.body.data.length).toBeGreaterThanOrEqual(7);

    const userAttempt = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ slug: 'standup-open-mic', name: 'Stand-up Open Mic' });
    expect(userAttempt.status).toBe(403);

    const created = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ slug: 'standup-open-mic', name: 'Stand-up Open Mic', sortOrder: 9 });
    expect(created.status).toBe(201);
    expect(created.body.slug).toBe('standup-open-mic');

    const toggled = await request(app)
      .patch('/api/categories/standup-open-mic')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false, name: 'Open Mic Nights', sortOrder: 10 });
    expect(toggled.status).toBe(200);
    expect(toggled.body.isActive).toBe(false);

    // Duplicate category slug -> 409
    const dupCat = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ slug: 'standup-open-mic', name: 'Duplicate' });
    expect(dupCat.status).toBe(409);

    // Non-existent category update -> 404
    const missingCat = await request(app)
      .patch('/api/categories/does-not-exist')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Missing' });
    expect(missingCat.status).toBe(404);

    // includeInactive=true: 403 for USER, 200 for ADMIN
    const userInc = await request(app)
      .get('/api/categories?includeInactive=true')
      .set('Authorization', `Bearer ${user.token}`);
    expect(userInc.status).toBe(403);

    const adminInc = await request(app)
      .get('/api/categories?includeInactive=true')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminInc.status).toBe(200);
    expect(
      adminInc.body.data.some((c: { slug: string }) => c.slug === 'standup-open-mic'),
    ).toBe(true);

    // Creating event with inactive category -> 400 VALIDATION_ERROR
    const inactiveEvt = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'INACT-1',
        name: 'Inactive Cat Show',
        venue: 'Delhi',
        category: 'standup-open-mic',
        eventDate: futureIso(5),
        ticketPrice: 500,
        totalSeats: 20,
      });
    expect(inactiveEvt.status).toBe(400);
  });

  it('exposes admin bookings and stats endpoints exclusively to ADMIN', async () => {
    const emptyStats = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(emptyStats.status).toBe(200);
    expect(emptyStats.body.totalTicketsSold).toBe(0);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'STAT-001',
        name: 'Stats Show',
        venue: 'Auditorium',
        city: 'Mumbai',
        category: 'theatre',
        eventDate: futureIso(5),
        ticketPrice: 500,
        totalSeats: 20,
      });

    const bookRes = await request(app)
      .post(`/api/events/${eventRes.body.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 3 });

    const bookToCancel = await request(app)
      .post(`/api/events/${eventRes.body.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 1 });
    await request(app)
      .post(`/api/bookings/${bookToCancel.body.id}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);

    expect((await request(app).get('/api/admin/bookings')).status).toBe(401);
    expect(
      (await request(app).get('/api/admin/bookings').set('Authorization', `Bearer ${user.token}`))
        .status,
    ).toBe(403);
    expect(
      (await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${user.token}`))
        .status,
    ).toBe(403);

    const bookingsRes = await request(app)
      .get('/api/admin/bookings?status=confirmed&page=1&limit=10')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(bookingsRes.status).toBe(200);
    expect(bookingsRes.body.total).toBe(1);
    expect(bookingsRes.body.data[0]).toMatchObject({
      id: bookRes.body.id,
      tickets: 3,
      totalPrice: 1500,
      user: { name: 'Asha Rao', email: 'asha@example.com' },
      event: { eventCode: 'STAT-001', city: 'Mumbai' },
    });

    const cancelledRes = await request(app)
      .get('/api/admin/bookings?status=cancelled')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(cancelledRes.status).toBe(200);
    expect(cancelledRes.body.total).toBe(1);

    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body).toMatchObject({
      totalEvents: 1,
      upcomingEvents: 1,
      totalBookings: 2,
      confirmedBookings: 1,
      totalTicketsSold: 3,
      totalRevenue: 1500,
    });
  });
});
