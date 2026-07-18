/**
 * Wraps an async Express handler so rejected promises are forwarded to the
 * global error handler instead of crashing the process or hanging the request.
 * Removes the need for a try/catch block in every controller.
 */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = asyncHandler;
