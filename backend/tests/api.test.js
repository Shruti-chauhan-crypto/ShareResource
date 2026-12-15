import 'dotenv/config';
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Community from '../src/models/Community.js';
import User from '../src/models/User.js';

const dbName = 'test_' + randomUUID().replaceAll('-', '');
const api = request(app);
const password = randomUUID();
const userData = (name, inviteCode = 'CAMPUS') => ({ name, email: name + '@example.test', password, inviteCode });
const call = (token, method, path, body, status = 200) =>
  api[method]('/api/' + path).set('Authorization', 'Bearer ' + token).send(body).expect(status).then(r => r.body);
let owner, first, second, outsider;

before(async () => {
  process.env.JWT_SECRET = randomUUID();
  try {
    await mongoose.connect(process.env.MONGODB_URI, { dbName, serverSelectionTimeoutMS: 12000 });
  } catch {
    throw new Error('Test database unavailable');
  }
  assert.equal(mongoose.connection.name, dbName);
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  await Community.create(['CAMPUS', 'OTHER'].map(inviteCode => ({
    name: inviteCode, inviteCode, type: 'College', location: 'Pune'
  })));
  const signup = async data => (await api.post('/api/auth/register').send(data).expect(201)).body;
  [owner, first, second, outsider] = await Promise.all([
    signup(userData('owner')), signup(userData('first')), signup(userData('second')), signup(userData('outside', 'OTHER'))
  ]);
});

after(async () => {
  try {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
      await mongoose.connection.dropDatabase();
    }
  } finally {
    await mongoose.disconnect();
  }
});

test('health, password protection, registration, login and JWT', async () => {
  await api.get('/api/health').expect(200);
  assert.equal(owner.user.password, undefined);
  assert.equal(owner.user.role, 'user');
  const stored = await User.findById(owner.user._id);
  assert.equal(stored.password, undefined);
  assert.match((await User.findById(stored.id).select('+password')).password, /^\$2/);
  await api.post('/api/auth/register').send(userData('owner')).expect(409);
  await api.post('/api/auth/register').send(userData('bad', 'INVALID')).expect(400);
  await api.post('/api/auth/register').send({ ...userData('admin'), role: 'admin' }).expect(400);
  const email = owner.user.email;
  await api.post('/api/auth/login').send({ email, password: 'incorrect' }).expect(401);
  const { body } = await api.post('/api/auth/login').send({ email, password }).expect(200);
  assert.equal(body.user.password, undefined);
  await api.get('/api/auth/me').expect(401);
  await call('fake', 'get', 'auth/me', undefined, 401);
  assert.equal((await call(body.token, 'get', 'auth/me')).user.email, email);
});

import Wanted from '../src/models/WantedRequest.js';
test('wanted board, offers, completed-only reviews and ratings', async () => {
  const item = await createItem();
  const post = { title:'Calculator', urgency:'urgent', ...dates(), expiresAt:new Date(Date.now()+3600000).toISOString() };
  const create = async () => (await call(first.token,'post','wanted',post,201)).wanted._id;
  const id = await create();
  const path = 'wanted/'+id+'/offers';
  await call(first.token,'post',path,{item},403);
  await call(second.token,'post',path,{item},403);
  const { wanted } = await call(owner.token,'post',path,{item});
  await call(owner.token,'post',path,{item},409);
  assert.equal((await call(owner.token,'get','wanted')).requests.length,1);
  assert.equal((await call(outsider.token,'get','wanted')).requests.length,0);
  const accept = path+'/'+wanted.offers[0]._id+'/accept';
  await call(owner.token,'patch',accept,undefined,403);
  const transaction = (await call(first.token,'patch',accept)).wanted.borrowRequest;
  await call(first.token,'patch',accept,undefined,409);
  const review = { borrowRequest:transaction,rating:4 };
  await call(first.token,'post','reviews',review,409);
  const { otp } = await action(first,transaction,'pickup-otp');
  await action(owner,transaction,'confirm-pickup',200,{otp});
  await action(first,transaction,'request-return');
  await action(owner,transaction,'confirm-return');
  await call(second.token,'post','reviews',review,404);
  await call(first.token,'post','reviews',{...review,rating:6},400);
  await call(first.token,'post','reviews',{...review,reviewee:first.user._id},400);
  await call(first.token,'post','reviews',review,201);
  await call(first.token,'post','reviews',review,409);
  await call(owner.token,'post','reviews',review,201);
  const ratings='reviews/user/'+owner.user._id;
  assert.equal((await call(second.token,'get',ratings)).averageRating,4);
  await call(outsider.token,'get',ratings,undefined,404);
  await call(first.token,'patch','wanted/'+await create()+'/close');
  const expired = await create();
  await Wanted.updateOne({_id:expired},{expiresAt:new Date(0)});
  assert.ok(!(await call(first.token,'get','wanted/mine')).requests.some(r=>r._id===expired));
});

