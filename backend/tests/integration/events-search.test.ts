import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestActor, type TestActor } from '../helpers/auth';
import { createTestPrisma, resetDatabase } from '../helpers/db';

describe('Events listing and search integration', () => {
  const prisma = createTestPrisma();
  const container = createContainer();
  const app = createApp({ container });

  let admin: TestActor;
  let user: TestActor;

  beforeEach(async () => {
    await resetDatabase(prisma);
    admin = await createTestActor(prisma, { email: 'admin@example.com', role: 'ADMIN' });
    user = await createTestActor(prisma, { email: 'user@example.com', role: 'USER' });

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    await prisma.event.createMany({
      data: [
        {
          eventCode: 'PAST-001',
          name: 'Past Symphony',
          venue: 'Delhi Hall',
          category: 'concert',
          eventDate: new Date(now - 3 * dayMs),
          priceCents: 100000,
          totalSeats: 100,
          seatsAvailable: 100,
          createdBy: admin.id,
        },
        {
          eventCode: 'DEL-001',
          name: 'Deleted Rock',
          venue: 'Delhi Stadium',
          category: 'concert',
          eventDate: new Date(now + 5 * dayMs),
          priceCents: 150000,
          totalSeats: 100,
          seatsAvailable: 100,
          deletedAt: new Date(now),
          createdBy: admin.id,
        },
        {
          eventCode: 'CON-001',
          name: 'Indie Rock Night',
          venue: 'JLN Stadium, Delhi',
          category: 'concert',
          eventDate: new Date('2027-02-14T13:30:00.000Z'),
          priceCents: 149900,
          totalSeats: 200,
          seatsAvailable: 200,
          createdBy: admin.id,
        },
        {
          eventCode: 'CNF-001',
          name: 'DevSummit 2027',
          venue: 'Bharat Mandapam, Delhi',
          category: 'conference',
          eventDate: new Date('2027-01-20T09:00:00.000Z'),
          priceCents: 499900,
          totalSeats: 500,
          seatsAvailable: 500,
          createdBy: admin.id,
        },
        {
          eventCode: 'SPT-001',
          name: 'Premier Cricket Derby',
          venue: 'Eden Gardens, Kolkata',
          category: 'sports',
          eventDate: new Date('2027-03-10T14:00:00.000Z'),
          priceCents: 250000,
          totalSeats: 1000,
          seatsAvailable: 1000,
          createdBy: admin.id,
        },
        {
          eventCode: 'THR-001',
          name: 'The Last Act',
          venue: 'Prithvi Theatre, Mumbai',
          category: 'theatre',
          eventDate: new Date('2027-02-28T19:00:00.000Z'),
          priceCents: 80000,
          totalSeats: 120,
          seatsAvailable: 120,
          createdBy: admin.id,
        },
      ],
    });
  });

  afterAll(async () => {
    await container.prisma.$disconnect();
    await prisma.$disconnect();
  });

  describe('GET /api/events', () => {
    it('excludes past and deleted events, sorts by date ascending, and paginates', async () => {
      const page1 = await request(app)
        .get('/api/events?page=1&limit=2')
        .set('Authorization', `Bearer ${user.token}`);

      expect(page1.status).toBe(200);
      expect(page1.body.total).toBe(4);
      expect(page1.body.totalPages).toBe(2);
      expect(page1.body.page).toBe(1);
      expect(page1.body.limit).toBe(2);
      expect(page1.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CNF-001',
        'CON-001',
      ]);

      const page2 = await request(app)
        .get('/api/events?page=2&limit=2')
        .set('Authorization', `Bearer ${user.token}`);

      expect(page2.status).toBe(200);
      expect(page2.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'THR-001',
        'SPT-001',
      ]);
    });

    it('supports sorting by price and -price', async () => {
      const asc = await request(app)
        .get('/api/events?sort=price')
        .set('Authorization', `Bearer ${user.token}`);
      expect(asc.status).toBe(200);
      expect(asc.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'THR-001',
        'CON-001',
        'SPT-001',
        'CNF-001',
      ]);

      const desc = await request(app)
        .get('/api/events?sort=-price')
        .set('Authorization', `Bearer ${user.token}`);
      expect(desc.status).toBe(200);
      expect(desc.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CNF-001',
        'SPT-001',
        'CON-001',
        'THR-001',
      ]);
    });
  });

  describe('GET /api/events/search', () => {
    it('supports q, name, venue, category, date range, and price range individually', async () => {
      const byQ = await request(app)
        .get('/api/events/search?q=delhi')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byQ.status).toBe(200);
      expect(byQ.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CNF-001',
        'CON-001',
      ]);

      const byName = await request(app)
        .get('/api/events/search?name=cricket')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byName.status).toBe(200);
      expect(byName.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SPT-001']);

      const byVenue = await request(app)
        .get('/api/events/search?venue=mumbai')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual(['THR-001']);

      const byCategory = await request(app)
        .get('/api/events/search?category=concert')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CON-001',
      ]);

      const byDateRange = await request(app)
        .get('/api/events/search?dateFrom=2027-02-01&dateTo=2027-02-28')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CON-001',
        'THR-001',
      ]);

      const byPriceRange = await request(app)
        .get('/api/events/search?minPrice=1000&maxPrice=3000')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byPriceRange.status).toBe(200);
      expect(byPriceRange.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CON-001',
        'SPT-001',
      ]);
    });

    it('supports combining multiple filters', async () => {
      const combined = await request(app)
        .get('/api/events/search?q=stadium&category=concert&minPrice=1000&maxPrice=2000')
        .set('Authorization', `Bearer ${user.token}`);
      expect(combined.status).toBe(200);
      expect(combined.body.total).toBe(1);
      expect(combined.body.data[0].eventCode).toBe('CON-001');
    });

    it('rejects inverted date or price ranges with 400 VALIDATION_ERROR', async () => {
      const badDate = await request(app)
        .get('/api/events/search?dateFrom=2027-03-01&dateTo=2027-02-01')
        .set('Authorization', `Bearer ${user.token}`);
      expect(badDate.status).toBe(400);
      expect(badDate.body.error.code).toBe('VALIDATION_ERROR');

      const badPrice = await request(app)
        .get('/api/events/search?minPrice=3000&maxPrice=1000')
        .set('Authorization', `Bearer ${user.token}`);
      expect(badPrice.status).toBe(400);
      expect(badPrice.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('allows includePast=true for ADMIN and rejects for USER', async () => {
      const userRes = await request(app)
        .get('/api/events/search?includePast=true')
        .set('Authorization', `Bearer ${user.token}`);
      expect(userRes.status).toBe(403);

      const adminRes = await request(app)
        .get('/api/events/search?includePast=true')
        .set('Authorization', `Bearer ${admin.token}`);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.total).toBe(5);
    });
  });
});
