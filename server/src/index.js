const app = require('./app');
const { pool, init } = require('./db');

const PORT = process.env.PORT || 5000;

async function start() {
  await init();
  const server = app.listen(PORT, () => console.log(`API listening on port ${PORT}`));

  const shutdown = () => server.close(() => pool.end().then(() => process.exit(0)));
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('Startup failed:', err.code || '', err.message);
  process.exit(1);
});
