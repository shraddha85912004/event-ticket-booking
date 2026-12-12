import type { StorageConfig } from '../../../config/storage';
import { CloudinaryStorage } from './cloudinaryStorage';
import type { ImageStorage } from './imageStorage';
import { LocalDiskStorage } from './localDiskStorage';

export type { ImageStorage, ImageUpload, StoredImage } from './imageStorage';

/** Builds the storage chosen by STORAGE_DRIVER. */
export function createImageStorage(config: StorageConfig): ImageStorage {
  switch (config.driver) {
    case 'local':
      return new LocalDiskStorage(config.uploadDir);
    case 'cloudinary':
      return new CloudinaryStorage(config.cloudinary);
  }
}
