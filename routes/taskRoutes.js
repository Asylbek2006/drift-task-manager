const express = require('express');
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { validate, taskCreateSchema, taskUpdateSchema } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.route('/')
  .post(validate(taskCreateSchema), createTask)
  .get(getTasks);

router.route('/:id')
  .get(getTaskById)
  .put(validate(taskUpdateSchema), updateTask)
  .delete(deleteTask);

module.exports = router;
