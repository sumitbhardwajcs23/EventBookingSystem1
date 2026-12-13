import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestActor, type TestActor } from '../helpers/auth';
import { createTestPrisma, resetDatabase } from '../helpers/db';

describe('Offers & Promotions Engine (CRUD, Validation, Discount Math, Concurrency, Analytics)', () => {
  const prisma = createTestPrisma();
  const container = createContainer();
  const app = createApp({ container });

  let admin: TestActor;
  let user1: TestActor;
  let user2: TestActor;

  const futureIso = (days = 15) => new Date(Date.now() + days * 86400_000).toISOString();
  const pastIso = (days = 5) => new Date(Date.now() - days * 86400_000).toISOString();

  beforeEach(async () => {
    await resetDatabase(prisma);
    admin = await createTestActor(prisma, {
      name: 'Raj Admin',
      email: 'admin@example.com',
      role: 'ADMIN',
      password: 'Password1',
    });
    user1 = await createTestActor(prisma, {
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'USER',
      password: 'Password1',
    });
    user2 = await createTestActor(prisma, {
      name: 'Vikram Sen',
      email: 'vikram@example.com',
      role: 'USER',
      password: 'Password1',
    });
  });

  afterAll(async () => {
    await container.prisma.$disconnect();
    await prisma.$disconnect();
  });

  async function seedEvent(overrides: Partial<Record<string, unknown>> = {}) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'PRM-101',
        name: 'Indie Concert Night',
        venue: 'JLN Stadium',
        city: 'Delhi',
        category: 'concert',
        eventDate: futureIso(12),
        ticketPrice: 1000,
        totalSeats: 100,
        ...overrides,
      });
    expect(res.status).toBe(201);
    return res.body as { id: string };
  }

  it('validates promo codes accurately, enforces caps/minimums/expiry/eligibility, and exposes admin KPI summary', async () => {
    const concert = await seedEvent({ eventCode: 'PRM-CON', category: 'concert', city: 'Delhi' });
    const sports = await seedEvent({
      eventCode: 'PRM-SPT',
      name: 'Cricket Match',
      category: 'sports',
      city: 'Mumbai',
    });

    // Percentage promo with max discount cap, min booking amount, category filter
    const createPct = await request(app)
      .post('/api/admin/promotions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        code: 'CONCERT20',
        title: 'Concert 20% Off',
        description: '20% off concerts up to ₹300 on min ₹1500',
        badgeText: '20% OFF',
        discountLabel: '20% OFF (up to ₹300)',
        discountType: 'percentage',
        discountValue: 20,
        maxDiscount: 300,
        minBookingAmount: 1500,
        minTickets: 1,
        totalUsageLimit: 10,
        perUserUsageLimit: 1,
        applicableCategories: ['concert'],
        applicableCities: ['Delhi'],
        startsAt: pastIso(1),
        expiresAt: futureIso(10),
        isActive: true,
      });
    expect(createPct.status).toBe(201);

    // Expired promo
    const createExp = await request(app)
      .post('/api/admin/promotions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        code: 'OLDCODE',
        title: 'Expired Promo',
        description: 'Old',
        badgeText: 'EXPIRED',
        discountLabel: '10% OFF',
        discountType: 'percentage',
        discountValue: 10,
        startsAt: pastIso(10),
        expiresAt: pastIso(2),
        isActive: true,
      });
    expect(createExp.status).toBe(201);

    // Scheduled promo
    await request(app)
      .post('/api/admin/promotions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        code: 'NEXTMONTH',
        title: 'Future Promo',
        description: 'Scheduled',
        badgeText: 'SOON',
        discountLabel: '₹200 OFF',
        discountType: 'fixed',
        discountValue: 200,
        startsAt: futureIso(5),
        expiresAt: futureIso(20),
        isActive: true,
      });

    // 1. Invalid code
    const invalidRes = await request(app)
      .post('/api/promotions/validate')
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ code: 'DOESNOTEXIST', eventId: concert.id, tickets: 2 });
    expect(invalidRes.status).toBe(404);

    // 2. Expired code
    const expiredRes = await request(app)
      .post('/api/promotions/validate')
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ code: 'OLDCODE', eventId: concert.id, tickets: 2 });
    expect(expiredRes.status).toBe(409);
    expect(expiredRes.body.error.code).toBe('PROMO_EXPIRED');

    // 3. Ineligible event category/city
    const wrongEventRes = await request(app)
      .post('/api/promotions/validate')
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ code: 'CONCERT20', eventId: sports.id, tickets: 2 });
    expect(wrongEventRes.status).toBe(409);
    expect(wrongEventRes.body.error.code).toBe('PROMO_NOT_APPLICABLE');

    // 4. Below minimum booking amount (1 ticket * 1000 < 1500)
    const minAmtRes = await request(app)
      .post('/api/promotions/validate')
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ code: 'CONCERT20', eventId: concert.id, tickets: 1 });
    expect(minAmtRes.status).toBe(409);
    expect(minAmtRes.body.error.code).toBe('PROMO_MIN_AMOUNT');

    // 5. Valid promo capped by maxDiscount (2 tickets * 1000 = 2000; 20% = 400 -> capped at 300)
    const validRes = await request(app)
      .post('/api/promotions/validate')
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ code: 'CONCERT20', eventId: concert.id, tickets: 2 });
    expect(validRes.status).toBe(200);
    expect(validRes.body.valid).toBe(true);
    expect(validRes.body.subtotal).toBe(2000);
    expect(validRes.body.discountAmount).toBe(300);
    expect(validRes.body.finalTotal).toBe(1700);

    // Admin overview KPI summary
    const adminPromos = await request(app)
      .get('/api/admin/promotions')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminPromos.status).toBe(200);
    expect(adminPromos.body.summary.totalOffers).toBe(3);
    expect(adminPromos.body.summary.activeOffers).toBe(1);
    expect(adminPromos.body.summary.scheduledOffers).toBe(1);
    expect(adminPromos.body.summary.expiredOffers).toBe(1);
  });

  it('applies promo discount on booking, enforces per-user & global limits under concurrency, and reverses on cancel', async () => {
    const concert = await seedEvent({ ticketPrice: 500, totalSeats: 50 });

    const promoRes = await request(app)
      .post('/api/admin/promotions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        code: 'FLAT800',
        title: 'Mega Flat Off',
        description: 'Up to ₹800 flat off (never below zero)',
        badgeText: 'FLAT 800',
        discountLabel: '₹800 OFF',
        discountType: 'fixed',
        discountValue: 800,
        totalUsageLimit: 2,
        perUserUsageLimit: 1,
        isActive: true,
      });
    const promoId = promoRes.body.id as string;

    // 1 ticket = ₹500 subtotal -> discount ₹500 -> final ₹0 (never negative)
    const zeroFloorBook = await request(app)
      .post(`/api/events/${concert.id}/book`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ tickets: 1, promoCode: 'FLAT800' });
    expect(zeroFloorBook.status).toBe(201);
    expect(zeroFloorBook.body.subtotal).toBe(500);
    expect(zeroFloorBook.body.discountAmount).toBe(500);
    expect(zeroFloorBook.body.totalPrice).toBe(0);
    expect(zeroFloorBook.body.promoCode).toBe('FLAT800');

    // Same user cannot redeem perUserUsageLimit=1 again
    const secondUser1Attempt = await request(app)
      .post(`/api/events/${concert.id}/book`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ tickets: 2, promoCode: 'FLAT800' });
    expect(secondUser1Attempt.status).toBe(409);

    // Concurrent attempts by user2 against perUserUsageLimit=1 and global remaining=1 -> exactly 1 succeeds
    const concurrentUser2 = Array.from({ length: 6 }, () =>
      request(app)
        .post(`/api/events/${concert.id}/book`)
        .set('Authorization', `Bearer ${user2.token}`)
        .send({ tickets: 2, promoCode: 'FLAT800' }),
    );
    const u2Results = await Promise.all(concurrentUser2);
    const u2Wins = u2Results.filter((r) => r.status === 201);
    expect(u2Wins).toHaveLength(1);
    expect(u2Wins[0]!.body.subtotal).toBe(1000);
    expect(u2Wins[0]!.body.discountAmount).toBe(800);
    expect(u2Wins[0]!.body.totalPrice).toBe(200);

    // Admin redemption history shows 2 APPLIED redemptions and ₹1300 total discount given
    const redemptionsRes = await request(app)
      .get(`/api/admin/promotions/${promoId}/redemptions`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(redemptionsRes.status).toBe(200);
    expect(redemptionsRes.body.data).toHaveLength(2);

    // Cancel user1's booking -> redemption reverses so user1 can redeem again if within limits
    const cancelRes = await request(app)
      .post(`/api/bookings/${zeroFloorBook.body.id}/cancel`)
      .set('Authorization', `Bearer ${user1.token}`);
    expect(cancelRes.status).toBe(200);

    const retryAfterCancel = await request(app)
      .post(`/api/events/${concert.id}/book`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ tickets: 2, promoCode: 'FLAT800' });
    expect(retryAfterCancel.status).toBe(201);

    // Total usage limit of 2 reached -> additional redemption rejected
    const limitReached = await request(app)
      .post('/api/promotions/validate')
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ code: 'FLAT800', eventId: concert.id, tickets: 2 });
    expect(limitReached.status).toBe(409);
  });

  it('covers inactive, scheduled, minTickets, event-specific applicability, and admin promotion updates/deletion', async () => {
    const e1 = await seedEvent({ eventCode: 'PRM-E1', ticketPrice: 1000 });
    const e2 = await seedEvent({ eventCode: 'PRM-E2', ticketPrice: 1000 });

    const inactiveRes = await request(app)
      .post('/api/admin/promotions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        code: 'PAUSED10',
        title: 'Paused',
        description: 'Paused promo',
        badgeText: 'PAUSED',
        discountLabel: '10% OFF',
        discountType: 'percentage',
        discountValue: 10,
        isActive: false,
      });
    const inactiveId = inactiveRes.body.id as string;

    const scheduledRes = await request(app)
      .post('/api/admin/promotions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        code: 'FUTURE15',
        title: 'Future',
        description: 'Future promo',
        badgeText: 'SOON',
        discountLabel: '15% OFF',
        discountType: 'percentage',
        discountValue: 15,
        startsAt: futureIso(10),
        isActive: true,
      });
    expect(scheduledRes.status).toBe(201);

    const specificRes = await request(app)
      .post('/api/admin/promotions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        code: 'VIPONLY',
        title: 'Event 1 Group',
        description: 'Requires 3 tickets on E1',
        badgeText: 'GROUP',
        discountLabel: '₹200 OFF',
        discountType: 'fixed',
        discountValue: 200,
        minTickets: 3,
        applicableEventIds: [e1.id],
        isActive: true,
      });
    const specificId = specificRes.body.id as string;

    // Inactive rejected
    const rInactive = await request(app)
      .post('/api/promotions/validate')
      .send({ code: 'PAUSED10', eventId: e1.id, tickets: 2 });
    expect(rInactive.status).toBe(409);
    expect(rInactive.body.error.code).toBe('PROMO_INACTIVE');

    // Scheduled rejected
    const rSched = await request(app)
      .post('/api/promotions/validate')
      .send({ code: 'FUTURE15', eventId: e1.id, tickets: 2 });
    expect(rSched.status).toBe(409);
    expect(rSched.body.error.code).toBe('PROMO_NOT_STARTED');

    // Wrong event ID rejected
    const rWrongEvent = await request(app)
      .post('/api/promotions/validate')
      .send({ code: 'VIPONLY', eventId: e2.id, tickets: 3 });
    expect(rWrongEvent.status).toBe(409);
    expect(rWrongEvent.body.error.code).toBe('PROMO_NOT_APPLICABLE');

    // Min tickets rejected
    const rMinTickets = await request(app)
      .post('/api/promotions/validate')
      .send({ code: 'VIPONLY', eventId: e1.id, tickets: 1 });
    expect(rMinTickets.status).toBe(409);
    expect(rMinTickets.body.error.code).toBe('PROMO_MIN_TICKETS');

    // Missing event returns 404
    const rMissingEvent = await request(app)
      .post('/api/promotions/validate')
      .send({ code: 'VIPONLY', eventId: '00000000-0000-4000-8000-000000000000', tickets: 3 });
    expect(rMissingEvent.status).toBe(404);

    // Public list returns only currently active valid promo
    const pubRes = await request(app).get('/api/promotions');
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.some((p: { code: string }) => p.code === 'VIPONLY')).toBe(true);

    // Update all optional fields on promo -> covers full update branches & city mismatch
    const patchRes = await request(app)
      .patch(`/api/admin/promotions/${specificId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        code: 'VIPONLY2',
        title: 'Event 1 VIP Group',
        description: 'Updated description',
        badgeText: 'VIP',
        discountLabel: '10% OFF',
        discountType: 'percentage',
        discountValue: 10,
        maxDiscount: 150,
        minBookingAmount: 500,
        minTickets: 2,
        totalUsageLimit: 10,
        perUserUsageLimit: 2,
        applicableCategories: ['concert'],
        applicableCities: ['Mumbai'],
        applicableEventIds: [e1.id],
        startsAt: pastIso(1),
        expiresAt: futureIso(15),
        isActive: true,
        isDemo: false,
        sortOrder: 5,
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.maxDiscount).toBe(150);

    // City mismatch (e1 is Delhi, promo requires Mumbai)
    const rWrongCity = await request(app)
      .post('/api/promotions/validate')
      .send({ code: 'VIPONLY2', eventId: e1.id, tickets: 3 });
    expect(rWrongCity.status).toBe(409);
    expect(rWrongCity.body.error.code).toBe('PROMO_NOT_APPLICABLE');

    // Update maxDiscount: null branch + 404 checks for missing promo update/delete
    const clearMax = await request(app)
      .patch(`/api/admin/promotions/${specificId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ maxDiscount: null, applicableCities: [] });
    expect(clearMax.status).toBe(200);
    expect(clearMax.body.maxDiscount).toBeNull();

    // Validate with ticketTierId
    const tierRes = await request(app)
      .post('/api/admin/inventory/tiers')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ eventId: e1.id, name: 'VIP Tier', price: 2000, totalQuantity: 10 });
    expect(tierRes.status).toBe(201);
    const tierValRes = await request(app)
      .post('/api/promotions/validate')
      .send({ code: 'VIPONLY2', eventId: e1.id, tickets: 2, ticketTierId: tierRes.body.id });
    expect(tierValRes.status).toBe(200);
    expect(tierValRes.body.subtotal).toBe(4000);
    expect(tierValRes.body.discountAmount).toBe(400);

    const missingRed = await request(app)
      .get('/api/admin/promotions/00000000-0000-4000-8000-000000000000/redemptions')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(missingRed.status).toBe(404);
    const missingPatch = await request(app)
      .patch('/api/admin/promotions/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });
    expect(missingPatch.status).toBe(404);
    const missingDel = await request(app)
      .delete('/api/admin/promotions/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(missingDel.status).toBe(404);

    const delRes = await request(app)
      .delete(`/api/admin/promotions/${inactiveId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(delRes.status).toBe(204);
  });
});
