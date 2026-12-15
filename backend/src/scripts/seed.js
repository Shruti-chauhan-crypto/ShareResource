import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Community from '../models/Community.js';
import User from '../models/User.js';
import Item from '../models/Item.js';
import Borrow from '../models/BorrowRequest.js';
import Review from '../models/Review.js';
import Wanted from '../models/WantedRequest.js';

const day = offset => new Date(Date.now() + offset * 86400000);
const names = ['Aarav Shah','Priya Rao','Kabir Singh','Ananya Das','Riya Nair','Dev Patel'];
const titles = [
  ['Scientific calculator','Calculators'],['Badminton racket','Sports'],
  ['Engineering mathematics book','Books'],['Arduino kit','Project Components'],
  ['Type-C charger','Electronics'],['Chess board','Sports'],['Cricket bat','Sports'],
  ['Drawing kit','Tools'],['Breadboard','Project Components'],['Python handbook','Books'],
  ['HDMI cable','Electronics'],['Tripod','Others'],['Football','Sports'],
  ['Multimeter','Tools'],['DSA textbook','Books'],['USB hub','Electronics'],
  ['Table tennis bat','Sports'],['Geometry box','Tools'],['Lab coat','Others'],['LED kit','Project Components']
];
const locations = ['N-Block','Central Library','Sports Ground','College Canteen','Hostel Common Area'];

async function seed(session) {
  const save = (Model, data) => new Model(data).save({ session });
  const campuses = [];
  for (const [name, location, inviteCode] of [
    ['Sahyadri Institute','Pune','PUNE-DEMO'],['Marina College','Chennai','CHENNAI-DEMO']
  ]) campuses.push(await save(Community, { name, type:'College', location, inviteCode }));
  const users = [];
  for (const [i,name] of names.entries()) {
    users.push(await save(User, {
      name, email: name.split(' ')[0].toLowerCase() + '@borrowhub.test',
      password:'CampusDemo!2026', communityId:campuses[i < 4 ? 0 : 1]._id,
      department: i % 2 ? 'ECE' : 'CSE', academicYear: i % 4 + 1
    }));
  }
  const statuses = ['pending','approved','borrowed','borrowed','returned','return_requested','returned','pending'];
  for (const [i,[title,category]] of titles.entries()) {
    const owner = users[i < 14 ? i % 4 : 4 + i % 2];
    const communityId = owner.communityId;
    const item = await save(Item, { title, category, owner:owner._id, communityId,
      description: title + ' for short-term campus use. Please return at the pickup point.',
      condition:'Good', pickupLocation:locations[i % locations.length] });
    const status = statuses[i];
    if (!status) continue;
    const borrower = users[(i+1)%4]._id;
    const returned = status === 'returned';
    const start = returned || i === 3 ? -5 : status === 'pending' ? 1 : -1;
    const request = await save(Borrow, {
      item:item._id, borrower, lender:owner._id, communityId, status,
      startDate:day(start), dueDate:day(start+4), createdAt:day(start-2),
      approvedAt:status === 'pending' ? undefined : day(start-1),
      borrowedAt:['pending','approved'].includes(status) ? undefined : day(start),
      returnRequestedAt:returned ? day(-3) : status === 'return_requested' ? day(0) : undefined,
      returnedAt:returned ? day(-2) : undefined
    });
    if (returned) {
      await save(Review, { communityId, borrowRequest:request._id, reviewer:borrower,
        reviewee:owner._id, rating:i === 4 ? 5 : 4, comment:'Easy pickup and helpful lender.' });
    } else if (status !== 'pending') {
      item.status = status === 'approved' ? 'reserved' : 'borrowed';
      item.activeRequest = request._id;
      await item.save({ session });
    }
  }
  for (const i of [0,4]) await save(Wanted, {
    requester:users[i]._id, communityId:users[i].communityId,
    title:i ? 'Need a graph calculator' : 'Need a soldering stand',
    urgency:i ? 'normal' : 'urgent', startDate:day(1), dueDate:day(3), expiresAt:day(1)
  });
}

try {
  if (process.env.NODE_ENV === 'production') throw new Error();
  await connectDB({ dbName:'borrowhub_demo' });
  const models = Object.values(mongoose.models);
  await Promise.all(models.map(model => model.init()));
  const counts = async () => Promise.all(models.map(model => model.countDocuments()));
  if ((await counts()).some(Boolean)) console.log('Demo database already contains data. Skipping seed.');
  else await mongoose.connection.transaction(seed);
  const totals = await counts();
  models.forEach((model,i) => console.log(model.modelName, totals[i]));
} catch {
  console.error('Demo seed failed. Check development mode and database access.');
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
