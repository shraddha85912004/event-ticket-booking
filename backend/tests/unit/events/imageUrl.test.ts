import { ZodTypeAny } from 'zod';
import { createEventSchema, updateEventSchema } from '../../../src/modules/events/events.schema';
import { validEventInput, validEventUpdateInput } from '../../helpers/factories';

const schemas: Array<[string, ZodTypeAny, Record<string, unknown>]> = [
  ['create', createEventSchema, validEventInput()],
  ['update', updateEventSchema, validEventUpdateInput()],
];

// 'https://example.com/' is 20 characters, so padding to a length gives a URL of exactly that length
const urlOfLength = (length: number) => 'https://example.com/'.padEnd(length, 'a');

describe.each(schemas)('imageUrl in the %s schema', (_name, schema, base) => {
  const parse = (imageUrl: unknown) => schema.safeParse({ ...base, imageUrl });
  const imageUrlOf = (imageUrl: unknown) =>
    (parse(imageUrl).data as { imageUrl?: unknown } | undefined)?.imageUrl;

  describe('accepted values', () => {
    it.each([
      '/uploads/poster.png',
      '/uploads/events/poster-1.webp',
      '/uploads/photo.v2.final.png',
      '/uploads/a..b.png',
      '/events/indie-concert.jpg',
      'https://example.com/poster.png',
      'http://example.com/poster.png',
      'https://cdn.example.com:8443/img/p.jpg?w=400&h=300#top',
      'http://localhost:4000/uploads/poster.png',
      urlOfLength(2048),
    ])('accepts %s unchanged', (value) => {
      expect(parse(value).success).toBe(true);
      expect(imageUrlOf(value)).toBe(value);
    });

    it('trims surrounding whitespace', () => {
      expect(imageUrlOf('  /uploads/poster.png  ')).toBe('/uploads/poster.png');
      expect(imageUrlOf('\thttps://example.com/p.png\n')).toBe('https://example.com/p.png');
    });
  });

  describe('"no image" values', () => {
    it('leaves the field undefined when it is omitted', () => {
      const result = schema.safeParse(base);

      expect(result.success).toBe(true);
      expect((result.data as { imageUrl?: unknown }).imageUrl).toBeUndefined();
    });

    it.each([
      ['null', null],
      ['an empty string', ''],
      ['only spaces', '   '],
    ])('turns %s into null', (_label, value) => {
      expect(parse(value).success).toBe(true);
      expect(imageUrlOf(value)).toBeNull();
    });
  });

  describe('rejected values', () => {
    it.each([
      // schemes that must never be accepted
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      'data:image/png;base64,AAAA',
      'file:///etc/passwd',
      'ftp://example.com/poster.png',
      // not absolute and not under /uploads/
      '//evil.example/poster.png',
      '/etc/passwd',
      'poster.png',
      'uploads/poster.png',
      'example.com/poster.png',
      // malformed local paths
      '/uploads',
      '/uploads/',
      '/uploadsx/poster.png',
      '/uploads//poster.png',
      '/uploads/./poster.png',
      '/uploads/../secret.txt',
      '/uploads/a/../../secret.txt',
      '/uploads/%2e%2e/secret.txt',
      '/uploads/a b.png',
      '/uploads/a\\b.png',
      '/uploads/poster.png?x=1',
      '/events',
      '/events/',
      '/events/../secret.txt',
      // malformed absolute URLs
      'http://',
      'https://',
      'https://user:pass@example.com/poster.png',
      'https://example.com/my poster.png',
      'https://exa mple.com/poster.png',
      // too long
      urlOfLength(2049),
    ])('rejects %s', (value) => {
      expect(parse(value).success).toBe(false);
    });

    it.each([
      ['a number', 12_345],
      ['a boolean', true],
      ['an object', { url: '/uploads/poster.png' }],
      ['an array', ['/uploads/poster.png']],
    ])('rejects %s', (_label, value) => {
      expect(parse(value).success).toBe(false);
    });
  });
});
