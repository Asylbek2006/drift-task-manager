const { request, app, createAuthedUser } = require('./helpers');

describe('User profile', () => {
  it('returns the profile with account stats', async () => {
    const { auth } = await createAuthedUser();
    await auth('post', '/api/tasks').send({ title: 'a', status: 'completed' });
    await auth('post', '/api/tasks').send({ title: 'b' });

    const res = await auth('get', '/api/users/profile');
    expect(res.status).toBe(200);
    expect(res.body.data.stats.taskCount).toBe(2);
    expect(res.body.data.stats.completedCount).toBe(1);
  });

  it('updates the display name', async () => {
    const { auth } = await createAuthedUser();
    const res = await auth('patch', '/api/users/profile').send({ name: 'New Name' });
    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe('New Name');
  });

  it('changes the password after verifying the current one', async () => {
    const { auth, user } = await createAuthedUser({ password: 'Passw0rd' });

    const bad = await auth('patch', '/api/users/password').send({
      currentPassword: 'Wrong123',
      newPassword: 'NewPass1'
    });
    expect(bad.status).toBe(400);

    const ok = await auth('patch', '/api/users/password').send({
      currentPassword: 'Passw0rd',
      newPassword: 'NewPass1'
    });
    expect(ok.status).toBe(200);

    // old password no longer works, new one does
    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'Passw0rd' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'NewPass1' });
    expect(newLogin.status).toBe(200);
  });
});

describe('Health & docs', () => {
  it('reports health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.db).toBe('connected');
  });

  it('serves the OpenAPI json', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
  });

  it('returns 404 for unknown api routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
  });
});
