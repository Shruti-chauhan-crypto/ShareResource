import { Schema, model } from 'mongoose';
import { lateFee, policy } from '../services/deadlineService.js';

export const active = ['approved', 'borrowed', 'return_requested'];
export const history = ['returned', 'cancelled', 'rejected'];
const reference = ref => ({ type: Schema.Types.ObjectId, ref, required: true });
const borrow = new Schema({
  item: reference('Item'), borrower: reference('User'), lender: reference('User'),
  communityId: reference('Community'),
  startDate: { type: Date, required: true }, dueDate: { type: Date, required: true },
  message: { type: String, maxlength: 500 },
  status: { type: String, enum: ['pending', ...active, ...history], default: 'pending' },
  approvedAt: Date, borrowedAt: Date, returnRequestedAt: Date, returnedAt: Date,
  dailyRate: { type: Number, min: 0, immutable: true, default: policy.dailyRate },
  finalLateFee: { type: Number, min: 0 },
  otpHash: { type: String, select: false }, otpExpiresAt: { type: Date, select: false },
  otpAttempts: { type: Number, select: false }
}, { timestamps: true, toJSON: { virtuals: true, transform(doc, result) {
  delete result.otpHash;
  delete result.otpExpiresAt;
  delete result.otpAttempts;
  return result;
} } });

borrow.virtual('lateFee').get(function () {
  return lateFee(this);
});

borrow.virtual('overdue').get(function () {
  return ['borrowed', 'return_requested'].includes(this.status) && this.dueDate < Date.now();
});
borrow.index({ item: 1, borrower: 1 }, { unique: true, partialFilterExpression: { status: 'pending' } });
borrow.index({ communityId: 1, borrower: 1, status: 1 });
borrow.index({ communityId: 1, lender: 1, status: 1 });
export default model('BorrowRequest', borrow);
