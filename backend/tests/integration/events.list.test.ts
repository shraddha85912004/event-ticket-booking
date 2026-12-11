import request from 'supertest';
import { createApp } from '../../src/app';
import { bearer, createUserWithToken } from '../helpers/auth';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { daysFromNow, FIXED_NOW, fixedClock, seedEvent } from '../helpers/events';

const app = createApp({ clock: fixedClock });

let userToken: string;

const listEvents = (token?: string) => {
  const req = request(app).get('/api/events');
  if (token) req.set('Authorization', bearer(token));
  return req;
};

const codesOf = (res: request.Response) => res.body.map((event: { code: string }) => event.code);

beforeEach(async () => {
  await resetDatabase();
  userToken = (await createUserWithToken('USER')).token;
});

afterAll(disconnectDb);

describe('GET /api/events - access', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await listEvents();

    expect(res.status).toBe(401);
  });

  it('rejects an invalid token with 401', async () => {
    const res = await listEvents('not.a.jwt');

    expect(res.status).toBe(401);
  });

  it('lets a regular user list events', async () => {
    await seedEvent({ code: 'A' });

    const res = await listEvents(userToken);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe('GET /api/events - upcoming events only', () => {
  it('returns an empty array when there are no events', async () => {
    const res = await listEvents(userToken);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('excludes events that have already started', async () => {
    await seedEvent({ code: 'PAST', startsAt: daysFromNow(-1) });
    await seedEvent({ code: 'FUTURE', startsAt: daysFromNow(1) });

    const res = await listEvents(userToken);

    expect(codesOf(res)).toEqual(['FUTURE']);
  });

  it('excludes an event starting exactly now, but includes one starting a second later', async () => {
    await seedEvent({ code: 'STARTING-NOW', startsAt: FIXED_NOW });
    await seedEvent({ code: 'STARTING-SOON', startsAt: new Date(FIXED_NOW.getTime() + 1000) });

    const res = await listEvents(userToken);

    expect(codesOf(res)).toEqual(['STARTING-SOON']);
  });

  it('still lists sold-out events so the UI can show them as unavailable', async () => {
    await seedEvent({ code: 'SOLD-OUT', seatsAvailable: 0 });

    const res = await listEvents(userToken);

    expect(codesOf(res)).toEqual(['SOLD-OUT']);
    expect(res.body[0].seatsAvailable).toBe(0);
  });

  it('orders events by start time, soonest first', async () => {
    await seedEvent({ code: 'LATER', startsAt: daysFromNow(20) });
    await seedEvent({ code: 'SOONEST', startsAt: daysFromNow(2) });
    await seedEvent({ code: 'MIDDLE', startsAt: daysFromNow(10) });

    const res = await listEvents(userToken);

    expect(codesOf(res)).toEqual(['SOONEST', 'MIDDLE', 'LATER']);
  });

  it('returns every field the UI needs', async () => {
    const event = await seedEvent({
      code: 'FULL',
      name: 'Full Event',
      venue: 'Main Hall',
      category: 'theatre',
      startsAt: daysFromNow(3),
      price: 75_000,
      seatsAvailable: 42,
    });

    const res = await listEvents(userToken);

    expect(res.body[0]).toMatchObject({
      id: event.id,
      code: 'FULL',
      name: 'Full Event',
      venue: 'Main Hall',
      category: 'theatre',
      startsAt: daysFromNow(3).toISOString(),
      price: 75_000,
      seatsAvailable: 42,
    });
  });
});
