import type { ImageExtension } from '../imageType';

export interface ImageUpload {
  buffer: Buffer;
  extension: ImageExtension;
  contentType: string;
}

export interface StoredImage {
  /** Where the image can be loaded from: "/uploads/<file>" locally, an https URL on Cloudinary. */
  url: string;
}

/** Where uploaded images are kept. Implementations choose the file name, never the caller. */
export interface ImageStorage {
  save(image: ImageUpload): Promise<StoredImage>;
}
