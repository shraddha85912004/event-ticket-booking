import { BookingStatus } from '@prisma/client';
import { prisma } from '../../src/db/prisma';

interface SeedBookingOptions {
  userId: string;
  eventId: string;
  tickets?: number;
  totalPrice?: number;
  status?: BookingStatus;
}

/** Inserts a booking directly into the DB so delete tests don't depend on booking endpoints. */
export function seedBooking({
  userId,
  eventId,
  tickets = 2,
  totalPrice = 100_000,
  status = BookingStatus.CONFIRMED,
}: SeedBookingOptions) {
  return prisma.booking.create({
    data: {
      userId,
      eventId,
      tickets,
      totalPrice,
      status,
      bookedAt: new Date('2027-01-10T00:00:00.000Z'),
    },
  });
}
