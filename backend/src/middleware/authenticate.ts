import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { verifyToken } from '../utils/token';

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

/** Verifies the Bearer JWT and attaches `{ userId, role }` to `req.user`. */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const match = BEARER_PATTERN.exec(req.headers.authorization ?? '');
  if (!match) {
    return next(new UnauthorizedError('Missing or malformed Authorization header'));
  }

  try {
    req.user = verifyToken(match[1]);
  } catch {
    return next(new UnauthorizedError('Invalid or expired token'));
  }

  next();
}
