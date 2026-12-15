import { randomInt, createHmac } from 'node:crypto';

export const generateOTP = () => randomInt(100000, 1000000).toString();
export const hashOTP = (id, otp) => createHmac('sha256', process.env.JWT_SECRET)
  .update('pickup:' + id + ':' + otp).digest('hex');
