import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer, createUserWithToken } from '../helpers/auth';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { fixedClock, seedEvent } from '../helpers/events';

const app = createApp({ clock: fixedClock });
const MAX_SEATS = 1_000_000;

const addSeats = (eventId: string, body: object, token?: string) => {
  const req = request(app).post(`/api/events/${eventId}/add-seats`);
  if (token) req.set('Authorization', bearer(token));
  return req.send(body);
};

const seatsOf = async (id: string) =>
  (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

let adminToken: string;
let userToken: string;
let event: Awaited<ReturnType<typeof seedEvent>>;

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await createUserWithToken('ADMIN')).token;
  userToken = (await createUserWithToken('USER')).token;
  event = await seedEvent({ code: 'SEATS-1', seatsAvailable: 100 });
});

afterAll(disconnectDb);

describe('POST /api/events/:id/add-seats - authentication and authorization', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await addSeats(event.id, { seats: 10 });

    expect(res.status).toBe(401);
    expect(await seatsOf(event.id)).toBe(100);
  });

  it('rejects a regular user with 403', async () => {
    const res = await addSeats(event.id, { seats: 10 }, userToken);

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
    expect(await seatsOf(event.id)).toBe(100);
  });

  it('checks permissions before validating the body', async () => {
    const res = await addSeats(event.id, {}, userToken);

    expect(res.status).toBe(403);
  });
});

describe('POST /api/events/:id/add-seats - not found', () => {
  it('returns 404 for an unknown event', async () => {
    const res = await addSeats('does-not-exist', { seats: 10 }, adminToken);

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });
});

describe('POST /api/events/:id/add-seats - successful request', () => {
  it('adds the seats and returns the updated event', async () => {
    const res = await addSeats(event.id, { seats: 50 }, adminToken);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, seatsAvailable: 150 });
    expect(await seatsOf(event.id)).toBe(150);
  });

  it('changes nothing except the seat count', async () => {
    await addSeats(event.id, { seats: 50 }, adminToken).expect(200);

    const saved = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(saved).toMatchObject({
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      price: event.price,
      startsAt: event.startsAt,
    });
  });

  it('can reopen a sold-out event so tickets can be booked again', async () => {
    const soldOut = await seedEvent({ code: 'SOLD-OUT', seatsAvailable: 0 });

    await addSeats(soldOut.id, { seats: 2 }, adminToken).expect(200);
    const booking = await request(app)
      .post(`/api/events/${soldOut.id}/book`)
      .set('Authorization', bearer(userToken))
      .send({ tickets: 2 });

    expect(booking.status).toBe(201);
    expect(await seatsOf(soldOut.id)).toBe(0);
  });

  it('allows the total to reach exactly the maximum of 1,000,000', async () => {
    const nearlyFull = await seedEvent({ code: 'NEARLY-FULL', seatsAvailable: MAX_SEATS - 10 });

    const res = await addSeats(nearlyFull.id, { seats: 10 }, adminToken);

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(MAX_SEATS);
  });
});

describe('POST /api/events/:id/add-seats - validation', () => {
  it.each([
    ['a missing seats field', {}],
    ['zero seats', { seats: 0 }],
    ['negative seats', { seats: -5 }],
    ['fractional seats', { seats: 2.5 }],
    ['seats sent as a string', { seats: '50' }],
    ['null seats', { seats: null }],
    ['more than 1,000,000 seats in one request', { seats: MAX_SEATS + 1 }],
  ])('rejects %s with 400 and leaves the seats unchanged', async (_label, body) => {
    const res = await addSeats(event.id, body, adminToken);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(await seatsOf(event.id)).toBe(100);
  });
});

describe('POST /api/events/:id/add-seats - capacity limit', () => {
  it('rejects with 409 when the total would exceed 1,000,000 and leaves the seats unchanged', async () => {
    const nearlyFull = await seedEvent({ code: 'NEARLY-FULL', seatsAvailable: MAX_SEATS - 10 });

    const res = await addSeats(nearlyFull.id, { seats: 11 }, adminToken);

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
    expect(await seatsOf(nearlyFull.id)).toBe(MAX_SEATS - 10);
  });
});

describe('POST /api/events/:id/add-seats - concurrency', () => {
  it('does not lose updates when seats are added simultaneously', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () => addSeats(event.id, { seats: 10 }, adminToken)),
    );

    expect(results.map((res) => res.status)).toEqual([200, 200, 200, 200, 200]);
    expect(await seatsOf(event.id)).toBe(150);
  }, 15_000);
});
