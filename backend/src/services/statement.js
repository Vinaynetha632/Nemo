const fs = require('fs');
const { randomUUID } = require('crypto');

const CATEGORY_RULES = [
  { category: 'Housing', keywords: ['rent', 'mortgage', 'landlord', 'apartment', 'housing'] },
  { category: 'Groceries', keywords: ['grocery', 'supermarket', 'walmart', 'costco', 'trader', 'whole foods', 'aldi', 'kroger'] },
  { category: 'Transportation', keywords: ['uber', 'lyft', 'fuel', 'gas', 'shell', 'chevron', 'parking', 'transit', 'metro'] },
  { category: 'Utilities', keywords: ['electric', 'water', 'utility', 'internet', 'comcast', 'verizon', 'at&t', 'gas bill'] },
  { category: 'Subscriptions', keywords: ['netflix', 'spotify', 'apple', 'amazon prime', 'disney', 'youtube', 'subscription', 'hulu'] },
  { category: 'Shopping', keywords: ['amazon', 'target', 'shop', 'store', 'mall', 'ebay'] },
  { category: 'Entertainment', keywords: ['cinema', 'movie', 'game', 'steam', 'concert', 'ticket'] },
  { category: 'Healthcare', keywords: ['pharmacy', 'cvs', 'walgreens', 'clinic', 'hospital', 'dental', 'health'] },
  { category: 'Income', keywords: ['payroll', 'salary', 'direct deposit', 'wage', 'employer', 'paycheck', 'deposit income'] },
];

function categorise(description, amount) {
  const text = (description || '').toLowerCase();
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((k) => text.includes(k))) {
      if (rule.category === 'Income') return { category: 'Income', type: 'income' };
      return { category: rule.category, type: 'expense' };
    }
  }
  if (amount > 0) return { category: 'Income', type: 'income' };
  return { category: 'Other', type: 'expense' };
}

async function extractFromPdf(filePath) {
  try {
    const { PDFParse } = require('pdf-parse');
    const buffer = fs.readFileSync(filePath);
    const parser = new PDFParse({ data: buffer });
    const data = await parser.getText();
    await parser.destroy?.();
    const text = data.text || '';
    const transactions = parseTransactionsFromText(text);
    if (transactions.length) return { transactions, rawText: text, method: 'pdf' };
    return {
      transactions: demoTransactions(),
      rawText: text,
      method: 'demo-fallback',
      warning: 'Could not find clear transaction lines. Showing a demo extraction you can edit.',
    };
  } catch (err) {
    return {
      transactions: demoTransactions(),
      rawText: '',
      method: 'demo-fallback',
      warning: 'PDF parsing failed. Loaded sample transactions for review — replace with your real figures.',
      error: err.message,
    };
  }
}

function parseTransactionsFromText(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const results = [];
  const dateAmount =
    /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})\s+(.+?)\s+(-?\$?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*$/;

  for (const line of lines) {
    const match = line.match(dateAmount);
    if (!match) continue;
    const amount = Number(String(match[3]).replace(/[$,]/g, ''));
    if (Number.isNaN(amount)) continue;
    const description = match[2].replace(/\s+/g, ' ').trim();
    const { category, type } = categorise(description, amount);
    results.push({
      id: randomUUID(),
      date: normalizeDate(match[1]),
      description,
      amount: type === 'expense' ? -Math.abs(amount) : Math.abs(amount),
      type,
      category: type === 'income' ? 'Income' : category,
    });
  }
  return results.slice(0, 80);
}

function normalizeDate(raw) {
  const parts = raw.includes('/') ? raw.split('/') : raw.split('-');
  if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
  const [m, d, y] = parts;
  const year = y.length === 2 ? `20${y}` : y;
  return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

function demoTransactions() {
  const today = new Date();
  const d = (offset) => {
    const x = new Date(today);
    x.setDate(x.getDate() - offset);
    return x.toISOString().slice(0, 10);
  };
  return [
    { id: randomUUID(), date: d(2), description: 'ACME Corp Payroll', amount: 3200, type: 'income', category: 'Income' },
    { id: randomUUID(), date: d(3), description: 'Monthly Rent - Oak Apartments', amount: -1400, type: 'expense', category: 'Housing' },
    { id: randomUUID(), date: d(4), description: 'Whole Foods Market', amount: -86.42, type: 'expense', category: 'Groceries' },
    { id: randomUUID(), date: d(5), description: 'Uber Trip', amount: -18.5, type: 'expense', category: 'Transportation' },
    { id: randomUUID(), date: d(6), description: 'Netflix Subscription', amount: -15.99, type: 'expense', category: 'Subscriptions' },
    { id: randomUUID(), date: d(7), description: 'Electric Utility Co', amount: -94.2, type: 'expense', category: 'Utilities' },
    { id: randomUUID(), date: d(8), description: 'Spotify Premium', amount: -10.99, type: 'expense', category: 'Subscriptions' },
    { id: randomUUID(), date: d(9), description: 'Target Shopping', amount: -64.3, type: 'expense', category: 'Shopping' },
    { id: randomUUID(), date: d(10), description: 'Shell Gas Station', amount: -45.0, type: 'expense', category: 'Transportation' },
    { id: randomUUID(), date: d(12), description: 'CVS Pharmacy', amount: -22.15, type: 'expense', category: 'Healthcare' },
  ];
}

function summariseTransactions(transactions) {
  const income = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + Math.abs(t.amount), 0);
  const expenses = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + Math.abs(t.amount), 0);
  const byCategory = {};
  for (const t of transactions.filter((x) => x.type === 'expense')) {
    byCategory[t.category] = (byCategory[t.category] || 0) + Math.abs(t.amount);
  }
  return {
    totalIncome: round(income),
    totalExpenses: round(expenses),
    net: round(income - expenses),
    transactionCount: transactions.length,
    byCategory,
  };
}

function round(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

module.exports = { extractFromPdf, summariseTransactions, categorise, demoTransactions };
