const statusBadge = document.getElementById('status-badge');
const statusText = document.getElementById('status-text');
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskList = document.getElementById('task-list');
const taskCount = document.getElementById('task-count');

async function checkHealth() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) throw new Error('API unhealthy');
    const data = await res.json();
    statusBadge.className = 'status-badge healthy';
    statusText.textContent = `v${data.version} • ${data.environment}`;
  } catch {
    statusBadge.className = 'status-badge error';
    statusText.textContent = 'API disconnected';
  }
}

async function loadTasks() {
  try {
    const res = await fetch('/api/tasks');
    if (!res.ok) throw new Error('Failed to load tasks');
    const tasks = await res.json();
    renderTasks(tasks);
  } catch {
    taskList.innerHTML = '<li class="empty">Không thể tải danh sách công việc.</li>';
  }
}

function renderTasks(tasks) {
  taskCount.textContent = `${tasks.length} tasks`;
  if (tasks.length === 0) {
    taskList.innerHTML = '<li class="empty">Chưa có công việc nào. Thêm 1 task để thử nhé!</li>';
    return;
  }

  taskList.innerHTML = '';
  for (const task of tasks) {
    const li = document.createElement('li');
    li.className = `task-item${task.completed ? ' completed' : ''}`;

    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTask(task.id, checkbox.checked));

    const span = document.createElement('span');
    span.textContent = task.title;

    label.appendChild(checkbox);
    label.appendChild(span);

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.textContent = 'Xóa';
    delBtn.addEventListener('click', () => deleteTask(task.id));

    li.appendChild(label);
    li.appendChild(delBtn);
    taskList.appendChild(li);
  }
}

async function addTask(title) {
  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  if (res.ok) {
    taskInput.value = '';
    await loadTasks();
  }
}

async function toggleTask(id, completed) {
  await fetch(`/api/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed }),
  });
  await loadTasks();
}

async function deleteTask(id) {
  await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
  await loadTasks();
}

taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = taskInput.value.trim();
  if (title) {
    await addTask(title);
  }
});

checkHealth();
loadTasks();
