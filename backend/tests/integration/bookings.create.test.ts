import { BookingStatus } from '@prisma/client';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer, createUserWithToken } from '../helpers/auth';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { daysFromNow, FIXED_NOW, fixedClock, seedEvent } from '../helpers/events';

const app = createApp({ clock: fixedClock });
const INT32_MAX = 2_147_483_647;
const MAX_PRICE_PAISE = 10_000_000;
const MAX_SEATS = 1_000_000;

const bookTickets = (eventId: string, body: object, token?: string) => {
  const req = request(app).post(`/api/events/${eventId}/book`);
  if (token) req.set('Authorization', bearer(token));
  return req.send(body);
};

const seatsOf = async (id: string) =>
  (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

let userId: string;
let userToken: string;
let event: Awaited<ReturnType<typeof seedEvent>>;

beforeEach(async () => {
  await resetDatabase();
  const user = await createUserWithToken('USER');
  userId = user.user.id;
  userToken = user.token;
  event = await seedEvent({ code: 'BOOK-1', price: 49_900, seatsAvailable: 10, startsAt: daysFromNow(7) });
});

afterAll(disconnectDb);

describe('POST /api/events/:id/book - authentication and lookup', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await bookTickets(event.id, { tickets: 1 });

    expect(res.status).toBe(401);
    expect(await prisma.booking.count()).toBe(0);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await bookTickets('does-not-exist', { tickets: 1 }, userToken);

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
    expect(await prisma.booking.count()).toBe(0);
  });
});

