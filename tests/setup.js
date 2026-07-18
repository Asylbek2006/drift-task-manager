const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

// A fixed secret for the whole test run so tokens verify consistently.
process.env.JWT_SECRET = 'test-secret-value-for-jest-only-not-a-real-secret';
process.env.JWT_EXPIRES_IN = '1h';
process.env.NODE_ENV = 'test';

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

// Clean every collection between tests so cases are fully isolated.
afterEach(async () => {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongo) await mongo.stop();
});
