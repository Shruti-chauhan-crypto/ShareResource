import { Schema, model } from 'mongoose';

export const categories = ['Books', 'Calculators', 'Sports', 'Electronics', 'Tools', 'Project Components', 'Others'];
export const conditions = ['New', 'Like New', 'Good', 'Fair', 'Poor'];
export const statuses = ['available', 'reserved', 'borrowed', 'paused'];
const item = new Schema({
  title: { type: String, required: true, maxlength: 120 },
  description: { type: String, required: true, maxlength: 2000 },
  category: { type: String, enum: categories, required: true },
  condition: { type: String, enum: conditions, required: true },
  imageUrl: String,
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  communityId: { type: Schema.Types.ObjectId, ref: 'Community', required: true },
  pickupLocation: { type: String, required: true },
  maxBorrowDays: { type: Number, min: 1, max: 365, default: 7 },
  status: { type: String, enum: statuses, default: 'available' },
  activeRequest: { type: Schema.Types.ObjectId, ref: 'BorrowRequest', default: null, select: false },
  deleted: { type: Boolean, default: false, select: false }
}, { timestamps: true });
item.index({ communityId: 1, status: 1, createdAt: -1 });
item.index({ communityId: 1, owner: 1 });
export default model('Item', item);
