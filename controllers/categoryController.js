const Category = require('../models/Category');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const createCategory = asyncHandler(async (req, res) => {
  const { name, color } = req.body;
  const category = await Category.create({ name, color, userId: req.user._id });
  res.status(201).json({ success: true, message: 'Category created successfully', data: { category } });
});

const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();

  // Attach a live task count so the UI can show how many tasks use each category.
  const counts = await Task.aggregate([
    { $match: { userId: req.user._id, category: { $ne: null } } },
    { $group: { _id: '$category', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const withCounts = categories.map((c) => ({ ...c, taskCount: countMap.get(String(c._id)) || 0 }));
  res.status(200).json({ success: true, data: { categories: withCounts } });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!category) throw ApiError.notFound('Category not found');
  res.status(200).json({ success: true, message: 'Category updated successfully', data: { category } });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!category) throw ApiError.notFound('Category not found');

  // Detach the deleted category from any tasks so they don't point at a ghost id.
  await Task.updateMany({ userId: req.user._id, category: category._id }, { $set: { category: null } });

  res.status(200).json({ success: true, message: 'Category deleted successfully', data: { category } });
});

module.exports = { createCategory, getCategories, updateCategory, deleteCategory };
