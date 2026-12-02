import mongoose from 'mongoose';

export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('Thiếu biến môi trường MONGODB_URI');
  }
  await mongoose.connect(uri);
  return mongoose.connection;
}
