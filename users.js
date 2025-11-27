const crypto = require('crypto');
const { getPool } = require('./db');

function hashPassword(pw) {
  return crypto.createHash('sha256').update(String(pw)).digest('hex');
}

async function seedAdmin() {
  const pool = getPool();
  const email = 'admin@admin';
  const res = await pool.query('SELECT id FROM users WHERE email=$1', [email]);
  if (res.rows.length === 0) {
    await pool.query(
      'INSERT INTO users (id, name, email, password, role, approved, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      ['admin', 'Administrador', email, hashPassword('123456'), 'admin', true, Date.now()]
    );
  }
}

async function registerUser({ name, email, password }) {
  const pool = getPool();
  const normalizedEmail = String(email || '').toLowerCase();
  const exists = await pool.query('SELECT id FROM users WHERE email=$1', [normalizedEmail]);
  if (exists.rows.length > 0) throw new Error('Email ya registrado');
  const id = crypto.randomUUID();
  await pool.query(
    'INSERT INTO users (id, name, email, password, role, approved, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [id, String(name || ''), normalizedEmail, hashPassword(password || ''), 'user', false, Date.now()]
  );
  return { id, name: String(name || ''), email: normalizedEmail, role: 'user', approved: false };
}

async function loginUser({ email, password }) {
  const pool = getPool();
  const normalizedEmail = String(email || '').toLowerCase();
  const res = await pool.query('SELECT id, name, email, password, role, approved FROM users WHERE email=$1', [normalizedEmail]);
  if (res.rows.length === 0) throw new Error('Usuario no encontrado');
  const u = res.rows[0];
  const ok = u.password === hashPassword(password || '');
  if (!ok) throw new Error('Contraseña incorrecta');
  return { id: u.id, name: u.name, email: u.email, role: u.role, approved: u.approved };
}

async function listUsers() {
  const pool = getPool();
  const res = await pool.query('SELECT id, name, email, role, approved FROM users ORDER BY created_at DESC');
  return res.rows;
}

async function approveUser(email) {
  const pool = getPool();
  const normalizedEmail = String(email || '').toLowerCase();
  const res = await pool.query('UPDATE users SET approved=true WHERE email=$1', [normalizedEmail]);
  if (res.rowCount === 0) throw new Error('Usuario no encontrado');
  return { ok: true };
}

async function deleteUser(id) {
  const pool = getPool();
  const res = await pool.query('DELETE FROM users WHERE id=$1', [id]);
  if (res.rowCount === 0) throw new Error('Usuario no encontrado');
  return { ok: true };
}

async function resetPasswordByAdmin(email, newPassword) {
  const pool = getPool();
  const normalizedEmail = String(email || '').toLowerCase();
  const res = await pool.query('UPDATE users SET password=$1 WHERE email=$2', [hashPassword(String(newPassword || '')), normalizedEmail]);
  if (res.rowCount === 0) throw new Error('Usuario no encontrado');
  return { ok: true };
}

module.exports = {
  seedAdmin,
  registerUser,
  loginUser,
  listUsers,
  approveUser,
  deleteUser,
  resetPasswordByAdmin,
};