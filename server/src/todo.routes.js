const express = require('express');
const { pool } = require('./db');

const router = express.Router();

// The React app expects "_id", so the column is renamed in the query
const SELECT = 'SELECT id AS _id, title, completed, created_at AS createdAt FROM todos';
const toTodo = (row) => ({ ...row, completed: Boolean(row.completed) });

async function findTodo(id) {
  const [rows] = await pool.execute(`${SELECT} WHERE id = ?`, [id]);
  return rows[0] && toTodo(rows[0]);
}

const validTitle = (t) => typeof t === 'string' && t.trim().length > 0 && t.trim().length <= 200;

router.param('id', (req, res, next, id) => {
  if (!/^[1-9]\d{0,8}$/.test(id)) return res.status(400).json({ error: 'Invalid id' });
  next();
});

router.get('/', async (req, res) => {
  const [rows] = await pool.query(`${SELECT} ORDER BY created_at DESC, id DESC`);
  res.json(rows.map(toTodo));
});

router.post('/', async (req, res) => {
  const title = req.body?.title;
  if (!validTitle(title)) return res.status(400).json({ error: 'Title must be 1-200 characters' });
  const [result] = await pool.execute('INSERT INTO todos (title) VALUES (?)', [title.trim()]);
  res.status(201).json(await findTodo(result.insertId));
});

router.put('/:id', async (req, res) => {
  const { title, completed } = req.body ?? {};
  if (title !== undefined && !validTitle(title)) {
    return res.status(400).json({ error: 'Title must be 1-200 characters' });
  }
  if (completed !== undefined && typeof completed !== 'boolean') {
    return res.status(400).json({ error: 'completed must be true or false' });
  }
  const todo = await findTodo(req.params.id);
  if (!todo) return res.status(404).json({ error: 'Not found' });
  await pool.execute('UPDATE todos SET title = ?, completed = ? WHERE id = ?', [
    title?.trim() ?? todo.title,
    completed ?? todo.completed,
    req.params.id,
  ]);
  res.json(await findTodo(req.params.id));
});

router.delete('/:id', async (req, res) => {
  const [result] = await pool.execute('DELETE FROM todos WHERE id = ?', [req.params.id]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

module.exports = router;
