const request = require('supertest');
const app = require('../app');

/**
 * Register a fresh user and return { token, user, agent } where agent is a
 * supertest instance with the Authorization header pre-applied.
 */
async function createAuthedUser(overrides = {}) {
  const payload = {
    name: 'Test User',
    email: `user_${Date.now()}_${Math.round(Math.random() * 1e6)}@example.com`,
    password: 'Passw0rd',
    ...overrides
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  const { token, user } = res.body.data;
  return {
    token,
    user,
    auth: (method, url) => request(app)[method](url).set('Authorization', `Bearer ${token}`)
  };
}

module.exports = { app, request, createAuthedUser };
