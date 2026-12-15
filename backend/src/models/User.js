import { Schema, model } from 'mongoose';
import bcrypt from 'bcryptjs';

const user = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
  password: { type: String, required: true, minlength: 8, select: false },
  communityId: { type: Schema.Types.ObjectId, ref: 'Community', required: true, index: true },
  department: String,
  academicYear: { type: Number, min: 1, max: 8 },
  profileImage: String,
  bio: { type: String, maxlength: 500 },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  isVerified: { type: Boolean, default: false }
}, { timestamps: true });

user.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12);
});

user.set('toJSON', { transform(doc, result) { delete result.password; return result; } });
export default model('User', user);
