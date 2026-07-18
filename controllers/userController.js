const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Task = require('../models/Task');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getProfile = asyncHandler(async (req, res) => {
  const [taskCount, categoryCount, completedCount] = await Promise.all([
    Task.countDocuments({ userId: req.user._id }),
    Category.countDocuments({ userId: req.user._id }),
    Task.countDocuments({ userId: req.user._id, status: 'completed' })
  ]);

  res.status(200).json({
    success: true,
    data: {
      user: req.user,
      stats: { taskCount, categoryCount, completedCount }
    }
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name: req.body.name },
    { new: true, runValidators: true }
  );
  res.status(200).json({ success: true, message: 'Profile updated', data: { user } });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    throw ApiError.badRequest('Current password is incorrect');
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.status(200).json({ success: true, message: 'Password changed successfully' });
});

module.exports = { getProfile, updateProfile, changePassword };
