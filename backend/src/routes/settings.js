const express = require('express');
const db = require('../db/database');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

router.get('/notifications', (req, res) => {
  let row = db.prepare('SELECT * FROM notification_prefs WHERE user_id = ?').get(req.user.id);
  if (!row) {
    db.prepare('INSERT INTO notification_prefs (user_id) VALUES (?)').run(req.user.id);
    row = db.prepare('SELECT * FROM notification_prefs WHERE user_id = ?').get(req.user.id);
  }
  res.json({
    preferences: {
      budgetReminders: !!row.budget_reminders,
      savingsReminders: !!row.savings_reminders,
      spendingAlerts: !!row.spending_alerts,
      monthlySummaries: !!row.monthly_summaries,
    },
  });
});

router.put('/notifications', (req, res) => {
  const p = req.body || {};
  db.prepare(`
    INSERT INTO notification_prefs (user_id, budget_reminders, savings_reminders, spending_alerts, monthly_summaries)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      budget_reminders = excluded.budget_reminders,
      savings_reminders = excluded.savings_reminders,
      spending_alerts = excluded.spending_alerts,
      monthly_summaries = excluded.monthly_summaries
  `).run(
    req.user.id,
    p.budgetReminders === false ? 0 : 1,
    p.savingsReminders === false ? 0 : 1,
    p.spendingAlerts === false ? 0 : 1,
    p.monthlySummaries === false ? 0 : 1
  );
  res.json({ ok: true });
});

router.get('/reminders', (req, res) => {
  const prefs = db.prepare('SELECT * FROM notification_prefs WHERE user_id = ?').get(req.user.id);
  const dash = require('../services/finance').buildDashboard(db, req.user.id);
  const reminders = [];

  if (!prefs || prefs.budget_reminders) {
    reminders.push({
      id: 'budget',
      title: 'Monthly budget check-in',
      body: `You've used $${dash.totals.monthlyExpenses} of your monthly plan. Available: $${dash.totals.availableBalance}.`,
      screen: 'money',
    });
  }
  if (!prefs || prefs.savings_reminders) {
    const goal = dash.savingsGoals[0];
    reminders.push({
      id: 'savings',
      title: goal ? `Keep going on ${goal.name}` : 'Set a savings goal',
      body: goal
        ? `You're at $${goal.currentAmount} of $${goal.targetAmount}.`
        : 'Pick a goal so Nemo can cheer you on.',
      screen: 'money',
    });
  }
  if ((!prefs || prefs.spending_alerts) && dash.totals.availableBalance < 0) {
    reminders.push({
      id: 'alert',
      title: 'Spending alert',
      body: 'Expenses are ahead of income this month. Tap to review with Nemo.',
      screen: 'nemo',
    });
  }
  if (!prefs || prefs.monthly_summaries) {
    reminders.push({
      id: 'summary',
      title: 'Your month so far',
      body: `Income $${dash.totals.monthlyIncome} · Expenses $${dash.totals.monthlyExpenses} · Left $${dash.totals.availableBalance}`,
      screen: 'dashboard',
    });
  }

  res.json({ reminders });
});

module.exports = router;
