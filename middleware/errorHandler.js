const { config } = require('../config/env');

function notFound(req, res, next) {
  const error = new Error(`Route not found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

/* eslint-disable no-unused-vars */
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Invalid ObjectId and other Mongoose cast failures.
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for field '${err.path}'`;
  }

  // Duplicate unique key (e.g. email, category name).
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value for '${field}', it must be unique`;
  }

  // Mongoose schema validation.
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  // JSON body parse errors from express.json().
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON in request body';
  }

  if (statusCode >= 500 && !config.isTest) {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(!config.isProd && statusCode >= 500 && { stack: err.stack })
  });
}
/* eslint-enable no-unused-vars */

module.exports = { notFound, errorHandler };
