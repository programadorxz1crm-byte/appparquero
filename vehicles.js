const XLSX = require('xlsx');
const { getPool } = require('./db');

function normalizePlate(p) {
  return String(p || '').trim().toUpperCase();
}

async function uploadExcel(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  const mapped = rows.map(r => ({
    plate: normalizePlate(r.placa || r.plate || r.PLACA || r.Plate),
    ingreso: String(r.ingreso || r.Ingreso || r.INGRESO || ''),
    salida: String(r.salida || r.Salida || r.SALIDA || ''),
    estado: String(r.estado || r.Estado || r.ESTADO || '').trim(),
    updatedAt: Date.now(),
  })).filter(x => x.plate);

  const pool = getPool();
  const client = await pool.connect();
  try {
    for (const v of mapped) {
      await client.query(
        `INSERT INTO vehicles (plate, ingreso, salida, estado, updated_at)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (plate)
         DO UPDATE SET ingreso=EXCLUDED.ingreso, salida=EXCLUDED.salida, estado=EXCLUDED.estado, updated_at=EXCLUDED.updated_at`,
        [v.plate, v.ingreso, v.salida, v.estado, v.updatedAt]
      );
    }
  } finally {
    client.release();
  }
  return { count: mapped.length };
}

async function uploadExcelBase64(base64) {
  const buf = Buffer.from(String(base64 || ''), 'base64');
  return uploadExcel(buf);
}

async function searchByPlate(query) {
  const pool = getPool();
  const q = `%${normalizePlate(query)}%`;
  const res = await pool.query('SELECT plate, ingreso, salida, estado, updated_at AS "updatedAt" FROM vehicles WHERE plate LIKE $1 ORDER BY updated_at DESC', [q]);
  return res.rows;
}

module.exports = {
  uploadExcel,
  uploadExcelBase64,
  searchByPlate,
};