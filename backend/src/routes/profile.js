const express = require('express');
const db = require('../db/database');
const { auth } = require('../middleware/auth');
const { profileFromRow } = require('../services/finance');

const router = express.Router();
router.use(auth);

router.get('/', (req, res) => {
  const row = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  res.json({ profile: profileFromRow(row) });
});

router.put('/', (req, res) => {
  const p = req.body || {};
  const existing = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  if (!existing) db.prepare('INSERT INTO profiles (user_id) VALUES (?)').run(req.user.id);

  db.prepare(`
    UPDATE profiles SET
      age_range = COALESCE(?, age_range),
      employment_status = COALESCE(?, employment_status),
      occupation = COALESCE(?, occupation),
      monthly_income = COALESCE(?, monthly_income),
      income_source = COALESCE(?, income_source),
      additional_income = COALESCE(?, additional_income),
      pay_frequency = COALESCE(?, pay_frequency),
      expenses_json = COALESCE(?, expenses_json),
      current_savings = COALESCE(?, current_savings),
      existing_debt = COALESCE(?, existing_debt),
      monthly_debt_payment = COALESCE(?, monthly_debt_payment),
      other_commitments = COALESCE(?, other_commitments),
      goals_json = COALESCE(?, goals_json),
      challenges_json = COALESCE(?, challenges_json),
      onboarding_complete = COALESCE(?, onboarding_complete),
      onboarding_step = COALESCE(?, onboarding_step),
      updated_at = datetime('now')
    WHERE user_id = ?
  `).run(
    p.ageRange ?? null,
    p.employmentStatus ?? null,
    p.occupation ?? null,
    p.monthlyIncome ?? null,
    p.incomeSource ?? null,
    p.additionalIncome ?? null,
    p.payFrequency ?? null,
    p.expenses ? JSON.stringify(p.expenses) : null,
    p.currentSavings ?? null,
    p.existingDebt ?? null,
    p.monthlyDebtPayment ?? null,
    p.otherCommitments ?? null,
    p.goals ? JSON.stringify(p.goals) : null,
    p.challenges ? JSON.stringify(p.challenges) : null,
    typeof p.onboardingComplete === 'boolean' ? (p.onboardingComplete ? 1 : 0) : null,
    p.onboardingStep ?? null,
    req.user.id
  );

  // Sync name if provided
  if (p.name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(p.name, req.user.id);

  // Auto-create category budgets from expenses when completing onboarding
  if (p.onboardingComplete && p.expenses) {
    const insert = db.prepare(`
      INSERT INTO budgets (id, user_id, category, limit_amount)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id, category) DO UPDATE SET limit_amount = excluded.limit_amount
    `);
    const { randomUUID } = require('crypto');
    for (const [category, amount] of Object.entries(p.expenses)) {
      if (Number(amount) > 0) {
        insert.run(randomUUID(), req.user.id, category, Number(amount));
      }
    }
  }

  const row = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  res.json({ profile: profileFromRow(row) });
});

module.exports = router;
