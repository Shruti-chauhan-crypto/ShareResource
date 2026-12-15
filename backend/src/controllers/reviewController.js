import Review from '../models/Review.js';
import Borrow from '../models/BorrowRequest.js';
import User from '../models/User.js';
import { fail } from '../middleware/errorMiddleware.js';
import { participants } from './borrowController.js';

export async function create(req, res) {
  const reviewer = req.user._id;
  const request = await Borrow.findOne({ ...req.scope, ...participants(reviewer), _id: req.body.borrowRequest });
  if (!request) fail(404, 'Transaction not found');
  if (request.status !== 'returned') fail(409, 'Return the item first');
  const reviewee = request.borrower.equals(reviewer) ? request.lender : request.borrower;
  if (reviewee.equals(reviewer)) fail(400, 'Self review not allowed');
  const review = await Review.create({ ...req.scope, ...req.body, reviewer, reviewee });
  res.status(201).json({ success: true, review });
}

export async function list(req, res) {
  const user = await User.findOne({ ...req.scope, _id: req.params.id });
  if (!user) fail(404, 'User not found');
  const where = { ...req.scope, reviewee: user._id };
  const reviews = await Review.find(where).sort('-createdAt').populate('reviewer', 'name');
  const averageRating = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : null;
  res.json({ success: true, reviews, averageRating, count: reviews.length });
}
