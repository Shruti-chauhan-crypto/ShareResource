import { z } from 'zod';
import { day, id, text, validate } from '../middleware/validateMiddleware.js';
import { create, list, detail, change, reminders } from '../controllers/borrowController.js';

export default function borrowRoutes(api) {
  api.post('/borrow', validate(z.strictObject({
    item: id, startDate: day, dueDate: day, message: text(500).optional()
  })), create);
  for (const mode of ['incoming', 'outgoing', 'active', 'history']) api.get('/borrow/' + mode, list(mode));
  api.get('/borrow/reminders', reminders);
  api.get('/borrow/:id', detail);
  api.post('/borrow/:id/pickup-otp', change('pickup-otp'));
  api.patch('/borrow/:id/confirm-pickup', validate(z.strictObject({ otp: z.string().regex(/^\d{6}$/) })), change('confirm-pickup'));
  for (const action of ['approve', 'reject', 'cancel', 'request-return', 'confirm-return']) {
    api.patch('/borrow/:id/' + action, change(action));
  }
}
