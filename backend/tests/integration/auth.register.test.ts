import request from 'supertest';
import { createApp } from '../../src/app';
import { disconnectDb, resetDatabase } from '../helpers/db';

describe('POST /api/auth/register', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it('registers a new user and omits passwordHash from the response', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      role: 'USER',
    });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.token).toEqual(expect.any(String));
  });
});
