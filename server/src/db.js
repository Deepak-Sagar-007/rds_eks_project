const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'todo',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'todos',
  charset: 'utf8mb4',
  connectionLimit: 10,
  connectTimeout: 5000,
  // RDS: set DB_SSL=true to encrypt and verify the server certificate
  ssl: process.env.DB_SSL === 'true' ? { ...require('aws-ssl-profiles'), verifyIdentity: true } : undefined,
});

// Creates the table on first start
async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS todos (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ) CHARACTER SET utf8mb4
  `);
}

module.exports = { pool, init };
