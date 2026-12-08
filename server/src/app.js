const path = require('path');
const fs = require('fs');
const express = require('express');
const { pool } = require('./db');
const todoRoutes = require('./todo.routes');

const app = express();
app.disable('x-powered-by');
app.use(express.json());

// Liveness: is the process running?
app.get('/api/live', (req, res) => res.json({ status: 'ok' }));

// Readiness: can the app reach the database?
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'db-disconnected' });
  }
});

app.use('/api/todos', todoRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// In the Docker image the built React app is copied to ../public
const publicDir = path.join(__dirname, '..', 'public');
if (fs.existsSync(publicDir)) app.use(express.static(publicDir));

// Express 5 forwards errors from async handlers here
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message });
});

module.exports = app;
