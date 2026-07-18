const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const { config } = require('../config/env');

/**
 * helmet with a Content-Security-Policy that works for both the static SPA
 * (external app.js / styles.css, plus inline style attributes set from JS) and
 * leaves API responses untouched. The Swagger UI route is mounted before this
 * middleware so its inline bootstrap script is not blocked by the CSP.
 */
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'self'"]
    }
  },
  crossOriginResourcePolicy: { policy: 'same-site' }
});

// Global limiter — a generous ceiling to blunt abuse without hurting real use.
// Disabled under test so large suites can't trip it and cause flaky failures.
const globalLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest,
  message: { success: false, message: 'Too many requests, please slow down and try again later' }
});

// Tighter limiter for auth endpoints to slow down credential-stuffing.
const authLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.authMax,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  skip: () => config.isTest,
  message: { success: false, message: 'Too many authentication attempts, please try again later' }
});

module.exports = {
  securityHeaders,
  globalLimiter,
  authLimiter,
  mongoSanitize: mongoSanitize({ replaceWith: '_' }),
  hpp: hpp()
};
