import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer, createUserWithToken } from '../helpers/auth';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { validEventInput } from '../helpers/factories';

const app = createApp();

const createEvent = (body: object, token?: string) => {
  const req = request(app).post('/api/events');
  if (token) req.set('Authorization', bearer(token));
  return req.send(body);
};

let adminToken: string;
let userToken: string;

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await createUserWithToken('ADMIN')).token;
  userToken = (await createUserWithToken('USER')).token;
});

afterAll(disconnectDb);

describe('POST /api/events - authentication and authorization', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await createEvent(validEventInput());

    expect(res.status).toBe(401);
    expect(await prisma.event.count()).toBe(0);
  });

  it('rejects an invalid token with 401', async () => {
    const res = await createEvent(validEventInput(), 'not.a.jwt');

    expect(res.status).toBe(401);
    expect(await prisma.event.count()).toBe(0);
  });

  it('rejects a regular user with 403', async () => {
    const res = await createEvent(validEventInput(), userToken);

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
    expect(await prisma.event.count()).toBe(0);
  });

  it('checks authentication before validating the body', async () => {
    const res = await createEvent({});

    expect(res.status).toBe(401);
  });

  it('checks permissions before validating the body', async () => {
    const res = await createEvent({}, userToken);

    expect(res.status).toBe(403);
  });
});

describe('POST /api/events - successful creation', () => {
  it('lets an admin create an event and returns it with 201', async () => {
    const input = validEventInput();

    const res = await createEvent(input, adminToken);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject(input);
    expect(typeof res.body.id).toBe('string');

    const saved = await prisma.event.findUniqueOrThrow({ where: { id: res.body.id } });
    expect(saved).toMatchObject({
      code: input.code,
      name: input.name,
      venue: input.venue,
      category: input.category,
      price: input.price,
      seatsAvailable: input.seatsAvailable,
    });
    expect(saved.startsAt.toISOString()).toBe(input.startsAt);
  });

  it('trims and normalises the code (upper-case) and category (lower-case)', async () => {
    const res = await createEvent(
      validEventInput({ code: '  conf-2027 ', category: ' Conference ' }),
      adminToken,
    );

    expect(res.status).toBe(201);
    expect(res.body.code).toBe('CONF-2027');
    expect(res.body.category).toBe('conference');
  });

  it('allows a free event (price 0)', async () => {
    const res = await createEvent(validEventInput({ price: 0 }), adminToken);

    expect(res.status).toBe(201);
    expect(res.body.price).toBe(0);
  });

  it('ignores a client-supplied id', async () => {
    const res = await createEvent(validEventInput({ id: 'custom-id' }), adminToken);

    expect(res.status).toBe(201);
    expect(res.body.id).not.toBe('custom-id');
  });
});

describe('POST /api/events - duplicate event code', () => {
  it('rejects a second event with the same code and leaves the first untouched', async () => {
    await createEvent(validEventInput(), adminToken).expect(201);

    const res = await createEvent(validEventInput({ name: 'Imposter Event' }), adminToken);

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
    expect(await prisma.event.count()).toBe(1);
    const original = await prisma.event.findUniqueOrThrow({ where: { code: 'CONF-2027' } });
    expect(original.name).toBe('Eventora Tech Conference');
  });

  it('treats codes as case-insensitive and ignores surrounding whitespace', async () => {
    await createEvent(validEventInput({ code: 'CONF-2027' }), adminToken).expect(201);

    const res = await createEvent(validEventInput({ code: ' conf-2027 ' }), adminToken);

    expect(res.status).toBe(409);
    expect(await prisma.event.count()).toBe(1);
  });
});

describe('POST /api/events - validation', () => {
  it.each([
    ['a missing code', { code: undefined }],
    ['a blank code', { code: '   ' }],
    ['a missing name', { name: undefined }],
    ['a blank name', { name: '   ' }],
    ['a missing venue', { venue: undefined }],
    ['a blank venue', { venue: '   ' }],
    ['a missing category', { category: undefined }],
    ['a blank category', { category: '   ' }],
    ['a missing startsAt', { startsAt: undefined }],
    ['an unparseable startsAt', { startsAt: 'next friday' }],
    ['a missing price', { price: undefined }],
    ['a negative price', { price: -1 }],
    ['a fractional price', { price: 499.5 }],
    ['a price sent as a string', { price: '499' }],
    ['a price above the maximum (10,000,000 paise)', { price: 10_000_001 }],
    ['missing seatsAvailable', { seatsAvailable: undefined }],
    ['zero seatsAvailable', { seatsAvailable: 0 }],
    ['negative seatsAvailable', { seatsAvailable: -5 }],
    ['fractional seatsAvailable', { seatsAvailable: 10.5 }],
    ['seatsAvailable sent as a string', { seatsAvailable: '50' }],
    ['seatsAvailable above the maximum (1,000,000)', { seatsAvailable: 1_000_001 }],
  ])('rejects %s with 400 and creates no event', async (_label, override) => {
    const res = await createEvent(validEventInput(override), adminToken);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(await prisma.event.count()).toBe(0);
  });
});
