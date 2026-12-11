import request from 'supertest';
import { createApp } from '../../src/app';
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
