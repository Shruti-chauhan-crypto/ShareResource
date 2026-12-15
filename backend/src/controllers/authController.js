import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Community from '../models/Community.js';
import generateToken from '../utils/generateToken.js';
import { fail } from '../middleware/errorMiddleware.js';

export async function register(req, res) {
  const { inviteCode, ...fields } = req.body;
  const community = await Community.findOne({ inviteCode, isActive: true });
  if (!community) fail(400, 'Invalid invitation');
  const user = await User.create({ ...fields, communityId: community._id });
  res.status(201).json({ success: true, token: generateToken(user), user });
}

export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !await bcrypt.compare(req.body.password, user.password)) fail(401, 'Invalid credentials');
  if (!await Community.exists({ _id: user.communityId, isActive: true })) fail(403, 'Inactive community');
  res.json({ success: true, token: generateToken(user), user });
}
