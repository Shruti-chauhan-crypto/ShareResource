import { z } from 'zod';
import { validate, id, text, day } from '../middleware/validateMiddleware.js';
import { create, list, change } from '../controllers/wantedController.js';

export default function wantedRoutes(api) {
  api.post('/wanted', validate(z.strictObject({
    title: text(120), description: text(1000).optional(), urgency: z.enum(['normal','urgent']).optional(),
    startDate: day, dueDate: day, expiresAt: z.iso.datetime().transform(value => new Date(value))
  })), create);
  api.get('/wanted', list(false));
  api.get('/wanted/mine', list(true));
  api.post('/wanted/:id/offers', validate(z.strictObject({ item: id })), change('offer'));
  api.patch('/wanted/:id/offers/:offerId/accept', change('accept'));
  api.patch('/wanted/:id/close', change('close'));
}
