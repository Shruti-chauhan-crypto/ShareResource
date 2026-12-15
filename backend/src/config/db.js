import mongoose from 'mongoose';

export default async function connectDB(options = {}) {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new Error('MONGODB_URI is missing. Set it in backend/.env.');
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, ...options });
  } catch {
    // Driver errors can contain sensitive connection details.
    throw new Error('MongoDB connection failed. Check the URI, credentials and Atlas network access.');
  }
}
