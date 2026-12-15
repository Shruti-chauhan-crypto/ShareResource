import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { register, login } from '../controllers/authController.js';
import authenticate from '../middleware/authMiddleware.js';
import { text, validate } from '../middleware/validateMiddleware.js';

const router = Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true,
  message: { success: false, message: 'Too many attempts' }
});
const credentials = {
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(8).refine(value => Buffer.byteLength(value) <= 72, 'Maximum 72 bytes')
};
router.post('/register', limiter, validate(z.strictObject({
  ...credentials, name: text(80), inviteCode: text(64).toUpperCase(),
  department: text(80).optional(), academicYear: z.int().min(1).max(8).optional()
})), register);
router.post('/login', limiter, validate(z.strictObject(credentials)), login);
router.get('/me', authenticate, (req, res) => res.json({ success: true, user: req.user }));
export default router;
