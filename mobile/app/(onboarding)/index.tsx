import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as Speech from 'expo-speech';
import { NemoCharacter } from '../../components/nemo/NemoCharacter';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Chip } from '../../components/ui/Chip';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { AppBackground } from '../../components/ui/AppBackground';
import { api } from '../../services/api';
import { useAuth } from '../../store/auth';
import {
  challengeOptions,
  colors,
  expenseCategories,
  goalOptions,
  radii,
  shadow,
} from '../../constants/theme';
import { PAGE_PAD } from '../../constants/layout';

type Mode = 'manual' | 'voice';

const steps = [
  'About you',
  'Income',
  'Expenses',
  'Savings & debt',
  'Goals',
  'Statement',
  'Review',
];

export default function Onboarding() {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const setProfile = useAuth((s) => s.setProfile);
  const refresh = useAuth((s) => s.refresh);

  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<Mode>('manual');
  const [loading, setLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<any[] | null>(null);
  const [summary, setSummary] = useState<any | null>(null);

  const [name, setName] = useState(user?.name || '');
  const [ageRange, setAgeRange] = useState('25-34');
  const [employmentStatus, setEmploymentStatus] = useState('Employed');
  const [occupation, setOccupation] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState('4500');
  const [incomeSource, setIncomeSource] = useState('Salary');
  const [additionalIncome, setAdditionalIncome] = useState('0');
  const [payFrequency, setPayFrequency] = useState('monthly');
  const [expenses, setExpenses] = useState<Record<string, string>>({
    Housing: '1400',
    Groceries: '400',
    Transportation: '180',
    Utilities: '160',
    Shopping: '120',
    Entertainment: '80',
    Subscriptions: '45',
    Healthcare: '50',
    Other: '40',
  });
  const [currentSavings, setCurrentSavings] = useState('2500');
  const [existingDebt, setExistingDebt] = useState('3200');
  const [monthlyDebtPayment, setMonthlyDebtPayment] = useState('220');
  const [otherCommitments, setOtherCommitments] = useState('0');
  const [goals, setGoals] = useState<string[]>(['Build savings', 'Manage monthly expenses']);
  const [challenges, setChallenges] = useState<string[]>(['Not knowing how to allocate a paycheck']);
  const [voicePrompt, setVoicePrompt] = useState('');

  const progress = (step + 1) / steps.length;

  const nemoLine = useMemo(() => {
    const lines = [
      `Nice to meet you${name ? `, ${name.split(' ')[0]}` : ''}! Let’s sketch your money picture.`,
      'How does money come in each month?',
      'Where does it usually go? Rough numbers are fine.',
      'Savings and debt help me give honest advice.',
      'What are we aiming for together?',
      'Optional: upload a PDF statement and I’ll extract transactions.',
      'Looking good — ready to open your dashboard?',
    ];
    return lines[step];
  }, [step, name]);

  const speak = (text: string) => {
    Speech.stop();
    Speech.speak(text, { rate: 0.95, pitch: 1.05 });
  };

  const toggleGoal = (g: string) => {
    setGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };
  const toggleChallenge = (c: string) => {
    setChallenges((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const applyVoiceParse = () => {
    const text = voicePrompt.toLowerCase();
    const money = text.match(/\$?\d{2,6}/g)?.map((m) => Number(m.replace('$', ''))) || [];
    if (step === 0) {
      const maybeName = voicePrompt.match(/(?:i'm|i am|my name is)\s+([a-zA-Z]+)/i);
      if (maybeName) setName(maybeName[1]);
      if (text.includes('student')) setEmploymentStatus('Student');
      if (text.includes('self')) setEmploymentStatus('Self-employed');
    }
    if (step === 1 && money[0]) setMonthlyIncome(String(money[0]));
    if (step === 2 && money[0]) {
      setExpenses((e) => ({ ...e, Housing: String(money[0]), Groceries: String(money[1] || e.Groceries) }));
    }
    if (step === 3) {
      if (money[0]) setCurrentSavings(String(money[0]));
      if (money[1]) setExistingDebt(String(money[1]));
    }
    speak('Got it — I filled what I understood. Tweak anything that looks off.');
    Alert.alert('Voice captured', 'I filled fields from what you said. Review before continuing.');
  };

  const pickStatement = async () => {
    try {
      const file = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });
      if (file.canceled || !file.assets?.[0]) return;
      const asset = file.assets[0];
      setUploadStatus('Uploading & processing…');
      setLoading(true);
      const result = await api.uploadStatement(asset.uri, asset.name);
      setExtracted(result.transactions || []);
      setSummary(result.summary);
      setUploadStatus(result.warning ? `Needs review — ${result.warning}` : 'Processed successfully');
      if (result.summary?.byCategory) {
        const next = { ...expenses };
        for (const [k, v] of Object.entries(result.summary.byCategory)) {
          next[k] = String(Math.round(Number(v)));
        }
        setExpenses(next);
      }
      if (result.summary?.totalIncome) setMonthlyIncome(String(Math.round(result.summary.totalIncome)));
    } catch (e: any) {
      setUploadStatus(e.message || 'Could not process document');
      Alert.alert('Upload issue', e.message || 'Try another PDF or continue manually.');
    } finally {
      setLoading(false);
    }
  };

  const buildPayload = (complete: boolean) => {
    const expenseNums: Record<string, number> = {};
    for (const [k, v] of Object.entries(expenses)) expenseNums[k] = Number(v) || 0;
    return {
      name: name.trim() || user?.name,
      ageRange,
      employmentStatus,
      occupation,
      monthlyIncome: Number(monthlyIncome) || 0,
      incomeSource,
      additionalIncome: Number(additionalIncome) || 0,
      payFrequency,
      expenses: expenseNums,
      currentSavings: Number(currentSavings) || 0,
      existingDebt: Number(existingDebt) || 0,
      monthlyDebtPayment: Number(monthlyDebtPayment) || 0,
      otherCommitments: Number(otherCommitments) || 0,
      goals,
      challenges,
      onboardingStep: step,
      onboardingComplete: complete,
    };
  };

  const saveAndNext = async () => {
    try {
      setLoading(true);
      if (step < steps.length - 1) {
        const { profile } = await api.saveProfile(buildPayload(false));
        setProfile(profile);
        setStep((s) => s + 1);
        if (mode === 'voice') speak(nemoLine);
      } else {
        const { profile } = await api.saveProfile(buildPayload(true));
        setProfile(profile);
        await refresh();
        speak('Your dashboard is ready. Let’s make sense of your money together.');
        router.replace('/(tabs)/dashboard');
      }
    } catch (e: any) {
      Alert.alert('Save failed', e.message || 'Check your connection to the Nemo API.');
    } finally {
      setLoading(false);
    }
  };

  const back = () => {
    if (step === 0) return;
    setStep((s) => s - 1);
  };

  return (
    <AppBackground>
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.top}>
          <View style={styles.topRow}>
            <View>
              <Text style={styles.kicker}>Building your pocket</Text>
              <Text style={styles.stepLabel}>
                {step + 1}/{steps.length} · {steps[step]}
              </Text>
            </View>
            <View style={styles.modeToggle}>
              <Pressable
                onPress={() => setMode('manual')}
                style={[styles.modeBtn, mode === 'manual' && styles.modeOn]}
              >
                <Text style={[styles.modeText, mode === 'manual' && styles.modeTextOn]}>Tap</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMode('voice');
                  speak(nemoLine);
                }}
                style={[styles.modeBtn, mode === 'voice' && styles.modeOn]}
              >
                <Text style={[styles.modeText, mode === 'voice' && styles.modeTextOn]}>Speak</Text>
              </Pressable>
            </View>
          </View>
          <ProgressBar progress={progress} color={colors.coral} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.nemoStage}>
            <NemoCharacter
              pose={step === 5 || step === 3 ? 'savings' : 'wave'}
              mood={mode === 'voice' ? 'listening' : step === steps.length - 1 ? 'proud' : 'friendly'}
              size={96}
              circle
            />
            <View style={[styles.bubble, shadow.soft]}>
              <Text style={styles.bubbleText}>{nemoLine}</Text>
            </View>
          </View>

          {mode === 'voice' && step < 5 && (
            <View style={styles.voiceBox}>
              <Text style={styles.sectionTitle}>Say it in your words</Text>
              <Input
                value={voicePrompt}
                onChangeText={setVoicePrompt}
                placeholder="e.g. I make 4500 a month, rent is 1400…"
                multiline
                style={{ minHeight: 80, textAlignVertical: 'top' }}
              />
              <Button title="Fill from what I said" variant="secondary" onPress={applyVoiceParse} />
            </View>
          )}

          {step === 0 && (
            <View style={styles.section}>
              <Input label="Name" value={name} onChangeText={setName} />
              <Text style={styles.sectionTitle}>Age range</Text>
              <View style={styles.chips}>
                {['18-24', '25-34', '35-44', '45-54', '55+'].map((a) => (
                  <Chip key={a} label={a} selected={ageRange === a} onPress={() => setAgeRange(a)} />
                ))}
              </View>
              <Text style={styles.sectionTitle}>Employment</Text>
              <View style={styles.chips}>
                {['Employed', 'Self-employed', 'Student', 'Unemployed', 'Other'].map((e) => (
                  <Chip
                    key={e}
                    label={e}
                    selected={employmentStatus === e}
                    onPress={() => setEmploymentStatus(e)}
                  />
                ))}
              </View>
              <Input
                label="Occupation (optional)"
                value={occupation}
                onChangeText={setOccupation}
                placeholder="Product designer"
              />
            </View>
          )}

          {step === 1 && (
            <View style={styles.section}>
              <Input
                label="Monthly income"
                keyboardType="numeric"
                value={monthlyIncome}
                onChangeText={setMonthlyIncome}
              />
              <Text style={styles.sectionTitle}>Primary source</Text>
              <View style={styles.chips}>
                {['Salary', 'Freelance', 'Business', 'Investments', 'Other'].map((s) => (
                  <Chip key={s} label={s} selected={incomeSource === s} onPress={() => setIncomeSource(s)} />
                ))}
              </View>
              <Input
                label="Additional monthly income"
                keyboardType="numeric"
                value={additionalIncome}
                onChangeText={setAdditionalIncome}
              />
              <Text style={styles.sectionTitle}>Pay frequency</Text>
              <View style={styles.chips}>
                {['weekly', 'biweekly', 'monthly', 'annual'].map((f) => (
                  <Chip key={f} label={f} selected={payFrequency === f} onPress={() => setPayFrequency(f)} />
                ))}
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={styles.section}>
              {expenseCategories.map((cat) => (
                <Input
                  key={cat}
                  label={cat}
                  keyboardType="numeric"
                  value={expenses[cat] || '0'}
                  onChangeText={(v) => setExpenses((prev) => ({ ...prev, [cat]: v }))}
                />
              ))}
            </View>
          )}

          {step === 3 && (
            <View style={styles.section}>
              <Input
                label="Current savings"
                keyboardType="numeric"
                value={currentSavings}
                onChangeText={setCurrentSavings}
              />
              <Input
                label="Existing debt"
                keyboardType="numeric"
                value={existingDebt}
                onChangeText={setExistingDebt}
              />
              <Input
                label="Monthly debt repayments"
                keyboardType="numeric"
                value={monthlyDebtPayment}
                onChangeText={setMonthlyDebtPayment}
              />
              <Input
                label="Other monthly commitments"
                keyboardType="numeric"
                value={otherCommitments}
                onChangeText={setOtherCommitments}
              />
            </View>
          )}

          {step === 4 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Financial goals</Text>
              <View style={styles.chips}>
                {goalOptions.map((g) => (
                  <Chip key={g} label={g} selected={goals.includes(g)} onPress={() => toggleGoal(g)} />
                ))}
              </View>
              <Text style={[styles.sectionTitle, { marginTop: 12 }]}>Current challenges</Text>
              <View style={styles.chips}>
                {challengeOptions.map((c) => (
                  <Chip
                    key={c}
                    label={c}
                    selected={challenges.includes(c)}
                    onPress={() => toggleChallenge(c)}
                  />
                ))}
              </View>
            </View>
          )}

          {step === 5 && (
            <View style={styles.section}>
              <View style={[styles.uploadCard, shadow.soft]}>
                <Text style={styles.uploadTitle}>Bank statement (PDF)</Text>
                <Text style={styles.uploadSub}>
                  Optional. Nemo extracts dates, amounts, and categories. You can edit everything.
                </Text>
                <Button title="Upload PDF statement" onPress={pickStatement} loading={loading} />
                {!!uploadStatus && <Text style={styles.status}>{uploadStatus}</Text>}
                {summary && (
                  <View style={styles.summaryBox}>
                    <Text style={styles.summaryLine}>Income found: ${summary.totalIncome}</Text>
                    <Text style={styles.summaryLine}>Expenses found: ${summary.totalExpenses}</Text>
                    <Text style={styles.summaryLine}>{summary.transactionCount} transactions</Text>
                  </View>
                )}
              </View>
              {extracted?.slice(0, 6).map((t) => (
                <View key={t.id} style={styles.txRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txDesc} numberOfLines={1}>
                      {t.description}
                    </Text>
                    <Text style={styles.txMeta}>
                      {t.date} · {t.category}
                    </Text>
                  </View>
                  <Text style={[styles.txAmt, { color: t.type === 'income' ? colors.success : colors.ink }]}>
                    {t.type === 'income' ? '+' : ''}${Math.abs(t.amount).toFixed(2)}
                  </Text>
                </View>
              ))}
              <Button title="Skip for now" variant="ghost" onPress={() => setStep(6)} />
            </View>
          )}

          {step === 6 && (
            <View style={styles.section}>
              <View style={[styles.reviewCard, shadow.soft]}>
                <Text style={styles.reviewTitle}>Your picture</Text>
                <Text style={styles.reviewLine}>Name: {name || user?.name}</Text>
                <Text style={styles.reviewLine}>Income: ${monthlyIncome}/mo ({incomeSource})</Text>
                <Text style={styles.reviewLine}>
                  Expenses:{' '}
                  $
                  {Object.values(expenses)
                    .reduce((s, v) => s + (Number(v) || 0), 0)
                    .toLocaleString()}
                </Text>
                <Text style={styles.reviewLine}>Savings: ${currentSavings}</Text>
                <Text style={styles.reviewLine}>Debt: ${existingDebt}</Text>
                <Text style={styles.reviewLine}>Goals: {goals.join(', ') || '—'}</Text>
              </View>
              <Text style={styles.hint}>You can edit any of this later in Settings or Money.</Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          {step > 0 && <Button title="Back" variant="secondary" onPress={back} style={{ flex: 1 }} />}
          <Button
            title={step === steps.length - 1 ? 'Open my pocket' : 'Next beat'}
            onPress={saveAndNext}
            loading={loading}
            style={{ flex: 2 }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  top: { paddingHorizontal: PAGE_PAD, paddingTop: 8, gap: 10 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: {
    fontFamily: 'DMSans_700Bold',
    color: colors.coral,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  stepLabel: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.ink, fontSize: 15, marginTop: 2 },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.foam,
    borderRadius: radii.full,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.line,
  },
  modeBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radii.full },
  modeOn: { backgroundColor: colors.ink },
  modeText: { fontFamily: 'DMSans_500Medium', color: colors.muted, fontSize: 12 },
  modeTextOn: { color: colors.tealBright, fontFamily: 'DMSans_700Bold' },
  scroll: { padding: PAGE_PAD, paddingBottom: 32 },
  nemoStage: { alignItems: 'center', marginBottom: 12, gap: 6 },
  bubble: {
    backgroundColor: colors.ink,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxWidth: '92%',
  },
  bubbleText: { fontFamily: 'DMSans_500Medium', color: '#fff', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  section: { gap: 12 },
  sectionTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    color: colors.ink,
    fontSize: 15,
    marginBottom: 4,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  voiceBox: { gap: 10, marginBottom: 16 },
  uploadCard: {
    backgroundColor: colors.surfaceSolid,
    borderRadius: radii.lg,
    padding: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  uploadTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 18, color: colors.ink },
  uploadSub: { fontFamily: 'DMSans_400Regular', color: colors.muted, lineHeight: 20 },
  status: { fontFamily: 'DMSans_500Medium', color: colors.tealDeep, fontSize: 13 },
  summaryBox: {
    backgroundColor: colors.mist,
    borderRadius: radii.md,
    padding: 12,
    gap: 4,
  },
  summaryLine: { fontFamily: 'DMSans_500Medium', color: colors.tealDeep },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSolid,
    padding: 12,
    borderRadius: radii.md,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  txDesc: { fontFamily: 'DMSans_700Bold', color: colors.ink, fontSize: 13 },
  txMeta: { fontFamily: 'DMSans_400Regular', color: colors.muted, fontSize: 11, marginTop: 2 },
  txAmt: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 14 },
  reviewCard: {
    backgroundColor: colors.ink,
    borderRadius: radii.lg,
    padding: 18,
    gap: 8,
  },
  reviewTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: colors.tealBright, marginBottom: 4 },
  reviewLine: { fontFamily: 'DMSans_400Regular', color: 'rgba(255,255,255,0.85)', fontSize: 15, lineHeight: 22 },
  hint: { fontFamily: 'DMSans_400Regular', color: colors.muted, marginTop: 8 },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: PAGE_PAD,
    paddingBottom: 12,
    paddingTop: 8,
  },
});
