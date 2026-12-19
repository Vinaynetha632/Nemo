const express = require('express');
const { randomUUID } = require('crypto');
const db = require('../db/database');
const { auth } = require('../middleware/auth');
const { chatWithNemo } = require('../services/nemoAi');

const router = express.Router();
router.use(auth);

router.get('/conversations', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM conversations WHERE user_id = ? ORDER BY updated_at DESC')
    .all(req.user.id);
  res.json({
    conversations: rows.map((r) => ({
      id: r.id,
      title: r.title,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    })),
  });
});

router.post('/conversations', (req, res) => {
  const id = randomUUID();
  const title = req.body?.title || 'New chat with Nemo';
  db.prepare('INSERT INTO conversations (id, user_id, title) VALUES (?, ?, ?)').run(id, req.user.id, title);
  res.json({ id, title });
});

router.get('/conversations/:id', (req, res) => {
  const convo = db
    .prepare('SELECT * FROM conversations WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!convo) return res.status(404).json({ error: 'Not found' });
  const messages = db
    .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(convo.id);
  res.json({
    conversation: {
      id: convo.id,
      title: convo.title,
      createdAt: convo.created_at,
      updatedAt: convo.updated_at,
    },
    messages: messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      createdAt: m.created_at,
    })),
  });
});

router.delete('/conversations/:id', (req, res) => {
  db.prepare('DELETE FROM conversations WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

router.post('/conversations/:id/messages', async (req, res) => {
  const { content } = req.body || {};
  if (!content?.trim()) return res.status(400).json({ error: 'Message required' });

  const convo = db
    .prepare('SELECT * FROM conversations WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!convo) return res.status(404).json({ error: 'Not found' });

  const userMsgId = randomUUID();
  db.prepare('INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)').run(
    userMsgId,
    convo.id,
    'user',
    content.trim()
  );

  const history = db
    .prepare('SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(convo.id);

  const { reply, expression, source } = await chatWithNemo(db, req.user.id, content.trim(), history);

  const assistantId = randomUUID();
  db.prepare('INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)').run(
    assistantId,
    convo.id,
    'assistant',
    reply
  );

  // Auto-title from first user message
  if (convo.title === 'New chat with Nemo' || convo.title === 'New chat') {
    const title = content.trim().slice(0, 42) + (content.trim().length > 42 ? '…' : '');
    db.prepare('UPDATE conversations SET title = ?, updated_at = datetime(\'now\') WHERE id = ?').run(
      title,
      convo.id
    );
  } else {
    db.prepare(`UPDATE conversations SET updated_at = datetime('now') WHERE id = ?`).run(convo.id);
  }

  res.json({
    userMessage: { id: userMsgId, role: 'user', content: content.trim() },
    assistantMessage: { id: assistantId, role: 'assistant', content: reply, expression, source },
  });
});

module.exports = router;
