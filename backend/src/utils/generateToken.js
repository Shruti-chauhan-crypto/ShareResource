import jwt from 'jsonwebtoken';

export default function generateToken(user) {
  return jwt.sign({}, process.env.JWT_SECRET, { subject: user.id, expiresIn: '7d', algorithm: 'HS256' });
}
