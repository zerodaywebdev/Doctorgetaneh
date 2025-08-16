import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import morgan from "morgan";
import Database from "better-sqlite3";
import { stringify } from "csv-stringify";
import Joi from "joi";
import { customAlphabet } from "nanoid";

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Security and middleware
app.use(helmet());
app.use(express.json({ limit: "256kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("tiny"));

// CORS (off by default; set ALLOWED_ORIGIN to enable)
const allowedOrigin = process.env.ALLOWED_ORIGIN || "";
if (allowedOrigin) {
  app.use(cors({ origin: allowedOrigin, credentials: false }));
}

// Rate limit registrations
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
});
app.use("/api/", limiter);

// Database
const dataDir = path.join(__dirname, "data");
const dbPath = path.join(dataDir, "app.db");
import fs from "fs";
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(dbPath);

db.exec(`
CREATE TABLE IF NOT EXISTS registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT UNIQUE NOT NULL,
  created_at TEXT NOT NULL,
  student_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  grade INTEGER NOT NULL,
  subjects TEXT NOT NULL,
  preferred_mode TEXT NOT NULL,
  guardian_name TEXT,
  notes TEXT
);
`);

// Validation
const registrationSchema = Joi.object({
  student_name: Joi.string().min(2).max(120).required(),
  email: Joi.string().email().max(200).required(),
  phone: Joi.string().min(6).max(30).required(),
  grade: Joi.number().integer().min(9).max(12).required(),
  subjects: Joi.array().items(Joi.string().valid("Math","Biology","Chemistry","Physics","English","History","Geography","Computer Science")).min(1).required(),
  preferred_mode: Joi.string().valid("Online","In‑Person","Hybrid").required(),
  guardian_name: Joi.string().allow("", null),
  notes: Joi.string().max(1000).allow("", null)
});

const nanoid = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 8);

// Static files
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

// Health
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Register
app.post("/api/register", (req, res) => {
  const { error, value } = registrationSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({ ok: false, errors: error.details.map(d => d.message) });
  }
  const ref = nanoid();
  const created_at = new Date().toISOString();
  const stmt = db.prepare(`INSERT INTO registrations (ref, created_at, student_name, email, phone, grade, subjects, preferred_mode, guardian_name, notes)
                           VALUES (@ref, @created_at, @student_name, @email, @phone, @grade, @subjects, @preferred_mode, @guardian_name, @notes)`);
  try {
    stmt.run({
      ref,
      created_at,
      student_name: value.student_name.trim(),
      email: value.email.trim().toLowerCase(),
      phone: value.phone.trim(),
      grade: value.grade,
      subjects: JSON.stringify(value.subjects),
      preferred_mode: value.preferred_mode,
      guardian_name: value.guardian_name || null,
      notes: value.notes || null,
    });
    return res.json({ ok: true, ref });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, error: "Failed to save registration" });
  }
});

// Auth middleware for admin endpoints
function requireAdmin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token || token !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }
  next();
}

// List registrations
app.get("/api/registrations", requireAdmin, (req, res) => {
  const q = (req.query.q || "").toLowerCase();
  const rows = db.prepare(`SELECT id, ref, created_at, student_name, email, phone, grade, subjects, preferred_mode, guardian_name, notes
                           FROM registrations
                           ORDER BY datetime(created_at) DESC`).all()
                           .map(r => ({ ...r, subjects: JSON.parse(r.subjects) }));
  const filtered = q
    ? rows.filter(r =>
        JSON.stringify(r).toLowerCase().includes(q))
    : rows;
  res.json({ ok: true, count: filtered.length, data: filtered });
});

// Delete a registration
app.delete("/api/registrations/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ ok: false, error: "Invalid id" });
  const info = db.prepare("DELETE FROM registrations WHERE id = ?").run(id);
  res.json({ ok: true, deleted: info.changes });
});

// Export CSV
app.get("/api/export.csv", requireAdmin, (req, res) => {
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=registrations.csv");
  const rows = db.prepare(`SELECT ref, created_at, student_name, email, phone, grade, subjects, preferred_mode, guardian_name, notes
                           FROM registrations ORDER BY datetime(created_at) DESC`).all();
  const stringifier = stringify({
    header: true,
    columns: ["ref","created_at","student_name","email","phone","grade","subjects","preferred_mode","guardian_name","notes"]
  });
  stringifier.pipe(res);
  for (const r of rows) {
    stringifier.write({
      ...r,
      subjects: JSON.parse(r.subjects).join("; ")
    });
  }
  stringifier.end();
});

// Fallback to index.html for root
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Doctor Getaneh Tutoring running at http://localhost:${PORT}`);
});
