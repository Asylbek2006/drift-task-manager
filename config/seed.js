require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./db');
const User = require('../models/User');
const Task = require('../models/Task');
const Category = require('../models/Category');

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (n) => new Date(Date.now() + n * DAY);

async function seed() {
  await connectDB();

  console.log('Clearing existing demo data...');
  const existing = await User.findOne({ email: 'demo@drift.app' });
  if (existing) {
    await Promise.all([
      Task.deleteMany({ userId: existing._id }),
      Category.deleteMany({ userId: existing._id }),
      User.deleteOne({ _id: existing._id })
    ]);
  }

  console.log('Creating demo user...');
  const hashedPassword = await bcrypt.hash('Demo1234', 10);
  const user = await User.create({
    name: 'Demo User',
    email: 'demo@drift.app',
    password: hashedPassword
  });

  console.log('Creating categories...');
  const categories = await Category.insertMany([
    { name: 'Work', color: '#2563a8', userId: user._id },
    { name: 'Personal', color: '#1f8a5b', userId: user._id },
    { name: 'Study', color: '#ff5a36', userId: user._id }
  ]);
  const [work, personal, study] = categories;

  console.log('Creating tasks...');
  await Task.create([
    { title: 'Set up project repository', description: 'Initialize Git repo, configure README and .gitignore', status: 'completed', priority: 'high', category: work._id, dueDate: daysFromNow(-6), userId: user._id },
    { title: 'Design database schema', description: 'Model User, Task, and Category collections in Mongoose', status: 'completed', priority: 'high', category: work._id, dueDate: daysFromNow(-4), userId: user._id },
    { title: 'Implement JWT authentication', description: 'Register/login endpoints with bcrypt hashing and protected routes', status: 'in-progress', priority: 'high', category: work._id, dueDate: daysFromNow(1), userId: user._id },
    { title: 'Build task CRUD endpoints', description: 'Support search, filter, sort, and pagination on GET /api/tasks', status: 'in-progress', priority: 'medium', category: work._id, dueDate: daysFromNow(2), userId: user._id },
    { title: 'Write automated tests', description: 'Jest + supertest integration tests against an in-memory MongoDB', status: 'pending', priority: 'high', category: work._id, dueDate: daysFromNow(3), userId: user._id },
    { title: 'Buy groceries', description: 'Milk, eggs, bread, vegetables', status: 'pending', priority: 'low', category: personal._id, dueDate: daysFromNow(-1), userId: user._id },
    { title: 'Review React hooks chapter', description: 'Read chapter 5 and practice exercises', status: 'pending', priority: 'medium', category: study._id, dueDate: daysFromNow(5), userId: user._id },
    { title: 'Write deployment report', description: 'Document Render deployment and environment configuration', status: 'pending', priority: 'high', category: work._id, dueDate: daysFromNow(7), userId: user._id }
  ]);

  console.log('Seed complete. Demo login: demo@drift.app / Demo1234');
  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
