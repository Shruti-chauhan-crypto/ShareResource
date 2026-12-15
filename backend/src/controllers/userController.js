import User from '../models/User.js';
import { fail } from '../middleware/errorMiddleware.js';

export function me(req, res) {
  res.json({ success: true, user: req.user });
}

export async function update(req, res) {
  Object.assign(req.user, req.body);
  await req.user.save();
  me(req, res);
}

export async function profile(req, res) {
  const user = await User.findOne({ ...req.scope, _id: req.params.id })
    .select('name profileImage department academicYear bio isVerified');
  if (!user) fail(404, 'User not found');
  res.json({ success: true, user });
}
