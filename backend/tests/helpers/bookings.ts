import { BookingStatus } from '@prisma/client';
import { prisma } from '../../src/db/prisma';

interface SeedBookingOptions {
  userId: string;
  eventId: string;
  tickets?: number;
  totalPrice?: number;
  status?: BookingStatus;
  bookedAt?: Date;
}

/** Inserts a booking directly into the DB so tests don't depend on booking creation. */
export function seedBooking({
  userId,
  eventId,
  tickets = 2,
  totalPrice = 100_000,
  status = BookingStatus.CONFIRMED,
  bookedAt = new Date('2027-01-10T00:00:00.000Z'),
}: SeedBookingOptions) {
  return prisma.booking.create({
    data: { userId, eventId, tickets, totalPrice, status, bookedAt },
  });
}
