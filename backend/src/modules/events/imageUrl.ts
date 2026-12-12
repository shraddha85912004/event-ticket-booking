import { z } from 'zod';
import { UPLOADS_URL_PREFIX } from '../../config/uploads';

const MAX_LENGTH = 2048;
const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;

const IMAGE_URL_MESSAGE =
  'Image must be an uploaded file path like /uploads/poster.png or an http(s) URL';

/** /uploads/<one or more safe segments>: no empty, "." or ".." segments, no percent-encoding. */
function isUploadPath(value: string): boolean {
  if (!value.startsWith(UPLOADS_URL_PREFIX)) return false;
  return value
    .slice(UPLOADS_URL_PREFIX.length)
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
  return value.startsWith('/') ? isUploadPath(value) : isHttpUrl(value);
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
