import axios, { isAxiosError } from 'axios';
import { getToken } from '../auth/authStorage';

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10_000,
});

// Read token per request so login/logout take effect immediately.
apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    // Only end the session when an authenticated request gets 401 (ignore wrong-password 401 on login).
    if (
      isAxiosError(error) &&
      error.response?.status === 401 &&
      error.config?.headers.get('Authorization')
    ) {
      unauthorizedHandler?.();
    }
    return Promise.reject(error);
  },
);
