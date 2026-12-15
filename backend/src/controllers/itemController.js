import { z } from 'zod';
import Borrow from '../models/BorrowRequest.js';
import { transact } from '../services/borrowService.js';
import Item, { categories, conditions, statuses } from '../models/Item.js';
import { text } from '../middleware/validateMiddleware.js';
import { fail } from '../middleware/errorMiddleware.js';

const query = z.strictObject({
  search: text(100).optional(), pickupLocation: text(100).optional(),
  category: z.enum(categories).optional(), condition: z.enum(conditions).optional(),
  status: z.enum(statuses).optional(), sort: z.enum(['newest', 'oldest', 'title']).default('newest'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12)
});
const literal = value => new RegExp(RegExp.escape(value), 'i');

export async function create(req, res) {
  const item = await Item.create({ ...req.body, ...req.scope, owner: req.user._id });
  res.status(201).json({ success: true, item });
}

export const list = mine => async (req, res) => {
  const { search, pickupLocation, page, limit, sort, ...filters } = query.parse(req.query);
  const where = { ...req.scope, ...filters, deleted: false };
  if (mine) where.owner = req.user._id;
  if (pickupLocation) where.pickupLocation = literal(pickupLocation);
  if (search) where.$or = [{ title: literal(search) }, { description: literal(search) }];
  const order = sort === 'title' ? { title: 1 } : { createdAt: sort === 'oldest' ? 1 : -1 };
  const [items, total] = await Promise.all([
    Item.find(where).sort({ ...order, _id: 1 }).skip((page - 1) * limit).limit(limit).populate('owner', 'name profileImage'),
    Item.countDocuments(where)
  ]);
  res.json({ success: true, items, page, limit, total, pages: Math.ceil(total / limit) });
};

export async function detail(req, res) {
  const item = await Item.findOne({ ...req.scope, _id: req.params.id, deleted: false }).populate('owner', 'name profileImage');
  if (!item) fail(404, 'Item not found');
  res.json({ success: true, item });
}

export async function change(req, res) {
  const where = { ...req.scope, _id: req.params.id, deleted: false };
  const current = await Item.findOne(where);
  if (!current) fail(404, 'Item not found');
  if (!current.owner.equals(req.user._id)) fail(403, 'Owner only');
  const changes = req.method === 'DELETE' ? { deleted: true, status: 'paused' } : req.body;
  const item = await transact(async session => {
    const updated = await Item.findOneAndUpdate({
      ...where, owner: req.user._id, status: { $in: ['available', 'paused'] }
    }, { $set: changes }, { returnDocument: 'after', runValidators: true, session });
    if (!updated) fail(409, 'Item is in use');
    if (changes.status === 'paused') {
      await Borrow.updateMany({ item: updated._id, status: 'pending' }, { status: 'rejected' }, { session });
    }
    return updated;
  });
  res.json(req.method === 'DELETE' ? { success: true } : { success: true, item });
}
