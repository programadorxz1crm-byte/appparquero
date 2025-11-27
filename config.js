const { getPool } = require('./db');

async function getConfig() {
  const pool = getPool();
  const res = await pool.query('SELECT background_url AS "backgroundUrl" FROM config WHERE id=$1', ['main']);
  const row = res.rows[0] || { backgroundUrl: '' };
  return row;
}

async function setBackgroundUrl(url) {
  const pool = getPool();
  await pool.query('UPDATE config SET background_url=$1 WHERE id=$2', [String(url || ''), 'main']);
  return getConfig();
}

module.exports = { getConfig, setBackgroundUrl };