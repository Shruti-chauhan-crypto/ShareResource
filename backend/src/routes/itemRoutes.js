import { z } from 'zod';
import { categories, conditions } from '../models/Item.js';
import { patch, text, url, validate } from '../middleware/validateMiddleware.js';
import { create, list, detail, change } from '../controllers/itemController.js';

const fields = {
  title: text(120), description: text(2000), category: z.enum(categories),
  condition: z.enum(conditions), pickupLocation: text(100),
  maxBorrowDays: z.int().min(1).max(365).optional(), imageUrl: url.optional()
};

export default function itemRoutes(api) {
  api.post('/items', validate(z.strictObject(fields)), create);
  api.get('/items', list(false));
  api.get('/items/mine', list(true));
  api.get('/items/:id', detail);
  api.patch('/items/:id', validate(patch(fields)), change);
  api.patch('/items/:id/availability', validate(z.strictObject({ status: z.enum(['available', 'paused']) })), change);
  api.delete('/items/:id', change);
}
