import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import { createEventsController } from './events.controller';
import { createEventService, EventServiceDeps } from './events.service';

export function createEventsRouter(deps: EventServiceDeps): Router {
  const controller = createEventsController(createEventService(deps));
  const router = Router();

  router.get('/', authenticate, controller.list);
  router.get('/search', authenticate, controller.search); // Must stay before /:id routes.
  // Order matters: authenticate (401) -> requireAdmin (403) -> validation (400).
  router.post('/', authenticate, requireAdmin, controller.create);
  router.put('/:id', authenticate, requireAdmin, controller.update);
  router.delete('/:id', authenticate, requireAdmin, controller.remove);
  router.post('/:id/add-seats', authenticate, requireAdmin, controller.addSeats);

  return router;
}
