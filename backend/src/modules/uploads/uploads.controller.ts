import { NextFunction, Request, Response } from 'express';
import { BadRequestError, UnsupportedMediaTypeError } from '../../errors/AppError';
import { detectImageType } from './imageType';
import type { ImageStorage } from './storage';
import { IMAGE_FIELD } from './uploads.middleware';

export function createUploadsController(storage: ImageStorage) {
  return {
    async upload(req: Request, res: Response, next: NextFunction) {
      try {
        const file = req.file;
        if (!file) {
          throw new BadRequestError(`No image uploaded. Send one file in the "${IMAGE_FIELD}" field`);
        }
        if (file.size === 0) {
          throw new BadRequestError('The uploaded file is empty');
        }

        // Detect image type strictly from file bytes; ignore filename and client MIME header.
        const type = detectImageType(file.buffer);
        if (!type) {
          throw new UnsupportedMediaTypeError('Only PNG, JPEG and WebP images are accepted');
        }

        const { url } = await storage.save({
          buffer: file.buffer,
          extension: type.extension,
          contentType: type.contentType,
        });
        res.status(201).json({ url });
      } catch (error) {
        next(error);
      }
    },
  };
}
