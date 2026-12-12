import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { loginRequest, registerRequest } from '../../api/auth';
import { apiClient } from '../../api/client';
import { AuthProvider } from '../../auth/AuthProvider';
import { loadSession, saveSession } from '../../auth/authStorage';
import { useAuth } from '../../auth/useAuth';
import { adminSession, userSession } from '../helpers/fixtures';
import { mockApiResponse } from '../helpers/mockAdapter';

vi.mock('../../api/auth');

const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;
const renderAuth = () => renderHook(() => useAuth(), { wrapper });

const credentials = { email: 'alice@example.com', password: 'Password123' };

beforeEach(() => {
  vi.resetAllMocks();
});

describe('AuthProvider - initial state', () => {
  it('starts logged out when nothing is stored', () => {
    const { result } = renderAuth();

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isAdmin).toBe(false);
  });

  it('restores a stored session on the very first render', () => {
    saveSession(userSession);

    const { result } = renderAuth();

    expect(result.current.user).toEqual(userSession.user);
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isAdmin).toBe(false);
  });

  it('recognises a stored admin', () => {
    saveSession(adminSession);

    const { result } = renderAuth();

    expect(result.current.isAdmin).toBe(true);
  });
});

describe('AuthProvider - login', () => {
  it('stores the session and exposes the user', async () => {
    vi.mocked(loginRequest).mockResolvedValue(userSession);
    const { result } = renderAuth();

    await act(async () => {
      await result.current.login(credentials);
    });

    expect(loginRequest).toHaveBeenCalledWith(credentials);
    expect(result.current.user).toEqual(userSession.user);
    expect(result.current.isAuthenticated).toBe(true);
    expect(loadSession()).toEqual(userSession);
  });

  it('marks an admin login as admin', async () => {
    vi.mocked(loginRequest).mockResolvedValue(adminSession);
    const { result } = renderAuth();

    await act(async () => {
      await result.current.login(credentials);
    });

    expect(result.current.isAdmin).toBe(true);
  });

  it('rejects on failure and stays logged out with nothing stored', async () => {
    vi.mocked(loginRequest).mockRejectedValue(new Error('Invalid email or password'));
    const { result } = renderAuth();

    await act(async () => {
      await expect(result.current.login(credentials)).rejects.toThrow('Invalid email or password');
    });

    expect(result.current.user).toBeNull();
    expect(loadSession()).toBeNull();
  });
});

describe('AuthProvider - register', () => {
  const registration = { name: 'Alice', ...credentials };

  it('logs the new user in and stores the session', async () => {
    vi.mocked(registerRequest).mockResolvedValue(userSession);
    const { result } = renderAuth();

    await act(async () => {
      await result.current.register(registration);
    });

    expect(registerRequest).toHaveBeenCalledWith(registration);
    expect(result.current.user).toEqual(userSession.user);
    expect(loadSession()).toEqual(userSession);
  });

  it('rejects on failure and stays logged out', async () => {
    vi.mocked(registerRequest).mockRejectedValue(new Error('Email already registered'));
    const { result } = renderAuth();

    await act(async () => {
      await expect(result.current.register(registration)).rejects.toThrow('Email already registered');
    });

    expect(result.current.user).toBeNull();
    expect(loadSession()).toBeNull();
  });
});

describe('AuthProvider - logout', () => {
  it('clears the user and the stored session', () => {
    saveSession(userSession);
    const { result } = renderAuth();

    act(() => {
      result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(loadSession()).toBeNull();
  });
});

describe('AuthProvider - expired sessions', () => {
  it('logs the user out when the server rejects their token', async () => {
    saveSession(userSession);
    const { result } = renderAuth();
    mockApiResponse(401, { error: 'Invalid or expired token' });

    await act(async () => {
      await apiClient.get('/bookings/me').catch(() => undefined);
    });

    expect(result.current.user).toBeNull();
    expect(loadSession()).toBeNull();
  });

  it('keeps the user logged in after other errors', async () => {
    saveSession(userSession);
    const { result } = renderAuth();
    mockApiResponse(403, { error: 'Admin access required' });

    await act(async () => {
      await apiClient.get('/events').catch(() => undefined);
    });

    expect(result.current.user).toEqual(userSession.user);
    expect(loadSession()).toEqual(userSession);
  });
});

describe('useAuth', () => {
  it('throws a helpful error outside an AuthProvider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => renderHook(() => useAuth())).toThrow(/AuthProvider/);

    consoleError.mockRestore();
  });
});
