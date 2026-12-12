import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { UPLOADS_URL_PREFIX } from '../../../config/uploads';
import { IMAGE_EXTENSIONS } from '../imageType';
import type { ImageStorage, ImageUpload, StoredImage } from './imageStorage';

/** Keeps images in a folder on disk (development and tests). */
export class LocalDiskStorage implements ImageStorage {
  constructor(private readonly directory: string) {}

  async save({ buffer, extension }: ImageUpload): Promise<StoredImage> {
    // The type system already limits this, but a bad value must never reach the file system.
    if (!IMAGE_EXTENSIONS.includes(extension)) {
      throw new Error(`Unsupported image extension: ${extension}`);
    }

    // The name is generated here, so nothing from the client can steer where the file goes.
    const fileName = `${randomUUID()}.${extension}`;
    await fs.mkdir(this.directory, { recursive: true });
    // 'wx' refuses to overwrite in the unlikely case of a name clash.
    await fs.writeFile(path.join(this.directory, fileName), buffer, { flag: 'wx' });

    return { url: `${UPLOADS_URL_PREFIX}${fileName}` };
  }
}
