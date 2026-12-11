import request from 'supertest';
import { createApp } from '../../src/app';
import { bearer, createUserWithToken } from '../helpers/auth';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { daysFromNow, fixedClock, seedEvent } from '../helpers/events';

const app = createApp({ clock: fixedClock });

let userToken: string;

const search = (query: Record<string, string> = {}, token: string | undefined = userToken) => {
  const req = request(app).get('/api/events/search').query(query);
  if (token) req.set('Authorization', bearer(token));
  return req;
};

const codesOf = (res: request.Response) => res.body.map((event: { code: string }) => event.code);
const iso = (days: number) => daysFromNow(days).toISOString();

beforeEach(async () => {
  await resetDatabase();
  userToken = (await createUserWithToken('USER')).token;

  // Upcoming, in start-time order: ROCK (5d), JAZZ (10d), TECH (20d), CRIC (30d)
  await seedEvent({ code: 'ROCK', name: 'Rock Night Live', venue: 'Phoenix Arena', category: 'concert', startsAt: daysFromNow(5), price: 150_000 });
  await seedEvent({ code: 'JAZZ', name: 'Jazz Evening', venue: 'Blue Frog', category: 'concert', startsAt: daysFromNow(10), price: 80_000 });
  await seedEvent({ code: 'TECH', name: 'Tech Summit', venue: 'Phoenix Arena', category: 'conference', startsAt: daysFromNow(20), price: 500_000 });
  await seedEvent({ code: 'CRIC', name: 'Cricket Finals', venue: 'City Stadium', category: 'sports', startsAt: daysFromNow(30), price: 250_000 });
  // Already started: must never appear, even when it matches every filter
  await seedEvent({ code: 'OLD', name: 'Rock Night Classic', venue: 'Phoenix Arena', category: 'concert', startsAt: daysFromNow(-5), price: 100_000 });
});

afterAll(disconnectDb);

describe('GET /api/events/search - access', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await search({}, undefined);

    expect(res.status).toBe(401);
  });

  it('lets a regular user search', async () => {
    const res = await search({ category: 'concert' });

    expect(res.status).toBe(200);
  });
});

describe('GET /api/events/search - no filters', () => {
  it('returns all upcoming events, soonest first', async () => {
    const res = await search();

    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(['ROCK', 'JAZZ', 'TECH', 'CRIC']);
  });

  it('returns an empty array when nothing matches', async () => {
    const res = await search({ name: 'does not exist' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('GET /api/events/search - by name', () => {
  it('matches part of the name, ignoring case', async () => {
    expect(codesOf(await search({ name: 'rock' }))).toEqual(['ROCK']);
    expect(codesOf(await search({ name: 'NIGHT' }))).toEqual(['ROCK']);
  });
});

describe('GET /api/events/search - by venue', () => {
  it('matches part of the venue, ignoring case', async () => {
    const res = await search({ venue: 'phoenix' });

    expect(codesOf(res)).toEqual(['ROCK', 'TECH']);
  });
});

describe('GET /api/events/search - by category', () => {
  it('matches the category exactly, ignoring case', async () => {
    expect(codesOf(await search({ category: 'concert' }))).toEqual(['ROCK', 'JAZZ']);
    expect(codesOf(await search({ category: 'CONCERT' }))).toEqual(['ROCK', 'JAZZ']);
  });

  it('does not match a partial category', async () => {
    const res = await search({ category: 'conc' });

    expect(res.body).toEqual([]);
  });
});

describe('GET /api/events/search - by date range', () => {
  it('returns events between from and to', async () => {
    const res = await search({ from: iso(8), to: iso(25) });

    expect(codesOf(res)).toEqual(['JAZZ', 'TECH']);
  });

  it('includes events starting exactly at the from and to boundaries', async () => {
    const res = await search({ from: iso(10), to: iso(20) });

    expect(codesOf(res)).toEqual(['JAZZ', 'TECH']);
  });

  it('supports from without to', async () => {
    expect(codesOf(await search({ from: iso(15) }))).toEqual(['TECH', 'CRIC']);
  });

  it('supports to without from', async () => {
    expect(codesOf(await search({ to: iso(12) }))).toEqual(['ROCK', 'JAZZ']);
  });

  it('never returns events that already started, even if the range covers them', async () => {
    const res = await search({ from: iso(-10), to: iso(0) });

    expect(res.body).toEqual([]);
  });
});

describe('GET /api/events/search - by price range (paise)', () => {
  it('supports minPrice alone', async () => {
    expect(codesOf(await search({ minPrice: '150000' }))).toEqual(['ROCK', 'TECH', 'CRIC']);
  });

  it('supports maxPrice alone', async () => {
    expect(codesOf(await search({ maxPrice: '150000' }))).toEqual(['ROCK', 'JAZZ']);
  });

  it('supports both, inclusive at the boundaries', async () => {
    const res = await search({ minPrice: '150000', maxPrice: '250000' });

    expect(codesOf(res)).toEqual(['ROCK', 'CRIC']);
  });

  it('can match a single exact price', async () => {
    const res = await search({ minPrice: '80000', maxPrice: '80000' });

    expect(codesOf(res)).toEqual(['JAZZ']);
  });
});

describe('GET /api/events/search - combined filters', () => {
  it('requires every filter to match', async () => {
    expect(codesOf(await search({ category: 'concert', maxPrice: '100000' }))).toEqual(['JAZZ']);
    expect(codesOf(await search({ venue: 'phoenix', from: iso(10) }))).toEqual(['TECH']);
  });
});

describe('GET /api/events/search - validation', () => {
  it.each([
    ['an unparseable from date', { from: 'yesterday' }],
    ['an unparseable to date', { to: 'tomorrow-ish' }],
    ['a from date after the to date', { from: iso(20), to: iso(10) }],
    ['a non-numeric minPrice', { minPrice: 'cheap' }],
    ['a negative minPrice', { minPrice: '-1' }],
    ['a fractional minPrice', { minPrice: '99.5' }],
    ['a non-numeric maxPrice', { maxPrice: 'lots' }],
    ['a minPrice greater than maxPrice', { minPrice: '200000', maxPrice: '100000' }],
  ])('rejects %s with 400', async (_label, query) => {
    const res = await search(query);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});
