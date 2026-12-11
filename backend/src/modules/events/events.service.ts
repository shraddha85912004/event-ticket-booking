import { Prisma } from '@prisma/client';
import { ConflictError } from '../../errors/AppError';
import type { Clock } from '../../utils/clock';
import { eventRepository } from './events.repository';
import { CreateEventInput } from './events.schema';

export interface EventServiceDeps {
  clock: Clock;
}

export function createEventService(_deps: EventServiceDeps) {
  return {
    async createEvent(input: CreateEventInput) {
      try {
        // Rely on the DB unique constraint instead of check-then-insert to avoid race conditions.
        return await eventRepository.create(input);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new ConflictError(`An event with code "${input.code}" already exists`);
        }
        throw error;
      }
    },
  };
}

export type EventService = ReturnType<typeof createEventService>;
