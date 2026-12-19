const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { randomUUID } = require('crypto');
const db = require('../db/database');
const { auth } = require('../middleware/auth');
const { extractFromPdf, summariseTransactions } = require('../services/statement');

const router = express.Router();
router.use(auth);

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
  }),
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF bank statements are supported'));
    }
  },
});

router.post('/upload', upload.single('statement'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const statementId = randomUUID();
  db.prepare(
    'INSERT INTO statements (id, user_id, filename, status) VALUES (?, ?, ?, ?)'
  ).run(statementId, req.user.id, req.file.originalname, 'processing');

  try {
    const extracted = await extractFromPdf(req.file.path);
    const summary = summariseTransactions(extracted.transactions);

    const insert = db.prepare(`
      INSERT INTO transactions (id, user_id, date, description, amount, type, category, source, statement_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'statement', ?)
    `);

    const tx = db.transaction((list) => {
      for (const t of list) {
        insert.run(t.id, req.user.id, t.date, t.description, t.amount, t.type, t.category, statementId);
      }
    });
    tx(extracted.transactions);

    // Merge expense categories into profile if empty-ish
    const profile = db.prepare('SELECT expenses_json FROM profiles WHERE user_id = ?').get(req.user.id);
    let expenses = {};
    try {
      expenses = JSON.parse(profile?.expenses_json || '{}');
    } catch {
      expenses = {};
    }
    for (const [cat, amt] of Object.entries(summary.byCategory)) {
      expenses[cat] = Math.max(Number(expenses[cat]) || 0, amt);
    }
    if (summary.totalIncome > 0) {
      db.prepare(
        `UPDATE profiles SET monthly_income = CASE WHEN monthly_income IS NULL OR monthly_income = 0 THEN ? ELSE monthly_income END,
         expenses_json = ?, updated_at = datetime('now') WHERE user_id = ?`
      ).run(summary.totalIncome, JSON.stringify(expenses), req.user.id);
    } else {
      db.prepare(`UPDATE profiles SET expenses_json = ?, updated_at = datetime('now') WHERE user_id = ?`).run(
        JSON.stringify(expenses),
        req.user.id
      );
    }

    db.prepare(
      `UPDATE statements SET status = ?, summary_json = ?, error_message = ? WHERE id = ?`
    ).run(
      extracted.warning ? 'needs_review' : 'completed',
      JSON.stringify(summary),
      extracted.warning || null,
      statementId
    );

    res.json({
      statementId,
      status: extracted.warning ? 'needs_review' : 'completed',
      warning: extracted.warning || null,
      method: extracted.method,
      summary,
      transactions: extracted.transactions,
    });
  } catch (err) {
    db.prepare(`UPDATE statements SET status = 'failed', error_message = ? WHERE id = ?`).run(
      err.message,
      statementId
    );
    res.status(422).json({ error: 'Could not process this document', detail: err.message, statementId });
  }
});

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM statements WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({
    statements: rows.map((r) => ({
      id: r.id,
      filename: r.filename,
      status: r.status,
      summary: r.summary_json ? JSON.parse(r.summary_json) : null,
      errorMessage: r.error_message,
      createdAt: r.created_at,
    })),
  });
});

router.patch('/transactions/:id', (req, res) => {
  const { description, amount, category, type, date } = req.body || {};
  db.prepare(
    `UPDATE transactions SET
      description = COALESCE(?, description),
      amount = COALESCE(?, amount),
      category = COALESCE(?, category),
      type = COALESCE(?, type),
      date = COALESCE(?, date)
     WHERE id = ? AND user_id = ?`
  ).run(
    description ?? null,
    amount ?? null,
    category ?? null,
    type ?? null,
    date ?? null,
    req.params.id,
    req.user.id
  );
  res.json({ ok: true });
});

module.exports = router;
