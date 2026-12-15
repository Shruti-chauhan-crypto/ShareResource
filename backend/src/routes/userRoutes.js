import { z } from 'zod';
import { validate, patch, text, url } from '../middleware/validateMiddleware.js';
import { me, update, profile } from '../controllers/userController.js';

export default function userRoutes(api) {
  api.get('/users/me', me);
  api.patch('/users/me', validate(patch({
    name: text(80), department: text(80), academicYear: z.int().min(1).max(8),
    profileImage: url, bio: z.string().trim().max(500)
  })), update);
  api.get('/users/:id', profile);
}
