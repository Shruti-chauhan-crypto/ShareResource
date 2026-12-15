import { Schema, model } from 'mongoose';

const ref = name => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const wanted = new Schema({
  requester: ref('User'), communityId: ref('Community'),
  title: { type: String, required: true }, description: String,
  urgency: { type: String, enum: ['normal', 'urgent'], default: 'normal' },
  status: { type: String, enum: ['open', 'accepted', 'closed'], default: 'open' },
  startDate: { type: Date, required: true }, dueDate: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  offers: [{ lender: ref('User'), item: ref('Item') }],
  acceptedOffer: Schema.Types.ObjectId,
  borrowRequest: { type: Schema.Types.ObjectId, ref: 'BorrowRequest' }
}, { timestamps: true });
wanted.index({ communityId: 1, status: 1, expiresAt: 1 });
export default model('WantedRequest', wanted);
