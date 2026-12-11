import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { createBookingsController } from './bookings.controller';
import { BookingServiceDeps, createBookingService } from './bookings.service';

/** Mounted at /api because booking spans /events/:id/book and /bookings/... */
export function createBookingsRouter(deps: BookingServiceDeps): Router {
  const controller = createBookingsController(createBookingService(deps));
  const router = Router();

  router.post('/events/:id/book', authenticate, controller.book);
  router.get('/bookings/me', authenticate, controller.listMine);
  router.post('/bookings/:id/cancel', authenticate, controller.cancel);

  return router;
}
