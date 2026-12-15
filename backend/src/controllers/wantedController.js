import Wanted from '../models/WantedRequest.js';
import Borrow from '../models/BorrowRequest.js';
import { availableItem, approve, checkDates, transact } from '../services/borrowService.js';
import { fail } from '../middleware/errorMiddleware.js';

export async function create(req, res) {
  const { startDate, dueDate, expiresAt } = req.body;
  checkDates(startDate, dueDate, 365);
  if (expiresAt <= Date.now() || expiresAt > dueDate) fail(400, 'Invalid expiry');
  const wanted = await Wanted.create({ ...req.scope, ...req.body, requester: req.user._id });
  res.status(201).json({ success: true, wanted });
}

export const list = mine => async (req, res) => {
  const where = { ...req.scope, expiresAt: { $gt: new Date() } };
  if (mine) where.requester = req.user._id;
  else where.status = 'open';
  const requests = await Wanted.find(where).sort({ urgency: -1, createdAt: -1 }).populate('offers.item', 'title status');
  res.json({ success: true, requests });
};

export const change = action => async (req, res) => {
  const wanted = await transact(async session => {
    const post = await Wanted.findOne({ ...req.scope, _id: req.params.id }).session(session);
    if (!post) fail(404, 'Post not found');
    if (post.status !== 'open' || post.expiresAt <= Date.now()) fail(409, 'Post closed or expired');
    const mine = post.requester.equals(req.user._id);
    if (action === 'offer') {
      if (mine) fail(403, 'Cannot offer on your own post');
      const item = await availableItem(req.scope, req.body.item, post.requester, session);
      if (!item.owner.equals(req.user._id)) fail(403, 'Only offer your own items');
      if (post.offers.some(offer => offer.item.equals(item._id))) fail(409, 'Duplicate offer');
      if (post.dueDate - post.startDate > item.maxBorrowDays * 86400000) fail(400, 'Duration exceeds item limit');
      post.offers.push({ item: item._id, lender: req.user._id });
    } else {
      if (!mine) fail(403, 'Requester only');
      if (action === 'close') post.status = 'closed';
      else {
        const offer = post.offers.id(req.params.offerId);
        if (!offer) fail(404, 'Offer not found');
        const request = new Borrow({
          ...req.scope, item: offer.item, lender: offer.lender, borrower: post.requester,
          startDate: post.startDate, dueDate: post.dueDate, status: 'approved'
        });
        await approve(request, session);
        post.status = 'accepted';
        post.acceptedOffer = offer._id;
        post.borrowRequest = request._id;
      }
    }
    return post.save({ session });
  });
  res.json({ success: true, wanted });
};
