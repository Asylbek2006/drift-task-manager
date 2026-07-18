const { app, request, createAuthedUser } = require('./helpers');

describe('Auth', () => {
  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a token', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Alice', email: 'alice@example.com', password: 'Passw0rd' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.email).toBe('alice@example.com');
      // password must never be returned
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('rejects a weak password', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'bob@example.com', password: 'short' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors.length).toBeGreaterThan(0);
    });

    it('rejects an invalid email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'not-an-email', password: 'Passw0rd' });

      expect(res.status).toBe(400);
    });

    it('rejects a duplicate email with 409', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Carol', email: 'carol@example.com', password: 'Passw0rd' });
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Carol 2', email: 'carol@example.com', password: 'Passw0rd' });

      expect(res.status).toBe(409);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with correct credentials', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Dave', email: 'dave@example.com', password: 'Passw0rd' });
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'dave@example.com', password: 'Passw0rd' });

      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeDefined();
    });

    it('rejects a wrong password with 401', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Eve', email: 'eve@example.com', password: 'Passw0rd' });
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'eve@example.com', password: 'WrongPass1' });

      expect(res.status).toBe(401);
    });
  });

  describe('Protected routes', () => {
    it('rejects a request with no token', async () => {
      const res = await request(app).get('/api/tasks');
      expect(res.status).toBe(401);
    });

    it('rejects a request with a malformed token', async () => {
      const res = await request(app).get('/api/tasks').set('Authorization', 'Bearer nonsense');
      expect(res.status).toBe(401);
    });

    it('allows a request with a valid token', async () => {
      const { auth } = await createAuthedUser();
      const res = await auth('get', '/api/tasks');
      expect(res.status).toBe(200);
    });
  });
});
