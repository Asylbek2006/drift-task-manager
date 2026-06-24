(function () {
  'use strict';

  const API_BASE = '/api';

  const state = {
    token: localStorage.getItem('dt_token') || null,
    user: JSON.parse(localStorage.getItem('dt_user') || 'null'),
    page: 1,
    limit: 9,
    search: '',
    status: '',
    priority: '',
    debounceTimer: null
  };

  /* ---------- Helpers ---------- */
  const $ = (id) => document.getElementById(id);

  function showToast(message, isError) {
    const toast = $('toast');
    toast.textContent = message;
    toast.style.borderColor = isError ? 'var(--danger)' : 'var(--border)';
    toast.classList.remove('hidden');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.add('hidden'), 3000);
  }

  async function api(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    let data;
    try {
      data = await res.json();
    } catch {
      data = {};
    }

    if (!res.ok) {
      const message = data.message || (data.errors && data.errors.join(', ')) || 'Request failed';
      throw new Error(message);
    }
    return data;
  }

  /* ---------- Theme (Local Storage) ---------- */
  function initTheme() {
    const saved = localStorage.getItem('dt_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    $('themeIcon').textContent = saved === 'dark' ? '◑' : '◐';
  }

  $('themeToggle').addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('dt_theme', next);
    $('themeIcon').textContent = next === 'dark' ? '◑' : '◐';
  });

  /* ---------- Last filter persistence (Local Storage) ---------- */
  function loadSavedFilters() {
    try {
      const saved = JSON.parse(localStorage.getItem('dt_filters') || '{}');
      state.search = saved.search || '';
      state.status = saved.status || '';
      state.priority = saved.priority || '';
      $('searchInput').value = state.search;
      $('statusFilter').value = state.status;
      $('priorityFilter').value = state.priority;
    } catch {
      /* ignore corrupt storage */
    }
  }

  function persistFilters() {
    localStorage.setItem('dt_filters', JSON.stringify({
      search: state.search,
      status: state.status,
      priority: state.priority
    }));
  }

  /* ---------- View switching ---------- */
  function showAuthView() {
    $('authView').classList.remove('hidden');
    $('dashboardView').classList.add('hidden');
    $('logoutBtn').classList.add('hidden');
  }

  function showDashboardView() {
    $('authView').classList.add('hidden');
    $('dashboardView').classList.remove('hidden');
    $('logoutBtn').classList.remove('hidden');
    $('userName').textContent = state.user?.name?.split(' ')[0] || 'there';
    fetchTasks();
  }

  /* ---------- Auth tab switching ---------- */
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      const isLogin = tab.dataset.tab === 'login';
      $('loginForm').classList.toggle('hidden', !isLogin);
      $('registerForm').classList.toggle('hidden', isLogin);
      $('authTitle').textContent = isLogin ? 'Welcome back' : 'Create your account';
      $('authSubtitle').textContent = isLogin
        ? 'Log in to pick up where your tasks left off.'
        : 'Set up Drift in a few seconds — no credit card, no spam.';
    });
  });

  /* ---------- Validation helpers ---------- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function setFieldError(inputId, errorId, message) {
    $(errorId).textContent = message || '';
    $(inputId).classList.toggle('invalid', Boolean(message));
  }

  function validateLogin() {
    let valid = true;
    const email = $('loginEmail').value.trim();
    const password = $('loginPassword').value;

    if (!EMAIL_RE.test(email)) {
      setFieldError('loginEmail', 'loginEmailError', 'Enter a valid email address');
      valid = false;
    } else setFieldError('loginEmail', 'loginEmailError', '');

    if (!password) {
      setFieldError('loginPassword', 'loginPasswordError', 'Password is required');
      valid = false;
    } else setFieldError('loginPassword', 'loginPasswordError', '');

    return valid;
  }

  function validateRegister() {
    let valid = true;
    const name = $('registerName').value.trim();
    const email = $('registerEmail').value.trim();
    const password = $('registerPassword').value;

    if (name.length < 2) {
      setFieldError('registerName', 'registerNameError', 'Name must be at least 2 characters');
      valid = false;
    } else setFieldError('registerName', 'registerNameError', '');

    if (!EMAIL_RE.test(email)) {
      setFieldError('registerEmail', 'registerEmailError', 'Enter a valid email address');
      valid = false;
    } else setFieldError('registerEmail', 'registerEmailError', '');

    const passwordOk = password.length >= 6 && /[A-Za-z]/.test(password) && /\d/.test(password);
    if (!passwordOk) {
      setFieldError('registerPassword', 'registerPasswordError', 'Min 6 chars, with letters and numbers');
      valid = false;
    } else setFieldError('registerPassword', 'registerPasswordError', '');

    return valid;
  }

  /* ---------- Auth submit handlers ---------- */
  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('loginAlert').textContent = '';
    if (!validateLogin()) return;

    const email = $('loginEmail').value.trim();
    const password = $('loginPassword').value;

    try {
      const res = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      state.token = res.data.token;
      state.user = res.data.user;
      localStorage.setItem('dt_token', state.token);
      localStorage.setItem('dt_user', JSON.stringify(state.user));
      showToast(`Welcome back, ${state.user.name.split(' ')[0]}!`);
      showDashboardView();
    } catch (err) {
      $('loginAlert').textContent = err.message;
    }
  });

  $('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('registerAlert').textContent = '';
    if (!validateRegister()) return;

    const name = $('registerName').value.trim();
    const email = $('registerEmail').value.trim();
    const password = $('registerPassword').value;

    try {
      const res = await api('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
      state.token = res.data.token;
      state.user = res.data.user;
      localStorage.setItem('dt_token', state.token);
      localStorage.setItem('dt_user', JSON.stringify(state.user));
      showToast(`Account created — welcome, ${state.user.name.split(' ')[0]}!`);
      showDashboardView();
    } catch (err) {
      $('registerAlert').textContent = err.message;
    }
  });

  $('logoutBtn').addEventListener('click', () => {
    state.token = null;
    state.user = null;
    localStorage.removeItem('dt_token');
    localStorage.removeItem('dt_user');
    showAuthView();
    showToast('Logged out');
  });

  /* ---------- Task fetching & rendering ---------- */
  async function fetchTasks() {
    const params = new URLSearchParams();
    if (state.search) params.set('search', state.search);
    if (state.status) params.set('status', state.status);
    if (state.priority) params.set('priority', state.priority);
    params.set('page', state.page);
    params.set('limit', state.limit);

    try {
      const res = await api(`/tasks?${params.toString()}`);
      renderTasks(res.data.tasks);
      renderStats(res.data.tasks, res.data.pagination.total);
      renderPagination(res.data.pagination);
    } catch (err) {
      if (err.message.toLowerCase().includes('token')) {
        showToast('Session expired, please log in again', true);
        $('logoutBtn').click();
      } else {
        showToast(err.message, true);
      }
    }
  }

  function renderStats(tasks, total) {
    $('statTotal').textContent = total;
    $('statPending').textContent = tasks.filter((t) => t.status === 'pending').length;
    $('statProgress').textContent = tasks.filter((t) => t.status === 'in-progress').length;
    $('statDone').textContent = tasks.filter((t) => t.status === 'completed').length;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function renderTasks(tasks) {
    const list = $('taskList');
    const empty = $('emptyState');

    if (!tasks.length) {
      list.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    list.innerHTML = tasks.map((task) => `
      <article class="task-card priority-${task.priority}" data-id="${task._id}" tabindex="0">
        <div class="task-card-top">
          <h3 class="task-title">${escapeHtml(task.title)}</h3>
        </div>
        ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ''}
        <div class="task-meta">
          <span class="badge badge-${task.status}">${task.status.replace('-', ' ')}</span>
          <span class="badge badge-priority-${task.priority}">${task.priority}</span>
        </div>
        <span class="task-date">Created ${formatDate(task.createdAt)}</span>
      </article>
    `).join('');

    list.querySelectorAll('.task-card').forEach((card) => {
      card.addEventListener('click', () => openTaskModal(tasks.find((t) => t._id === card.dataset.id)));
      card.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') openTaskModal(tasks.find((t) => t._id === card.dataset.id));
      });
    });
  }

  function renderPagination(pagination) {
    const { page, totalPages } = pagination;
    const el = $('pagination');
    if (totalPages <= 1) { el.innerHTML = ''; return; }

    let html = `<button class="page-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>‹</button>`;
    for (let i = 1; i <= totalPages; i++) {
      html += `<button class="page-btn ${i === page ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    html += `<button class="page-btn" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>›</button>`;
    el.innerHTML = html;

    el.querySelectorAll('.page-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.dataset.page, 10);
        if (p >= 1 && p <= totalPages) {
          state.page = p;
          fetchTasks();
        }
      });
    });
  }

  /* ---------- Filters ---------- */
  $('searchInput').addEventListener('input', (e) => {
    clearTimeout(state.debounceTimer);
    state.debounceTimer = setTimeout(() => {
      state.search = e.target.value.trim();
      state.page = 1;
      persistFilters();
      fetchTasks();
    }, 350);
  });

  $('statusFilter').addEventListener('change', (e) => {
    state.status = e.target.value;
    state.page = 1;
    persistFilters();
    fetchTasks();
  });

  $('priorityFilter').addEventListener('change', (e) => {
    state.priority = e.target.value;
    state.page = 1;
    persistFilters();
    fetchTasks();
  });

  /* ---------- Task modal ---------- */
  let editingTaskId = null;

  function openTaskModal(task) {
    editingTaskId = task ? task._id : null;
    $('modalTitle').textContent = task ? 'Edit task' : 'New task';
    $('taskTitle').value = task ? task.title : '';
    $('taskDescription').value = task ? task.description || '' : '';
    $('taskStatus').value = task ? task.status : 'pending';
    $('taskPriority').value = task ? task.priority : 'medium';
    $('taskAlert').textContent = '';
    setFieldError('taskTitle', 'taskTitleError', '');
    $('deleteTaskBtn').classList.toggle('hidden', !task);
    $('taskModal').classList.remove('hidden');
    $('taskTitle').focus();
  }

  function closeTaskModal() {
    $('taskModal').classList.add('hidden');
    editingTaskId = null;
  }

  $('newTaskBtn').addEventListener('click', () => openTaskModal(null));
  $('closeModalBtn').addEventListener('click', closeTaskModal);
  $('cancelTaskBtn').addEventListener('click', closeTaskModal);
  $('taskModal').addEventListener('click', (e) => { if (e.target.id === 'taskModal') closeTaskModal(); });

  $('taskForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = $('taskTitle').value.trim();

    if (!title) {
      setFieldError('taskTitle', 'taskTitleError', 'Title is required');
      return;
    }
    setFieldError('taskTitle', 'taskTitleError', '');

    const payload = {
      title,
      description: $('taskDescription').value.trim(),
      status: $('taskStatus').value,
      priority: $('taskPriority').value
    };

    try {
      if (editingTaskId) {
        await api(`/tasks/${editingTaskId}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Task updated');
      } else {
        await api('/tasks', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Task created');
      }
      closeTaskModal();
      fetchTasks();
    } catch (err) {
      $('taskAlert').textContent = err.message;
    }
  });

  $('deleteTaskBtn').addEventListener('click', async () => {
    if (!editingTaskId) return;
    if (!confirm('Delete this task permanently?')) return;

    try {
      await api(`/tasks/${editingTaskId}`, { method: 'DELETE' });
      showToast('Task deleted');
      closeTaskModal();
      fetchTasks();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('taskModal').classList.contains('hidden')) closeTaskModal();
  });

  /* ---------- Init ---------- */
  initTheme();
  loadSavedFilters();

  if (state.token && state.user) {
    showDashboardView();
  } else {
    showAuthView();
  }
})();
