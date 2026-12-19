const db = require('./db');
const { createApp } = require('./app');

const PORT = parseInt(process.env.PORT || '3000', 10);
const app = createApp(db);

async function start() {
  // Retry kết nối DB khi khởi động (hữu ích khi DB container/pod lên chậm hơn backend)
  const maxRetries = 10;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await db.initDb();
      console.log('Database initialized successfully');
      break;
    } catch (err) {
      console.warn(`Database init attempt ${attempt}/${maxRetries} failed: ${err.message}`);
      if (attempt === maxRetries) {
        console.error('Could not connect to database after maximum retries');
        process.exit(1);
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`TaskFlow backend listening on port ${PORT}`);
  });

  // Graceful shutdown: rất quan trọng khi Kubernetes gửi SIGTERM để rolling update
  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Closing server gracefully...`);
    server.close(async () => {
      try {
        await db.pool.end();
        console.log('Database pool closed. Exiting.');
        process.exit(0);
      } catch (err) {
        console.error('Error closing database pool:', err.message);
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start();
