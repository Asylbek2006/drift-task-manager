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
    category: '',
    sort: 'createdAt',
    order: 'desc',
    categories: [],
    view: 'dashboard',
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
      const err = new Error(message);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  function formatDate(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function toDateInput(iso) {
    if (!iso) return '';
    return new Date(iso).toISOString().slice(0, 10);
  }

  function handleAuthError(err) {
    if (err.status === 401) {
      showToast('Session expired, please log in again', true);
      logout();
      return true;
    }
    return false;
  }

  /* ---------- Confirm dialog (promise-based) ---------- */
  function confirmDialog({ title = 'Are you sure?', text = 'This action cannot be undone.', okLabel = 'Delete' }) {
    return new Promise((resolve) => {
      $('confirmTitle').textContent = title;
      $('confirmText').textContent = text;
      $('confirmOk').textContent = okLabel;
      $('confirmModal').classList.remove('hidden');

      const cleanup = (result) => {
        $('confirmModal').classList.add('hidden');
        $('confirmOk').onclick = null;
        $('confirmCancel').onclick = null;
        resolve(result);
      };
      $('confirmOk').onclick = () => cleanup(true);
      $('confirmCancel').onclick = () => cleanup(false);
      $('confirmModal').onclick = (e) => {
        if (e.target.id === 'confirmModal') cleanup(false);
      };
    });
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

  /* ---------- Filter persistence (Local Storage) ---------- */
  function loadSavedFilters() {
    try {
      const saved = JSON.parse(localStorage.getItem('dt_filters') || '{}');
      state.search = saved.search || '';
      state.status = saved.status || '';
      state.priority = saved.priority || '';
      state.category = saved.category || '';
      state.sort = saved.sort || 'createdAt';
      state.order = saved.order || 'desc';
      $('searchInput').value = state.search;
      $('statusFilter').value = state.status;
      $('priorityFilter').value = state.priority;
      $('sortSelect').value = `${state.sort}:${state.order}`;
    } catch {
      /* ignore corrupt storage */
    }
  }

  function persistFilters() {
    localStorage.setItem(
      'dt_filters',
      JSON.stringify({
        search: state.search,
        status: state.status,
        priority: state.priority,
        category: state.category,
        sort: state.sort,
        order: state.order
      })
    );
  }

  /* ---------- View switching ---------- */
  function showAuthView() {
    $('authView').classList.remove('hidden');
    $('dashboardView').classList.add('hidden');
    $('profileView').classList.add('hidden');
    $('mainNav').classList.add('hidden');
    $('logoutBtn').classList.add('hidden');
  }

  function setActiveNav(view) {
    document.querySelectorAll('.nav-link').forEach((l) => {
      l.classList.toggle('active', l.dataset.view === view);
    });
  }

  function showView(view) {
    state.view = view;
    $('authView').classList.add('hidden');
    $('mainNav').classList.remove('hidden');
    $('logoutBtn').classList.remove('hidden');
    $('dashboardView').classList.toggle('hidden', view !== 'dashboard');
    $('profileView').classList.toggle('hidden', view !== 'profile');
    setActiveNav(view);

    if (view === 'dashboard') {
      $('userName').textContent = state.user?.name?.split(' ')[0] || 'there';
      refreshDashboard();
    } else {
      loadProfile();
    }
  }

  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => showView(link.dataset.view));
  });

  function enterApp() {
    localStorage.setItem('dt_token', state.token);
    localStorage.setItem('dt_user', JSON.stringify(state.user));
    loadCategories().then(() => showView('dashboard'));
  }

  function logout() {
    state.token = null;
    state.user = null;
    localStorage.removeItem('dt_token');
    localStorage.removeItem('dt_user');
    showAuthView();
  }

  /* ---------- Auth tab switching ---------- */
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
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

  function isStrongPassword(pw) {
    return pw.length >= 6 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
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
    if (!isStrongPassword(password)) {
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
    try {
      const res = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: $('loginEmail').value.trim(), password: $('loginPassword').value })
      });
      state.token = res.data.token;
      state.user = res.data.user;
      showToast(`Welcome back, ${state.user.name.split(' ')[0]}!`);
      enterApp();
    } catch (err) {
      $('loginAlert').textContent = err.message;
    }
  });

  $('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('registerAlert').textContent = '';
    if (!validateRegister()) return;
    try {
      const res = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: $('registerName').value.trim(),
          email: $('registerEmail').value.trim(),
          password: $('registerPassword').value
        })
      });
      state.token = res.data.token;
      state.user = res.data.user;
      showToast(`Account created — welcome, ${state.user.name.split(' ')[0]}!`);
      enterApp();
    } catch (err) {
      $('registerAlert').textContent = err.message;
    }
  });

  $('demoLoginBtn').addEventListener('click', async () => {
    $('loginAlert').textContent = '';
    try {
      const res = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'demo@drift.app', password: 'Demo1234' })
      });
      state.token = res.data.token;
      state.user = res.data.user;
      showToast('Signed in with the demo account');
      enterApp();
    } catch {
      $('loginAlert').textContent = 'Demo account is not available on this server. Create an account instead.';
    }
  });

  $('logoutBtn').addEventListener('click', () => {
    logout();
    showToast('Logged out');
  });

  /* ---------- Categories ---------- */
  async function loadCategories() {
    try {
      const res = await api('/categories');
      state.categories = res.data.categories;
      populateCategorySelectors();
    } catch (err) {
      if (!handleAuthError(err)) showToast(err.message, true);
    }
  }

  function populateCategorySelectors() {
    const filter = $('categoryFilter');
    const modal = $('taskCategory');
    const options = state.categories.map((c) => `<option value="${c._id}">${escapeHtml(c.name)}</option>`).join('');
    filter.innerHTML = `<option value="">All categories</option>${options}`;
    modal.innerHTML = `<option value="">None</option>${options}`;
    // If the saved filter points at a category that no longer exists, reset it
    // so the list doesn't silently filter down to nothing.
    if (state.category && !state.categories.some((c) => c._id === state.category)) {
      state.category = '';
      persistFilters();
    }
    filter.value = state.category;
  }

  function renderCategoryManager() {
    const list = $('categoryList');
    if (!state.categories.length) {
      list.innerHTML = '<li class="category-empty">No categories yet. Add one above.</li>';
      return;
    }
    list.innerHTML = state.categories
      .map(
        (c) => `
      <li class="category-item" data-id="${c._id}">
        <span class="dot" style="background:${escapeHtml(c.color)}"></span>
        <span class="cat-name">${escapeHtml(c.name)}</span>
        <span class="cat-count">${c.taskCount} task${c.taskCount === 1 ? '' : 's'}</span>
        <button class="cat-delete" type="button" aria-label="Delete category" title="Delete">✕</button>
      </li>`
      )
      .join('');

    list.querySelectorAll('.cat-delete').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.closest('.category-item').dataset.id;
        const cat = state.categories.find((c) => c._id === id);
        const ok = await confirmDialog({
          title: `Delete "${cat.name}"?`,
          text: 'Tasks in this category will be kept but uncategorized.',
          okLabel: 'Delete category'
        });
        if (!ok) return;
        try {
          await api(`/categories/${id}`, { method: 'DELETE' });
          showToast('Category deleted');
          await loadCategories();
          renderCategoryManager();
        } catch (err) {
          if (!handleAuthError(err)) showToast(err.message, true);
        }
      });
    });
  }

  $('categoryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('categoryError').textContent = '';
    const name = $('categoryName').value.trim();
    if (!name) {
      $('categoryError').textContent = 'Category name is required';
      return;
    }
    try {
      await api('/categories', {
        method: 'POST',
        body: JSON.stringify({ name, color: $('categoryColor').value })
      });
      $('categoryName').value = '';
      showToast('Category added');
      await loadCategories();
      renderCategoryManager();
    } catch (err) {
      if (!handleAuthError(err)) $('categoryError').textContent = err.message;
    }
  });

  /* ---------- Dashboard: tasks + stats ---------- */
  async function refreshDashboard() {
    await Promise.all([fetchTasks(), fetchStats()]);
  }

  async function fetchStats() {
    try {
      const res = await api('/tasks/stats');
      const s = res.data;
      $('statTotal').textContent = s.total;
      $('statPending').textContent = s.status.pending;
      $('statProgress').textContent = s.status['in-progress'];
      $('statDone').textContent = s.status.completed;
      $('statOverdue').textContent = s.overdue;
      $('progressFill').style.width = `${s.completionRate}%`;
      $('progressLabel').textContent = `${s.completionRate}% complete`;
    } catch (err) {
      handleAuthError(err);
    }
  }

  async function fetchTasks() {
    const params = new URLSearchParams();
    if (state.search) params.set('search', state.search);
    if (state.status) params.set('status', state.status);
    if (state.priority) params.set('priority', state.priority);
    if (state.category) params.set('category', state.category);
    params.set('sort', state.sort);
    params.set('order', state.order);
    params.set('page', state.page);
    params.set('limit', state.limit);

    try {
      const res = await api(`/tasks?${params.toString()}`);
      renderTasks(res.data.tasks);
      renderPagination(res.data.pagination);
    } catch (err) {
      if (!handleAuthError(err)) showToast(err.message, true);
    }
  }

  // Resolve a task's category to a {name, color} object whether the API
  // returned it populated (object) or as a bare id (string).
  function resolveCategory(raw) {
    if (!raw) return null;
    if (typeof raw === 'object') return raw;
    return state.categories.find((c) => c._id === raw) || null;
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

    list.innerHTML = tasks
      .map((task) => {
        const cat = resolveCategory(task.category);
        const catChip = cat
          ? `<span class="task-cat"><span class="dot" style="background:${escapeHtml(cat.color)}"></span>${escapeHtml(cat.name)}</span>`
          : '';
        const due = task.dueDate
          ? `<span class="task-due ${task.isOverdue ? 'overdue' : ''}">⏱ ${formatDate(task.dueDate)}</span>`
          : `<span class="task-due">Created ${formatDate(task.createdAt)}</span>`;
        return `
      <article class="task-card priority-${task.priority} ${task.isOverdue ? 'is-overdue' : ''}" data-id="${task._id}" tabindex="0">
        <div class="task-card-top">
          <h3 class="task-title">${escapeHtml(task.title)}</h3>
        </div>
        ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ''}
        <div class="task-meta">
          <span class="badge badge-${task.status}">${task.status.replace('-', ' ')}</span>
          <span class="badge badge-priority-${task.priority}">${task.priority}</span>
          ${catChip}
        </div>
        <div class="task-footer">${due}</div>
      </article>`;
      })
      .join('');

    list.querySelectorAll('.task-card').forEach((card) => {
      const task = tasks.find((t) => t._id === card.dataset.id);
      card.addEventListener('click', () => openTaskModal(task));
      card.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') openTaskModal(task);
      });
    });
  }

  function renderPagination(pagination) {
    const { page, totalPages } = pagination;
    const el = $('pagination');
    if (totalPages <= 1) {
      el.innerHTML = '';
      return;
    }
    let html = `<button class="page-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>‹</button>`;
    for (let i = 1; i <= totalPages; i += 1) {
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
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });
  }

  /* ---------- Filters + sort ---------- */
  $('searchInput').addEventListener('input', (e) => {
    clearTimeout(state.debounceTimer);
    state.debounceTimer = setTimeout(() => {
      state.search = e.target.value.trim();
      state.page = 1;
      persistFilters();
      refreshDashboard();
    }, 350);
  });

  function bindFilter(id, key) {
    $(id).addEventListener('change', (e) => {
      state[key] = e.target.value;
      state.page = 1;
      persistFilters();
      refreshDashboard();
    });
  }
  bindFilter('statusFilter', 'status');
  bindFilter('priorityFilter', 'priority');
  bindFilter('categoryFilter', 'category');

  $('sortSelect').addEventListener('change', (e) => {
    const [sort, order] = e.target.value.split(':');
    state.sort = sort;
    state.order = order;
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
    $('taskDueDate').value = task && task.dueDate ? toDateInput(task.dueDate) : '';
    const catId = task && task.category ? task.category._id || task.category : '';
    $('taskCategory').value = catId || '';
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
  $('taskModal').addEventListener('click', (e) => {
    if (e.target.id === 'taskModal') closeTaskModal();
  });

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
      priority: $('taskPriority').value,
      category: $('taskCategory').value || null,
      dueDate: $('taskDueDate').value ? new Date($('taskDueDate').value).toISOString() : null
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
      await Promise.all([refreshDashboard(), loadCategories()]);
    } catch (err) {
      if (!handleAuthError(err)) $('taskAlert').textContent = err.message;
    }
  });

  $('deleteTaskBtn').addEventListener('click', async () => {
    if (!editingTaskId) return;
    const ok = await confirmDialog({ title: 'Delete this task?', text: 'This task will be permanently removed.' });
    if (!ok) return;
    try {
      await api(`/tasks/${editingTaskId}`, { method: 'DELETE' });
      showToast('Task deleted');
      closeTaskModal();
      await Promise.all([refreshDashboard(), loadCategories()]);
    } catch (err) {
      if (!handleAuthError(err)) showToast(err.message, true);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('taskModal').classList.contains('hidden')) closeTaskModal();
      if (!$('confirmModal').classList.contains('hidden')) $('confirmCancel').click();
    }
  });

  /* ---------- Profile ---------- */
  async function loadProfile() {
    try {
      const res = await api('/users/profile');
      const { user, stats } = res.data;
      state.user = user;
      localStorage.setItem('dt_user', JSON.stringify(user));

      $('profileAvatar').textContent = (user.name || 'U').charAt(0);
      $('profileName').textContent = user.name;
      $('profileEmail').textContent = user.email;
      $('profileJoined').textContent = `Member since ${formatDate(user.createdAt)}`;
      $('profileNameInput').value = user.name;
      $('profileTaskCount').textContent = stats.taskCount;
      $('profileDoneCount').textContent = stats.completedCount;
      $('profileCatCount').textContent = stats.categoryCount;

      await loadCategories();
      renderCategoryManager();
    } catch (err) {
      if (!handleAuthError(err)) showToast(err.message, true);
    }
  }

  $('nameForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('profileNameInput').value.trim();
    if (name.length < 2) {
      setFieldError('profileNameInput', 'profileNameError', 'Name must be at least 2 characters');
      return;
    }
    setFieldError('profileNameInput', 'profileNameError', '');
    try {
      const res = await api('/users/profile', { method: 'PATCH', body: JSON.stringify({ name }) });
      state.user = res.data.user;
      localStorage.setItem('dt_user', JSON.stringify(state.user));
      $('profileName').textContent = state.user.name;
      $('profileAvatar').textContent = state.user.name.charAt(0);
      showToast('Name updated');
    } catch (err) {
      if (!handleAuthError(err)) showToast(err.message, true);
    }
  });

  $('passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('passwordAlert').textContent = '';
    $('passwordAlert').classList.remove('success');
    const currentPassword = $('currentPassword').value;
    const newPassword = $('newPassword').value;

    let valid = true;
    if (!currentPassword) {
      setFieldError('currentPassword', 'currentPasswordError', 'Enter your current password');
      valid = false;
    } else setFieldError('currentPassword', 'currentPasswordError', '');
    if (!isStrongPassword(newPassword)) {
      setFieldError('newPassword', 'newPasswordError', 'Min 6 chars, with letters and numbers');
      valid = false;
    } else setFieldError('newPassword', 'newPasswordError', '');
    if (!valid) return;

    try {
      await api('/users/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword, newPassword })
      });
      $('passwordForm').reset();
      $('passwordAlert').classList.add('success');
      $('passwordAlert').textContent = 'Password updated successfully';
      showToast('Password changed');
    } catch (err) {
      if (!handleAuthError(err)) $('passwordAlert').textContent = err.message;
    }
  });

  /* ---------- Init ---------- */
  initTheme();
  loadSavedFilters();

  if (state.token && state.user) {
    loadCategories().then(() => showView('dashboard'));
  } else {
    showAuthView();
  }
})();
