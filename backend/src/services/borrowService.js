import mongoose from 'mongoose';
import Item from '../models/Item.js';
import Borrow from '../models/BorrowRequest.js';
import { fail } from '../middleware/errorMiddleware.js';
import { today } from '../middleware/validateMiddleware.js';
import { generateOTP, hashOTP } from '../utils/generateOTP.js';
import { lateFee } from './deadlineService.js';

export const transact = work => mongoose.connection.transaction(work);

export function checkDates(start, due, maxDays) {
  if (start < today() || due <= start || due - start > maxDays * 86400000) {
    fail(400, 'Check start date, due date and maximum borrowing duration');
  }
}

export async function availableItem(scope, id, borrower, session) {
  // Write to the same document as approval, so concurrent requests retry on conflict.
  const item = await Item.findOneAndUpdate({ ...scope, _id: id, deleted: false, status: 'available' },
    { $inc: { __v: 1 } }, { session });
  if (!item) fail(409, 'Item unavailable');
  if (item.owner.equals(borrower)) fail(400, 'Cannot borrow your own item');
  return item;
}

async function setItem(request, from, to, session) {
  const reserving = from === 'available';
  const result = await Item.updateOne({
    _id: request.item, communityId: request.communityId, owner: request.lender,
    deleted: false, status: from, activeRequest: reserving ? null : request._id
  }, { status: to, activeRequest: to === 'available' ? null : request._id }, { session });
  if (!result.modifiedCount) fail(409, 'Item state changed');
}

export async function approve(request, session) {
  const item = await Item.findById(request.item).session(session);
  if (!item || request.dueDate <= Date.now() || request.dueDate - request.startDate > item.maxBorrowDays * 86400000) {
    fail(409, 'Request expired or duration invalid');
  }
  await setItem(request, 'available', 'reserved', session);
  request.status = 'approved';
  request.approvedAt = new Date();
  await Borrow.updateMany({ item: request.item, _id: { $ne: request._id }, status: 'pending' },
    { status: 'rejected' }, { session });
  return request.save({ session });
}

const rules = {
  approve: ['lender', 'pending'], reject: ['lender', 'pending'],
  cancel: ['borrower', 'pending', 'approved'], 'pickup-otp': ['borrower', 'approved'],
  'confirm-pickup': ['lender', 'approved'], 'request-return': ['borrower', 'borrowed'],
  'confirm-return': ['lender', 'return_requested']
};

export function transition(req, action) {
  return transact(async session => {
    const request = await Borrow.findOne({ ...req.scope, _id: req.params.id })
      .select('+otpHash +otpAttempts +otpExpiresAt').session(session);
    if (!request) fail(404, 'Request not found');
    const [role, ...states] = rules[action];
    if (!request[role].equals(req.user._id)) fail(403, 'Only the ' + role + ' can do this');
    if (!states.includes(request.status)) fail(409, 'Invalid request state');
    const now = new Date();
    if (action === 'approve') return { request: await approve(request, session) };
    if (action === 'reject') request.status = 'rejected';
    if (action === 'cancel') {
      if (request.status === 'approved') await setItem(request, 'reserved', 'available', session);
      request.status = 'cancelled';
      request.otpHash = undefined;
    }
    if (action === 'pickup-otp' || action === 'confirm-pickup') {
      if (now < request.startDate || now >= request.dueDate) fail(409, 'Outside pickup window');
      if (action === 'pickup-otp') {
        if (request.otpExpiresAt > now) fail(429, 'Wait for existing code to expire');
        const otp = generateOTP();
        request.otpHash = hashOTP(request.id, otp);
        request.otpAttempts = 0;
        request.otpExpiresAt = new Date(Date.now() + 300000);
        await request.save({ session });
        return { otp, expiresAt: request.otpExpiresAt };
      }
      if (!request.otpHash || request.otpExpiresAt <= now) fail(400, 'Missing or expired code');
      if (request.otpAttempts >= 5) fail(429, 'Attempt limit reached');
      if (request.otpHash !== hashOTP(request.id, req.body.otp)) {
        request.otpAttempts++;
        await request.save({ session });
        // Commit the failed attempt before responding with an error.
        return { invalidOTP: true };
      }
      await setItem(request, 'reserved', 'borrowed', session);
      request.status = 'borrowed';
      request.borrowedAt = now;
      request.otpHash = request.otpAttempts = request.otpExpiresAt = undefined;
    }
    if (action === 'request-return') {
      request.status = 'return_requested';
      request.returnRequestedAt = now;
    }
    if (action === 'confirm-return') {
      await setItem(request, 'borrowed', 'available', session);
      request.finalLateFee = lateFee(request, now.getTime());
      request.status = 'returned';
      request.returnedAt = now;
    }
    return { request: await request.save({ session }) };
  });
}
