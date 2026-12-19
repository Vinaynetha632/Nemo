import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Chip } from '../../components/ui/Chip';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { AppBackground } from '../../components/ui/AppBackground';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { api } from '../../services/api';
import { PAGE_PAD, TAB_DOCK } from '../../constants/layout';
import { colors, expenseCategories, radii, shadow } from '../../constants/theme';

type Tab = 'overview' | 'income' | 'expenses' | 'budgets' | 'goals';

const TABS: { key: Tab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'overview', label: 'Pulse', icon: 'pulse' },
  { key: 'income', label: 'In', icon: 'arrow-down-circle' },
  { key: 'expenses', label: 'Out', icon: 'arrow-up-circle' },
  { key: 'budgets', label: 'Caps', icon: 'pie-chart' },
  { key: 'goals', label: 'Dreams', icon: 'flag' },
];

function Empty({
  icon,
  title,
  body,
  action,
  onAction,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={colors.tealDeep} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      <Button title={action} onPress={onAction} style={{ alignSelf: 'stretch', marginTop: 8 }} />
    </View>
  );
}

export default function Money() {
  const [tab, setTab] = useState<Tab>('overview');
  const [data, setData] = useState<any>(null);
  const [modal, setModal] = useState<'income' | 'expense' | 'budget' | 'goal' | null>(null);
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('Salary');
  const [category, setCategory] = useState('Groceries');
  const [description, setDescription] = useState('');
  const [goalName, setGoalName] = useState('');
  const [target, setTarget] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => setData(await api.dashboard());

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [])
  );

  const resetModal = () => {
    setModal(null);
    setAmount('');
    setDescription('');
    setGoalName('');
    setTarget('');
  };

  const submit = async () => {
    if (!amount && modal !== 'goal') {
      Alert.alert('Amount needed', 'Enter an amount first.');
      return;
    }
    if (modal === 'goal' && !target && !amount) {
      Alert.alert('Target needed', 'Enter a target amount.');
      return;
    }
    try {
      setLoading(true);
      if (modal === 'income') {
        await api.addIncome({ amount: Number(amount), source, frequency: 'monthly' });
      } else if (modal === 'expense') {
        await api.addExpense({
          amount: Number(amount),
          category,
          description: description || category,
          date: new Date().toISOString().slice(0, 10),
        });
      } else if (modal === 'budget') {
        await api.addBudget({ category, limitAmount: Number(amount) });
      } else if (modal === 'goal') {
        await api.addGoal({
          name: goalName.trim() || 'Savings goal',
          targetAmount: Number(target || amount),
          currentAmount: 0,
        });
      }
      resetModal();
      await load();
    } catch (e: any) {
      Alert.alert('Couldn’t save', e.message);
    } finally {
      setLoading(false);
    }
  };

  const spentFor = (cat: string) => data?.expenseBreakdown?.[cat] || 0;
  const incomes = data?.incomes || [];
  const expenses = data?.expenses || [];
  const budgets = data?.budgets || [];
  const goals = data?.savingsGoals || [];
  const profileIncome = data?.totals?.monthlyIncome || 0;
  const breakdown = Object.entries(data?.expenseBreakdown || {}).sort(
    (a: any, b: any) => b[1] - a[1]
  ) as [string, number][];

  const sheetTitle =
    modal === 'income'
      ? 'Add income'
      : modal === 'expense'
        ? 'Add expense'
        : modal === 'budget'
          ? 'Set budget'
          : 'New goal';

  return (
    <AppBackground>
      <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.kicker}>Money</Text>
          <Text style={styles.title}>Track & plan</Text>
        </View>

        {/* Equal-width segment control — fits 360dp */}
        <View style={styles.segment}>
          {TABS.map((t) => {
            const on = tab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setTab(t.key)}
                style={[styles.segItem, on && styles.segItemOn]}
              >
                <Ionicons name={t.icon} size={16} color={on ? colors.goldSoft : colors.muted} />
                <Text style={[styles.segText, on && styles.segTextOn]} numberOfLines={1}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {tab === 'overview' && (
            <View style={styles.panel}>
              <View style={styles.pulse}>
                <Text style={styles.pulseLabel}>Available this month</Text>
                <Text style={styles.pulseValue}>
                  ${Math.round(data?.totals?.availableBalance || 0).toLocaleString()}
                </Text>
                <View style={styles.pulseStats}>
                  <View style={styles.pulseStat}>
                    <Text style={styles.pulseStatLabel}>Income</Text>
                    <Text style={styles.pulseStatVal}>
                      ${Math.round(data?.totals?.monthlyIncome || 0).toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.pulseDivider} />
                  <View style={styles.pulseStat}>
                    <Text style={styles.pulseStatLabel}>Expenses</Text>
                    <Text style={styles.pulseStatVal}>
                      ${Math.round(data?.totals?.monthlyExpenses || 0).toLocaleString()}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.quickRow}>
                <Pressable style={styles.quickBtn} onPress={() => setModal('income')}>
                  <Ionicons name="add-circle" size={20} color={colors.tealDeep} />
                  <Text style={styles.quickText}>Add income</Text>
                </Pressable>
                <Pressable style={styles.quickBtn} onPress={() => setModal('expense')}>
                  <Ionicons name="remove-circle" size={20} color={colors.coral} />
                  <Text style={styles.quickText}>Add expense</Text>
                </Pressable>
              </View>

              <Text style={styles.sectionTitle}>Top categories</Text>
              {breakdown.length ? (
                breakdown.slice(0, 5).map(([k, v]) => (
                  <View key={k} style={styles.catRow}>
                    <View style={styles.catLeft}>
                      <View style={styles.catDot} />
                      <Text style={styles.catName}>{k}</Text>
                    </View>
                    <Text style={styles.catAmt}>${Math.round(v).toLocaleString()}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.hint}>No expense categories yet — finish onboarding or add spend.</Text>
              )}
            </View>
          )}

          {tab === 'income' && (
            <View style={styles.panel}>
              <View style={styles.infoCard}>
                <Text style={styles.infoLabel}>Monthly income (dashboard)</Text>
                <Text style={styles.infoValue}>${Math.round(profileIncome).toLocaleString()}</Text>
                <Text style={styles.hint}>
                  {data?.totals?.estimated?.income
                    ? 'From your profile. Add entries below to override.'
                    : 'From your logged income entries.'}
                </Text>
              </View>

              <Pressable style={styles.addBar} onPress={() => setModal('income')}>
                <Ionicons name="add" size={22} color="#fff" />
                <Text style={styles.addBarText}>Add income source</Text>
              </Pressable>

              {incomes.length === 0 ? (
                <Empty
                  icon="wallet-outline"
                  title="No income entries yet"
                  body="Your profile income still counts on the dashboard. Log sources here for a clearer breakdown."
                  action="Log first income"
                  onAction={() => setModal('income')}
                />
              ) : (
                incomes.map((i: any) => (
                  <View key={i.id} style={styles.listCard}>
                    <View style={[styles.listIcon, { backgroundColor: colors.mist }]}>
                      <Ionicons name="arrow-down" size={18} color={colors.tealDeep} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listTitle}>{i.source}</Text>
                      <Text style={styles.listMeta}>{i.frequency}</Text>
                    </View>
                    <Text style={styles.listAmt}>${i.amount}</Text>
                    <Pressable
                      hitSlop={10}
                      onPress={async () => {
                        await api.deleteIncome(i.id);
                        load();
                      }}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.coral} />
                    </Pressable>
                  </View>
                ))
              )}
            </View>
          )}

          {tab === 'expenses' && (
            <View style={styles.panel}>
              <Pressable style={styles.addBar} onPress={() => setModal('expense')}>
                <Ionicons name="add" size={22} color="#fff" />
                <Text style={styles.addBarText}>Add expense</Text>
              </Pressable>

              {expenses.length === 0 ? (
                <>
                  <Empty
                    icon="receipt-outline"
                    title="No logged expenses"
                    body="Planned categories from onboarding still show on Pulse. Log real spends here."
                    action="Log an expense"
                    onAction={() => setModal('expense')}
                  />
                  {breakdown.length > 0 && (
                    <>
                      <Text style={styles.sectionTitle}>Planned this month</Text>
                      {breakdown.map(([k, v]) => (
                        <View key={k} style={styles.catRow}>
                          <Text style={styles.catName}>{k}</Text>
                          <Text style={styles.catAmt}>${Math.round(v).toLocaleString()}</Text>
                        </View>
                      ))}
                    </>
                  )}
                </>
              ) : (
                expenses.map((e: any) => (
                  <View key={e.id} style={styles.listCard}>
                    <View style={[styles.listIcon, { backgroundColor: colors.coralSoft }]}>
                      <Ionicons name="arrow-up" size={18} color={colors.coral} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listTitle}>{e.description || e.category}</Text>
                      <Text style={styles.listMeta}>
                        {e.category} · {e.date}
                      </Text>
                    </View>
                    <Text style={styles.listAmt}>${e.amount}</Text>
                    <Pressable
                      hitSlop={10}
                      onPress={async () => {
                        await api.deleteExpense(e.id);
                        load();
                      }}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.coral} />
                    </Pressable>
                  </View>
                ))
              )}
            </View>
          )}

          {tab === 'budgets' && (
            <View style={styles.panel}>
              <Pressable style={styles.addBar} onPress={() => setModal('budget')}>
                <Ionicons name="add" size={22} color="#fff" />
                <Text style={styles.addBarText}>Set category budget</Text>
              </Pressable>

              {budgets.length === 0 ? (
                <Empty
                  icon="pie-chart-outline"
                  title="No budgets yet"
                  body="Caps help you stay on track. Set a monthly limit per category."
                  action="Create a budget"
                  onAction={() => setModal('budget')}
                />
              ) : (
                budgets.map((b: any) => {
                  const spent = spentFor(b.category);
                  const over = spent > b.limitAmount;
                  const pct = b.limitAmount ? Math.min(spent / b.limitAmount, 1.2) : 0;
                  return (
                    <View key={b.id} style={styles.budgetCard}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.listTitle}>{b.category}</Text>
                        <Text style={[styles.budgetFrac, over && { color: colors.coral }]}>
                          ${Math.round(spent)} / ${b.limitAmount}
                        </Text>
                      </View>
                      <ProgressBar progress={pct} color={over ? colors.coral : colors.teal} />
                      <Text style={styles.listMeta}>
                        {over
                          ? `Over by $${Math.round(spent - b.limitAmount)}`
                          : `$${Math.round(b.limitAmount - spent)} left`}
                      </Text>
                    </View>
                  );
                })
              )}
            </View>
          )}

          {tab === 'goals' && (
            <View style={styles.panel}>
              <Pressable
                style={[styles.addBar, { backgroundColor: colors.gold }]}
                onPress={() => setModal('goal')}
              >
                <Ionicons name="add" size={22} color={colors.ink} />
                <Text style={[styles.addBarText, { color: colors.ink }]}>New savings goal</Text>
              </Pressable>

              {goals.length === 0 ? (
                <Empty
                  icon="flag-outline"
                  title="No goals yet"
                  body="Name something you’re saving for — Nemo will track progress with you."
                  action="Add a goal"
                  onAction={() => setModal('goal')}
                />
              ) : (
                goals.map((g: any) => {
                  const pct = g.targetAmount ? g.currentAmount / g.targetAmount : 0;
                  return (
                    <View key={g.id} style={styles.budgetCard}>
                      <Text style={styles.listTitle}>{g.name}</Text>
                      <Text style={styles.listMeta}>
                        ${g.currentAmount} of ${g.targetAmount} · {Math.round(pct * 100)}%
                      </Text>
                      <ProgressBar progress={pct} color={colors.gold} />
                      <Pressable
                        style={styles.nudge}
                        onPress={async () => {
                          await api.updateGoal(g.id, { currentAmount: g.currentAmount + 50 });
                          load();
                        }}
                      >
                        <Text style={styles.nudgeText}>+ $50 progress</Text>
                      </Pressable>
                    </View>
                  );
                })
              )}
            </View>
          )}

        </ScrollView>

      </SafeAreaView>

      <BottomSheet visible={!!modal} title={sheetTitle} onClose={resetModal}>
        {modal === 'income' && (
          <>
            <Input
              label="Amount ($)"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              placeholder="3200"
            />
            <Text style={styles.fieldLabel}>Source</Text>
            <View style={styles.chips}>
              {['Salary', 'Freelance', 'Side hustle', 'Other'].map((s) => (
                <Chip key={s} label={s} selected={source === s} onPress={() => setSource(s)} />
              ))}
            </View>
          </>
        )}
        {modal === 'expense' && (
          <>
            <Input
              label="Amount ($)"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              placeholder="42"
            />
            <Input
              label="Description"
              value={description}
              onChangeText={setDescription}
              placeholder="Coffee"
            />
            <Text style={styles.fieldLabel}>Category</Text>
            <View style={styles.chips}>
              {expenseCategories.map((c) => (
                <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
              ))}
            </View>
          </>
        )}
        {modal === 'budget' && (
          <>
            <Input
              label="Monthly limit ($)"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              placeholder="400"
            />
            <Text style={styles.fieldLabel}>Category</Text>
            <View style={styles.chips}>
              {expenseCategories.map((c) => (
                <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
              ))}
            </View>
          </>
        )}
        {modal === 'goal' && (
          <>
            <Input
              label="Goal name"
              value={goalName}
              onChangeText={setGoalName}
              placeholder="Emergency fund"
            />
            <Input
              label="Target ($)"
              keyboardType="numeric"
              value={target}
              onChangeText={setTarget}
              placeholder="5000"
            />
          </>
        )}

        <View style={styles.modalActions}>
          <Button title="Cancel" variant="secondary" onPress={resetModal} style={{ flex: 1 }} />
          <Button title="Save" onPress={submit} loading={loading} style={{ flex: 1 }} />
        </View>
      </BottomSheet>
      </View>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  header: { paddingHorizontal: PAGE_PAD, paddingTop: 8, paddingBottom: 4 },
  kicker: {
    fontFamily: 'DMSans_700Bold',
    color: colors.tealDeep,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 26,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  segment: {
    flexDirection: 'row',
    marginHorizontal: PAGE_PAD,
    marginTop: 10,
    marginBottom: 6,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderRadius: 16,
    padding: 4,
    gap: 2,
  },
  segItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 12,
    gap: 2,
  },
  segItemOn: { backgroundColor: colors.ink },
  segText: { fontFamily: 'DMSans_700Bold', fontSize: 10, color: colors.muted },
  segTextOn: { color: colors.goldSoft },
  scroll: { padding: PAGE_PAD, paddingBottom: TAB_DOCK + 28 },
  panel: { gap: 12 },
  pulse: {
    backgroundColor: colors.abyss,
    borderRadius: radii.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(94,212,196,0.18)',
  },
  pulseLabel: { fontFamily: 'DMSans_500Medium', color: colors.tealBright, fontSize: 12 },
  pulseValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 36,
    color: colors.white,
    letterSpacing: -1,
    marginTop: 4,
  },
  pulseStats: {
    flexDirection: 'row',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  pulseStat: { flex: 1 },
  pulseStatLabel: { fontFamily: 'DMSans_400Regular', color: 'rgba(255,255,255,0.55)', fontSize: 12 },
  pulseStatVal: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.white, fontSize: 16, marginTop: 2 },
  pulseDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginHorizontal: 12 },
  quickRow: { flexDirection: 'row', gap: 10 },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surfaceSolid,
    borderRadius: radii.md,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.soft,
  },
  quickText: { fontFamily: 'DMSans_700Bold', color: colors.ink, fontSize: 13 },
  sectionTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
    color: colors.ink,
    marginTop: 4,
  },
  catRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceSolid,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  catLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.teal },
  catName: { fontFamily: 'DMSans_700Bold', color: colors.ink, fontSize: 14 },
  catAmt: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.slate, fontSize: 14 },
  infoCard: {
    backgroundColor: colors.surfaceSolid,
    borderRadius: radii.md,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.soft,
  },
  infoLabel: { fontFamily: 'DMSans_500Medium', color: colors.muted, fontSize: 12 },
  infoValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    color: colors.ink,
    marginTop: 2,
  },
  hint: { fontFamily: 'DMSans_400Regular', color: colors.muted, fontSize: 12, marginTop: 4, lineHeight: 17 },
  addBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.teal,
    borderRadius: radii.md,
    paddingVertical: 14,
  },
  addBarText: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.white, fontSize: 15 },
  empty: {
    backgroundColor: colors.surfaceSolid,
    borderRadius: radii.lg,
    padding: 22,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.line,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.mist,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 17, color: colors.ink },
  emptyBody: {
    fontFamily: 'DMSans_400Regular',
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
    fontSize: 13,
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceSolid,
    borderRadius: radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  listIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listTitle: { fontFamily: 'DMSans_700Bold', color: colors.ink, fontSize: 14 },
  listMeta: { fontFamily: 'DMSans_400Regular', color: colors.muted, fontSize: 12, marginTop: 2 },
  listAmt: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.ink, fontSize: 15 },
  budgetCard: {
    backgroundColor: colors.surfaceSolid,
    borderRadius: radii.md,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.line,
  },
  budgetFrac: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.slate, fontSize: 13 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nudge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.goldSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    marginTop: 4,
  },
  nudgeText: { fontFamily: 'DMSans_700Bold', color: colors.ink, fontSize: 12 },
  fieldLabel: { fontFamily: 'PlusJakartaSans_600SemiBold', color: colors.slate, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4, marginBottom: 4 },
});
