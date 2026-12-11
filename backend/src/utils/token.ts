import { Role, User } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';

export interface TokenPayload {
  userId: User['id'];
  role: User['role'];
}

const tokenPayloadSchema = z.object({
  userId: z.string().min(1),
  role: z.nativeEnum(Role),
});

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresInSeconds });
}

export function verifyToken(token: string): TokenPayload {
  // Pin HS256 so unsigned or algorithm-switched tokens are always rejected.
  const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  return tokenPayloadSchema.parse(decoded);
}
