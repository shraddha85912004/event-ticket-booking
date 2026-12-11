import { BookingStatus } from '@prisma/client';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer, createUserWithToken } from '../helpers/auth';
import { seedBooking } from '../helpers/bookings';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { seedEvent } from '../helpers/events';

const app = createApp();

const deleteEvent = (id: string, token?: string) => {
  const req = request(app).delete(`/api/events/${id}`);
  if (token) req.set('Authorization', bearer(token));
  return req;
};

let adminToken: string;
let userToken: string;
let userId: string;
let event: Awaited<ReturnType<typeof seedEvent>>;

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await createUserWithToken('ADMIN')).token;
  const regularUser = await createUserWithToken('USER');
  userToken = regularUser.token;
  userId = regularUser.user.id;
  event = await seedEvent({ code: 'DEL-1' });
});

afterAll(disconnectDb);

describe('DELETE /api/events/:id - authentication and authorization', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await deleteEvent(event.id);

    expect(res.status).toBe(401);
    expect(await prisma.event.count()).toBe(1);
  });

  it('rejects a regular user with 403', async () => {
    const res = await deleteEvent(event.id, userToken);

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
    expect(await prisma.event.count()).toBe(1);
  });
});

describe('DELETE /api/events/:id - not found', () => {
  it('returns 404 for an unknown id', async () => {
    const res = await deleteEvent('does-not-exist', adminToken);

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
    expect(await prisma.event.count()).toBe(1);
  });

  it('returns 404 when the same event is deleted twice', async () => {
    await deleteEvent(event.id, adminToken).expect(204);

    const res = await deleteEvent(event.id, adminToken);

    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/events/:id - successful deletion', () => {
  it('lets an admin delete an event and responds 204 with no body', async () => {
    const res = await deleteEvent(event.id, adminToken);

    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toBeNull();
  });

  it('deletes only the requested event', async () => {
    const other = await seedEvent({ code: 'KEEP-1' });

    await deleteEvent(event.id, adminToken).expect(204);

    expect(await prisma.event.findUnique({ where: { id: other.id } })).not.toBeNull();
    expect(await prisma.event.count()).toBe(1);
  });

  it('is not blocked by bookings on other events', async () => {
    const other = await seedEvent({ code: 'BOOKED-1' });
    await seedBooking({ userId, eventId: other.id });

    const res = await deleteEvent(event.id, adminToken);

    expect(res.status).toBe(204);
  });
});

describe('DELETE /api/events/:id - events that have bookings', () => {
  it('rejects deletion with 409 when the event has a confirmed booking', async () => {
    const booking = await seedBooking({ userId, eventId: event.id, status: BookingStatus.CONFIRMED });

    const res = await deleteEvent(event.id, adminToken);

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
    expect(await prisma.event.findUnique({ where: { id: event.id } })).not.toBeNull();
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).not.toBeNull();
  });

  it('also rejects deletion when the event only has cancelled bookings, keeping the history', async () => {
    const booking = await seedBooking({ userId, eventId: event.id, status: BookingStatus.CANCELLED });

    const res = await deleteEvent(event.id, adminToken);

    expect(res.status).toBe(409);
    expect(await prisma.event.findUnique({ where: { id: event.id } })).not.toBeNull();
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).not.toBeNull();
  });
});
