const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const db = require('../db/database');
const { auth } = require('../middleware/auth');
const { profileFromRow } = require('../services/finance');

const router = express.Router();
const secret = () => process.env.JWT_SECRET || 'nemo-hackathon-secret-change-in-prod';

function tokenFor(user) {
  return jwt.sign({ id: user.id, email: user.email, name: user.name }, secret(), { expiresIn: '30d' });
}

router.post('/signup', (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(String(email).toLowerCase());
  if (existing) return res.status(409).json({ error: 'Account already exists' });

  const id = randomUUID();
  const hash = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)').run(
    id,
    String(email).toLowerCase(),
    hash,
    name || email.split('@')[0]
  );
  db.prepare('INSERT INTO profiles (user_id) VALUES (?)').run(id);
  db.prepare('INSERT INTO notification_prefs (user_id) VALUES (?)').run(id);

  const user = { id, email: String(email).toLowerCase(), name: name || email.split('@')[0] };
  res.json({ token: tokenFor(user), user });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').toLowerCase());
  if (!user || !bcrypt.compareSync(password || '', user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  res.json({
    token: tokenFor(user),
    user: { id: user.id, email: user.email, name: user.name },
  });
});

router.get('/me', auth, (req, res) => {
  const user = db.prepare('SELECT id, email, name, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const profile = profileFromRow(db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(user.id));
  res.json({ user, profile });
});

router.patch('/me', auth, (req, res) => {
  const { name } = req.body || {};
  if (name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.user.id);
  const user = db.prepare('SELECT id, email, name FROM users WHERE id = ?').get(req.user.id);
  res.json({ user });
});

module.exports = router;
