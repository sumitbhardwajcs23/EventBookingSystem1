import { randomUUID } from 'crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestActor, type TestActor } from '../helpers/auth';
import { createTestPrisma, resetDatabase } from '../helpers/db';

describe('Events CRUD integration', () => {
  const prisma = createTestPrisma();
  const container = createContainer();
  const app = createApp({ container });

  let admin: TestActor;
  let user: TestActor;

  const futureIso = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    await resetDatabase(prisma);
    admin = await createTestActor(prisma, { email: 'admin@example.com', role: 'ADMIN' });
    user = await createTestActor(prisma, { email: 'user@example.com', role: 'USER' });
  });

  afterAll(async () => {
    await container.prisma.$disconnect();
    await prisma.$disconnect();
  });

  describe('Authentication & Authorization', () => {
    it('returns 401 UNAUTHENTICATED for anonymous requests to event endpoints', async () => {
      const id = randomUUID();
      expect((await request(app).get(`/api/events/${id}`)).status).toBe(401);
      expect((await request(app).post('/api/events').send({})).status).toBe(401);
      expect((await request(app).put(`/api/events/${id}`).send({})).status).toBe(401);
      expect((await request(app).delete(`/api/events/${id}`)).status).toBe(401);
      expect((await request(app).post(`/api/events/${id}/add-seats`).send({ seats: 5 })).status).toBe(401);
    });

    it('returns 403 FORBIDDEN when USER calls admin event mutations', async () => {
      const id = randomUUID();
      expect(
        (
          await request(app)
            .post('/api/events')
            .set('Authorization', `Bearer ${user.token}`)
            .send({
              eventCode: 'CON-1',
              name: 'Show',
              venue: 'Venue',
              category: 'concert',
              eventDate: futureIso(),
              ticketPrice: 100,
              totalSeats: 10,
            })
        ).status,
      ).toBe(403);

      expect(
        (
          await request(app)
            .put(`/api/events/${id}`)
            .set('Authorization', `Bearer ${user.token}`)
            .send({ name: 'New Name' })
        ).status,
      ).toBe(403);

      expect(
        (
          await request(app)
            .delete(`/api/events/${id}`)
            .set('Authorization', `Bearer ${user.token}`)
        ).status,
      ).toBe(403);

      expect(
        (
          await request(app)
            .post(`/api/events/${id}/add-seats`)
            .set('Authorization', `Bearer ${user.token}`)
            .send({ seats: 10 })
        ).status,
      ).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('creates an event as admin and sets seatsAvailable = totalSeats', async () => {
      const eventDate = futureIso();
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'CON-2027-001',
          name: 'Indie Rock Night',
          venue: 'JLN Stadium, Delhi',
          category: 'concert',
          eventDate,
          ticketPrice: 1499,
          totalSeats: 200,
        });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        id: expect.any(String),
        eventCode: 'CON-2027-001',
        name: 'Indie Rock Night',
        venue: 'JLN Stadium, Delhi',
        category: 'concert',
        eventDate,
        ticketPrice: 1499,
        totalSeats: 200,
        seatsAvailable: 200,
      });
    });

    it('rejects duplicate eventCode with 409 EVENT_CODE_EXISTS', async () => {
      const payload = {
        eventCode: 'CON-DUP-1',
        name: 'Show 1',
        venue: 'Delhi',
        category: 'concert',
        eventDate: futureIso(),
        ticketPrice: 500,
        totalSeats: 50,
      };
      await request(app).post('/api/events').set('Authorization', `Bearer ${admin.token}`).send(payload);

      const dup = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ ...payload, name: 'Show 2' });

      expect(dup.status).toBe(409);
      expect(dup.body.error.code).toBe('EVENT_CODE_EXISTS');
    });

    it('rejects past date, negative price, and invalid category with 400 VALIDATION_ERROR', async () => {
      const past = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'PAST-1',
          name: 'Past',
          venue: 'Delhi',
          category: 'concert',
          eventDate: new Date(Date.now() - 60_000).toISOString(),
          ticketPrice: 500,
          totalSeats: 50,
        });
      expect(past.status).toBe(400);
      expect(past.body.error.code).toBe('VALIDATION_ERROR');

      const negPrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'NEG-1',
          name: 'Neg',
          venue: 'Delhi',
          category: 'concert',
          eventDate: futureIso(),
          ticketPrice: -10,
          totalSeats: 50,
        });
      expect(negPrice.status).toBe(400);

      const badCat = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'CAT-1',
          name: 'Bad Cat',
          venue: 'Delhi',
          category: 'comedy',
          eventDate: futureIso(),
          ticketPrice: 500,
          totalSeats: 50,
        });
      expect(badCat.status).toBe(400);
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns event for authenticated USER and 404/400 for missing/invalid IDs', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'CON-VIEW-1',
          name: 'Viewable',
          venue: 'Mumbai',
          category: 'theatre',
          eventDate: futureIso(),
          ticketPrice: 800,
          totalSeats: 100,
        });

      const found = await request(app)
        .get(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${user.token}`);
      expect(found.status).toBe(200);
      expect(found.body.eventCode).toBe('CON-VIEW-1');

      const missing = await request(app)
        .get(`/api/events/${randomUUID()}`)
        .set('Authorization', `Bearer ${user.token}`);
      expect(missing.status).toBe(404);
      expect(missing.body.error.code).toBe('EVENT_NOT_FOUND');

      const invalid = await request(app)
        .get('/api/events/not-a-uuid')
        .set('Authorization', `Bearer ${user.token}`);
      expect(invalid.status).toBe(400);
      expect(invalid.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates fields, preserves own code, rejects conflicting code, and checks sold seat floor', async () => {
      const e1 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'UPD-1',
          name: 'One',
          venue: 'Delhi',
          category: 'concert',
          eventDate: futureIso(),
          ticketPrice: 1000,
          totalSeats: 50,
        });
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'UPD-2',
          name: 'Two',
          venue: 'Delhi',
          category: 'sports',
          eventDate: futureIso(),
          ticketPrice: 1000,
          totalSeats: 50,
        });

      // Simulate 20 sold seats in DB
      await prisma.event.update({
        where: { id: e1.body.id },
        data: { seatsAvailable: 30 },
      });

      const updated = await request(app)
        .put(`/api/events/${e1.body.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ eventCode: 'UPD-1', totalSeats: 70, ticketPrice: 1200 });
      expect(updated.status).toBe(200);
      expect(updated.body.totalSeats).toBe(70);
      expect(updated.body.seatsAvailable).toBe(50);
      expect(updated.body.ticketPrice).toBe(1200);

      const belowSold = await request(app)
        .put(`/api/events/${e1.body.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ totalSeats: 19 });
      expect(belowSold.status).toBe(409);
      expect(belowSold.body.error.code).toBe('SEATS_BELOW_SOLD');

      const codeConflict = await request(app)
        .put(`/api/events/${e1.body.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ eventCode: 'UPD-2' });
      expect(codeConflict.status).toBe(409);
      expect(codeConflict.body.error.code).toBe('EVENT_CODE_EXISTS');
    });
  });

  describe('DELETE /api/events/:id & POST /api/events/:id/add-seats', () => {
    it('soft-deletes an event and keeps eventCode reserved', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'DEL-1',
          name: 'To Delete',
          venue: 'Delhi',
          category: 'conference',
          eventDate: futureIso(),
          ticketPrice: 500,
          totalSeats: 40,
        });

      const del = await request(app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(del.status).toBe(204);

      const afterGet = await request(app)
        .get(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${user.token}`);
      expect(afterGet.status).toBe(404);

      const afterPut = await request(app)
        .put(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ name: 'Should Fail' });
      expect(afterPut.status).toBe(404);

      const afterDel = await request(app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(afterDel.status).toBe(404);

      const afterAdd = await request(app)
        .post(`/api/events/${created.body.id}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 5 });
      expect(afterAdd.status).toBe(404);

      const reuseCode = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'DEL-1',
          name: 'Reuse Code',
          venue: 'Delhi',
          category: 'conference',
          eventDate: futureIso(),
          ticketPrice: 500,
          totalSeats: 40,
        });
      expect(reuseCode.status).toBe(409);
      expect(reuseCode.body.error.code).toBe('EVENT_CODE_EXISTS');
    });

    it('adds seats for valid integer >= 1 and rejects invalid counts with 400 INVALID_SEAT_COUNT', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'ADD-1',
          name: 'Seat Expansion',
          venue: 'Kolkata',
          category: 'sports',
          eventDate: futureIso(),
          ticketPrice: 2500,
          totalSeats: 100,
        });

      const added = await request(app)
        .post(`/api/events/${created.body.id}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 50 });
      expect(added.status).toBe(200);
      expect(added.body.totalSeats).toBe(150);
      expect(added.body.seatsAvailable).toBe(150);

      for (const badSeats of [0, -5, 2.5, '10', null]) {
        const badRes = await request(app)
          .post(`/api/events/${created.body.id}/add-seats`)
          .set('Authorization', `Bearer ${admin.token}`)
          .send({ seats: badSeats });
        expect(badRes.status).toBe(400);
        expect(badRes.body.error.code).toBe('INVALID_SEAT_COUNT');
      }
    });
  });
});
