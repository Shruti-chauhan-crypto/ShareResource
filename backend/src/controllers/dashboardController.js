import Item from '../models/Item.js';
import Borrow from '../models/BorrowRequest.js';
import { participants } from './borrowController.js';

export async function dashboard(req, res) {
  const id = req.user._id;
  const own = { ...req.scope, owner: id, deleted: false };
  const involved = { ...req.scope, ...participants(id) };
  const held = { status: { $in: ['borrowed', 'return_requested'] } };
  const now = new Date();
  const count = filter => Borrow.countDocuments({ ...req.scope, ...filter });
  const [totalListings, availableItems, borrowedItems, lentItems, pendingIncoming,
    pendingOutgoing, overdueItems, completedTransactions, upcomingDeadlines, recentActivity] = await Promise.all([
    Item.countDocuments(own), Item.countDocuments({ ...own, status: 'available' }),
    count({ ...held, borrower: id }), count({ ...held, lender: id }),
    count({ lender: id, status: 'pending' }), count({ borrower: id, status: 'pending' }),
    count({ ...involved, ...held, dueDate: { $lt: now } }), count({ ...involved, status: 'returned' }),
    Borrow.find({ ...involved, ...held, dueDate: { $gte: now } }).sort('dueDate').limit(5).populate('item', 'title'),
    Borrow.find(involved).sort('-updatedAt').limit(10).populate('item', 'title')
  ]);
  res.json({ success: true, totalListings, availableItems, borrowedItems, lentItems,
    pendingIncoming, pendingOutgoing, overdueItems, completedTransactions, upcomingDeadlines, recentActivity });
}
