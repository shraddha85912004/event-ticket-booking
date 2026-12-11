import { isAxiosError } from 'axios';

export const NETWORK_ERROR_MESSAGE = 'Cannot reach the server. Check your connection and try again.';
export const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again.';

export function getErrorMessage(error: unknown, fallback = DEFAULT_ERROR_MESSAGE): string {
  if (!isAxiosError(error)) return fallback;
  if (!error.response) return NETWORK_ERROR_MESSAGE;

  const message = (error.response.data as { error?: unknown } | undefined)?.error;
  return typeof message === 'string' && message.trim() !== '' ? message : fallback;
}
