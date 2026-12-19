const bcrypt = require('bcryptjs');
const { randomUUID } = require('crypto');
const db = require('./database');

/** Ensures judges always have a working login. */
function seedDemoUser() {
  const email = 'demo@nemo.app';
  const password = 'nemo123';
  const hash = bcrypt.hashSync(password, 10);

  let user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (!user) {
    const id = randomUUID();
    db.prepare('INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)').run(
      id,
      email,
      hash,
      'Demo'
    );
    db.prepare('INSERT INTO profiles (user_id) VALUES (?)').run(id);
    db.prepare('INSERT INTO notification_prefs (user_id) VALUES (?)').run(id);
    user = { id };
  } else {
    db.prepare('UPDATE users SET password_hash = ?, name = ? WHERE email = ?').run(hash, 'Demo', email);
  }

  db.prepare(
    `UPDATE profiles SET
      age_range = COALESCE(NULLIF(age_range, ''), '25-34'),
      employment_status = COALESCE(NULLIF(employment_status, ''), 'Employed'),
      occupation = COALESCE(NULLIF(occupation, ''), 'Designer'),
      monthly_income = CASE WHEN monthly_income > 0 THEN monthly_income ELSE 5200 END,
      income_source = COALESCE(NULLIF(income_source, ''), 'Salary'),
      expenses_json = CASE WHEN expenses_json IS NULL OR expenses_json = '{}' THEN ? ELSE expenses_json END,
      current_savings = CASE WHEN current_savings > 0 THEN current_savings ELSE 4200 END,
      existing_debt = CASE WHEN existing_debt > 0 THEN existing_debt ELSE 8500 END,
      monthly_debt_payment = CASE WHEN monthly_debt_payment > 0 THEN monthly_debt_payment ELSE 350 END,
      goals_json = CASE WHEN goals_json IS NULL OR goals_json = '[]' THEN ? ELSE goals_json END,
      challenges_json = CASE WHEN challenges_json IS NULL OR challenges_json = '[]' THEN ? ELSE challenges_json END,
      onboarding_complete = 1,
      onboarding_step = 7
    WHERE user_id = ?`
  ).run(
    JSON.stringify({
      Housing: 1600,
      Groceries: 450,
      Transportation: 220,
      Utilities: 180,
      Entertainment: 120,
      Subscriptions: 65,
    }),
    JSON.stringify(['Build savings', 'Reduce debt']),
    JSON.stringify(['Difficulty saving money']),
    user.id
  );
}

module.exports = { seedDemoUser };