describe('POST /api/events/:id/book - successful booking', () => {
  it('creates a confirmed booking for the logged-in user and returns 201', async () => {
    const res = await bookTickets(event.id, { tickets: 2 }, userToken);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      userId,
      eventId: event.id,
      tickets: 2,
      totalPrice: 99_800, // 2 x 49,900 paise
      status: 'CONFIRMED',
      bookedAt: FIXED_NOW.toISOString(),
    });
    expect(typeof res.body.id).toBe('string');

    const saved = await prisma.booking.findUniqueOrThrow({ where: { id: res.body.id } });
    expect(saved).toMatchObject({
      userId,
      eventId: event.id,
      tickets: 2,
      totalPrice: 99_800,
      status: BookingStatus.CONFIRMED,
    });
    expect(saved.bookedAt).toEqual(FIXED_NOW);
  });

  it('reduces the seats by the number of tickets and leaves other events alone', async () => {
    const other = await seedEvent({ code: 'OTHER', seatsAvailable: 10 });

    await bookTickets(event.id, { tickets: 3 }, userToken).expect(201);

    expect(await seatsOf(event.id)).toBe(7);
    expect(await seatsOf(other.id)).toBe(10);
  });

  it('allows booking a single ticket', async () => {
    const res = await bookTickets(event.id, { tickets: 1 }, userToken);

    expect(res.status).toBe(201);
    expect(res.body.totalPrice).toBe(49_900);
    expect(await seatsOf(event.id)).toBe(9);
  });

  it('allows booking exactly the remaining seats', async () => {
    const res = await bookTickets(event.id, { tickets: 10 }, userToken);

    expect(res.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('prices a free event at 0', async () => {
    const free = await seedEvent({ code: 'FREE', price: 0 });

    const res = await bookTickets(free.id, { tickets: 4 }, userToken);

    expect(res.status).toBe(201);
    expect(res.body.totalPrice).toBe(0);
  });

  it('stores each booking separately, even for the same user and event', async () => {
    await bookTickets(event.id, { tickets: 1 }, userToken).expect(201);
    await bookTickets(event.id, { tickets: 2 }, userToken).expect(201);

    expect(await prisma.booking.count({ where: { userId, eventId: event.id } })).toBe(2);
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('ignores client-supplied userId, totalPrice, status and bookedAt', async () => {
    const other = await createUserWithToken('USER', 'other@example.com');

    const res = await bookTickets(
      event.id,
      {
        tickets: 1,
        userId: other.user.id,
        totalPrice: 1,
        status: 'CANCELLED',
        bookedAt: '2000-01-01T00:00:00.000Z',
      },
      userToken,
    );

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      userId,
      totalPrice: 49_900,
      status: 'CONFIRMED',
      bookedAt: FIXED_NOW.toISOString(),
    });
  });
});

describe('POST /api/events/:id/book - price at the time of booking', () => {
  it('keeps the old total on existing bookings when the event price changes later', async () => {
    const first = await bookTickets(event.id, { tickets: 2 }, userToken).expect(201);

    await prisma.event.update({ where: { id: event.id }, data: { price: 100_000 } });
    const second = await bookTickets(event.id, { tickets: 1 }, userToken).expect(201);

    expect(first.body.totalPrice).toBe(99_800);
    expect(second.body.totalPrice).toBe(100_000);
    const storedFirst = await prisma.booking.findUniqueOrThrow({ where: { id: first.body.id } });
    expect(storedFirst.totalPrice).toBe(99_800);
  });
});

describe('POST /api/events/:id/book - ticket count validation', () => {
  it.each([
    ['a missing tickets field', {}],
    ['zero tickets', { tickets: 0 }],
    ['negative tickets', { tickets: -1 }],
    ['fractional tickets', { tickets: 1.5 }],
    ['tickets sent as a string', { tickets: '2' }],
    ['null tickets', { tickets: null }],
    ['boolean tickets', { tickets: true }],
    ['an array of tickets', { tickets: [2] }],
    ['more than 1,000,000 tickets', { tickets: MAX_SEATS + 1 }],
  ])('rejects %s with 400, creates no booking and leaves the seats unchanged', async (_label, body) => {
    const res = await bookTickets(event.id, body, userToken);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(await prisma.booking.count()).toBe(0);
    expect(await seatsOf(event.id)).toBe(10);
  });
});

describe('POST /api/events/:id/book - seat availability', () => {
  it('rejects more tickets than the seats available with 409', async () => {
    const res = await bookTickets(event.id, { tickets: 11 }, userToken);

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
    expect(await prisma.booking.count()).toBe(0);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects any booking on a sold-out event with 409 and never goes below zero seats', async () => {
    const soldOut = await seedEvent({ code: 'SOLD-OUT', seatsAvailable: 0 });

    const res = await bookTickets(soldOut.id, { tickets: 1 }, userToken);

    expect(res.status).toBe(409);
    expect(await prisma.booking.count()).toBe(0);
    expect(await seatsOf(soldOut.id)).toBe(0);
  });

  it('rejects a second booking that no longer fits after the first one', async () => {
    await bookTickets(event.id, { tickets: 8 }, userToken).expect(201);

    const res = await bookTickets(event.id, { tickets: 3 }, userToken);

    expect(res.status).toBe(409);
    expect(await seatsOf(event.id)).toBe(2);
    expect(await prisma.booking.count()).toBe(1);
  });
});

describe('POST /api/events/:id/book - events that have started', () => {
  it('rejects a past event with 409', async () => {
    const past = await seedEvent({ code: 'PAST', startsAt: daysFromNow(-1) });

    const res = await bookTickets(past.id, { tickets: 1 }, userToken);

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
    expect(await prisma.booking.count()).toBe(0);
    expect(await seatsOf(past.id)).toBe(100);
  });

  it('rejects an event starting exactly now', async () => {
    const startingNow = await seedEvent({ code: 'NOW', startsAt: FIXED_NOW });

    const res = await bookTickets(startingNow.id, { tickets: 1 }, userToken);

    expect(res.status).toBe(409);
    expect(await seatsOf(startingNow.id)).toBe(100);
  });

  it('accepts an event starting one second from now', async () => {
    const startingSoon = await seedEvent({
      code: 'SOON',
      startsAt: new Date(FIXED_NOW.getTime() + 1000),
    });

    const res = await bookTickets(startingSoon.id, { tickets: 1 }, userToken);

    expect(res.status).toBe(201);
  });
});

describe('POST /api/events/:id/book - 32-bit total price limit', () => {
  let expensive: Awaited<ReturnType<typeof seedEvent>>;

  beforeEach(async () => {
    expensive = await seedEvent({
      code: 'EXPENSIVE',
      price: MAX_PRICE_PAISE,
      seatsAvailable: MAX_SEATS,
    });
  });

  it('accepts a total just below the limit', async () => {
    const res = await bookTickets(expensive.id, { tickets: 214 }, userToken);

    expect(res.status).toBe(201);
    expect(res.body.totalPrice).toBe(2_140_000_000);
    expect(res.body.totalPrice).toBeLessThanOrEqual(INT32_MAX);
    expect(await seatsOf(expensive.id)).toBe(MAX_SEATS - 214);
  });

  it('rejects a total above the limit with 400, creating no booking and keeping the seats', async () => {
    const res = await bookTickets(expensive.id, { tickets: 215 }, userToken);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(await prisma.booking.count()).toBe(0);
    expect(await seatsOf(expensive.id)).toBe(MAX_SEATS);
  });
});

describe('POST /api/events/:id/book - concurrency', () => {
  const bookMany = (eventId: string, requests: number, tickets: number) =>
    Promise.all(
      Array.from({ length: requests }, () => bookTickets(eventId, { tickets }, userToken)),
    );

  it('never oversells: 20 simultaneous single-ticket requests for 5 seats', async () => {
    const scarce = await seedEvent({ code: 'SCARCE', seatsAvailable: 5 });

    const results = await bookMany(scarce.id, 20, 1);

    const statuses = results.map((res) => res.status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(5);
    expect(statuses.filter((status) => status === 409)).toHaveLength(15);

    expect(await seatsOf(scarce.id)).toBe(0);
    const bookings = await prisma.booking.findMany({ where: { eventId: scarce.id } });
    expect(bookings).toHaveLength(5);
    expect(bookings.reduce((sum, booking) => sum + booking.tickets, 0)).toBe(5);
  }, 15_000);

  it('keeps seats and bookings consistent with multi-ticket requests: 6 requests of 3 tickets for 10 seats', async () => {
    const limited = await seedEvent({ code: 'LIMITED', seatsAvailable: 10 });

    const results = await bookMany(limited.id, 6, 3);

    const statuses = results.map((res) => res.status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(3);
    expect(statuses.filter((status) => status === 409)).toHaveLength(3);

    const remaining = await seatsOf(limited.id);
    const confirmed = await prisma.booking.findMany({
      where: { eventId: limited.id, status: BookingStatus.CONFIRMED },
    });
    const ticketsSold = confirmed.reduce((sum, booking) => sum + booking.tickets, 0);
    expect(remaining).toBe(1);
    expect(remaining + ticketsSold).toBe(10);
  }, 15_000);
});
