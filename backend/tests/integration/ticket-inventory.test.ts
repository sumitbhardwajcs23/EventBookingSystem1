import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestActor, type TestActor } from '../helpers/auth';
import { createTestPrisma, resetDatabase } from '../helpers/db';

describe('Ticket Inventory Management & Tier Booking', () => {
  const prisma = createTestPrisma();
  const container = createContainer();
  const app = createApp({ container });

  let admin: TestActor;
  let user: TestActor;

  const futureIso = (days = 15) => new Date(Date.now() + days * 86400_000).toISOString();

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

  async function createSampleEvent() {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'INV-101',
        name: 'Arena Rock Live',
        venue: 'JLN Stadium',
        city: 'Delhi',
        category: 'concert',
        eventDate: futureIso(12),
        ticketPrice: 999,
        totalSeats: 100,
      });
    expect(res.status).toBe(201);
    return res.body as { id: string; totalSeats: number; seatsAvailable: number };
  }

  it('rejects non-admin users from inventory endpoints', async () => {
    const event = await createSampleEvent();

    const getRes = await request(app)
      .get('/api/admin/inventory')
      .set('Authorization', `Bearer ${user.token}`);
    expect(getRes.status).toBe(403);

    const postRes = await request(app)
      .post('/api/admin/inventory/tiers')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        eventId: event.id,
        name: 'VIP',
        price: 2499,
        totalQuantity: 20,
      });
    expect(postRes.status).toBe(403);
  });

  it('creates ticket tiers, logs audit adjustments, syncs event capacity, and exposes public tiers', async () => {
    const event = await createSampleEvent();

    const vipRes = await request(app)
      .post('/api/admin/inventory/tiers')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventId: event.id,
        name: 'VIP',
        description: 'Front-row lounge seating',
        price: 2999,
        totalQuantity: 25,
        isActive: true,
      });
    expect(vipRes.status).toBe(201);
    expect(vipRes.body.name).toBe('VIP');
    expect(vipRes.body.price).toBe(2999);
    expect(vipRes.body.availableQuantity).toBe(25);
    expect(vipRes.body.soldQuantity).toBe(0);

    const gaRes = await request(app)
      .post('/api/admin/inventory/tiers')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventId: event.id,
        name: 'General Admission',
        description: 'Standard stadium access',
        price: 799,
        totalQuantity: 75,
        isActive: true,
      });
    expect(gaRes.status).toBe(201);

    // Duplicate tier name for same event rejected
    const dupRes = await request(app)
      .post('/api/admin/inventory/tiers')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventId: event.id,
        name: 'VIP',
        price: 3000,
        totalQuantity: 10,
      });
    expect(dupRes.status).toBe(409);

    // Negative price or quantity rejected
    const negRes = await request(app)
      .post('/api/admin/inventory/tiers')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventId: event.id,
        name: 'Early Bird',
        price: -50,
        totalQuantity: -5,
      });
    expect(negRes.status).toBe(400);

    // Public GET /api/events/:id/tiers returns both active tiers
    const publicTiers = await request(app).get(`/api/events/${event.id}/tiers`);
    expect(publicTiers.status).toBe(200);
    expect(publicTiers.body.data).toHaveLength(2);

    // Admin overview includes stats & adjustments
    const invOverview = await request(app)
      .get(`/api/admin/inventory?eventId=${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(invOverview.status).toBe(200);
    expect(invOverview.body.summary.totalTickets).toBe(100);
    expect(invOverview.body.summary.availableTickets).toBe(100);
    expect(invOverview.body.tiers).toHaveLength(2);
    expect(invOverview.body.adjustments.length).toBeGreaterThanOrEqual(2);
  });

  it('books against a selected tier, updates sold/available inventory, prevents reducing below sold, and restores on cancel', async () => {
    const event = await createSampleEvent();

    const tierRes = await request(app)
      .post('/api/admin/inventory/tiers')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventId: event.id,
        name: 'Premium',
        price: 1800,
        totalQuantity: 10,
      });
    expect(tierRes.status).toBe(201);
    const tierId = tierRes.body.id as string;

    // Book 4 tickets of Premium tier
    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 4, ticketTierId: tierId });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.unitPrice).toBe(1800);
    expect(bookRes.body.totalPrice).toBe(7200);
    expect(bookRes.body.ticketTierName).toBe('Premium');

    // Cannot reduce tier total below 4 sold
    const badReduce = await request(app)
      .patch(`/api/admin/inventory/tiers/${tierId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ totalQuantity: 3, reason: 'Invalid shrink' });
    expect(badReduce.status).toBe(409);

    // Cannot delete tier that has sold tickets
    const delWithSales = await request(app)
      .delete(`/api/admin/inventory/tiers/${tierId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(delWithSales.status).toBe(409);

    // Adding stock (+5 -> 15 total, 11 available) works
    const addStock = await request(app)
      .patch(`/api/admin/inventory/tiers/${tierId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ deltaQuantity: 5, reason: 'Added stage-side seats' });
    expect(addStock.status).toBe(200);
    expect(addStock.body.totalQuantity).toBe(15);
    expect(addStock.body.availableQuantity).toBe(11);
    expect(addStock.body.soldQuantity).toBe(4);

    // Disabling tier sales blocks new bookings
    const disableRes = await request(app)
      .patch(`/api/admin/inventory/tiers/${tierId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });
    expect(disableRes.status).toBe(200);

    const blockedBook = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 1, ticketTierId: tierId });
    expect(blockedBook.status).toBe(409);

    // Cancelling booking restores tier availability atomically (11 + 4 = 15, sold = 0)
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);
    expect(cancelRes.status).toBe(200);

    const invAfter = await request(app)
      .get(`/api/admin/inventory?eventId=${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(invAfter.body.summary.soldTickets).toBe(0);
    expect(invAfter.body.summary.availableTickets).toBe(15);
    expect(invAfter.body.summary.cancelledTickets).toBe(4);
  });

  it('prevents overselling a ticket tier under 25 simultaneous booking requests', async () => {
    const event = await createSampleEvent();
    const tierRes = await request(app)
      .post('/api/admin/inventory/tiers')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventId: event.id,
        name: 'VIP Lounge',
        price: 3500,
        totalQuantity: 10,
      });
    const tierId = tierRes.body.id as string;

    const attempts = Array.from({ length: 25 }, () =>
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 1, ticketTierId: tierId }),
    );
    const results = await Promise.all(attempts);
    const succeeded = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);

    expect(succeeded).toHaveLength(10);
    expect(conflicts).toHaveLength(15);

    const tierCheck = await prisma.ticketTier.findUnique({ where: { id: tierId } });
    expect(tierCheck?.availableQty).toBe(0);
    expect(tierCheck?.soldQuantity).toBe(10);
  });

  it('supports global inventory overview, tier metadata updates, sale windows, and deleting unused tiers', async () => {
    const event = await createSampleEvent();
    const pastWindowStart = new Date(Date.now() - 10 * 86400_000).toISOString();
    const pastWindowEnd = new Date(Date.now() - 2 * 86400_000).toISOString();
    const futureWindowStart = new Date(Date.now() - 86400_000).toISOString();
    const futureWindowEnd = futureIso(30);

    const tierRes = await request(app)
      .post('/api/admin/inventory/tiers')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventId: event.id,
        name: 'Early Bird',
        description: 'Limited early release',
        price: 599,
        totalQuantity: 15,
        saleStartsAt: pastWindowStart,
        saleEndsAt: pastWindowEnd,
        sortOrder: 1,
        reason: 'Initial batch',
      });
    expect(tierRes.status).toBe(201);
    const tierId = tierRes.body.id as string;

    // Booking an expired sale window tier is rejected
    const expiredWindowBook = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 1, ticketTierId: tierId });
    expect(expiredWindowBook.status).toBe(409);

    // Update name, description, price, sale windows, and sortOrder
    const updatedRes = await request(app)
      .patch(`/api/admin/inventory/tiers/${tierId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'Early Bird Extended',
        description: 'Extended access',
        price: 699,
        totalQuantity: 20,
        saleStartsAt: futureWindowStart,
        saleEndsAt: futureWindowEnd,
        sortOrder: 2,
        reason: 'Extended sale window',
      });
    expect(updatedRes.status).toBe(200);
    expect(updatedRes.body.price).toBe(699);
    expect(updatedRes.body.totalQuantity).toBe(20);

    // Overview without ?eventId works
    const globalOverview = await request(app)
      .get('/api/admin/inventory')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(globalOverview.status).toBe(200);
    expect(globalOverview.body.events).toHaveLength(1);

    // Missing event / tier returns 404
    const missingTiers = await request(app).get('/api/events/00000000-0000-4000-8000-000000000000/tiers');
    expect(missingTiers.status).toBe(404);
    const missingUpdate = await request(app)
      .patch('/api/admin/inventory/tiers/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ price: 999 });
    expect(missingUpdate.status).toBe(404);
    const missingDelete = await request(app)
      .delete('/api/admin/inventory/tiers/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(missingDelete.status).toBe(404);

    // Delete unused tier succeeds with 204
    const delUnused = await request(app)
      .delete(`/api/admin/inventory/tiers/${tierId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(delUnused.status).toBe(204);
  });
});
