const express = require('express');
const {
  createCategory,
  getCategories,
  updateCategory,
  deleteCategory
} = require('../controllers/categoryController');
const { protect } = require('../middleware/auth');
const { validate, categoryCreateSchema, categoryUpdateSchema } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.route('/')
  .post(validate(categoryCreateSchema), createCategory)
  .get(getCategories);

router.route('/:id')
  .put(validate(categoryUpdateSchema), updateCategory)
  .delete(deleteCategory);

module.exports = router;
