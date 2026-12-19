const express = require('express');
const cors = require('cors');
const { register, metricsMiddleware } = require('./metrics');

function createApp(db) {
  const app = express();
  const appVersion = process.env.APP_VERSION || '1.0.0';
  const environment = process.env.NODE_ENV || 'development';

  app.use(cors());
  app.use(express.json());
  app.use(metricsMiddleware);

  // Liveness probe: kiểm tra process còn sống không
  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'taskflow-backend',
      version: appVersion,
      environment,
      timestamp: new Date().toISOString(),
    });
  });

  // Readiness probe: kiểm tra đã kết nối được PostgreSQL chưa
  app.get('/ready', async (_req, res) => {
    try {
      await db.checkDbConnection();
      res.status(200).json({ status: 'ready', database: 'connected' });
    } catch (err) {
      res.status(503).json({
        status: 'not_ready',
        database: 'disconnected',
        error: err.message,
      });
    }
  });

  // Prometheus metrics endpoint
  app.get('/metrics', async (_req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });

  // GET /api/tasks - Lấy danh sách công việc
  app.get('/api/tasks', async (_req, res) => {
    try {
      const result = await db.pool.query(
        'SELECT id, title, completed, created_at FROM tasks ORDER BY id DESC'
      );
      res.json(result.rows);
    } catch (err) {
      console.error('Error fetching tasks:', err.message);
      res.status(500).json({ error: 'Failed to fetch tasks' });
    }
  });

  // POST /api/tasks - Tạo công việc mới
  app.post('/api/tasks', async (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title) {
      return res.status(400).json({ error: 'Task title is required' });
    }
    if (title.length > 255) {
      return res.status(400).json({ error: 'Task title must be <= 255 characters' });
    }

    try {
      const result = await db.pool.query(
        'INSERT INTO tasks (title) VALUES ($1) RETURNING id, title, completed, created_at',
        [title]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('Error creating task:', err.message);
      res.status(500).json({ error: 'Failed to create task' });
    }
  });

  // PATCH /api/tasks/:id - Đổi trạng thái hoàn thành
  app.patch('/api/tasks/:id', async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Invalid task id' });
    }

    const { completed } = req.body || {};
    if (typeof completed !== 'boolean') {
      return res.status(400).json({ error: 'completed must be a boolean' });
    }

    try {
      const result = await db.pool.query(
        'UPDATE tasks SET completed = $1 WHERE id = $2 RETURNING id, title, completed, created_at',
        [completed, id]
      );
      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Task not found' });
      }
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Error updating task:', err.message);
      res.status(500).json({ error: 'Failed to update task' });
    }
  });

  // DELETE /api/tasks/:id - Xóa công việc
  app.delete('/api/tasks/:id', async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Invalid task id' });
    }

    try {
      const result = await db.pool.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);
      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Task not found' });
      }
      res.status(204).send();
    } catch (err) {
      console.error('Error deleting task:', err.message);
      res.status(500).json({ error: 'Failed to delete task' });
    }
  });

  return app;
}

module.exports = { createApp };
