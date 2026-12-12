import { API_URL } from '../api/client';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // backend upload limit
export const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const IMAGE_URL_MESSAGE = 'Enter a link starting with http:// or https://';

const MAX_URL_LENGTH = 2048;
const UPLOADS_PREFIX = '/uploads/';
const EVENTS_PREFIX = '/events/';
const LOCAL_PREFIXES = [UPLOADS_PREFIX, EVENTS_PREFIX] as const;
const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;

/** <prefix><one or more safe segments>: no empty, "." or ".." segments, no percent-encoding. */
function isLocalPath(value: string): boolean {
  const prefix = LOCAL_PREFIXES.find((candidate) => value.startsWith(candidate));
  if (!prefix) return false;
  return value
    .slice(prefix.length)
    .split('/')
    .every((segment) => SAFE_SEGMENT.test(segment) && segment !== '.' && segment !== '..');
}

/** An absolute http(s) URL with a host and no embedded credentials. */
function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.hostname !== '' &&
      url.username === '' &&
      url.password === ''
    );
  } catch {
    return false;
  }
}

/** Mirrors backend imageUrl rules so the UI never renders or sends what the API rejects. */
function isSafeImageUrl(value: string): boolean {
  if (value.length > MAX_URL_LENGTH || /\s/.test(value)) return false;
  return value.startsWith('/') ? isLocalPath(value) : isHttpUrl(value);
}

/** Returns the API server origin (e.g. "http://localhost:4000") or "" for relative API URLs. */
function originOf(apiUrl: string): string {
  try {
    return new URL(apiUrl).origin;
  } catch {
    return '';
  }
}

/**
 * Resolves an image path for <img src>: local /uploads/ paths are prefixed with the API origin,
 * bundled /events/ posters stay frontend-relative, and absolute http(s) URLs are preserved.
 */
export function resolveImageUrl(
  value: string | null | undefined,
  apiUrl: string = API_URL,
): string | null {
  const trimmed = value?.trim();
  if (!trimmed || !isSafeImageUrl(trimmed)) return null;
  return trimmed.startsWith(UPLOADS_PREFIX) ? `${originOf(apiUrl)}${trimmed}` : trimmed;
}

/** Validates an optional pasted image link, returning an error message or null. */
export function validateImageUrl(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === '') return null;
  return isSafeImageUrl(trimmed) ? null : IMAGE_URL_MESSAGE;
}

/** Client-side check on selected file MIME type and size before uploading. */
export function validateImageFile(file: File): string | null {
  if (!(IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return 'Choose a PNG, JPEG or WebP image';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `Images can be at most ${MAX_IMAGE_BYTES / 1024 / 1024} MB`;
  }
  return null;
}

/**
 * Computes the imageUrl field to send on save: trimmed URL when non-empty, null to clear an
 * existing image, or undefined to omit the field when no image existed before or now.
 */
export function imageUrlPayload(
  current: string,
  original: string | null | undefined,
): string | null | undefined {
  const trimmed = current.trim();
  if (trimmed !== '') return trimmed;
  return original ? null : undefined;
}
