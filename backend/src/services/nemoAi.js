const { financialContext } = require('./finance');

async function chatWithNemo(db, userId, message, history = []) {
  const ctx = financialContext(db, userId);
  const lower = message.toLowerCase();

  // Prefer OpenAI when configured
  if (process.env.OPENAI_API_KEY) {
    try {
      const reply = await callOpenAI(ctx, message, history);
      if (reply) return { reply, source: 'openai', expression: pickExpression(lower, ctx) };
    } catch {
      // fall through to local advisor
    }
  }

  const reply = localAdvisor(ctx, message, lower);
  return { reply, source: 'local', expression: pickExpression(lower, ctx) };
}

function localAdvisor(ctx, message, lower) {
  const moneyLeft = ask(lower, ['left', 'remaining', 'have left', 'afford', 'available']);
  const spendingMost = ask(lower, ['spending most', 'where.*spend', 'biggest expense', 'largest expense']);
  const saveHowMuch = ask(lower, ['how much.*save', 'should i save', 'savings']);
  const subscriptions = ask(lower, ['subscription']);
  const reduce = ask(lower, ['reduce', 'cut', 'lower.*expense']);
  const commitments = ask(lower, ['commitment', 'debt', 'bills']);
  const overspend = ask(lower, ['more than i earn', 'overspend', 'spending more']);
  const greeting = ask(lower, ['hi', 'hello', 'hey', 'who are you']);

  if (greeting && message.trim().split(/\s+/).length < 6) {
    return `Hey ${ctx.name}! I'm Nemo, your money companion. Ask me anything about your income, spending, savings, or what you can afford this month.`;
  }

  if (moneyLeft) {
    return `Based on your profile, you have about **$${fmt(ctx.availableBalance)}** left this month after expenses${ctx.debt ? ' and debt payments' : ''}.\n\nIncome: $${fmt(ctx.monthlyIncome)} · Expenses: $${fmt(ctx.monthlyExpenses)}.${ctx.availableBalance < 0 ? ' That means spending is running ahead of income — want tips to rebalance?' : ' Want a simple plan for what to do with the leftover?'}`;
  }

  if (spendingMost) {
    if (!ctx.topExpenses.length) {
      return `I don't have enough expense detail yet. Add categories in onboarding or upload a statement, and I'll show exactly where money goes.`;
    }
    const lines = ctx.topExpenses
      .map(([cat, amt], i) => `${i + 1}. **${cat}** — $${fmt(amt)}`)
      .join('\n');
    return `Here's where most of your money goes:\n\n${lines}\n\nYour top category is **${ctx.topExpenses[0][0]}**. Want ideas to trim that without feeling restricted?`;
  }

  if (subscriptions) {
    const subs = ctx.expenseBreakdown.Subscriptions || ctx.expenseBreakdown.subscriptions || 0;
    if (!subs) {
      return `I don't see a subscriptions total yet. If you tag Netflix, Spotify and similar as Subscriptions, I can track them for you.`;
    }
    return `You're spending about **$${fmt(subs)}/month** on subscriptions. That's $${fmt(subs * 12)} a year. A quick audit (cancel unused ones) often frees $20–$60/month.`;
  }

  if (saveHowMuch) {
    const suggested = Math.max(0, Math.round(ctx.availableBalance * 0.4));
    const safe = Math.max(0, Math.round(ctx.availableBalance * 0.2));
    if (ctx.availableBalance <= 0) {
      return `Right now there isn't clear surplus after expenses (available ≈ $${fmt(ctx.availableBalance)}). Focus first on trimming discretionary spend, then set a starter savings target of $50–$100.`;
    }
    return `From your $${fmt(ctx.availableBalance)} available, a solid target is **$${fmt(suggested)}** this month (about 40% of what's left). A gentler start is $${fmt(safe)}.${ctx.savingsGoals?.[0] ? ` That also pushes "${ctx.savingsGoals[0].name}" forward.` : ''}`;
  }

  if (reduce) {
    const discretionary = ['Shopping', 'Entertainment', 'Subscriptions']
      .map((c) => [c, ctx.expenseBreakdown[c] || 0])
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1]);
    if (!discretionary.length) {
      return `I need more category detail to suggest cuts. Update Shopping, Entertainment, or Subscriptions and ask again.`;
    }
    const tips = discretionary
      .slice(0, 3)
      .map(([c, v]) => `• **${c}** ($${fmt(v)}): try a 15% trim → save ~$${fmt(v * 0.15)}`)
      .join('\n');
    return `Here are practical places to reduce spending without touching rent/utilities first:\n\n${tips}\n\nWant me to help set category budgets for these?`;
  }

  if (commitments) {
    return `Your bigger commitments right now:\n\n• Debt balance: **$${fmt(ctx.debt)}**\n• Monthly expenses: **$${fmt(ctx.monthlyExpenses)}**\n• Savings on hand: **$${fmt(ctx.savings)}**\n\n${ctx.challenges?.length ? `You also flagged: ${ctx.challenges.join(', ')}.` : ''} Want a payoff or allocation plan?`;
  }

  if (overspend) {
    const gap = ctx.monthlyExpenses - ctx.monthlyIncome;
    if (gap > 0) {
      return `Yes — expenses ($${fmt(ctx.monthlyExpenses)}) are about **$${fmt(gap)}** above income ($${fmt(ctx.monthlyIncome)}). Start by freezing non-essentials for 2 weeks and moving ${fmt(Math.min(gap, 100))} toward the gap.`;
    }
    return `You're not overspending based on current numbers. Income $${fmt(ctx.monthlyIncome)} covers expenses $${fmt(ctx.monthlyExpenses)}, leaving about $${fmt(ctx.availableBalance)}.`;
  }

  // Generic contextual reply
  return `Here's your snapshot, ${ctx.name}:\n\n• Income: **$${fmt(ctx.monthlyIncome)}**\n• Expenses: **$${fmt(ctx.monthlyExpenses)}**\n• Available: **$${fmt(ctx.availableBalance)}**\n• Savings: **$${fmt(ctx.savings)}**\n\nAsk me something specific — like “Can I afford a $200 purchase?” or “Where am I spending most?” I'll use your real numbers, not generic advice.`;
}

function ask(text, patterns) {
  return patterns.some((p) => new RegExp(p, 'i').test(text));
}

function fmt(n) {
  return (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function pickExpression(lower, ctx) {
  if (/thank|awesome|great|love/.test(lower)) return 'happy';
  if (/worried|stress|debt|overspend|help/.test(lower)) return 'supportive';
  if (/save|goal|progress/.test(lower)) return 'proud';
  if (ctx.availableBalance < 0) return 'thinking';
  return 'friendly';
}

async function callOpenAI(ctx, message, history) {
  const system = `You are Nemo, a friendly personal finance companion (teal blob mascot). Be warm, clear, and specific. Use ONLY these user numbers — never invent figures:
${JSON.stringify(ctx, null, 2)}
If data is missing, say so and ask for it. Keep answers concise (under 160 words). Use plain language. Suggest one practical next step.`;

  const messages = [
    { role: 'system', content: system },
    ...history.slice(-8).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: message },
  ];

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.4,
      max_tokens: 400,
    }),
  });

  if (!res.ok) throw new Error('OpenAI error');
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim();
}

module.exports = { chatWithNemo };
