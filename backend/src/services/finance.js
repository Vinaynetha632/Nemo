function parseJson(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function profileFromRow(row) {
  if (!row) return null;
  return {
    userId: row.user_id,
    ageRange: row.age_range,
    employmentStatus: row.employment_status,
    occupation: row.occupation,
    monthlyIncome: row.monthly_income || 0,
    incomeSource: row.income_source,
    additionalIncome: row.additional_income || 0,
    payFrequency: row.pay_frequency || 'monthly',
    expenses: parseJson(row.expenses_json, {}),
    currentSavings: row.current_savings || 0,
    existingDebt: row.existing_debt || 0,
    monthlyDebtPayment: row.monthly_debt_payment || 0,
    otherCommitments: row.other_commitments || 0,
    goals: parseJson(row.goals_json, []),
    challenges: parseJson(row.challenges_json, []),
    onboardingComplete: !!row.onboarding_complete,
    onboardingStep: row.onboarding_step || 0,
    updatedAt: row.updated_at,
  };
}

function sumExpenses(expenses = {}) {
  return Object.values(expenses).reduce((sum, v) => sum + (Number(v) || 0), 0);
}

function toMonthly(amount, frequency) {
  const n = Number(amount) || 0;
  switch (frequency) {
    case 'weekly':
      return n * (52 / 12);
    case 'biweekly':
      return n * (26 / 12);
    case 'annual':
      return n / 12;
    default:
      return n; // monthly
  }
}

function currentMonthPrefix() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function isCurrentMonth(dateStr) {
  if (!dateStr) return true;
  return String(dateStr).startsWith(currentMonthPrefix());
}

/**
 * Clear money math:
 * - Income: sum of income entries (monthlyized) if any, else profile monthly + additional
 * - Expenses: current-month logged expenses + statement txs if any; else profile planned categories
 * - Never mix profile + actuals in the same total (that caused double-counting)
 * - Available: income − expenses − debt payments − other commitments
 */
function buildDashboard(db, userId) {
  const profileRow = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId);
  const profile = profileFromRow(profileRow) || {
    monthlyIncome: 0,
    additionalIncome: 0,
    expenses: {},
    currentSavings: 0,
    existingDebt: 0,
    monthlyDebtPayment: 0,
    otherCommitments: 0,
    goals: [],
    challenges: [],
    onboardingComplete: false,
  };

  const incomes = db.prepare('SELECT * FROM incomes WHERE user_id = ? ORDER BY created_at DESC').all(userId);
  const allExpenses = db
    .prepare('SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC')
    .all(userId);
  const budgets = db.prepare('SELECT * FROM budgets WHERE user_id = ?').all(userId);
  const goals = db.prepare('SELECT * FROM savings_goals WHERE user_id = ?').all(userId);
  const allTransactions = db
    .prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC')
    .all(userId);

  const monthExpenses = allExpenses.filter((e) => isCurrentMonth(e.date));
  const monthTx = allTransactions.filter((t) => isCurrentMonth(t.date));

  // --- Income ---
  const incomeFromEntries = incomes.reduce((s, i) => s + toMonthly(i.amount, i.frequency), 0);
  const incomeFromProfile =
    (Number(profile.monthlyIncome) || 0) + (Number(profile.additionalIncome) || 0);
  const usingIncomeEntries = incomes.length > 0;
  const totalIncome = usingIncomeEntries ? incomeFromEntries : incomeFromProfile;

  // --- Expenses (single source — no double count) ---
  const loggedTotal = monthExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const txExpenseTotal = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + Math.abs(Number(t.amount) || 0), 0);
  const actualExpenseTotal = loggedTotal + txExpenseTotal;
  const profileExpenseTotal = sumExpenses(profile.expenses);

  const usingActuals = actualExpenseTotal > 0;
  const totalExpenses = usingActuals ? actualExpenseTotal : profileExpenseTotal;

  // Breakdown matches the same source as totalExpenses
  let expenseBreakdown = {};
  if (usingActuals) {
    for (const e of monthExpenses) {
      const cat = e.category || 'Other';
      expenseBreakdown[cat] = (expenseBreakdown[cat] || 0) + (Number(e.amount) || 0);
    }
    for (const t of monthTx.filter((x) => x.type === 'expense')) {
      const cat = t.category || 'Other';
      expenseBreakdown[cat] = (expenseBreakdown[cat] || 0) + Math.abs(Number(t.amount) || 0);
    }
  } else {
    expenseBreakdown = { ...profile.expenses };
  }

  const debtPayment = Number(profile.monthlyDebtPayment) || 0;
  const otherCommitments = Number(profile.otherCommitments) || 0;
  // Debt / other commitments are tracked separately from category expenses
  const available = totalIncome - totalExpenses - debtPayment - otherCommitments;

  const insights = generateInsights({
    profile,
    totalIncome,
    totalExpenses,
    available,
    expenseBreakdown,
    budgets,
    goals,
  });

  return {
    profile,
    totals: {
      monthlyIncome: round(totalIncome),
      monthlyExpenses: round(totalExpenses),
      availableBalance: round(available),
      savings: round(profile.currentSavings),
      debt: round(profile.existingDebt),
      debtPayment: round(debtPayment),
      otherCommitments: round(otherCommitments),
      estimated: {
        income: !usingIncomeEntries && incomeFromProfile > 0,
        expenses: !usingActuals && profileExpenseTotal > 0,
      },
    },
    expenseBreakdown: Object.fromEntries(
      Object.entries(expenseBreakdown).map(([k, v]) => [k, round(v)])
    ),
    incomes: incomes.map(mapIncome),
    expenses: allExpenses.slice(0, 50).map(mapExpense),
    budgets: budgets.map(mapBudget),
    savingsGoals: goals.map(mapGoal),
    recentTransactions: allTransactions.slice(0, 30).map(mapTx),
    insights,
  };
}

