import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { validRegistration } from '../helpers/factories';

const app = createApp();
const register = (body: object) => request(app).post('/api/auth/register').send(body);

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await disconnectDb();
});

describe('POST /api/auth/register - duplicate email', () => {
  it('rejects a second registration with the same email', async () => {
    await register(validRegistration()).expect(201);

    const res = await register(validRegistration({ name: 'Someone Else' }));

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
    expect(await prisma.user.count()).toBe(1);
  });

  it('treats emails as case-insensitive', async () => {
    await register(validRegistration({ email: 'alice@example.com' })).expect(201);

    const res = await register(validRegistration({ email: 'ALICE@Example.com' }));

    expect(res.status).toBe(409);
    expect(await prisma.user.count()).toBe(1);
  });
});

describe('POST /api/auth/register - validation', () => {
  it.each([
    ['a missing name', { name: undefined }],
    ['an empty name', { name: '' }],
    ['a missing email', { email: undefined }],
    ['a malformed email', { email: 'not-an-email' }],
    ['a missing password', { password: undefined }],
    ['a password shorter than 8 characters', { password: 'short1' }],
    ['a non-string password', { password: 12345678 }],
  ])('rejects %s with 400 and creates no user', async (_label, override) => {
    const res = await register(validRegistration(override));

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(await prisma.user.count()).toBe(0);
  });
});

describe('POST /api/auth/register - role escalation', () => {
  it('ignores a client-supplied role and creates a regular USER', async () => {
    const res = await register({ ...validRegistration(), role: 'ADMIN' });

    expect(res.status).toBe(201);
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: validRegistration().email as string },
    });
    expect(user.role).toBe('USER');
    expect(JSON.stringify(res.body)).not.toContain('ADMIN');
  });
});
