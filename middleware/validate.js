const Joi = require('joi');

const objectId = Joi.string().hex().length(24);

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(60).required(),
  email: Joi.string().email().required(),
  password: Joi.string()
    .min(6)
    .pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .required()
    .messages({
      'string.pattern.base': 'Password must contain at least one letter and one number'
    })
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const updateProfileSchema = Joi.object({
  name: Joi.string().min(2).max(60).required()
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string()
    .min(6)
    .pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .required()
    .messages({
      'string.pattern.base': 'Password must contain at least one letter and one number'
    })
});

const taskCreateSchema = Joi.object({
  title: Joi.string().min(1).max(120).required(),
  description: Joi.string().max(2000).allow('').optional(),
  status: Joi.string().valid('pending', 'in-progress', 'completed').optional(),
  priority: Joi.string().valid('low', 'medium', 'high').optional(),
  dueDate: Joi.date().iso().allow(null, '').optional(),
  category: objectId.allow(null, '').optional()
});

const taskUpdateSchema = Joi.object({
  title: Joi.string().min(1).max(120).optional(),
  description: Joi.string().max(2000).allow('').optional(),
  status: Joi.string().valid('pending', 'in-progress', 'completed').optional(),
  priority: Joi.string().valid('low', 'medium', 'high').optional(),
  dueDate: Joi.date().iso().allow(null, '').optional(),
  category: objectId.allow(null, '').optional()
}).min(1);

const taskQuerySchema = Joi.object({
  search: Joi.string().allow('').max(120).optional(),
  status: Joi.string().valid('pending', 'in-progress', 'completed').optional(),
  priority: Joi.string().valid('low', 'medium', 'high').optional(),
  category: objectId.optional(),
  overdue: Joi.boolean().optional(),
  sort: Joi.string().valid('createdAt', 'dueDate', 'priority', 'title').default('createdAt'),
  order: Joi.string().valid('asc', 'desc').default('desc'),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10)
}).unknown(true);

const categoryCreateSchema = Joi.object({
  name: Joi.string().min(1).max(60).required(),
  color: Joi.string()
    .pattern(/^#([0-9A-Fa-f]{3}){1,2}$/)
    .messages({ 'string.pattern.base': 'Color must be a valid hex code' })
    .optional()
});

const categoryUpdateSchema = Joi.object({
  name: Joi.string().min(1).max(60).optional(),
  color: Joi.string()
    .pattern(/^#([0-9A-Fa-f]{3}){1,2}$/)
    .messages({ 'string.pattern.base': 'Color must be a valid hex code' })
    .optional()
}).min(1);

/**
 * Factory that validates a given request part (body by default) against a Joi
 * schema. Unknown keys are stripped and validated/coerced values are written
 * back onto the request so downstream handlers get clean, typed input.
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: source === 'body'
    });
    if (error) {
      const messages = error.details.map((d) => d.message);
      return res.status(400).json({ success: false, message: 'Validation failed', errors: messages });
    }
    // req.query has a null prototype in newer Express; assign fields individually.
    if (source === 'query') {
      Object.keys(value).forEach((key) => {
        req.query[key] = value[key];
      });
    } else {
      req[source] = value;
    }
    return next();
  };
}

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  taskCreateSchema,
  taskUpdateSchema,
  taskQuerySchema,
  categoryCreateSchema,
  categoryUpdateSchema
};
