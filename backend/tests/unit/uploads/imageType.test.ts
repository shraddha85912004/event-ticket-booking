import { detectImageType } from '../../../src/modules/uploads/imageType';
import { jpegImage, notImages, pngImage, webpImage } from '../../helpers/images';

describe('detectImageType - accepted types', () => {
  it.each([
    ['a PNG', pngImage(), { extension: 'png', contentType: 'image/png' }],
    ['a JPEG', jpegImage(), { extension: 'jpg', contentType: 'image/jpeg' }],
    ['a WebP', webpImage(), { extension: 'webp', contentType: 'image/webp' }],
  ])('recognises %s', (_label, content, expected) => {
    expect(detectImageType(content)).toEqual(expected);
  });

  it.each([0xe0, 0xe1, 0xdb, 0xee])('recognises a JPEG whose fourth byte is 0x%s', (marker) => {
    const content = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, marker]), Buffer.alloc(32, 1)]);

    expect(detectImageType(content)).toEqual({ extension: 'jpg', contentType: 'image/jpeg' });
  });
});

describe('detectImageType - everything else', () => {
  it.each(notImages)('returns null for %s', (_label, content) => {
    expect(detectImageType(content)).toBeNull();
  });

  it('returns null for empty and one-byte input', () => {
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
    expect(detectImageType(Buffer.from([0xff]))).toBeNull();
  });
});
