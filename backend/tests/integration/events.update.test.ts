import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer, createUserWithToken } from '../helpers/auth';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { seedEvent } from '../helpers/events';
import { validEventUpdateInput } from '../helpers/factories';

const app = createApp();

const updateEvent = (id: string, body: object, token?: string) => {
  const req = request(app).put(`/api/events/${id}`);
  if (token) req.set('Authorization', bearer(token));
  return req.send(body);
};

let adminToken: string;
let userToken: string;
let original: Awaited<ReturnType<typeof seedEvent>>;

const expectEventUnchanged = async (id = original.id) => {
  const current = await prisma.event.findUniqueOrThrow({ where: { id } });
  expect(current).toEqual(original);
};

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await createUserWithToken('ADMIN')).token;
  userToken = (await createUserWithToken('USER')).token;
  original = await seedEvent({
    code: 'ORIG-1',
    name: 'Original Name',
    venue: 'Original Venue',
    category: 'sports',
    price: 10_000,
    seatsAvailable: 40,
  });
});

afterAll(disconnectDb);

describe('PUT /api/events/:id - authentication and authorization', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await updateEvent(original.id, validEventUpdateInput());

    expect(res.status).toBe(401);
    await expectEventUnchanged();
  });

  it('rejects a regular user with 403', async () => {
    const res = await updateEvent(original.id, validEventUpdateInput(), userToken);

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
    await expectEventUnchanged();
  });

  it('checks permissions before validating the body', async () => {
    const res = await updateEvent(original.id, {}, userToken);

    expect(res.status).toBe(403);
  });
});

describe('PUT /api/events/:id - not found', () => {
  it('returns 404 for an unknown id', async () => {
    const res = await updateEvent('does-not-exist', validEventUpdateInput(), adminToken);

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  it('never creates an event when the id is unknown', async () => {
    await updateEvent('does-not-exist', validEventUpdateInput({ code: 'BRAND-NEW' }), adminToken);

    expect(await prisma.event.count()).toBe(1);
    expect(await prisma.event.findUnique({ where: { code: 'BRAND-NEW' } })).toBeNull();
  });
});

describe('PUT /api/events/:id - successful update', () => {
  it('replaces the editable fields and returns the updated event', async () => {
    const update = validEventUpdateInput({
      code: 'NEW-CODE',
      name: 'Updated Name',
      venue: 'Updated Venue',
      category: 'theatre',
      price: 99_900,
    });

    const res = await updateEvent(original.id, update, adminToken);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ...update, id: original.id });

    const saved = await prisma.event.findUniqueOrThrow({ where: { id: original.id } });
    expect(saved).toMatchObject({
      code: 'NEW-CODE',
      name: 'Updated Name',
      venue: 'Updated Venue',
      category: 'theatre',
      price: 99_900,
    });
    expect(saved.startsAt.toISOString()).toBe(update.startsAt);
  });

  it('leaves the seats untouched', async () => {
    const res = await updateEvent(original.id, validEventUpdateInput(), adminToken);

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(40);
  });

  it('ignores a seatsAvailable value in the body', async () => {
    const res = await updateEvent(
      original.id,
      validEventUpdateInput({ seatsAvailable: 9_999 }),
      adminToken,
    );

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(40);
    const saved = await prisma.event.findUniqueOrThrow({ where: { id: original.id } });
    expect(saved.seatsAvailable).toBe(40);
  });

  it('ignores an id in the body', async () => {
    const res = await updateEvent(
      original.id,
      validEventUpdateInput({ id: 'hijacked-id' }),
      adminToken,
    );

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(original.id);
    expect(await prisma.event.findUnique({ where: { id: 'hijacked-id' } })).toBeNull();
  });

  it('trims and normalises the code (upper-case) and category (lower-case)', async () => {
    const res = await updateEvent(
      original.id,
      validEventUpdateInput({ code: ' new-code ', category: ' Theatre ' }),
      adminToken,
    );

    expect(res.status).toBe(200);
    expect(res.body.code).toBe('NEW-CODE');
    expect(res.body.category).toBe('theatre');
  });
});

describe('PUT /api/events/:id - duplicate event code', () => {
  beforeEach(async () => {
    await seedEvent({ code: 'TAKEN', name: 'Other Event' });
  });

  it('rejects a code that belongs to another event and changes nothing', async () => {
    const res = await updateEvent(
      original.id,
      validEventUpdateInput({ code: 'TAKEN', name: 'Should Not Be Saved' }),
      adminToken,
    );

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
    await expectEventUnchanged();
  });

  it('treats codes as case-insensitive and ignores surrounding whitespace', async () => {
    const res = await updateEvent(original.id, validEventUpdateInput({ code: ' taken ' }), adminToken);

    expect(res.status).toBe(409);
    await expectEventUnchanged();
  });

  it('allows an event to keep its own code', async () => {
    const res = await updateEvent(
      original.id,
      validEventUpdateInput({ code: 'ORIG-1', name: 'Renamed Only' }),
      adminToken,
    );

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ code: 'ORIG-1', name: 'Renamed Only' });
  });

  it('allows an event to keep its own code in a different letter case', async () => {
    const res = await updateEvent(original.id, validEventUpdateInput({ code: 'orig-1' }), adminToken);

    expect(res.status).toBe(200);
    expect(res.body.code).toBe('ORIG-1');
  });
});

describe('PUT /api/events/:id - validation', () => {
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
  ])('rejects %s with 400 and changes nothing', async (_label, override) => {
    const res = await updateEvent(original.id, validEventUpdateInput(override), adminToken);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    await expectEventUnchanged();
  });
});
