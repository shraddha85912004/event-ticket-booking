import { NextFunction, Request, Response } from 'express';
import { loginSchema, registerSchema } from './auth.schema';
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

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = loginSchema.parse(req.body);
    const result = await authService.login(parsed);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