test('profiles, privacy and dashboard counts', async () => {
  await call(first.token,'get','users/me');
  await call(first.token,'patch','users/me',{role:'admin'},400);
  await call(first.token,'patch','users/me',{bio:'Student'});
  const { user } = await call(owner.token,'get','users/'+first.user._id);
  assert.equal(user.bio,'Student');
  assert.equal(user.email,undefined);
  await call(outsider.token,'get','users/'+first.user._id,undefined,404);
  const before = await call(owner.token,'get','dashboard');
  const item = await createItem();
  const id = await borrow(first,item);
  const after = await call(owner.token,'get','dashboard');
  assert.equal(after.totalListings,before.totalListings+1);
  assert.equal(after.pendingIncoming,before.pendingIncoming+1);
  await action(owner,id,'reject');
});

import Borrow from '../src/models/BorrowRequest.js';
import { lateFee } from '../src/services/deadlineService.js';

test('late fees use started 24-hour periods until lender confirmation', () => {
  const loan = { status: 'borrowed', dueDate: new Date(0), dailyRate: 10 };
  for (const [milliseconds, fee] of [[-1,0],[0,0],[1,10],[86400000,10],[86400001,20]]) {
    assert.equal(lateFee(loan, milliseconds), fee);
  }
  assert.equal(lateFee({...loan,status:'approved'},1),0);
  assert.equal(lateFee({...loan,status:'return_requested'},86400001),20);
  assert.equal(lateFee({...loan,status:'returned',finalLateFee:10},86400001),10);
  assert.equal(lateFee({...loan,status:'returned'},86400001),0);
});
const date = days => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const dates = () => ({ startDate: date(0), dueDate: date(2) });
const borrow = async (user, item) => (await call(user.token, 'post', 'borrow', { item, ...dates() }, 201)).request._id;
const action = (user, id, name, status = 200, body) =>
  call(user.token, name === 'pickup-otp' ? 'post' : 'patch', 'borrow/' + id + '/' + name, body, status);

test('request rules, approval race, cancellation and rejection', async () => {
  const item = await createItem();
  for (const [user, status, due] of [[owner,400,2],[outsider,409,2],[first,400,0],[first,400,10]]) {
    await call(user.token, 'post', 'borrow', { item, ...dates(), dueDate: date(due) }, status);
  }
  const a = await borrow(first, item);
  await call(first.token, 'post', 'borrow', { item, ...dates() }, 409);
  const b = await borrow(second, item);
  await call(second.token, 'get', 'borrow/' + a, undefined, 404);
  await call(first.token, 'get', 'borrow/' + a);
  await call(owner.token, 'get', 'borrow/incoming');
  await call(first.token, 'get', 'borrow/outgoing');
  await action(first, a, 'approve', 403);
  const replies = await Promise.all([a,b].map(id => api.patch('/api/borrow/' + id + '/approve').set('Authorization','Bearer ' + owner.token)));
  assert.deepEqual(replies.map(r=>r.status).sort(), [200,409]);
  const winner = replies[0].status === 200 ? first : second;
  assert.equal(await Borrow.countDocuments({ item, status: 'rejected' }), 1);
  await call(owner.token, 'delete', 'items/' + item, undefined, 409);
  await call(second.token, 'post', 'borrow', { item, ...dates() }, 409);
  await action(winner, winner === first ? a : b, 'cancel');
  await action(owner, await borrow(first, item), 'reject');
  await action(first, await borrow(first, item), 'cancel');
});

