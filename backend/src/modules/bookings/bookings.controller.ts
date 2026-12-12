import { NextFunction, Request, Response } from 'express';
import { bookTicketsSchema } from './bookings.schema';
import type { BookingService } from './bookings.service';

export function createBookingsController(service: BookingService) {
  return {
    async book(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const { tickets } = bookTicketsSchema.parse(req.body);
        const booking = await service.bookTickets({
          userId: req.user!.userId,
          eventId: String(req.params.id),
          tickets,
        });
        res.status(201).json(booking);
      } catch (error) {
        next(error);
      }
    },

    async listMine(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        res.json(await service.listMyBookings(req.user!.userId));
      } catch (error) {
        next(error);
      }
    },

    async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const booking = await service.cancelBooking({
          userId: req.user!.userId,
          bookingId: String(req.params.id),
        });
        res.json(booking);
      } catch (error) {
        next(error);
      }
    },
  };
}
