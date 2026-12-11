import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestActor, type TestActor } from '../helpers/auth';
import { createTestPrisma, resetDatabase } from '../helpers/db';

describe('Booking & cancellation concurrency', () => {
  const prisma = createTestPrisma();
  const container = createContainer();
  const app = createApp({ container });

  let admin: TestActor;
  let user: TestActor;

  beforeEach(async () => {
    await resetDatabase(prisma);
    admin = await createTestActor(prisma, { email: 'admin@example.com', role: 'ADMIN' });
    user = await createTestActor(prisma, { email: 'user@example.com', role: 'USER' });
  });

  afterAll(async () => {
    await container.prisma.$disconnect();
    await prisma.$disconnect();
  });

  it('prevents overselling: 50 parallel 1-ticket bookings on a 10-seat event allow exactly 10', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'CONC-BOOK-1',
        name: 'High Demand Concert',
        venue: 'Delhi',
        category: 'concert',
        eventDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        ticketPrice: 999,
        totalSeats: 10,
      });
    expect(createRes.status).toBe(201);
    const eventId = createRes.body.id as string;

    const responses = await Promise.all(
      Array.from({ length: 50 }, () =>
        request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${user.token}`)
          .send({ tickets: 1 }),
      ),
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(10);
    expect(conflicts).toHaveLength(40);
    for (const conflict of conflicts) {
      expect(conflict.body.error.code).toBe('INSUFFICIENT_SEATS');
    }

    const dbEvent = await prisma.event.findUnique({ where: { id: eventId } });
    expect(dbEvent!.seatsAvailable).toBe(0);

    const confirmedCount = await prisma.booking.count({
      where: { eventId, status: 'CONFIRMED' },
    });
    expect(confirmedCount).toBe(10);
  });

  it('prevents double-refunding seats: 10 parallel cancellations succeed exactly once', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'CONC-CANCEL-1',
        name: 'Cancel Race Concert',
        venue: 'Mumbai',
        category: 'concert',
        eventDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        ticketPrice: 1200,
        totalSeats: 10,
      });
    const eventId = createRes.body.id as string;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 4 });
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.id as string;

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${user.token}`),
      ),
    );

    const successes = responses.filter((r) => r.status === 200);
    const alreadyCancelled = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(1);
    expect(alreadyCancelled).toHaveLength(9);
    for (const conflict of alreadyCancelled) {
      expect(conflict.body.error.code).toBe('ALREADY_CANCELLED');
    }

    const dbEvent = await prisma.event.findUnique({ where: { id: eventId } });
    expect(dbEvent!.seatsAvailable).toBe(10);
  });
});
