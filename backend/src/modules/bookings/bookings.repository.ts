import { Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';

export const bookingRepository = {
  create: (data: Prisma.BookingUncheckedCreateInput, db: Prisma.TransactionClient = prisma) =>
    db.booking.create({ data }),
};
