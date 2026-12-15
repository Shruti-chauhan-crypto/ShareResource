import Borrow, { active, history } from '../models/BorrowRequest.js';
import { availableItem, checkDates, transact, transition } from '../services/borrowService.js';
import { fail } from '../middleware/errorMiddleware.js';
import { policy } from '../services/deadlineService.js';

export async function reminders(req, res) {
  const now = Date.now();
  const loans = await Borrow.find({
    ...req.scope, borrower: req.user._id, status: { $in: ['borrowed', 'return_requested'] },
    dueDate: { $lte: new Date(now + policy.reminderHours * 3600000) }
  }).sort('dueDate').populate('item', 'title');
  const reminders = loans.map(loan => ({
    id: loan.id, title: loan.item?.title, dueDate: loan.dueDate,
    overdue: loan.dueDate < now, lateFee: loan.lateFee, status: loan.status
  }));
  res.json({ success: true, reminders, policy });
}

export async function create(req, res) {
  const request = await transact(async session => {
    const item = await availableItem(req.scope, req.body.item, req.user._id, session);
    checkDates(req.body.startDate, req.body.dueDate, item.maxBorrowDays);
    return new Borrow({ ...req.body, ...req.scope, lender: item.owner, borrower: req.user._id }).save({ session });
  });
  res.status(201).json({ success: true, request });
}

export const participants = id => ({ $or: [{ borrower: id }, { lender: id }] });
export const list = mode => async (req, res) => {
  const id = req.user._id;
  const filters = {
    incoming: { lender: id }, outgoing: { borrower: id },
    active: { ...participants(id), status: { $in: active } },
    history: { ...participants(id), status: { $in: history } }
  };
  const requests = await Borrow.find({ ...req.scope, ...filters[mode] }).sort('-createdAt').populate('item', 'title pickupLocation');
  res.json({ success: true, requests });
};

export async function detail(req, res) {
  const request = await Borrow.findOne({ ...req.scope, ...participants(req.user._id), _id: req.params.id });
  if (!request) fail(404, 'Request not found');
  res.json({ success: true, request });
}

export const change = action => async (req, res) => {
  const result = await transition(req, action);
  if (result.invalidOTP) fail(400, 'Incorrect code');
  res.json({ success: true, ...result });
};
