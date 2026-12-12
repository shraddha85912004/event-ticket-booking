import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { MAX_IMAGE_BYTES } from '../../config/uploads';
import { BadRequestError, PayloadTooLargeError } from '../../errors/AppError';

/** The multipart field that carries the image. */
export const IMAGE_FIELD = 'image';

// Memory storage: bytes are inspected before anything is written to disk or Cloudinary.
const parseSingleImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 5, fieldSize: 1024 },
}).single(IMAGE_FIELD);

function toAppError(error: unknown): Error {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return new PayloadTooLargeError(`Images can be at most ${MAX_IMAGE_BYTES / 1024 / 1024} MB`);
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE' || error.code === 'LIMIT_FILE_COUNT') {
      return new BadRequestError(`Send exactly one file, in the "${IMAGE_FIELD}" field`);
    }
    return new BadRequestError('Invalid upload');
  }
  return new BadRequestError('Could not read the upload');
}

/** Reads one image into memory (req.file), translating multer errors to AppErrors. */
export function receiveImage(req: Request, res: Response, next: NextFunction): void {
  parseSingleImage(req, res, (error?: unknown) => next(error ? toAppError(error) : undefined));
}
