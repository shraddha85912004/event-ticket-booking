import path from 'node:path';
import { readStorageConfig } from '../../../src/config/storage';

const cloudinaryEnv = {
  STORAGE_DRIVER: 'cloudinary',
  CLOUDINARY_CLOUD_NAME: 'demo',
  CLOUDINARY_API_KEY: 'key-123',
  CLOUDINARY_API_SECRET: 'secret-456',
};

describe('readStorageConfig - local driver', () => {
  it('defaults to local disk storage in ./uploads', () => {
    expect(readStorageConfig({})).toEqual({ driver: 'local', uploadDir: path.resolve('uploads') });
  });

  it('treats a blank driver as local', () => {
    expect(readStorageConfig({ STORAGE_DRIVER: '  ' }).driver).toBe('local');
  });

  it('honours UPLOAD_DIR', () => {
    expect(readStorageConfig({ UPLOAD_DIR: 'data/images' })).toEqual({
      driver: 'local',
      uploadDir: path.resolve('data/images'),
    });
  });

  it('does not require any Cloudinary settings', () => {
    expect(() => readStorageConfig({ STORAGE_DRIVER: 'local' })).not.toThrow();
  });
});

describe('readStorageConfig - cloudinary driver', () => {
  it('reads the credentials and defaults the folder to "eventora"', () => {
    expect(readStorageConfig(cloudinaryEnv)).toEqual({
      driver: 'cloudinary',
      cloudinary: { cloudName: 'demo', apiKey: 'key-123', apiSecret: 'secret-456', folder: 'eventora' },
    });
  });

  it('honours CLOUDINARY_FOLDER', () => {
    const config = readStorageConfig({ ...cloudinaryEnv, CLOUDINARY_FOLDER: 'eventora-prod' });

    expect(config).toMatchObject({ cloudinary: { folder: 'eventora-prod' } });
  });

  it.each(['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'])(
    'fails at startup when %s is missing or blank, naming it',
    (name) => {
      expect(() => readStorageConfig({ ...cloudinaryEnv, [name]: undefined })).toThrow(name);
      expect(() => readStorageConfig({ ...cloudinaryEnv, [name]: '   ' })).toThrow(name);
    },
  );
});

describe('readStorageConfig - unknown driver', () => {
  it('rejects it with a message naming the setting', () => {
    expect(() => readStorageConfig({ STORAGE_DRIVER: 'ftp' })).toThrow(/STORAGE_DRIVER/);
  });
});
