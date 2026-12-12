import { z } from 'zod';
import { EVENTS_URL_PREFIX, UPLOADS_URL_PREFIX } from '../../config/uploads';

const MAX_LENGTH = 2048;
const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;
const LOCAL_PREFIXES = [UPLOADS_URL_PREFIX, EVENTS_URL_PREFIX] as const;

const IMAGE_URL_MESSAGE =
  'Image must be an uploaded file path like /uploads/poster.png or an http(s) URL';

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
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    (url.protocol === 'http:' || url.protocol === 'https:') &&
    url.hostname !== '' &&
    url.username === '' &&
    url.password === ''
  );
}

function isValidImageUrl(value: string): boolean {
  // Whitespace is rejected up front because the URL parser would silently percent-encode it.
  if (value.length > MAX_LENGTH || /\s/.test(value)) return false;
  return value.startsWith('/') ? isLocalPath(value) : isHttpUrl(value);
}

/**
 * Output: a trimmed valid string, null for "no image" (null, "" or only spaces),
 * or undefined when the field was omitted (an update then keeps the current image).
 */
export const imageUrlSchema = z
  .string()
  .nullable()
  .optional()
  .transform((value, ctx) => {
    if (value === undefined || value === null) return value;

    const trimmed = value.trim();
    if (trimmed === '') return null;

    if (!isValidImageUrl(trimmed)) {
      ctx.addIssue({ code: 'custom', message: IMAGE_URL_MESSAGE });
      return z.NEVER;
    }
    return trimmed;
  });
