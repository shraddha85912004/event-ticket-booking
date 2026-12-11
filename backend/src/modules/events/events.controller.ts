import { NextFunction, Request, Response } from 'express';
import { createEventSchema } from './events.schema';
import type { EventService } from './events.service';

export function createEventsController(service: EventService) {
  return {
    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const input = createEventSchema.parse(req.body);
        const event = await service.createEvent(input);
        res.status(201).json(event);
      } catch (error) {
        next(error);
      }
    },
  };
}
