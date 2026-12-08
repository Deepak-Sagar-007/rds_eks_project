const { test, before, after } = require('node:test');
const assert = require('node:assert');

// Point at a closed port: these tests run without a database
process.env.DB_PORT = '1';
const app = require('../src/app');
const { pool } = require('../src/db');

let server;
let base;

before(() => new Promise((resolve) => {
  server = app.listen(0, () => {
    base = `http://127.0.0.1:${server.address().port}`;
    resolve();
  });
}));
after(async () => {
  server.close();
  await pool.end();
});

const check = (name, path, status, options) =>
  test(name, async () => {
    const res = await fetch(`${base}${path}`, options);
    assert.strictEqual(res.status, status);
  });

check('live is 200', '/api/live', 200);
check('health is 503 without a database', '/api/health', 503);
check('invalid id is 400', '/api/todos/abc', 400, { method: 'DELETE' });
check('empty title is 400', '/api/todos', 400, { method: 'POST' });
check('unknown API route is 404', '/api/nope', 404);