function generateInsights({
  profile,
  totalIncome,
  totalExpenses,
  available,
  expenseBreakdown,
  budgets,
  goals,
}) {
  const insights = [];
  const entries = Object.entries(expenseBreakdown)
    .filter(([, v]) => Number(v) > 0)
    .sort((a, b) => b[1] - a[1]);

  if (entries.length) {
    insights.push({
      id: 'largest-expense',
      type: 'info',
      title: 'Largest expense',
      message: `Your largest monthly expense is ${entries[0][0].toLowerCase()} at $${round(entries[0][1])}.`,
    });
  }

  if (totalIncome > 0 && totalExpenses + (Number(profile.monthlyDebtPayment) || 0) > totalIncome) {
    const gap = totalExpenses + (Number(profile.monthlyDebtPayment) || 0) - totalIncome;
    insights.push({
      id: 'overspend',
      type: 'alert',
      title: 'Spending exceeds income',
      message: `Outflows are about $${round(gap)} above income this month.`,
    });
  } else if (available > 0) {
    insights.push({
      id: 'surplus',
      type: 'positive',
      title: 'Money remaining',
      message: `About $${round(available)} left after expenses and debt payments.`,
    });
  }

  const shopping = expenseBreakdown.Shopping || 0;
  const shoppingBudget = budgets.find((b) => String(b.category).toLowerCase() === 'shopping');
  if (shoppingBudget && shopping > shoppingBudget.limit_amount) {
    insights.push({
      id: 'shopping-budget',
      type: 'alert',
      title: 'Shopping over budget',
      message: `Shopping is $${round(shopping - shoppingBudget.limit_amount)} over your $${shoppingBudget.limit_amount} budget.`,
    });
  }

  const subs = expenseBreakdown.Subscriptions || 0;
  if (subs > 0) {
    insights.push({
      id: 'subscriptions',
      type: 'tip',
      title: 'Recurring subscriptions',
      message: `Subscriptions total $${round(subs)}/month (≈ $${round(subs * 12)}/year).`,
    });
  }

  if (profile.goals?.includes('Build savings') && available > 0) {
    const suggested = Math.max(0, Math.round(available * 0.4));
    insights.push({
      id: 'save-suggestion',
      type: 'tip',
      title: 'Savings suggestion',
      message: `A realistic save-from-surplus target this month is about $${suggested}.`,
    });
  }

  if (goals.length) {
    const g = goals[0];
    const pct = g.target_amount
      ? Math.min(100, Math.round((g.current_amount / g.target_amount) * 100))
      : 0;
    insights.push({
      id: 'goal-progress',
      type: 'positive',
      title: 'Goal progress',
      message: `"${g.name}" is ${pct}% complete ($${round(g.current_amount)} of $${round(g.target_amount)}).`,
    });
  }

  if (!insights.length) {
    insights.push({
      id: 'welcome',
      type: 'info',
      title: 'Getting started',
      message: 'Add income and expenses so Nemo can give you personalised insights.',
    });
  }

  return insights.slice(0, 5);
}

function financialContext(db, userId) {
  const dash = buildDashboard(db, userId);
  return {
    name: db.prepare('SELECT name FROM users WHERE id = ?').get(userId)?.name || 'there',
    monthlyIncome: dash.totals.monthlyIncome,
    monthlyExpenses: dash.totals.monthlyExpenses,
    availableBalance: dash.totals.availableBalance,
    savings: dash.totals.savings,
    debt: dash.totals.debt,
    debtPayment: dash.totals.debtPayment,
    expenseBreakdown: dash.expenseBreakdown,
    goals: dash.profile.goals,
    challenges: dash.profile.challenges,
    topExpenses: Object.entries(dash.expenseBreakdown)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5),
    recentTransactions: dash.recentTransactions.slice(0, 10),
    savingsGoals: dash.savingsGoals,
  };
}

function round(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function mapIncome(r) {
  return {
    id: r.id,
    amount: r.amount,
    source: r.source,
    frequency: r.frequency,
    notes: r.notes,
    createdAt: r.created_at,
  };
}

function mapExpense(r) {
  return {
    id: r.id,
    amount: r.amount,
    category: r.category,
    description: r.description,
    date: r.date,
    createdAt: r.created_at,
  };
}

function mapBudget(r) {
  return {
    id: r.id,
    category: r.category,
    limitAmount: r.limit_amount,
    period: r.period,
  };
}

function mapGoal(r) {
  return {
    id: r.id,
    name: r.name,
    targetAmount: r.target_amount,
    currentAmount: r.current_amount,
    deadline: r.deadline,
    createdAt: r.created_at,
  };
}

function mapTx(r) {
  return {
    id: r.id,
    date: r.date,
    description: r.description,
    amount: r.amount,
    type: r.type,
    category: r.category,
    source: r.source,
  };
}

module.exports = {
  profileFromRow,
  buildDashboard,
  financialContext,
  sumExpenses,
  parseJson,
};
