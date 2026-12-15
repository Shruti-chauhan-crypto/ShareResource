import { Schema, model } from 'mongoose';

const ref = name => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const review = new Schema({
  communityId: ref('Community'), borrowRequest: ref('BorrowRequest'),
  reviewer: ref('User'), reviewee: ref('User'),
  rating: { type: Number, required: true, min: 1, max: 5 }, comment: String
}, { timestamps: true });
review.index({ borrowRequest: 1, reviewer: 1 }, { unique: true });
review.index({ communityId: 1, reviewee: 1 });
export default model('Review', review);
