import { NextFunction, Request, Response } from 'express';
import { registerSchema } from './auth.schema';
import { authService } from './auth.service';

export async function registerController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = registerSchema.parse(req.body);
    const result = await authService.register(parsed);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}
