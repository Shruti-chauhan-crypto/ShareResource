import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Community from '../models/Community.js';
import { fail } from './errorMiddleware.js';

export default async function authenticate(req, res, next) {
  const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    fail(401, 'Valid bearer token required');
  }
  req.user = await User.findById(payload.sub);
  if (!req.user) fail(401, 'Unknown user');
  req.scope = { communityId: req.user.communityId };
  if (!await Community.exists({ _id: req.user.communityId, isActive: true })) fail(403, 'Inactive community');
  next();
}
