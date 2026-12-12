import { v2 as cloudinary } from 'cloudinary';
import type { CloudinaryConfig } from '../../../config/storage';
import type { ImageStorage, ImageUpload, StoredImage } from './imageStorage';

/** Keeps images in Cloudinary (production, where the server's disk is usually ephemeral). */
export class CloudinaryStorage implements ImageStorage {
  constructor(private readonly options: CloudinaryConfig) {
    cloudinary.config({
      cloud_name: options.cloudName,
      api_key: options.apiKey,
      api_secret: options.apiSecret,
      secure: true,
    });
  }

  save({ buffer }: ImageUpload): Promise<StoredImage> {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: this.options.folder, resource_type: 'image' },
        (error, result) => {
          if (error || !result?.secure_url) {
            // Generic message; vendor details remain in cause for logging.
            reject(new Error('Could not store the image', { cause: error }));
            return;
          }
          resolve({ url: result.secure_url });
        },
      );
      stream.end(buffer);
    });
  }
}
