import { BookingStatus } from '@prisma/client';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer, createUserWithToken } from '../helpers/auth';
import { seedBooking } from '../helpers/bookings';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { daysFromNow, FIXED_NOW, fixedClock, seedEvent } from '../helpers/events';

const app = createApp({ clock: fixedClock });

type TestUser = Awaited<ReturnType<typeof createUserWithToken>>;

const cancelBooking = (bookingId: string, token?: string) => {
  const req = request(app).post(`/api/bookings/${bookingId}/cancel`);
  if (token) req.set('Authorization', bearer(token));
  return req;
};

const seatsOf = async (eventId: string) =>
  (await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;

const statusOf = async (bookingId: string) =>
  (await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } })).status;

let owner: TestUser;
let other: TestUser;
let admin: TestUser;
let event: Awaited<ReturnType<typeof seedEvent>>;
let booking: Awaited<ReturnType<typeof seedBooking>>;

beforeEach(async () => {
  await resetDatabase();
  owner = await createUserWithToken('USER', 'owner@example.com');
  other = await createUserWithToken('USER', 'other@example.com');
  admin = await createUserWithToken('ADMIN');
  event = await seedEvent({ code: 'CANCEL-1', seatsAvailable: 8, startsAt: daysFromNow(7), price: 50_000 });
  booking = await seedBooking({ userId: owner.user.id, eventId: event.id, tickets: 2, totalPrice: 100_000 });
});

afterAll(disconnectDb);

const expectNothingChanged = async () => {
  expect(await statusOf(booking.id)).toBe(BookingStatus.CONFIRMED);
  expect(await seatsOf(event.id)).toBe(8);
};

describe('POST /api/bookings/:id/cancel - authentication and lookup', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await cancelBooking(booking.id);

    expect(res.status).toBe(401);
    await expectNothingChanged();
  });

  it('returns 404 for an unknown booking', async () => {
    const res = await cancelBooking('does-not-exist', owner.token);

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });
});

describe('POST /api/bookings/:id/cancel - ownership', () => {
  it("rejects another user's booking with 403 and changes nothing", async () => {
    const res = await cancelBooking(booking.id, other.token);

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
    await expectNothingChanged();
  });

  it("gives an admin no special right to cancel somebody else's booking", async () => {
    const res = await cancelBooking(booking.id, admin.token);

    expect(res.status).toBe(403);
    await expectNothingChanged();
  });

  it('answers 403 (not 409) when a non-owner targets a booking that is already cancelled', async () => {
    const cancelled = await seedBooking({
      userId: owner.user.id,
      eventId: event.id,
      status: BookingStatus.CANCELLED,
    });

    const res = await cancelBooking(cancelled.id, other.token);

    expect(res.status).toBe(403);
  });

  it('answers 403 (not 409) when a non-owner targets a booking for an event that already started', async () => {
    const pastEvent = await seedEvent({ code: 'PAST', startsAt: daysFromNow(-1) });
    const pastBooking = await seedBooking({ userId: owner.user.id, eventId: pastEvent.id });

    const res = await cancelBooking(pastBooking.id, other.token);

    expect(res.status).toBe(403);
  });
});

describe('POST /api/bookings/:id/cancel - successful cancellation', () => {
  it('marks the booking as cancelled and returns it with 200', async () => {
    const res = await cancelBooking(booking.id, owner.token);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: booking.id,
      userId: owner.user.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: 100_000,
      status: 'CANCELLED',
    });
    expect(await statusOf(booking.id)).toBe(BookingStatus.CANCELLED);
  });

  it("returns the booking's tickets to the event's seats", async () => {
    await cancelBooking(booking.id, owner.token).expect(200);

    expect(await seatsOf(event.id)).toBe(10);
  });

  it("leaves the owner's other bookings and other events untouched", async () => {
    const otherEvent = await seedEvent({ code: 'OTHER', seatsAvailable: 5 });
    const sameEventBooking = await seedBooking({ userId: owner.user.id, eventId: event.id, tickets: 3 });
    const otherEventBooking = await seedBooking({ userId: owner.user.id, eventId: otherEvent.id });

    await cancelBooking(booking.id, owner.token).expect(200);

    expect(await statusOf(sameEventBooking.id)).toBe(BookingStatus.CONFIRMED);
    expect(await statusOf(otherEventBooking.id)).toBe(BookingStatus.CONFIRMED);
    expect(await seatsOf(event.id)).toBe(10);
    expect(await seatsOf(otherEvent.id)).toBe(5);
  });

  it('is allowed up to one second before the event starts', async () => {
    const soon = await seedEvent({
      code: 'SOON',
      seatsAvailable: 3,
      startsAt: new Date(FIXED_NOW.getTime() + 1000),
    });
    const soonBooking = await seedBooking({ userId: owner.user.id, eventId: soon.id, tickets: 2 });

    const res = await cancelBooking(soonBooking.id, owner.token);

    expect(res.status).toBe(200);
    expect(await seatsOf(soon.id)).toBe(5);
  });
});

describe('POST /api/bookings/:id/cancel - events that have started', () => {
  it('rejects cancelling after the event started with 409 and changes nothing', async () => {
    const pastEvent = await seedEvent({ code: 'PAST', seatsAvailable: 5, startsAt: daysFromNow(-1) });
    const pastBooking = await seedBooking({ userId: owner.user.id, eventId: pastEvent.id, tickets: 2 });

    const res = await cancelBooking(pastBooking.id, owner.token);

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
    expect(await statusOf(pastBooking.id)).toBe(BookingStatus.CONFIRMED);
    expect(await seatsOf(pastEvent.id)).toBe(5);
  });

  it('rejects cancelling an event that starts exactly now', async () => {
    const startingNow = await seedEvent({ code: 'NOW', seatsAvailable: 5, startsAt: FIXED_NOW });
    const nowBooking = await seedBooking({ userId: owner.user.id, eventId: startingNow.id });

    const res = await cancelBooking(nowBooking.id, owner.token);

    expect(res.status).toBe(409);
    expect(await statusOf(nowBooking.id)).toBe(BookingStatus.CONFIRMED);
    expect(await seatsOf(startingNow.id)).toBe(5);
  });
});

describe('POST /api/bookings/:id/cancel - cancelling twice', () => {
  it('rejects a second cancellation with 409 and does not restore the seats again', async () => {
    await cancelBooking(booking.id, owner.token).expect(200);
    expect(await seatsOf(event.id)).toBe(10);

    const res = await cancelBooking(booking.id, owner.token);

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
    expect(await seatsOf(event.id)).toBe(10);
    expect(await statusOf(booking.id)).toBe(BookingStatus.CANCELLED);
  });

  it('rejects cancelling a booking that was already cancelled', async () => {
    const cancelled = await seedBooking({
      userId: owner.user.id,
      eventId: event.id,
      status: BookingStatus.CANCELLED,
    });

    const res = await cancelBooking(cancelled.id, owner.token);

    expect(res.status).toBe(409);
    expect(await seatsOf(event.id)).toBe(8);
  });
});

describe('POST /api/bookings/:id/cancel - concurrency', () => {
  it('restores the seats exactly once when the same booking is cancelled simultaneously', async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => cancelBooking(booking.id, owner.token)),
    );

    const statuses = results.map((res) => res.status);
    expect(statuses.filter((status) => status === 200)).toHaveLength(1);
    expect(statuses.filter((status) => status === 409)).toHaveLength(9);

    expect(await seatsOf(event.id)).toBe(10);
    expect(await statusOf(booking.id)).toBe(BookingStatus.CANCELLED);
  }, 15_000);
});
