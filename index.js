const express = require("express");
const cors = require("cors");
const multer = require("multer");
const jwt = require("jsonwebtoken");
require("dotenv").config({ path: require("path").join(__dirname, ".env") });

const { migrate } = require('./db');
const { seedAdmin, registerUser, loginUser, listUsers, approveUser, deleteUser, resetPasswordByAdmin } = require("./users");
const { uploadExcel, uploadExcelBase64, searchByPlate } = require("./vehicles");
const { getConfig, setBackgroundUrl } = require("./config");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
const upload = multer({ storage: multer.memoryStorage() });

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || "parqueaderojl-secret";

function issueToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role, approved: user.approved }, JWT_SECRET, { expiresIn: "7d" });
}

function authMiddleware(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Token requerido" });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { return res.status(401).json({ error: "Token inválido" }); }
}

function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Solo admin" });
  next();
}

app.get("/status", async (req, res) => {
  res.json({ ok: true, service: "Parqueadero JL Backend", time: new Date().toISOString() });
});

app.post("/auth/register", async (req, res) => {
  try { const u = await registerUser(req.body || {}); res.json({ ok: true, user: u }); }
  catch (e) { res.status(400).json({ error: e.message }); }
});

app.post("/auth/login", async (req, res) => {
  try { const u = await loginUser(req.body || {}); const token = issueToken(u); res.json({ ok: true, token, user: u }); }
  catch (e) { res.status(400).json({ error: e.message }); }
});

app.get("/me", authMiddleware, async (req, res) => {
  res.json({ ok: true, user: req.user });
});

// Admin usuarios
app.get("/admin/users", authMiddleware, adminOnly, async (req, res) => {
  try { const items = await listUsers(); res.json({ ok: true, items }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/admin/users/approve", authMiddleware, adminOnly, async (req, res) => {
  try { const { email } = req.body || {}; if (!email) return res.status(400).json({ error: "email requerido" }); const r = await approveUser(email); res.json(r); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete("/admin/users/:id", authMiddleware, adminOnly, async (req, res) => {
  try { const r = await deleteUser(req.params.id); res.json(r); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/admin/reset-password", authMiddleware, adminOnly, async (req, res) => {
  try { const { email, newPassword } = req.body || {}; if (!email || !newPassword) return res.status(400).json({ error: "email y newPassword requeridos" }); const r = await resetPasswordByAdmin(email, newPassword); res.json(r); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// Vehículos
app.post("/admin/vehicles/upload", authMiddleware, adminOnly, upload.single("file"), async (req, res) => {
  try { const file = req.file; if (!file) return res.status(400).json({ error: "file requerido (xlsx)" }); const r = await uploadExcel(file.buffer); res.json({ ok: true, ...r }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/admin/vehicles/upload-base64", authMiddleware, adminOnly, async (req, res) => {
  try { const { base64 } = req.body || {}; if (!base64) return res.status(400).json({ error: "base64 requerido" }); const r = await uploadExcelBase64(base64); res.json({ ok: true, ...r }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.get("/vehicles", async (req, res) => {
  try { const q = req.query.plate || req.query.q || ""; if (!q) return res.status(400).json({ error: "plate/q requerido" }); const items = await searchByPlate(q); res.json({ ok: true, items }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// Config
app.get("/config", async (req, res) => {
  try { const cfg = await getConfig(); res.json({ ok: true, config: cfg }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/admin/config/background", authMiddleware, adminOnly, async (req, res) => {
  try { const { url } = req.body || {}; const cfg = await setBackgroundUrl(url || ""); res.json({ ok: true, config: cfg }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

async function boot() {
  await migrate();
  await seedAdmin();
  app.listen(PORT, () => console.log(`Parqueadero JL API escuchando en http://localhost:${PORT}`));
}

boot().catch(err => { console.error(err); process.exit(1); });