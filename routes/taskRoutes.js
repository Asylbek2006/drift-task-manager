const express = require('express');
const {
  createTask,
  getTasks,
  getTaskStats,
  getTaskById,
  updateTask,
  deleteTask
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const {
  validate,
  taskCreateSchema,
  taskUpdateSchema,
  taskQuerySchema
} = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/stats', getTaskStats);

router.route('/')
  .post(validate(taskCreateSchema), createTask)
  .get(validate(taskQuerySchema, 'query'), getTasks);

router.route('/:id')
  .get(getTaskById)
  .put(validate(taskUpdateSchema), updateTask)
  .delete(deleteTask);

module.exports = router;
