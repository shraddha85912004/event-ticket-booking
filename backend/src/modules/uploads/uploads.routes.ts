import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import type { ImageStorage } from './storage';
import { createUploadsController } from './uploads.controller';
import { receiveImage } from './uploads.middleware';

export function createUploadsRouter(storage: ImageStorage): Router {
  const controller = createUploadsController(storage);
  const router = Router();

  // Authenticate (401) -> authorize admin (403) -> read multipart upload into memory.
  router.post('/', authenticate, requireAdmin, receiveImage, controller.upload);

  return router;
}
