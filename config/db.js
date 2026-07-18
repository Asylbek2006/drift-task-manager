const mongoose = require('mongoose');
const { config } = require('./env');

/**
 * Connect to MongoDB. In production a failed initial connection exits the
 * process so the platform (Render) restarts the service with backoff.
 */
async function connectDB(uri = config.mongoUri) {
  if (!uri) {
    console.error('MONGO_URI is not defined');
    process.exit(1);
  }

  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.error(`MongoDB connection error: ${err.message}`);
    if (config.isProd) process.exit(1);
    throw err;
  }
}

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected');
});

module.exports = connectDB;
