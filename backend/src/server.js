import 'dotenv/config';
import mongoose from 'mongoose';
import { createHmac } from 'node:crypto';
import app from './app.js';
import connectDB from './config/db.js';

const demo = process.argv.includes('--demo');
const port = demo ? 5001 : process.env.PORT || 5000;

try {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Set JWT_SECRET in backend/.env (minimum 32 characters)');
  }
  if (demo && process.env.NODE_ENV === 'production') throw new Error('Demo is development only');
  if (demo) {
    process.env.JWT_SECRET = createHmac('sha256', process.env.JWT_SECRET).update('borrowhub-demo').digest('hex');
  }
  await connectDB(demo ? { dbName: 'borrowhub_demo' } : {});
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  console.log('MongoDB connected');

  app.listen(port, demo ? '127.0.0.1' : undefined, (error) => {
    if (error) {
      console.error('Server startup failed:', error.code);
      process.exit(1);
    }

    console.log(`BorrowHub API listening on port ${port}`);
  });
} catch (error) {
  console.error('Server startup failed:', mongoose.connection.readyState === 1 ? 'Database index setup failed' : error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
}
