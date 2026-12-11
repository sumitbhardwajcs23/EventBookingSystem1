import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestActor, type TestActor } from '../helpers/auth';
import { createTestPrisma, resetDatabase } from '../helpers/db';

describe('StagePass marketplace search, trending, promotions, and newsletter', () => {
  const prisma = createTestPrisma();
  const container = createContainer();
  const app = createApp({ container });

  let admin: TestActor;
  let user: TestActor;

  const futureIso = (days = 7) => new Date(Date.now() + days * 86400_000).toISOString();

  beforeEach(async () => {
    await resetDatabase(prisma);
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

  it('supports multi-category filtering, availableOnly, organizer search, and sort=trending', async () => {
    const theatreRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'MKT-THR-1',
        name: 'Hamlet Stage Play',
        organizer: 'Prithvi Repertory',
        venue: 'Prithvi Theatre',
        city: 'Mumbai',
        category: 'theatre',
        isDemo: true,
        eventDate: futureIso(5),
        ticketPrice: 700,
        totalSeats: 50,
      });
    expect(theatreRes.status).toBe(201);
    expect(theatreRes.body.organizer).toBe('Prithvi Repertory');
    expect(theatreRes.body.isDemo).toBe(true);
    expect(theatreRes.body.seatsSold).toBe(0);

    const comedyRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'MKT-CMD-1',
        name: 'Late Night Laughs',
        organizer: 'Canvas Comedy Club',
        venue: 'Habitat',
        city: 'Mumbai',
        category: 'comedy',
        eventDate: futureIso(8),
        ticketPrice: 499,
        totalSeats: 20,
      });
    expect(comedyRes.status).toBe(201);

    const soldOutRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'MKT-SOL-1',
        name: 'Sold Out Comedy',
        organizer: 'Canvas Comedy Club',
        venue: 'Habitat',
        city: 'Mumbai',
        category: 'comedy',
        eventDate: futureIso(4),
        ticketPrice: 599,
        totalSeats: 2,
      });
    expect(soldOutRes.status).toBe(201);

    // Book out Sold Out Comedy & book 5 seats on Late Night Laughs
    await request(app)
      .post(`/api/events/${soldOutRes.body.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 2 });
    await request(app)
      .post(`/api/events/${comedyRes.body.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 5 });

    // Multi-category filter
    const multiCat = await request(app).get('/api/events/search?categories=theatre,comedy');
    expect(multiCat.status).toBe(200);
    expect(multiCat.body.total).toBe(3);

    // Available only excludes sold-out event
    const availOnly = await request(app).get(
      '/api/events/search?categories=theatre,comedy&availableOnly=true',
    );
    expect(availOnly.status).toBe(200);
    expect(availOnly.body.total).toBe(2);

    // Search by organizer
    const byOrganizer = await request(app).get('/api/events/search?q=Prithvi%20Repertory');
    expect(byOrganizer.status).toBe(200);
    expect(byOrganizer.body.data).toHaveLength(1);
    expect(byOrganizer.body.data[0].eventCode).toBe('MKT-THR-1');

    // Trending sort returns events with most sold tickets first
    const trending = await request(app).get('/api/events/search?sort=trending');
    expect(trending.status).toBe(200);
    expect(trending.body.data[0].eventCode).toBe('MKT-CMD-1');
    expect(trending.body.data[0].seatsSold).toBe(5);
  });

  it('returns active database promotions without inactive ones', async () => {
    await prisma.promotion.createMany({
      data: [
        {
          code: 'EARLY15',
          title: 'Early Bird Tickets',
          description: 'Limited early-bird allocation on select concerts.',
          badgeText: 'EARLY BIRD',
          discountLabel: 'Demo Offer · 15% Off',
          minTickets: 1,
          isActive: true,
          isDemo: true,
          sortOrder: 1,
        },
        {
          code: 'EXPIRED',
          title: 'Expired Promo',
          description: 'No longer active',
          badgeText: 'INACTIVE',
          discountLabel: 'Inactive',
          minTickets: 1,
          isActive: false,
          isDemo: true,
          sortOrder: 2,
        },
      ],
    });

    const res = await request(app).get('/api/promotions');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({
      code: 'EARLY15',
      title: 'Early Bird Tickets',
      isDemo: true,
    });
  });

  it('validates newsletter email and persists subscriptions idempotently', async () => {
    const invalid = await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'not-an-email' });
    expect(invalid.status).toBe(400);

    const first = await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'Asha.Rao@Example.com' });
    expect(first.status).toBe(201);
    expect(first.body.email).toBe('asha.rao@example.com');
    expect(first.body.alreadySubscribed).toBe(false);

    const dup = await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'asha.rao@example.com' });
    expect(dup.status).toBe(200);
    expect(dup.body.alreadySubscribed).toBe(true);
  });
});
