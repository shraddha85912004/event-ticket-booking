import { Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';

export const eventRepository = {
  create: (data: Prisma.EventCreateInput) => prisma.event.create({ data }),
};
