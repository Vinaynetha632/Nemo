const express = require('express');
const { randomUUID } = require('crypto');
const db = require('../db/database');
const { auth } = require('../middleware/auth');
const { buildDashboard } = require('../services/finance');

const router = express.Router();
router.use(auth);

router.get('/dashboard', (req, res) => {
  res.json(buildDashboard(db, req.user.id));
});

// Incomes
router.get('/incomes', (req, res) => {
  const rows = db.prepare('SELECT * FROM incomes WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({
    incomes: rows.map((r) => ({
      id: r.id,
      amount: r.amount,
      source: r.source,
      frequency: r.frequency,
      notes: r.notes,
      createdAt: r.created_at,
    })),
  });
});

router.post('/incomes', (req, res) => {
  const { amount, source, frequency, notes } = req.body || {};
  if (!amount || !source) return res.status(400).json({ error: 'Amount and source required' });
  const id = randomUUID();
  db.prepare(
    'INSERT INTO incomes (id, user_id, amount, source, frequency, notes) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, req.user.id, Number(amount), source, frequency || 'monthly', notes || null);
  res.json({ id });
});

router.put('/incomes/:id', (req, res) => {
  const { amount, source, frequency, notes } = req.body || {};
  db.prepare(
    `UPDATE incomes SET amount = COALESCE(?, amount), source = COALESCE(?, source),
     frequency = COALESCE(?, frequency), notes = COALESCE(?, notes) WHERE id = ? AND user_id = ?`
  ).run(amount ?? null, source ?? null, frequency ?? null, notes ?? null, req.params.id, req.user.id);
  res.json({ ok: true });
});

router.delete('/incomes/:id', (req, res) => {
  db.prepare('DELETE FROM incomes WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

// Expenses
router.get('/expenses', (req, res) => {
  const rows = db.prepare('SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC').all(req.user.id);
  res.json({
    expenses: rows.map((r) => ({
      id: r.id,
      amount: r.amount,
      category: r.category,
      description: r.description,
      date: r.date,
      createdAt: r.created_at,
    })),
  });
});

router.post('/expenses', (req, res) => {
  const { amount, category, description, date } = req.body || {};
  if (!amount || !category) return res.status(400).json({ error: 'Amount and category required' });
  const id = randomUUID();
  db.prepare(
    'INSERT INTO expenses (id, user_id, amount, category, description, date) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, req.user.id, Number(amount), category, description || null, date || new Date().toISOString().slice(0, 10));
  res.json({ id });
});

router.put('/expenses/:id', (req, res) => {
  const { amount, category, description, date } = req.body || {};
  db.prepare(
    `UPDATE expenses SET amount = COALESCE(?, amount), category = COALESCE(?, category),
     description = COALESCE(?, description), date = COALESCE(?, date) WHERE id = ? AND user_id = ?`
  ).run(amount ?? null, category ?? null, description ?? null, date ?? null, req.params.id, req.user.id);
  res.json({ ok: true });
});

router.delete('/expenses/:id', (req, res) => {
  db.prepare('DELETE FROM expenses WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

// Budgets
router.get('/budgets', (req, res) => {
  const rows = db.prepare('SELECT * FROM budgets WHERE user_id = ?').all(req.user.id);
  res.json({
    budgets: rows.map((r) => ({
      id: r.id,
      category: r.category,
      limitAmount: r.limit_amount,
      period: r.period,
    })),
  });
});

router.post('/budgets', (req, res) => {
  const { category, limitAmount, period } = req.body || {};
  if (!category || limitAmount == null) return res.status(400).json({ error: 'Category and limit required' });
  const id = randomUUID();
  db.prepare(
    `INSERT INTO budgets (id, user_id, category, limit_amount, period) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id, category) DO UPDATE SET limit_amount = excluded.limit_amount, period = excluded.period`
  ).run(id, req.user.id, category, Number(limitAmount), period || 'monthly');
  res.json({ id });
});

router.delete('/budgets/:id', (req, res) => {
  db.prepare('DELETE FROM budgets WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

// Savings goals
router.get('/goals', (req, res) => {
  const rows = db.prepare('SELECT * FROM savings_goals WHERE user_id = ?').all(req.user.id);
  res.json({
    goals: rows.map((r) => ({
      id: r.id,
      name: r.name,
      targetAmount: r.target_amount,
      currentAmount: r.current_amount,
      deadline: r.deadline,
      createdAt: r.created_at,
    })),
  });
});

router.post('/goals', (req, res) => {
  const { name, targetAmount, currentAmount, deadline } = req.body || {};
  if (!name || !targetAmount) return res.status(400).json({ error: 'Name and target required' });
  const id = randomUUID();
  db.prepare(
    'INSERT INTO savings_goals (id, user_id, name, target_amount, current_amount, deadline) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, req.user.id, name, Number(targetAmount), Number(currentAmount) || 0, deadline || null);
  res.json({ id });
});

router.put('/goals/:id', (req, res) => {
  const { name, targetAmount, currentAmount, deadline } = req.body || {};
  db.prepare(
    `UPDATE savings_goals SET name = COALESCE(?, name), target_amount = COALESCE(?, target_amount),
     current_amount = COALESCE(?, current_amount), deadline = COALESCE(?, deadline)
     WHERE id = ? AND user_id = ?`
  ).run(name ?? null, targetAmount ?? null, currentAmount ?? null, deadline ?? null, req.params.id, req.user.id);
  res.json({ ok: true });
});

router.delete('/goals/:id', (req, res) => {
  db.prepare('DELETE FROM savings_goals WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

module.exports = router;
