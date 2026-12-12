/// <reference types="multer" />
import type { TokenPayload } from '../utils/token';

// Makes `req.user` a typed, optional property on every Express Request after authentication.
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export {};
