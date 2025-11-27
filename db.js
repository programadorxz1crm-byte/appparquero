const { Pool } = require('pg');
const fs = require('fs');

const DATABASE_URL = process.env.DATABASE_URL || '';

let pool;
function getPool() {
  if (!pool) {
    if (!DATABASE_URL) {
      throw new Error('DATABASE_URL no definido. Configura la variable en el entorno.');
    }
    pool = new Pool({ connectionString: DATABASE_URL });
  }
  return pool;
}

async function migrate() {
  const sql = `
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      approved BOOLEAN NOT NULL DEFAULT FALSE,
      created_at BIGINT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      plate TEXT PRIMARY KEY,
      ingreso TEXT DEFAULT '',
      salida TEXT DEFAULT '',
      estado TEXT DEFAULT '',
      updated_at BIGINT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS config (
      id TEXT PRIMARY KEY,
      background_url TEXT DEFAULT ''
    );

    INSERT INTO config (id, background_url)
    VALUES ('main', '')
    ON CONFLICT (id) DO NOTHING;
  `;
  const client = await getPool().connect();
  try {
    await client.query(sql);
  } finally {
    client.release();
  }
}

module.exports = { getPool, migrate };