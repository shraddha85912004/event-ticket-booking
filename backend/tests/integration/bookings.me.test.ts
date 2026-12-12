import { BookingStatus } from '@prisma/client';
import request from 'supertest';
import { createApp } from '../../src/app';
import { bearer, createUserWithToken } from '../helpers/auth';
import { seedBooking } from '../helpers/bookings';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { daysFromNow, FIXED_NOW, fixedClock, seedEvent } from '../helpers/events';

const app = createApp({ clock: fixedClock });

type TestUser = Awaited<ReturnType<typeof createUserWithToken>>;

const myBookings = (token?: string) => {
  const req = request(app).get('/api/bookings/me');
  if (token) req.set('Authorization', bearer(token));
  return req;
};

const idsOf = (res: request.Response) => res.body.map((booking: { id: string }) => booking.id);

let alice: TestUser;
let bob: TestUser;
let event: Awaited<ReturnType<typeof seedEvent>>;

beforeEach(async () => {
  await resetDatabase();
  alice = await createUserWithToken('USER', 'alice@example.com');
  bob = await createUserWithToken('USER', 'bob@example.com');
  event = await seedEvent({ code: 'ME-1', startsAt: daysFromNow(7) });
});

afterAll(disconnectDb);

describe('GET /api/bookings/me - access', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await myBookings();

    expect(res.status).toBe(401);
  });

  it('rejects an invalid token with 401', async () => {
    const res = await myBookings('not.a.jwt');

    expect(res.status).toBe(401);
  });
});

describe('GET /api/bookings/me - which bookings are returned', () => {
  it('returns an empty array when the user has no bookings', async () => {
    const res = await myBookings(alice.token);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns only the logged-in user's bookings", async () => {
    const mine1 = await seedBooking({ userId: alice.user.id, eventId: event.id, bookedAt: daysFromNow(-2) });
    const mine2 = await seedBooking({ userId: alice.user.id, eventId: event.id, bookedAt: daysFromNow(-1) });
    await seedBooking({ userId: bob.user.id, eventId: event.id });

    const res = await myBookings(alice.token);

    expect(res.status).toBe(200);
    expect(idsOf(res).sort()).toEqual([mine1.id, mine2.id].sort());
    expect(res.body.every((booking: { userId: string }) => booking.userId === alice.user.id)).toBe(true);
  });

  it('shows an admin only their own bookings', async () => {
    const admin = await createUserWithToken('ADMIN');
    await seedBooking({ userId: alice.user.id, eventId: event.id });
    const adminBooking = await seedBooking({ userId: admin.user.id, eventId: event.id });

    const res = await myBookings(admin.token);

    expect(idsOf(res)).toEqual([adminBooking.id]);
  });

  it('orders bookings by booking time, newest first', async () => {
    const oldest = await seedBooking({ userId: alice.user.id, eventId: event.id, bookedAt: daysFromNow(-3) });
    const newest = await seedBooking({ userId: alice.user.id, eventId: event.id, bookedAt: daysFromNow(-1) });
    const middle = await seedBooking({ userId: alice.user.id, eventId: event.id, bookedAt: daysFromNow(-2) });

    const res = await myBookings(alice.token);

    expect(idsOf(res)).toEqual([newest.id, middle.id, oldest.id]);
  });

  it('includes cancelled bookings as history', async () => {
    const confirmed = await seedBooking({ userId: alice.user.id, eventId: event.id, bookedAt: daysFromNow(-1) });
    const cancelled = await seedBooking({
      userId: alice.user.id,
      eventId: event.id,
      status: BookingStatus.CANCELLED,
      bookedAt: daysFromNow(-2),
    });

    const res = await myBookings(alice.token);

    expect(idsOf(res)).toEqual([confirmed.id, cancelled.id]);
    expect(res.body.map((booking: { status: string }) => booking.status)).toEqual(['CONFIRMED', 'CANCELLED']);
  });
});

describe('GET /api/bookings/me - response fields', () => {
  it('returns the booking details together with an event summary', async () => {
    const detailedEvent = await seedEvent({
      code: 'FIELDS',
      name: 'Fields Fest',
      venue: 'Main Hall',
      category: 'theatre',
      startsAt: daysFromNow(3),
      price: 75_000,
    });
    const booking = await seedBooking({
      userId: alice.user.id,
      eventId: detailedEvent.id,
      tickets: 2,
      totalPrice: 150_000,
      bookedAt: daysFromNow(-1),
    });

    const res = await myBookings(alice.token);

    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      id: booking.id,
      userId: alice.user.id,
      eventId: detailedEvent.id,
      tickets: 2,
      totalPrice: 150_000,
      status: 'CONFIRMED',
      bookedAt: daysFromNow(-1).toISOString(),
      event: {
        id: detailedEvent.id,
        code: 'FIELDS',
        name: 'Fields Fest',
        venue: 'Main Hall',
        category: 'theatre',
        startsAt: daysFromNow(3).toISOString(),
        price: 75_000,
      },
    });
  });

  it('includes the event image in the event summary, or null when there is none', async () => {
    const withImage = await seedEvent({
      code: 'IMG',
      imageUrl: '/uploads/poster.png',
      startsAt: daysFromNow(3),
    });
    await seedBooking({ userId: alice.user.id, eventId: withImage.id, bookedAt: daysFromNow(-1) });
    await seedBooking({ userId: alice.user.id, eventId: event.id, bookedAt: daysFromNow(-2) });

    const res = await myBookings(alice.token);

    expect(
      res.body.map((booking: { event: { imageUrl: string | null } }) => booking.event.imageUrl),
    ).toEqual(['/uploads/poster.png', null]);
  });
});

describe('GET /api/bookings/me - cancellable flag', () => {
  it('is true for a confirmed booking on an upcoming event', async () => {
    await seedBooking({ userId: alice.user.id, eventId: event.id });

    const res = await myBookings(alice.token);

    expect(res.body[0].cancellable).toBe(true);
  });

  it('is false once the booking is cancelled', async () => {
    await seedBooking({ userId: alice.user.id, eventId: event.id, status: BookingStatus.CANCELLED });

    const res = await myBookings(alice.token);

    expect(res.body[0].cancellable).toBe(false);
  });

  it('is false once the event has started', async () => {
    const pastEvent = await seedEvent({ code: 'PAST', startsAt: daysFromNow(-1) });
    await seedBooking({ userId: alice.user.id, eventId: pastEvent.id });

    const res = await myBookings(alice.token);

    expect(res.body[0].cancellable).toBe(false);
  });

  it('is false for an event starting exactly now', async () => {
    const startingNow = await seedEvent({ code: 'NOW', startsAt: FIXED_NOW });
    await seedBooking({ userId: alice.user.id, eventId: startingNow.id });

    const res = await myBookings(alice.token);

    expect(res.body[0].cancellable).toBe(false);
  });
});
