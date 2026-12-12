const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_START = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);

// Only the signature bytes are real. The rest is filler, which is all a signature check looks at.
export const pngImage = (bodyBytes = 64) =>
  Buffer.concat([PNG_SIGNATURE, Buffer.alloc(bodyBytes, 1)]);
export const jpegImage = (bodyBytes = 64) =>
  Buffer.concat([JPEG_START, Buffer.alloc(bodyBytes, 1)]);
export const webpImage = (bodyBytes = 64) =>
  Buffer.concat([
    Buffer.from('RIFF'),
    Buffer.from([0x40, 0, 0, 0]),
    Buffer.from('WEBP'),
    Buffer.alloc(bodyBytes, 1),
  ]);

/** A PNG of exactly `bytes` bytes. */
export const pngOfSize = (bytes: number) => pngImage(bytes - PNG_SIGNATURE.length);

const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

/** Files that must be rejected even though their name or declared type says "image". */
export const notImages: Array<
  [label: string, content: Buffer, filename: string, contentType: string]
> = [
  ['a text file named .png', Buffer.from('this is not an image'), 'poster.png', 'image/png'],
  [
    'HTML named .jpg',
    Buffer.from('<html><script>alert(1)</script></html>'),
    'poster.jpg',
    'image/jpeg',
  ],
  ['an SVG (it can carry scripts)', svg, 'poster.svg', 'image/svg+xml'],
  ['an SVG renamed to .png', svg, 'poster.png', 'image/png'],
  ['a GIF', Buffer.from('GIF89a\x01\x00\x01\x00'), 'poster.gif', 'image/gif'],
  ['a PDF', Buffer.from('%PDF-1.4 fake'), 'poster.pdf', 'application/pdf'],
  [
    'a Windows executable named .png',
    Buffer.from('MZ\x90\x00\x03\x00'),
    'poster.png',
    'image/png',
  ],
  ['a PNG with a truncated signature', PNG_SIGNATURE.subarray(0, 4), 'poster.png', 'image/png'],
  ['a JPEG with a truncated signature', Buffer.from([0xff, 0xd8]), 'poster.jpg', 'image/jpeg'],
  [
    'a WAV audio file (RIFF, but not WEBP)',
    Buffer.concat([
      Buffer.from('RIFF'),
      Buffer.from([0x24, 0, 0, 0]),
      Buffer.from('WAVE'),
      Buffer.alloc(32),
    ]),
    'poster.webp',
    'image/webp',
  ],
  [
    'a PNG signature preceded by other bytes',
    Buffer.concat([Buffer.from('xx'), PNG_SIGNATURE, Buffer.alloc(32)]),
    'poster.png',
    'image/png',
  ],
];
