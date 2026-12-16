const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');

test('connectDB uses the project database when the URI has no database path', async () => {
  const originalConnect = mongoose.connect;
  let connectOptions;
  mongoose.connect = async (_uri, options) => {
    connectOptions = options;
    return mongoose;
  };

  try {
    await connectDB('mongodb+srv://user:pass@cluster.example.mongodb.net/?retryWrites=true');
    assert.deepEqual(connectOptions, { dbName: 'college_event_system' });
  } finally {
    mongoose.connect = originalConnect;
  }
});

test('connectDB preserves an explicitly configured database path', async () => {
  const originalConnect = mongoose.connect;
  let connectOptions;
  mongoose.connect = async (_uri, options) => {
    connectOptions = options;
    return mongoose;
  };

  try {
    await connectDB('mongodb+srv://user:pass@cluster.example.mongodb.net/custom_db?retryWrites=true');
    assert.deepEqual(connectOptions, {});
  } finally {
    mongoose.connect = originalConnect;
  }
});
