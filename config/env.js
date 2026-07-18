require('dotenv').config();

/**
 * Centralised, validated environment configuration.
 * Fails fast on boot if a required variable is missing in production so we
 * never deploy a half-configured server.
 */
const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';
const isTest = NODE_ENV === 'test';

const config = {
  env: NODE_ENV,
  isProd,
  isTest,
  port: parseInt(process.env.PORT, 10) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },
  clientOrigin: process.env.CLIENT_ORIGIN || '*',
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 300,
    authMax: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 20
  }
};

/**
 * Validate required configuration. Skipped during tests, where the in-memory
 * Mongo server and a fixed secret are injected by the test harness.
 */
function validateConfig() {
  if (isTest) return;

  const missing = [];
  if (!config.mongoUri) missing.push('MONGO_URI');
  if (!config.jwt.secret) missing.push('JWT_SECRET');

  if (missing.length) {
    console.error(`FATAL: missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  if (isProd && config.jwt.secret && config.jwt.secret.length < 32) {
    console.warn('WARNING: JWT_SECRET is short. Use a long random string (>= 32 chars) in production.');
  }
}

module.exports = { config, validateConfig };
