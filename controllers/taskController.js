const Task = require('../models/Task');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Ensure a category id, if provided, belongs to the requesting user.
 * Prevents assigning a task to another user's category by guessing an id.
 */
async function assertCategoryOwnership(categoryId, userId) {
  if (!categoryId) return;
  const owned = await Category.exists({ _id: categoryId, userId });
  if (!owned) {
    throw ApiError.badRequest('Category not found or does not belong to you');
  }
}

const createTask = asyncHandler(async (req, res) => {
  const { title, description, status, priority, dueDate, category } = req.body;

  await assertCategoryOwnership(category, req.user._id);

  const task = await Task.create({
    title,
    description,
    status,
    priority,
    dueDate: dueDate || null,
    category: category || null,
    userId: req.user._id
  });
  await task.populate('category', 'name color');

  res.status(201).json({ success: true, message: 'Task created successfully', data: { task } });
});

const getTasks = asyncHandler(async (req, res) => {
  const { search, status, priority, category, overdue, sort, order, page, limit } = req.query;

  const query = { userId: req.user._id };

  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }
  if (status) query.status = status;
  if (priority) query.priority = priority;
  if (category) query.category = category;
  if (overdue === true || overdue === 'true') {
    query.dueDate = { $lt: new Date() };
    query.status = { $ne: 'completed' };
  }

  const skip = (page - 1) * limit;
  const dir = order === 'asc' ? 1 : -1;

  // Priority needs a computed weight to sort sensibly; other fields sort directly.
  let cursor;
  if (sort === 'priority') {
    const pipeline = [
      { $match: query },
      { $addFields: { _pw: { $switch: {
        branches: [
          { case: { $eq: ['$priority', 'high'] }, then: 3 },
          { case: { $eq: ['$priority', 'medium'] }, then: 2 },
          { case: { $eq: ['$priority', 'low'] }, then: 1 }
        ],
        default: 0
      } } } },
      { $sort: { _pw: dir, createdAt: -1 } },
      { $skip: skip },
      { $limit: limit }
    ];
    cursor = Task.aggregate(pipeline);
  } else {
    cursor = Task.find(query)
      .populate('category', 'name color')
      .sort({ [sort]: dir })
      .skip(skip)
      .limit(limit);
  }

  const [tasks, total] = await Promise.all([cursor, Task.countDocuments(query)]);

  // aggregate() returns plain docs; hydrate + populate so the response shape is
  // identical to the find() path (virtuals + populated category).
  const populated =
    sort === 'priority'
      ? await Task.populate(
          tasks.map((t) => new Task(t).toObject({ virtuals: true })),
          { path: 'category', select: 'name color' }
        )
      : tasks;

  res.status(200).json({
    success: true,
    data: {
      tasks: populated,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1
      }
    }
  });
});

/**
 * Aggregate counts across the user's whole task set (not just one page) so the
 * dashboard stats are always accurate regardless of pagination.
 */
const getTaskStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();

  const [byStatus, byPriority, total, overdue] = await Promise.all([
    Task.aggregate([{ $match: { userId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Task.aggregate([{ $match: { userId } }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Task.countDocuments({ userId }),
    Task.countDocuments({ userId, dueDate: { $lt: now }, status: { $ne: 'completed' } })
  ]);

  const status = { pending: 0, 'in-progress': 0, completed: 0 };
  byStatus.forEach((s) => {
    status[s._id] = s.count;
  });

  const byPrio = { low: 0, medium: 0, high: 0 };
  byPriority.forEach((p) => {
    byPrio[p._id] = p.count;
  });

  const completionRate = total ? Math.round((status.completed / total) * 100) : 0;

  res.status(200).json({
    success: true,
    data: { total, status, priority: byPrio, overdue, completionRate }
  });
});

const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, userId: req.user._id }).populate(
    'category',
    'name color'
  );
  if (!task) throw ApiError.notFound('Task not found');
  res.status(200).json({ success: true, data: { task } });
});

const updateTask = asyncHandler(async (req, res) => {
  if ('category' in req.body) {
    await assertCategoryOwnership(req.body.category, req.user._id);
  }

  const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
  if (!task) throw ApiError.notFound('Task not found');

  const fields = ['title', 'description', 'status', 'priority'];
  fields.forEach((f) => {
    if (f in req.body) task[f] = req.body[f];
  });
  if ('dueDate' in req.body) task.dueDate = req.body.dueDate || null;
  if ('category' in req.body) task.category = req.body.category || null;

  await task.save(); // triggers completedAt sync via pre-save hook
  await task.populate('category', 'name color');

  res.status(200).json({ success: true, message: 'Task updated successfully', data: { task } });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!task) throw ApiError.notFound('Task not found');
  res.status(200).json({ success: true, message: 'Task deleted successfully', data: { task } });
});

module.exports = {
  createTask,
  getTasks,
  getTaskStats,
  getTaskById,
  updateTask,
  deleteTask
};