test('pickup code, expiry, lockout, overdue and return', async () => {
  const item = await createItem();
  const id = await borrow(first, item);
  await action(owner,id,'approve');
  await action(owner,id,'pickup-otp',403);
  const { otp } = await action(first,id,'pickup-otp');
  assert.match(otp,/^\d{6}$/);
  assert.notEqual((await Borrow.findById(id).select('+otpHash')).otpHash,otp);
  await action(first,id,'pickup-otp',429);
  await action(first,id,'confirm-pickup',403,{otp});
  for(let i=0;i<5;i++) await action(owner,id,'confirm-pickup',400,{otp:'000000'});
  await action(owner,id,'confirm-pickup',429,{otp});
  await Borrow.updateOne({ _id:id },{otpExpiresAt:new Date(0)});
  await action(owner,id,'confirm-pickup',400,{otp});
  const fresh = await action(first,id,'pickup-otp');
  await action(owner,id,'confirm-pickup',200,{otp:fresh.otp});
  await call(owner.token,'delete','items/'+item,undefined,409);
  await action(first,id,'cancel',409);
  const alerts = async user => (await call(user.token,'get','borrow/reminders')).reminders;
  await Borrow.updateOne({_id:id},{dueDate:new Date(Date.now()+72*3600000)});
  assert.equal((await alerts(first)).length,0);
  await Borrow.updateOne({_id:id},{dueDate:new Date(Date.now()+3600000)});
  assert.equal((await alerts(first))[0].overdue,false);
  assert.equal((await alerts(owner)).length,0);
  assert.equal((await alerts(outsider)).length,0);
  await Borrow.updateOne({_id:id},{dueDate:new Date(Date.now()-25*3600000)});
  const [alert] = await alerts(first);
  assert.equal(alert.overdue,true);
  assert.equal(alert.lateFee,20);
  assert.ok((await call(first.token,'get','borrow/active')).requests.some(r=>r._id===id && r.overdue));
  await action(owner,id,'confirm-return',409);
  await action(first,id,'request-return');
  assert.equal((await alerts(first))[0].lateFee,20);
  assert.equal((await Borrow.findById(id)).finalLateFee,undefined);
  await Borrow.updateOne({_id:id},{dueDate:new Date(Date.now()-49*3600000)});
  await action(owner,id,'confirm-return');
  assert.equal((await alerts(first)).length,0);
  assert.equal((await Borrow.findById(id)).finalLateFee,30);
  assert.equal((await call(first.token,'get','items/'+item)).item.status,'available');
  assert.ok((await call(first.token,'get','borrow/history')).requests.some(r=>r._id===id && r.status==='returned' && r.lateFee===30));
});

const listing = { title: 'Calculator', category: 'Calculators', description: 'Scientific model', condition: 'Good', pickupLocation: 'Library' };
const createItem = async (user = owner) => (await call(user.token, 'post', 'items', listing, 201)).item._id;

test('CRUD, owner, isolation, filters and pagination', async () => {
  const path = 'items/' + await createItem();
  await call(owner.token, 'post', 'items', { ...listing, status: 'borrowed' }, 400);
  await call(owner.token, 'get', 'items/invalid', undefined, 400);
  await call(first.token, 'get', path);
  await call(outsider.token, 'get', path, undefined, 404);
  await call(first.token, 'delete', path, undefined, 403);
  await call(first.token, 'patch', path, { title: 'Changed' }, 403);
  await call(owner.token, 'patch', path, { title: 'Calculator (new)' });
  await call(owner.token, 'patch', path + '/availability', { status: 'reserved' }, 400);
  await call(owner.token, 'patch', path + '/availability', { status: 'paused' });
  const result = await call(owner.token, 'get', 'items/mine?search=(new)&sort=title&category=Calculators&condition=Good&pickupLocation=lib&status=paused&limit=1');
  assert.equal(result.total, 1);
  assert.equal((await call(first.token, 'get', 'items?search=(new)&page=2&limit=1')).items.length, 0);
  assert.equal((await call(first.token, 'get', 'items?search=.*')).total, 0);
  await call(first.token, 'get', 'items?limit=0', undefined, 400);
  await call(owner.token, 'delete', path);
  await call(owner.token, 'get', path, undefined, 404);
});

test('invalid JSON and repeated failed login attempts', async () => {
  await api.post('/api/auth/login').type('json').send('{').expect(400);
  let status;
  for (let i = 0; i < 21; i++) {
    status = (await api.post('/api/auth/login').send({})).status;
    if (status === 429) break;
    assert.equal(status, 400);
  }
  assert.equal(status, 429);
});
