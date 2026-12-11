import jwt, { JwtPayload } from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { validRegistration } from '../helpers/factories';

const app = createApp();
const register = (body: object) => request(app).post('/api/auth/register').send(body);
const login = (body: object) => request(app).post('/api/auth/login').send(body);

beforeEach(async () => {
  await resetDatabase();
  await register(validRegistration()).expect(201);
});

afterAll(async () => {
  await disconnectDb();
});

describe('POST /api/auth/login - rejected credentials', () => {
  it('rejects a wrong password with 401 and no token', async () => {
    const { email } = validRegistration();

    const res = await login({ email, password: 'WrongPassword1' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
    expect(res.body.token).toBeUndefined();
  });

  it('rejects an email that is not registered with 401 and no token', async () => {
    const res = await login({ email: 'nobody@example.com', password: 'Password123' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
    expect(res.body.token).toBeUndefined();
  });

  it('gives an identical response for a wrong password and an unknown email', async () => {
    const { email } = validRegistration();

    const wrongPassword = await login({ email, password: 'WrongPassword1' });
    const unknownEmail = await login({ email: 'nobody@example.com', password: 'Password123' });

    // Same status and body so the API doesn't reveal which emails are registered.
    expect(unknownEmail.status).toBe(wrongPassword.status);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });
});

describe('POST /api/auth/login - successful login', () => {
  const { email, password, name } = validRegistration();

  it('returns 200 and a signed JWT carrying the user id and role', async () => {
    const res = await login({ email, password });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');

    const user = await prisma.user.findUniqueOrThrow({ where: { email: email as string } });
    const payload = jwt.verify(res.body.token, process.env.JWT_SECRET!) as JwtPayload;
    expect(payload).toMatchObject({ userId: user.id, role: 'USER' });
  });

  it('issues a token that expires', async () => {
    const res = await login({ email, password });

    const payload = jwt.decode(res.body.token) as JwtPayload;
    expect(payload.exp).toBeGreaterThan(payload.iat!);
  });

  it('returns the public user without any password data', async () => {
    const res = await login({ email, password });

    expect(res.body.user).toMatchObject({ email, name, role: 'USER' });
    expect(JSON.stringify(res.body).toLowerCase()).not.toContain('password');
  });

  it('accepts the email in a different letter case', async () => {
    const res = await login({ email: 'ALICE@Example.com', password });

    expect(res.status).toBe(200);
  });
});

describe('POST /api/auth/login - validation', () => {
  it.each([
    ['a missing email', { email: undefined }],
    ['a malformed email', { email: 'not-an-email' }],
    ['a missing password', { password: undefined }],
    ['an empty password', { password: '' }],
  ])('rejects %s with 400', async (_label, override) => {
    const { email, password } = validRegistration();

    const res = await login({ email, password, ...override });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(res.body.token).toBeUndefined();
  });
});
