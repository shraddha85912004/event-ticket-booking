import {
  clearSession,
  getToken,
  loadSession,
  saveSession,
  SESSION_KEY,
} from '../../auth/authStorage';
import { adminSession, userSession } from '../helpers/fixtures';

describe('authStorage', () => {
  it('has no session when nothing is stored', () => {
    expect(loadSession()).toBeNull();
    expect(getToken()).toBeNull();
  });

  it('saves and loads a session', () => {
    saveSession(adminSession);

    expect(loadSession()).toEqual(adminSession);
    expect(getToken()).toBe('admin-token');
  });

  it('overwrites the previous session', () => {
    saveSession(userSession);
    saveSession(adminSession);

    expect(loadSession()).toEqual(adminSession);
  });

  it('clears the session', () => {
    saveSession(userSession);

    clearSession();

    expect(loadSession()).toBeNull();
    expect(getToken()).toBeNull();
  });

  it.each([
    ['invalid JSON', '{not json'],
    ['a JSON string', '"hello"'],
    ['null', 'null'],
    ['a session without a token', JSON.stringify({ user: userSession.user })],
    ['a session with an empty token', JSON.stringify({ ...userSession, token: '' })],
    ['a session without a user', JSON.stringify({ token: 'abc' })],
    [
      'a session with an unknown role',
      JSON.stringify({ ...userSession, user: { ...userSession.user, role: 'ROOT' } }),
    ],
  ])('treats %s as no session', (_label, stored) => {
    localStorage.setItem(SESSION_KEY, stored);

    expect(loadSession()).toBeNull();
    expect(getToken()).toBeNull();
  });
});
