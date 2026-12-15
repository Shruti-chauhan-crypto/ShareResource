import { z } from 'zod';
import { validate, id, text } from '../middleware/validateMiddleware.js';
import { create, list } from '../controllers/reviewController.js';

export default function reviewRoutes(api) {
  api.post('/reviews', validate(z.strictObject({
    borrowRequest: id, rating: z.int().min(1).max(5), comment: text(500).optional()
  })), create);
  api.get('/reviews/user/:id', list);
}
