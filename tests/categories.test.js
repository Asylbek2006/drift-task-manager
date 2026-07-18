const { createAuthedUser } = require('./helpers');

describe('Categories', () => {
  it('creates a category', async () => {
    const { auth } = await createAuthedUser();
    const res = await auth('post', '/api/categories').send({ name: 'Work', color: '#2563a8' });

    expect(res.status).toBe(201);
    expect(res.body.data.category.name).toBe('Work');
  });

  it('rejects an invalid color', async () => {
    const { auth } = await createAuthedUser();
    const res = await auth('post', '/api/categories').send({ name: 'Bad', color: 'blue' });
    expect(res.status).toBe(400);
  });

  it('rejects a duplicate category name with 409', async () => {
    const { auth } = await createAuthedUser();
    await auth('post', '/api/categories').send({ name: 'Work' });
    const res = await auth('post', '/api/categories').send({ name: 'Work' });
    expect(res.status).toBe(409);
  });

  it('returns categories with a live task count', async () => {
    const { auth } = await createAuthedUser();
    const cat = (await auth('post', '/api/categories').send({ name: 'Study' })).body.data.category;
    await auth('post', '/api/tasks').send({ title: 'Read', category: cat._id });

    const res = await auth('get', '/api/categories');
    expect(res.body.data.categories[0].taskCount).toBe(1);
  });

  it('prevents assigning a task to another user\'s category', async () => {
    const a = await createAuthedUser();
    const b = await createAuthedUser();
    const cat = (await a.auth('post', '/api/categories').send({ name: 'Mine' })).body.data.category;

    const res = await b.auth('post', '/api/tasks').send({ title: 'x', category: cat._id });
    expect(res.status).toBe(400);
  });

  it('returns the category populated (name + color) in the task list', async () => {
    const { auth } = await createAuthedUser();
    const cat = (await auth('post', '/api/categories').send({ name: 'Work', color: '#2563a8' })).body
      .data.category;
    await auth('post', '/api/tasks').send({ title: 'Report', category: cat._id });

    const res = await auth('get', '/api/tasks');
    expect(res.body.data.tasks[0].category).toMatchObject({ name: 'Work', color: '#2563a8' });
  });

  it('detaches the category from tasks when it is deleted', async () => {
    const { auth } = await createAuthedUser();
    const cat = (await auth('post', '/api/categories').send({ name: 'Temp' })).body.data.category;
    const task = (await auth('post', '/api/tasks').send({ title: 'x', category: cat._id })).body.data.task;

    await auth('delete', `/api/categories/${cat._id}`);

    const res = await auth('get', `/api/tasks/${task._id}`);
    expect(res.body.data.task.category).toBeNull();
  });
});
