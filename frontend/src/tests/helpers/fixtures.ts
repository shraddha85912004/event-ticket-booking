import { AxiosError, AxiosResponse } from 'axios';
import type { AuthResponse } from '../../types/api';

export const userSession: AuthResponse = {
  user: { id: 'user-1', name: 'Alice', email: 'alice@example.com', role: 'USER' },
  token: 'user-token',
};

export const adminSession: AuthResponse = {
  user: { id: 'admin-1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' },
  token: 'admin-token',
};

export function apiError(status: number, message: string) {
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, null, {
    status,
    data: { error: message },
  } as AxiosResponse);
}
