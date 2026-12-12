import type { Mock } from 'vitest';
import { apiClient, setUnauthorizedHandler } from '../../api/client';
import { saveSession } from '../../auth/authStorage';
import { userSession } from '../helpers/fixtures';
import { mockApiResponse } from '../helpers/mockAdapter';

let onUnauthorized: Mock;

beforeEach(() => {
  onUnauthorized = vi.fn();
  setUnauthorizedHandler(onUnauthorized);
});

afterEach(() => {
  setUnauthorizedHandler(null);
});

describe('apiClient - token interceptor', () => {
  it('sends no Authorization header when nobody is logged in', async () => {
    const { requests } = mockApiResponse(200, []);

    await apiClient.get('/events');

    expect(requests[0].headers.get('Authorization')).toBeFalsy();
  });

  it('sends the stored token as a Bearer token', async () => {
    saveSession(userSession);
    const { requests } = mockApiResponse(200, []);

    await apiClient.get('/events');

    expect(requests[0].headers.get('Authorization')).toBe('Bearer user-token');
  });

  it('uses a token saved after the client was created, and stops once it is cleared', async () => {
    const { requests } = mockApiResponse(200, []);

    await apiClient.get('/events');
    saveSession(userSession);
    await apiClient.get('/events');
    localStorage.clear();
    await apiClient.get('/events');

    expect(requests.map((request) => request.headers.get('Authorization'))).toEqual([
      undefined,
      'Bearer user-token',
      undefined,
    ]);
  });
});

describe('apiClient - expired sessions', () => {
  it('reports a 401 on an authenticated request and still rejects', async () => {
    saveSession(userSession);
    mockApiResponse(401, { error: 'Invalid or expired token' });

    await expect(apiClient.get('/bookings/me')).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('ignores a 401 on a request without a token, such as a wrong password at login', async () => {
    mockApiResponse(401, { error: 'Invalid email or password' });

    await expect(apiClient.post('/auth/login', {})).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it.each([400, 403, 404, 409, 500])('does not end the session on a %i', async (status) => {
    saveSession(userSession);
    mockApiResponse(status, { error: 'nope' });

    await expect(apiClient.get('/events')).rejects.toBeDefined();
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('does not fail when no handler is registered', async () => {
    setUnauthorizedHandler(null);
    saveSession(userSession);
    mockApiResponse(401, { error: 'Invalid or expired token' });

    await expect(apiClient.get('/events')).rejects.toMatchObject({ response: { status: 401 } });
  });
});
