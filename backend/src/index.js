require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

require('./db/database');
require('./db/seedDemo').seedDemoUser();

const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const financeRoutes = require('./routes/finance');
const statementRoutes = require('./routes/statements');
const chatRoutes = require('./routes/chat');
const settingsRoutes = require('./routes/settings');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/health', (_req, res) => res.json({ ok: true, service: 'nemo-api' }));

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/statements', statementRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/settings', settingsRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Nemo API running on http://0.0.0.0:${PORT}`);
});
