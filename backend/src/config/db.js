const mongoose = require('mongoose');

async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is missing from environment variables');
  }

  const { pathname } = new URL(mongoUri);
  const options = pathname === '/' ? { dbName: 'college_event_system' } : {};

  mongoose.set('strictQuery', true);

  await mongoose.connect(mongoUri, options);

  return mongoose.connection;
}

module.exports = { connectDB };