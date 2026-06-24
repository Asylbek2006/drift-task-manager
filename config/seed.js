require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./db');
const User = require('../models/User');
const Task = require('../models/Task');
const Category = require('../models/Category');

async function seed() {
  await connectDB();

  console.log('Clearing existing demo data...');
  await User.deleteMany({ email: 'demo@drift.app' });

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

  console.log('Creating tasks...');
  await Task.insertMany([
    {
      title: 'Set up project repository',
      description: 'Initialize Git repo, configure README and .gitignore',
      status: 'completed',
      priority: 'high',
      category: categories[0]._id,
      userId: user._id
    },
    {
      title: 'Design database schema',
      description: 'Model User, Task, and Category collections in Mongoose',
      status: 'completed',
      priority: 'high',
      category: categories[0]._id,
      userId: user._id
    },
    {
      title: 'Implement JWT authentication',
      description: 'Add register/login endpoints with bcrypt hashing',
      status: 'in-progress',
      priority: 'high',
      category: categories[0]._id,
      userId: user._id
    },
    {
      title: 'Build task CRUD endpoints',
      description: 'Support search, filter, and pagination on GET /api/tasks',
      status: 'in-progress',
      priority: 'medium',
      category: categories[0]._id,
      userId: user._id
    },
    {
      title: 'Style dashboard UI',
      description: 'Responsive layout with light/dark theme support',
      status: 'pending',
      priority: 'medium',
      category: categories[0]._id,
      userId: user._id
    },
    {
      title: 'Buy groceries',
      description: 'Milk, eggs, bread, vegetables',
      status: 'pending',
      priority: 'low',
      category: categories[1]._id,
      userId: user._id
    },
    {
      title: 'Review React hooks chapter',
      description: 'Read chapter 5 and practice exercises',
      status: 'pending',
      priority: 'medium',
      category: categories[2]._id,
      userId: user._id
    },
    {
      title: 'Write deployment report',
      description: 'Document Render and Vercel deployment steps',
      status: 'pending',
      priority: 'high',
      category: categories[0]._id,
      userId: user._id
    }
  ]);

  console.log('Seed complete.');
  console.log('Demo login: demo@drift.app / Demo1234');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
