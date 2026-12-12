import { v2 as cloudinary } from 'cloudinary';
import { createImageStorage } from '../../../src/modules/uploads/storage';
import { CloudinaryStorage } from '../../../src/modules/uploads/storage/cloudinaryStorage';
import { LocalDiskStorage } from '../../../src/modules/uploads/storage/localDiskStorage';
import { pngImage } from '../../helpers/images';

// The real SDK is never called: these tests check how our adapter uses it
jest.mock('cloudinary', () => ({
  v2: { config: jest.fn(), uploader: { upload_stream: jest.fn() } },
}));

const uploadStream = cloudinary.uploader.upload_stream as unknown as jest.Mock;
const configure = cloudinary.config as unknown as jest.Mock;

const options = {
  cloudName: 'demo',
  apiKey: 'key-123',
  apiSecret: 'secret-456',
  folder: 'eventora',
};
const image = { buffer: pngImage(), extension: 'png' as const, contentType: 'image/png' };

/** Makes upload_stream behave like the SDK: it returns a stream whose end() triggers the callback. */
function respondWith(error: unknown, result: unknown) {
  const end = jest.fn();
  uploadStream.mockImplementation((_options: unknown, callback: (e: unknown, r: unknown) => void) => ({
    end: (data: Buffer) => {
      end(data);
      callback(error, result);
    },
  }));
  return end;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('CloudinaryStorage', () => {
  it('configures the SDK with the credentials and HTTPS', () => {
    new CloudinaryStorage(options);

    expect(configure).toHaveBeenCalledWith({
      cloud_name: 'demo',
      api_key: 'key-123',
      api_secret: 'secret-456',
      secure: true,
    });
  });

  it('uploads the bytes as an image into the configured folder and returns the secure URL', async () => {
    const secureUrl = 'https://res.cloudinary.com/demo/image/upload/v1/eventora/abc123.png';
    const end = respondWith(undefined, { secure_url: secureUrl });

    const result = await new CloudinaryStorage(options).save(image);

    expect(result).toEqual({ url: secureUrl });
    expect(end).toHaveBeenCalledWith(image.buffer);
    expect(uploadStream).toHaveBeenCalledWith(
      expect.objectContaining({ folder: 'eventora', resource_type: 'image' }),
      expect.any(Function),
    );
  });

  it('fails with a generic message and does not leak what Cloudinary said', async () => {
    respondWith({ message: 'Invalid api_key 123456', http_code: 401 }, undefined);

    const failure = await new CloudinaryStorage(options).save(image).catch((error) => error);

    expect(failure).toBeInstanceOf(Error);
    expect(failure.message).toBe('Could not store the image');
    expect(failure.message).not.toContain('api_key');
  });

  it('fails when Cloudinary answers without a URL', async () => {
    respondWith(undefined, {});

    await expect(new CloudinaryStorage(options).save(image)).rejects.toThrow(
      'Could not store the image',
    );
  });
});

describe('createImageStorage', () => {
  it('creates local disk storage for the local driver', () => {
    expect(createImageStorage({ driver: 'local', uploadDir: '/tmp/uploads' })).toBeInstanceOf(
      LocalDiskStorage,
    );
  });

  it('creates Cloudinary storage for the cloudinary driver', () => {
    expect(createImageStorage({ driver: 'cloudinary', cloudinary: options })).toBeInstanceOf(
      CloudinaryStorage,
    );
  });
});
