import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer, createUserWithToken } from '../helpers/auth';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { fixedClock, seedEvent } from '../helpers/events';
import { validEventInput, validEventUpdateInput } from '../helpers/factories';

const app = createApp({ clock: fixedClock });

let adminToken: string;
let userToken: string;

const createEvent = (body: object) =>
  request(app).post('/api/events').set('Authorization', bearer(adminToken)).send(body);

const updateEvent = (id: string, body: object) =>
  request(app).put(`/api/events/${id}`).set('Authorization', bearer(adminToken)).send(body);

const storedImageUrl = async (id: string) =>
  (await prisma.event.findUniqueOrThrow({ where: { id } })).imageUrl;

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await createUserWithToken('ADMIN')).token;
  userToken = (await createUserWithToken('USER')).token;
});

afterAll(disconnectDb);

describe('POST /api/events - imageUrl', () => {
  it.each(['/uploads/poster.png', 'https://example.com/poster.png'])(
    'stores and returns %s',
    async (imageUrl) => {
      const res = await createEvent(validEventInput({ imageUrl }));

      expect(res.status).toBe(201);
      expect(res.body.imageUrl).toBe(imageUrl);
      expect(await storedImageUrl(res.body.id)).toBe(imageUrl);
    },
  );

  it('trims whitespace around the value', async () => {
    const res = await createEvent(validEventInput({ imageUrl: '  /uploads/poster.png  ' }));

    expect(res.status).toBe(201);
    expect(res.body.imageUrl).toBe('/uploads/poster.png');
  });

  it('creates an event without an image when the field is omitted', async () => {
    const res = await createEvent(validEventInput());

    expect(res.status).toBe(201);
    expect(res.body.imageUrl).toBeNull();
    expect(await storedImageUrl(res.body.id)).toBeNull();
  });

  it.each([
    ['null', null],
    ['an empty string', ''],
    ['only spaces', '   '],
  ])('treats %s as "no image"', async (_label, imageUrl) => {
    const res = await createEvent(validEventInput({ imageUrl }));

    expect(res.status).toBe(201);
    expect(res.body.imageUrl).toBeNull();
  });

  it.each([
    ['a javascript: URL', 'javascript:alert(1)'],
    ['an unsupported scheme', 'ftp://example.com/poster.png'],
    ['a path outside /uploads/', '/etc/passwd'],
    ['a path that climbs out of /uploads/', '/uploads/../secret.txt'],
    ['a bare file name', 'poster.png'],
    ['a number', 12_345],
  ])('rejects %s with 400 and creates no event', async (_label, imageUrl) => {
    const res = await createEvent(validEventInput({ imageUrl }));

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(await prisma.event.count()).toBe(0);
  });
});

describe('PUT /api/events/:id - imageUrl', () => {
  it('sets an image on an event that has none', async () => {
    const event = await seedEvent({ code: 'NO-IMG' });

    const res = await updateEvent(
      event.id,
      validEventUpdateInput({ code: 'NO-IMG', imageUrl: '/uploads/new.png' }),
    );

    expect(res.status).toBe(200);
    expect(res.body.imageUrl).toBe('/uploads/new.png');
    expect(await storedImageUrl(event.id)).toBe('/uploads/new.png');
  });

  it('replaces an existing image', async () => {
    const event = await seedEvent({ code: 'HAS-IMG', imageUrl: '/uploads/old.png' });

    const res = await updateEvent(
      event.id,
      validEventUpdateInput({ code: 'HAS-IMG', imageUrl: 'https://example.com/new.png' }),
    );

    expect(res.status).toBe(200);
    expect(res.body.imageUrl).toBe('https://example.com/new.png');
  });

  it('keeps the current image when the field is omitted', async () => {
    const event = await seedEvent({ code: 'KEEP-IMG', imageUrl: '/uploads/keep.png' });

    const res = await updateEvent(
      event.id,
      validEventUpdateInput({ code: 'KEEP-IMG', name: 'Renamed' }),
    );

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Renamed', imageUrl: '/uploads/keep.png' });
    expect(await storedImageUrl(event.id)).toBe('/uploads/keep.png');
  });

  it.each([
    ['null', null],
    ['an empty string', ''],
  ])('removes the image when it is set to %s', async (_label, imageUrl) => {
    const event = await seedEvent({ code: 'DROP-IMG', imageUrl: '/uploads/old.png' });

    const res = await updateEvent(
      event.id,
      validEventUpdateInput({ code: 'DROP-IMG', imageUrl }),
    );

    expect(res.status).toBe(200);
    expect(res.body.imageUrl).toBeNull();
    expect(await storedImageUrl(event.id)).toBeNull();
  });

  it('rejects an invalid value with 400 and changes nothing', async () => {
    const event = await seedEvent({ code: 'BAD-IMG', imageUrl: '/uploads/keep.png' });

    const res = await updateEvent(
      event.id,
      validEventUpdateInput({
        code: 'BAD-IMG',
        name: 'Should Not Be Saved',
        imageUrl: 'javascript:alert(1)',
      }),
    );

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).toEqual(event);
  });
});

describe('reading the image back', () => {
  it('includes imageUrl in the events list, null when there is none', async () => {
    await seedEvent({ code: 'WITH', imageUrl: '/uploads/with.png' });
    await seedEvent({ code: 'WITHOUT' });

    const res = await request(app).get('/api/events').set('Authorization', bearer(userToken));

    const byCode = Object.fromEntries(
      res.body.map((event: { code: string; imageUrl: string | null }) => [
        event.code,
        event.imageUrl,
      ]),
    );
    expect(byCode).toEqual({ WITH: '/uploads/with.png', WITHOUT: null });
  });

  it('includes imageUrl in search results', async () => {
    await seedEvent({
      code: 'FOUND',
      name: 'Findable',
      imageUrl: 'https://example.com/found.png',
    });

    const res = await request(app)
      .get('/api/events/search')
      .query({ name: 'findable' })
      .set('Authorization', bearer(userToken));

    expect(res.body).toHaveLength(1);
    expect(res.body[0].imageUrl).toBe('https://example.com/found.png');
  });

  it('leaves the image alone when seats are added', async () => {
    const event = await seedEvent({ code: 'SEATS-IMG', imageUrl: '/uploads/keep.png' });

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', bearer(adminToken))
      .send({ seats: 10 });

    expect(res.status).toBe(200);
    expect(res.body.imageUrl).toBe('/uploads/keep.png');
  });
});
