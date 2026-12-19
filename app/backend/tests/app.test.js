const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

describe('TaskFlow Backend API', () => {
  let server;
  let baseUrl;

  // Mock database để unit test chạy nhanh trong CI mà không cần PostgreSQL thật
  const mockTasks = [
    { id: 1, title: 'Learn Docker', completed: false, created_at: '2026-01-01T00:00:00Z' },
  ];

  const mockDb = {
    checkDbConnection: async () => true,
    pool: {
      query: async (sql, params = []) => {
        if (sql.startsWith('SELECT')) {
          return { rows: mockTasks };
        }
        if (sql.startsWith('INSERT')) {
          const newTask = {
            id: mockTasks.length + 1,
            title: params[0],
            completed: false,
            created_at: new Date().toISOString(),
          };
          mockTasks.unshift(newTask);
          return { rows: [newTask] };
        }
        return { rows: [], rowCount: 0 };
      },
    },
  };

  before(async () => {
    const app = createApp(mockDb);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET /health returns 200 ok', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'taskflow-backend');
  });

  it('GET /ready returns 200 when database is reachable', async () => {
    const res = await fetch(`${baseUrl}/ready`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ready');
  });

  it('GET /metrics exposes Prometheus metrics', async () => {
    const res = await fetch(`${baseUrl}/metrics`);
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.match(text, /taskflow_http_requests_total/);
  });

  it('GET /api/tasks returns task list', async () => {
    const res = await fetch(`${baseUrl}/api/tasks`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body));
    assert.equal(body[0].title, 'Learn Docker');
  });

  it('POST /api/tasks validates empty title', async () => {
    const res = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ' }),
    });
    assert.equal(res.status, 400);
  });

  it('POST /api/tasks creates a new task', async () => {
    const res = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Setup ArgoCD' }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.title, 'Setup ArgoCD');
    assert.equal(body.completed, false);
  });
});
