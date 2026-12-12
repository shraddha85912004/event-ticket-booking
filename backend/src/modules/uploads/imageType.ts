/** The image types we accept, mapped to the content type each is served with. */
export const IMAGE_TYPES = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
} as const;

export type ImageExtension = keyof typeof IMAGE_TYPES;
export const IMAGE_EXTENSIONS = Object.keys(IMAGE_TYPES) as ImageExtension[];

export interface DetectedImageType {
  extension: ImageExtension;
  contentType: string;
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);

const startsWith = (buffer: Buffer, signature: Buffer) =>
  buffer.subarray(0, signature.length).equals(signature);

// WebP is a RIFF container: "RIFF", a 4-byte size, then "WEBP". Other RIFF files (WAV, AVI) don't match.
const isWebp = (buffer: Buffer) =>
  buffer.length >= 12 &&
  buffer.toString('latin1', 0, 4) === 'RIFF' &&
  buffer.toString('latin1', 8, 12) === 'WEBP';

const detected = (extension: ImageExtension): DetectedImageType => ({
  extension,
  contentType: IMAGE_TYPES[extension],
});

/**
 * Identifies an image by its first bytes, ignoring any file name or declared type.
 * Returns null for anything that isn't a PNG, JPEG or WebP.
 */
export function detectImageType(buffer: Buffer): DetectedImageType | null {
  if (startsWith(buffer, PNG_SIGNATURE)) return detected('png');
  if (startsWith(buffer, JPEG_SIGNATURE)) return detected('jpg');
  if (isWebp(buffer)) return detected('webp');
  return null;
}
