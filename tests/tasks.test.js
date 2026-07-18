const { createAuthedUser } = require('./helpers');

async function makeTask(auth, body = {}) {
  const res = await auth('post', '/api/tasks').send({ title: 'Task', ...body });
  return res.body.data.task;
}

describe('Tasks', () => {
  it('creates a task with defaults', async () => {
    const { auth } = await createAuthedUser();
    const res = await auth('post', '/api/tasks').send({ title: 'Write tests' });

    expect(res.status).toBe(201);
    expect(res.body.data.task.title).toBe('Write tests');
    expect(res.body.data.task.status).toBe('pending');
    expect(res.body.data.task.priority).toBe('medium');
  });

  it('rejects a task with no title', async () => {
    const { auth } = await createAuthedUser();
    const res = await auth('post', '/api/tasks').send({ description: 'no title' });
    expect(res.status).toBe(400);
  });

  it('sets completedAt when status becomes completed', async () => {
    const { auth } = await createAuthedUser();
    const task = await makeTask(auth);
    const res = await auth('put', `/api/tasks/${task._id}`).send({ status: 'completed' });

    expect(res.status).toBe(200);
    expect(res.body.data.task.status).toBe('completed');
    expect(res.body.data.task.completedAt).not.toBeNull();
  });

  it('flags overdue tasks via the isOverdue virtual', async () => {
    const { auth } = await createAuthedUser();
    const past = new Date(Date.now() - 86400000).toISOString();
    const task = await makeTask(auth, { dueDate: past });
    expect(task.isOverdue).toBe(true);
  });

  describe('listing: search, filter, sort, pagination', () => {
    it('filters by status', async () => {
      const { auth } = await createAuthedUser();
      await makeTask(auth, { title: 'A', status: 'pending' });
      await makeTask(auth, { title: 'B', status: 'completed' });

      const res = await auth('get', '/api/tasks?status=completed');
      expect(res.body.data.tasks).toHaveLength(1);
      expect(res.body.data.tasks[0].title).toBe('B');
    });

    it('searches by keyword in title/description', async () => {
      const { auth } = await createAuthedUser();
      await makeTask(auth, { title: 'Deploy to Render' });
      await makeTask(auth, { title: 'Buy milk' });

      const res = await auth('get', '/api/tasks?search=render');
      expect(res.body.data.tasks).toHaveLength(1);
      expect(res.body.data.tasks[0].title).toBe('Deploy to Render');
    });

    it('paginates results', async () => {
      const { auth } = await createAuthedUser();
      for (let i = 0; i < 15; i += 1) await makeTask(auth, { title: `T${i}` });

      const res = await auth('get', '/api/tasks?page=2&limit=10');
      expect(res.body.data.tasks).toHaveLength(5);
      expect(res.body.data.pagination.total).toBe(15);
      expect(res.body.data.pagination.totalPages).toBe(2);
      expect(res.body.data.pagination.page).toBe(2);
    });

    it('sorts by priority descending (high first)', async () => {
      const { auth } = await createAuthedUser();
      await makeTask(auth, { title: 'low', priority: 'low' });
      await makeTask(auth, { title: 'high', priority: 'high' });
      await makeTask(auth, { title: 'medium', priority: 'medium' });

      const res = await auth('get', '/api/tasks?sort=priority&order=desc');
      const order = res.body.data.tasks.map((t) => t.priority);
      expect(order).toEqual(['high', 'medium', 'low']);
    });

    it('filters overdue tasks', async () => {
      const { auth } = await createAuthedUser();
      await makeTask(auth, { title: 'overdue', dueDate: new Date(Date.now() - 86400000).toISOString() });
      await makeTask(auth, { title: 'future', dueDate: new Date(Date.now() + 86400000).toISOString() });

      const res = await auth('get', '/api/tasks?overdue=true');
      expect(res.body.data.tasks).toHaveLength(1);
      expect(res.body.data.tasks[0].title).toBe('overdue');
    });
  });

  describe('isolation between users', () => {
    it('does not return another user\'s tasks', async () => {
      const a = await createAuthedUser();
      const b = await createAuthedUser();
      await makeTask(a.auth, { title: 'secret' });

      const res = await b.auth('get', '/api/tasks');
      expect(res.body.data.tasks).toHaveLength(0);
    });

    it('returns 404 updating a task you do not own', async () => {
      const a = await createAuthedUser();
      const b = await createAuthedUser();
      const task = await makeTask(a.auth);

      const res = await b.auth('put', `/api/tasks/${task._id}`).send({ title: 'hacked' });
      expect(res.status).toBe(404);
    });
  });

  describe('stats', () => {
    it('aggregates counts across all pages', async () => {
      const { auth } = await createAuthedUser();
      await makeTask(auth, { status: 'pending' });
      await makeTask(auth, { status: 'completed' });
      await makeTask(auth, { status: 'completed' });

      const res = await auth('get', '/api/tasks/stats');
      expect(res.status).toBe(200);
      expect(res.body.data.total).toBe(3);
      expect(res.body.data.status.completed).toBe(2);
      expect(res.body.data.completionRate).toBe(67);
    });
  });

  it('deletes a task', async () => {
    const { auth } = await createAuthedUser();
    const task = await makeTask(auth);
    const del = await auth('delete', `/api/tasks/${task._id}`);
    expect(del.status).toBe(200);

    const get = await auth('get', `/api/tasks/${task._id}`);
    expect(get.status).toBe(404);
  });
});
