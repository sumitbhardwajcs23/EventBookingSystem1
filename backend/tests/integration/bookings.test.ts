import { randomUUID } from 'crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestActor, type TestActor } from '../helpers/auth';
import { createTestPrisma, resetDatabase } from '../helpers/db';

describe('Booking endpoints integration', () => {
  const prisma = createTestPrisma();
  const container = createContainer();
  const app = createApp({ container });

  let admin: TestActor;
  let userA: TestActor;
  let userB: TestActor;

  const futureDate = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  async function createEvent(overrides: Partial<{ eventCode: string; ticketPrice: number; totalSeats: number; eventDate: string }> = {}) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: overrides.eventCode ?? `EVT-${randomUUID().slice(0, 8)}`,
        name: 'Indie Rock Night',
        venue: 'JLN Stadium, Delhi',
        category: 'concert',
        eventDate: overrides.eventDate ?? futureDate(),
        ticketPrice: overrides.ticketPrice ?? 1499,
        totalSeats: overrides.totalSeats ?? 10,
      });
    expect(res.status).toBe(201);
    return res.body as { id: string; eventCode: string; seatsAvailable: number; ticketPrice: number };
  }

  beforeEach(async () => {
    await resetDatabase(prisma);
    admin = await createTestActor(prisma, { email: 'admin@example.com', role: 'ADMIN' });
    userA = await createTestActor(prisma, { email: 'usera@example.com', role: 'USER' });
    userB = await createTestActor(prisma, { email: 'userb@example.com', role: 'USER' });
  });

  afterAll(async () => {
    await container.prisma.$disconnect();
    await prisma.$disconnect();
  });

  it('requires authentication for booking and my-bookings endpoints', async () => {
    expect((await request(app).post(`/api/events/${randomUUID()}/book`).send({ tickets: 1 })).status).toBe(401);
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });

  it('books tickets, decrements seats atomically, and preserves booking-time price snapshot', async () => {
    const event = await createEvent({ ticketPrice: 1499, totalSeats: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body).toMatchObject({
      id: expect.any(String),
      eventId: event.id,
      tickets: 2,
      unitPrice: 1499,
      totalPrice: 2998,
      status: 'confirmed',
      cancelledAt: null,
      canCancel: true,
      event: {
        eventCode: event.eventCode,
        name: 'Indie Rock Night',
        venue: 'JLN Stadium, Delhi',
      },
    });
    expect(typeof bookRes.body.bookedAt).toBe('string');

    const refreshed = await request(app)
      .get(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(refreshed.body.seatsAvailable).toBe(8);

    // Admin updates price later -> existing booking totalPrice must remain 2998
    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ ticketPrice: 2500 });

    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.data[0].unitPrice).toBe(1499);
    expect(myBookings.body.data[0].totalPrice).toBe(2998);
  });

  it('rejects invalid ticket counts with 400 INVALID_TICKET_COUNT without changing seats', async () => {
    const event = await createEvent({ totalSeats: 10 });

    for (const bad of [0, -1, 1.5, '2', null, undefined]) {
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send(bad === undefined ? {} : { tickets: bad });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_TICKET_COUNT');
    }

    const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(dbEvent!.seatsAvailable).toBe(10);
  });

  it('allows booking exact remaining seats and rejects overselling with 409 INSUFFICIENT_SEATS', async () => {
    const event = await createEvent({ totalSeats: 5 });

    const tooMany = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ tickets: 6 });
    expect(tooMany.status).toBe(409);
    expect(tooMany.body.error.code).toBe('INSUFFICIENT_SEATS');

    const exact = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ tickets: 5 });
    expect(exact.status).toBe(201);

    const soldOut = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ tickets: 1 });
    expect(soldOut.status).toBe(409);
    expect(soldOut.body.error.code).toBe('INSUFFICIENT_SEATS');
  });

  it('rejects booking for started events with 409 EVENT_STARTED', async () => {
    const pastEvent = await prisma.event.create({
      data: {
        eventCode: 'PAST-BOOK-1',
        name: 'Already Started',
        venue: 'Delhi',
        category: 'concert',
        eventDate: new Date(Date.now() - 60_000),
        priceCents: 100000,
        totalSeats: 20,
        seatsAvailable: 20,
        createdBy: admin.id,
      },
    });

    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
  });

  it('rejects booking a soft-deleted event with 404 while preserving booking history', async () => {
    const event = await createEvent({ totalSeats: 10 });

    const booked = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ tickets: 2 });
    expect(booked.status).toBe(201);

    await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`);

    const afterDeleteBook = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ tickets: 1 });
    expect(afterDeleteBook.status).toBe(404);
    expect(afterDeleteBook.body.error.code).toBe('EVENT_NOT_FOUND');

    const history = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(history.status).toBe(200);
    expect(history.body.total).toBe(1);
    expect(history.body.data[0].event.eventCode).toBe(event.eventCode);
  });

  it('returns only caller bookings, newest first, with status filtering and pagination', async () => {
    const e1 = await createEvent({ eventCode: 'HIS-1', totalSeats: 10 });
    const e2 = await createEvent({ eventCode: 'HIS-2', totalSeats: 10 });

    await request(app)
      .post(`/api/events/${e1.id}/book`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ tickets: 1 });
    await request(app)
      .post(`/api/events/${e2.id}/book`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ tickets: 2 });
    await request(app)
      .post(`/api/events/${e1.id}/book`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ tickets: 3 });

    const page1 = await request(app)
      .get('/api/bookings/me?status=confirmed&page=1&limit=1')
      .set('Authorization', `Bearer ${userA.token}`);

    expect(page1.status).toBe(200);
    expect(page1.body.total).toBe(2);
    expect(page1.body.totalPages).toBe(2);
    expect(page1.body.data[0].event.eventCode).toBe('HIS-2');
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('requires authentication and validates booking UUID', async () => {
      expect((await request(app).post(`/api/bookings/${randomUUID()}/cancel`)).status).toBe(401);

      const badId = await request(app)
        .post('/api/bookings/not-a-uuid/cancel')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(badId.status).toBe(400);
      expect(badId.body.error.code).toBe('VALIDATION_ERROR');

      const missing = await request(app)
        .post(`/api/bookings/${randomUUID()}/cancel`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(missing.status).toBe(404);
      expect(missing.body.error.code).toBe('BOOKING_NOT_FOUND');
    });

    it('cancels confirmed booking, restores seats once, and rejects double cancel', async () => {
      const event = await createEvent({ totalSeats: 10 });
      const booked = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 4 });
      expect(booked.status).toBe(201);

      const cancel1 = await request(app)
        .post(`/api/bookings/${booked.body.id}/cancel`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(cancel1.status).toBe(200);
      expect(cancel1.body.status).toBe('cancelled');
      expect(cancel1.body.cancelledAt).toBeTruthy();
      expect(cancel1.body.canCancel).toBe(false);

      const after1 = await prisma.event.findUnique({ where: { id: event.id } });
      expect(after1!.seatsAvailable).toBe(10);

      const cancel2 = await request(app)
        .post(`/api/bookings/${booked.body.id}/cancel`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(cancel2.status).toBe(409);
      expect(cancel2.body.error.code).toBe('ALREADY_CANCELLED');

      const after2 = await prisma.event.findUnique({ where: { id: event.id } });
      expect(after2!.seatsAvailable).toBe(10);
    });

    it('rejects cancellation by non-owner with 403 NOT_BOOKING_OWNER', async () => {
      const event = await createEvent({ totalSeats: 10 });
      const booked = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 3 });

      const cancelRes = await request(app)
        .post(`/api/bookings/${booked.body.id}/cancel`)
        .set('Authorization', `Bearer ${userB.token}`);
      expect(cancelRes.status).toBe(403);
      expect(cancelRes.body.error.code).toBe('NOT_BOOKING_OWNER');

      const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(dbEvent!.seatsAvailable).toBe(7);
    });

    it('rejects cancellation after event has started with 409 EVENT_STARTED', async () => {
      const event = await createEvent({ totalSeats: 10 });
      const booked = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 2 });

      // Simulate event having started
      await prisma.event.update({
        where: { id: event.id },
        data: { eventDate: new Date(Date.now() - 60_000) },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${booked.body.id}/cancel`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(cancelRes.status).toBe(409);
      expect(cancelRes.body.error.code).toBe('EVENT_STARTED');
    });

    it('allows cancelling confirmed booking of a soft-deleted event before start', async () => {
      const event = await createEvent({ totalSeats: 10 });
      const booked = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 2 });

      await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`);

      const cancelRes = await request(app)
        .post(`/api/bookings/${booked.body.id}/cancel`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('cancelled');
    });
  });
});
