import { Schema, model } from 'mongoose';

const community = new Schema({
  name: { type: String, required: true, trim: true },
  type: { type: String, required: true },
  location: { type: String, required: true },
  inviteCode: { type: String, required: true, uppercase: true, unique: true, select: false },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export default model('Community', community);
