import { imageUrlPayload, resolveImageUrl, validateImageUrl } from '../../events/imageUrl';

const API = 'http://localhost:4000/api';
const MESSAGE = 'Enter a link starting with http:// or https://';

const unsafe = [
  'javascript:alert(1)',
  'JAVASCRIPT:alert(1)',
  'data:image/png;base64,AAAA',
  'ftp://example.com/poster.png',
  '//evil.example/poster.png',
  '/etc/passwd',
  '/uploads/../secret.png',
  '/events/../secret.png',
  'poster.png',
  'example.com/poster.png',
  'https://example.com/my poster.png',
  'https://user:pass@example.com/poster.png',
  'http://',
];

describe('resolveImageUrl', () => {
  it.each([[null], [undefined], [''], ['   ']])('returns null for %p', (value) => {
    expect(resolveImageUrl(value, API)).toBeNull();
  });

  it('keeps absolute http(s) URLs unchanged', () => {
    expect(resolveImageUrl('https://cdn.example.com/p.png', API)).toBe(
      'https://cdn.example.com/p.png',
    );
    expect(resolveImageUrl('http://example.com/p.png', API)).toBe('http://example.com/p.png');
  });

  it('resolves an uploaded path against the API server', () => {
    expect(resolveImageUrl('/uploads/a.png', API)).toBe('http://localhost:4000/uploads/a.png');
  });

  it('trims whitespace first', () => {
    expect(resolveImageUrl('  /uploads/a.png ', API)).toBe('http://localhost:4000/uploads/a.png');
  });

  it.each([
    ['https://api.example.com/api/', 'https://api.example.com/uploads/a.png'],
    ['https://api.example.com:8443/v1/api', 'https://api.example.com:8443/uploads/a.png'],
    ['http://localhost:4000', 'http://localhost:4000/uploads/a.png'],
  ])('uses only the origin of the API URL %s', (apiUrl, expected) => {
    expect(resolveImageUrl('/uploads/a.png', apiUrl)).toBe(expected);
  });

  it('leaves an uploaded path relative when the API URL is relative (same-origin deployment)', () => {
    expect(resolveImageUrl('/uploads/a.png', '/api')).toBe('/uploads/a.png');
  });

  it('keeps bundled /events/ paths relative to the frontend regardless of the API URL', () => {
    expect(resolveImageUrl('/events/indie-concert.jpg', API)).toBe('/events/indie-concert.jpg');
  });

  it.each(unsafe)('returns null for the unsafe value %s', (value) => {
    expect(resolveImageUrl(value, API)).toBeNull();
  });
});

describe('validateImageUrl', () => {
  it.each([
    '',
    '   ',
    '/uploads/poster.png',
    '/uploads/events/poster-1.webp',
    '/events/indie-concert.jpg',
    'https://example.com/poster.png',
    'http://localhost:4000/uploads/poster.png',
    '  https://example.com/poster.png  ',
  ])('accepts %p', (value) => {
    expect(validateImageUrl(value)).toBeNull();
  });

  it.each(unsafe)('rejects %s', (value) => {
    expect(validateImageUrl(value)).toBe(MESSAGE);
  });

  it('rejects a link longer than 2048 characters', () => {
    expect(validateImageUrl('https://example.com/'.padEnd(2049, 'a'))).toBe(MESSAGE);
  });
});

describe('imageUrlPayload', () => {
  it('sends the trimmed URL when there is one', () => {
    expect(imageUrlPayload(' /uploads/a.png ', null)).toBe('/uploads/a.png');
  });

  it('sends the URL even when it did not change', () => {
    expect(imageUrlPayload('/uploads/a.png', '/uploads/a.png')).toBe('/uploads/a.png');
  });

  it.each(['', '   '])(
    'asks the server to remove the image when the field is %p and there was one',
    (current) => {
      expect(imageUrlPayload(current, '/uploads/a.png')).toBeNull();
    },
  );

  it('sends nothing when there was no image and there still is none', () => {
    expect(imageUrlPayload('', null)).toBeUndefined();
    expect(imageUrlPayload('', undefined)).toBeUndefined();
  });
});
