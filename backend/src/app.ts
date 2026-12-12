import cors from 'cors';
import express, { Express } from 'express';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { createBookingsRouter } from './modules/bookings/bookings.routes';
import { createEventsRouter } from './modules/events/events.routes';
import { createImageStorage, ImageStorage } from './modules/uploads/storage';
import { createUploadsRouter } from './modules/uploads/uploads.routes';
import { Clock, systemClock } from './utils/clock';

export interface AppDependencies {
  clock: Clock;
  /** Where uploaded images go. Defaults to the driver chosen by STORAGE_DRIVER. */
  imageStorage: ImageStorage;
}

/** Builds the Express application instance without binding a network port. */
export function createApp({
  clock = systemClock,
  imageStorage = createImageStorage(env.storage),
}: Partial<AppDependencies> = {}): Express {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    }),
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/events', createEventsRouter({ clock }));
  app.use('/api', createBookingsRouter({ clock }));
  app.use('/api/uploads', createUploadsRouter(imageStorage));

  app.use(errorHandler);

  return app;
}
