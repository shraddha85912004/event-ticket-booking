import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { loginRequest, registerRequest } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import type { AuthResponse, LoginInput, RegisterInput, User } from '../types/api';
import { AuthContext, AuthContextValue } from './AuthContext';
import { clearSession, loadSession, saveSession } from './authStorage';

export function AuthProvider({ children }: { children: ReactNode }) {
  // Synchronously read storage before first render so a refresh never flashes logged-out UI.
  const [user, setUser] = useState<User | null>(() => loadSession()?.user ?? null);

  const startSession = useCallback(({ user, token }: AuthResponse) => {
    saveSession({ user, token });
    setUser(user);
  }, []);

  const login = useCallback(
    async (input: LoginInput) => startSession(await loginRequest(input)),
    [startSession],
  );

  const register = useCallback(
    async (input: RegisterInput) => startSession(await registerRequest(input)),
    [startSession],
  );

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isAdmin: user?.role === 'ADMIN',
      login,
      register,
      logout,
    }),
    [user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
