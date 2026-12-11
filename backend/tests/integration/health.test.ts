import request from 'supertest';
import { createApp } from '../../src/app';

describe('GET /api/health', () => {
  const app = createApp();

  it('returns 200 with ok status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
