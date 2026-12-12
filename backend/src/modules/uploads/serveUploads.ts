import express, { RequestHandler } from 'express';
import path from 'node:path';
import { IMAGE_EXTENSIONS } from './imageType';

const SERVED_EXTENSIONS = new Set(IMAGE_EXTENSIONS.map((extension) => `.${extension}`));

/**
 * Serves the images in `directory` and nothing else: no directory listing, no dotfiles, no
 * redirects, only our three image extensions, and a nosniff header so browsers never reinterpret them.
 */
export function serveUploads(directory: string): RequestHandler[] {
  // Default-deny on the file extension: anything else answers 404 even if it ends up in the folder.
  const onlyImages: RequestHandler = (req, _res, next) => {
    if (SERVED_EXTENSIONS.has(path.extname(req.path).toLowerCase())) {
      next();
    } else {
      next('router');
    }
  };

  const files = express.static(directory, {
    dotfiles: 'ignore',
    index: false,
    redirect: false,
    maxAge: '1y',
    immutable: true,
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  });

  return [onlyImages, files];
}
