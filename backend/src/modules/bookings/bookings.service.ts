import { BookingStatus, Prisma } from '@prisma/client';
import { runInTransaction } from '../../db/transaction';
import { AppError, BadRequestError, ConflictError, NotFoundError } from '../../errors/AppError';
import type { Clock } from '../../utils/clock';
import { eventRepository } from '../events/events.repository';
import { bookingRepository } from './bookings.repository';

const INT32_MAX = 2_147_483_647;

export interface BookingServiceDeps {
  clock: Clock;
}

export interface BookTicketsInput {
  userId: string;
  eventId: string;
  tickets: number;
}

async function explainFailedReservation(
  eventId: string,
  now: Date,
  tx: Prisma.TransactionClient,
): Promise<AppError> {
  const event = await eventRepository.findById(eventId, tx);
  if (!event) return new NotFoundError('Event not found');
  if (event.startsAt.getTime() <= now.getTime()) return new ConflictError('This event has already started');
  if (event.seatsAvailable === 0) return new ConflictError('This event is sold out');
  return new ConflictError(`Only ${event.seatsAvailable} ticket(s) left for this event`);
}

export function createBookingService({ clock }: BookingServiceDeps) {
  return {
    async bookTickets({ userId, eventId, tickets }: BookTicketsInput) {
      const now = clock.now();

      return runInTransaction(async (tx) => {
        // 1. Write-first conditional update acquires SQLite's writer lock before reading.
        const reserved = await eventRepository.reserveSeats(eventId, tickets, now, tx);
        if (!reserved) throw await explainFailedReservation(eventId, now, tx);

        // 2. Read current event price inside the same transaction.
        const event = await eventRepository.findByIdOrThrow(eventId, tx);
        const totalPrice = event.price * tickets;

        // 3. Throwing rolls back the seat reservation cleanly.
        if (totalPrice > INT32_MAX) {
          throw new BadRequestError('The total price is too large for this many tickets');
        }

        return bookingRepository.create(
          { userId, eventId, tickets, totalPrice, bookedAt: now, status: BookingStatus.CONFIRMED },
          tx,
        );
      });
    },

    async listMyBookings(userId: string) {
      const now = clock.now();
      const bookings = await bookingRepository.findByUser(userId);

      // Server computes cancellable so the UI does not depend on client clock or duplicate rules.
      return bookings.map((booking) => ({
        ...booking,
        cancellable:
          booking.status === BookingStatus.CONFIRMED &&
          booking.event.startsAt.getTime() > now.getTime(),
      }));
    },
  };
}

export type BookingService = ReturnType<typeof createBookingService>;
