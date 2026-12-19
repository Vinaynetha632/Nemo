import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { NemoCharacter } from '../../components/nemo/NemoCharacter';
import { AppBackground } from '../../components/ui/AppBackground';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { usePhoneLayout } from '../../components/ui/PhoneLayoutContext';
import { api } from '../../services/api';
import { useAuth } from '../../store/auth';
import { PAGE_PAD, TAB_DOCK } from '../../constants/layout';
import { chartPalette, colors, radii, shadow } from '../../constants/theme';

function money(n: number) {
  return `$${Math.round(n || 0).toLocaleString()}`;
}

const palette = chartPalette;

export default function Dashboard() {
  const router = useRouter();
  const { width } = usePhoneLayout();
  const user = useAuth((s) => s.user);
  const [data, setData] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const chipW = Math.round(width * 0.4);

  const load = async () => {
    try {
      setData(await api.dashboard());
    } catch {
      /* keep */
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const firstName = user?.name?.split(' ')[0] || 'there';
  const available = data?.totals?.availableBalance || 0;
  const income = data?.totals?.monthlyIncome || 0;
  const expenses = data?.totals?.monthlyExpenses || 0;
  const spendRatio = income > 0 ? Math.min(1, expenses / income) : 0;
  const insight = data?.insights?.[0];
  const goal = data?.savingsGoals?.[0];
  const cats = Object.entries(data?.expenseBreakdown || {})
    .filter(([, v]) => Number(v) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, 6) as [string, number][];

  return (
    <AppBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: TAB_DOCK + 24 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }} tintColor={colors.tealDeep} />
          }
        >
          <View style={styles.topRow}>
            <View>
              <Text style={styles.kicker}>Tonight’s pocket</Text>
              <Text style={styles.hello}>{firstName}</Text>
            </View>
            <Pressable onPress={() => router.push('/(tabs)/settings')} style={styles.avatar}>
              <Text style={styles.avatarText}>{firstName[0]?.toUpperCase()}</Text>
            </Pressable>
          </View>

          {/* Immersive money stage — not a web KPI grid */}
          <Animated.View entering={FadeInDown.springify()} style={styles.stage}>
            <View style={styles.orbit}>
              <View style={[styles.orbitRing, { borderColor: available >= 0 ? colors.teal : colors.coral }]} />
              <NemoCharacter
                pose="savings"
                mood={available >= 0 ? 'proud' : 'thinking'}
                size={132}
                bounce
                circle
              />
            </View>
            <Text style={styles.availLabel}>Left after bills</Text>
            <Text style={[styles.availValue, available < 0 && { color: colors.coral }]}>
              {money(available)}
            </Text>
            <Text style={styles.formula}>
              {money(income)} income − {money(expenses)} expenses
              {(data?.totals?.debtPayment || 0) > 0
                ? ` − ${money(data.totals.debtPayment)} debt`
                : ''}
            </Text>
            <View style={styles.meter}>
              <View style={styles.meterTrack}>
                <View style={[styles.meterFill, { width: `${spendRatio * 100}%` }]} />
              </View>
              <Text style={styles.meterText}>
                {data?.totals?.estimated?.expenses ? 'Using planned expenses' : 'Using this month’s logged spend'}
                {' · '}
                {Math.round(spendRatio * 100)}% of income
              </Text>
            </View>
          </Animated.View>

          {/* Horizontal snap chips — native feel */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
            decelerationRate="fast"
            snapToInterval={chipW + 10}
          >
            {[
              { label: 'In', value: money(income), tint: colors.teal, est: data?.totals?.estimated?.income },
              { label: 'Out', value: money(expenses), tint: colors.coral, est: data?.totals?.estimated?.expenses },
              { label: 'Saved', value: money(data?.totals?.savings), tint: colors.gold },
              { label: 'Debt', value: money(data?.totals?.debt), tint: colors.warning },
            ].map((item, i) => (
              <Animated.View
                key={item.label}
                entering={FadeInRight.delay(i * 80)}
                style={[styles.statChip, shadow.soft, { width: chipW }]}
              >
                <View style={[styles.statDot, { backgroundColor: item.tint }]} />
                <Text style={styles.statLabel}>{item.label}</Text>
                <Text style={styles.statValue}>{item.value}</Text>
                {item.est ? <Text style={styles.est}>est.</Text> : null}
              </Animated.View>
            ))}
          </ScrollView>

          {insight && (
            <Pressable
              style={[styles.whisper, shadow.soft]}
              onPress={() => router.push('/(tabs)/nemo')}
            >
              <NemoCharacter pose="wave" mood="thinking" size={64} bounce={false} circle />
              <View style={{ flex: 1 }}>
                <Text style={styles.whisperEyebrow}>Nemo whispers</Text>
                <Text style={styles.whisperTitle}>{insight.title}</Text>
                <Text style={styles.whisperBody} numberOfLines={3}>
                  {insight.message}
                </Text>
              </View>
            </Pressable>
          )}

          <Text style={styles.section}>Where it leaks</Text>
          <View style={styles.leakWrap}>
            {cats.map(([label, value], i) => {
              const max = Number(cats[0]?.[1]) || 1;
              return (
                <View key={label} style={styles.leakRow}>
                  <View style={[styles.leakIcon, { backgroundColor: palette[i % palette.length] }]}>
                    <Text style={styles.leakIconText}>{label[0]}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.leakMeta}>
                      <Text style={styles.leakLabel}>{label}</Text>
                      <Text style={styles.leakAmt}>{money(Number(value))}</Text>
                    </View>
                    <View style={styles.leakTrack}>
                      <View
                        style={[
                          styles.leakBar,
                          {
                            width: `${(Number(value) / max) * 100}%`,
                            backgroundColor: palette[i % palette.length],
                          },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
            {!cats.length && (
              <Text style={styles.empty}>Finish onboarding or add expenses to see the map.</Text>
            )}
          </View>

          {goal && (
            <View style={[styles.goalCard, shadow.soft]}>
              <Text style={styles.goalEyebrow}>Chasing</Text>
              <Text style={styles.goalTitle}>{goal.name}</Text>
              <ProgressBar
                progress={goal.targetAmount ? goal.currentAmount / goal.targetAmount : 0}
                color={colors.gold}
              />
              <Text style={styles.goalMeta}>
                {money(goal.currentAmount)} · target {money(goal.targetAmount)}
              </Text>
            </View>
          )}

          <Pressable style={[styles.fabAsk, shadow.glow]} onPress={() => router.push('/(tabs)/nemo')}>
            <NemoCharacter pose="wave" mood="happy" size={52} bounce={false} circle />
            <View style={{ flex: 1 }}>
              <Text style={styles.fabTitle}>Tap Nemo</Text>
              <Text style={styles.fabSub}>“Can I afford something fun?”</Text>
            </View>
            <Text style={styles.fabArrow}>↗</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: PAGE_PAD, paddingBottom: 120, gap: 14, width: '100%' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  kicker: {
    fontFamily: 'DMSans_700Bold',
    color: colors.tealDeep,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  hello: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 32, color: colors.ink, letterSpacing: -0.5 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.tealBright, fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 18 },
  stage: { alignItems: 'center', paddingVertical: 8 },
  orbit: {
    width: 148,
    height: 148,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  orbitRing: {
    position: 'absolute',
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 5,
    opacity: 0.95,
  },
  availLabel: { fontFamily: 'DMSans_500Medium', color: colors.muted, fontSize: 13 },
  availValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 40,
    color: colors.ink,
    letterSpacing: -1.2,
    marginTop: 2,
  },
  formula: {
    fontFamily: 'DMSans_400Regular',
    color: colors.slate,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 8,
  },
  meter: { width: '100%', marginTop: 10, gap: 6 },
  meterTrack: {
    height: 8,
    borderRadius: 99,
    backgroundColor: colors.mist,
    overflow: 'hidden',
  },
  meterFill: { height: '100%', backgroundColor: colors.coral, borderRadius: 99 },
  meterText: { fontFamily: 'DMSans_400Regular', color: colors.muted, fontSize: 12, textAlign: 'center' },
  chipRow: { gap: 10, paddingRight: PAGE_PAD },
  statChip: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  statDot: { width: 8, height: 8, borderRadius: 4, marginBottom: 10 },
  statLabel: { fontFamily: 'DMSans_500Medium', color: colors.muted, fontSize: 12 },
  statValue: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: colors.ink, marginTop: 2 },
  est: { fontFamily: 'DMSans_500Medium', color: colors.tealDeep, fontSize: 10, marginTop: 4 },
  whisper: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: colors.ink,
    borderRadius: radii.lg,
    padding: 14,
  },
  whisperEyebrow: {
    fontFamily: 'DMSans_700Bold',
    color: colors.tealBright,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  whisperTitle: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.white, fontSize: 16, marginTop: 2 },
  whisperBody: { fontFamily: 'DMSans_400Regular', color: 'rgba(255,255,255,0.75)', marginTop: 4, lineHeight: 18 },
  section: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    color: colors.ink,
    marginTop: 4,
  },
  leakWrap: { gap: 12 },
  leakRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  leakIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leakIconText: { color: colors.white, fontFamily: 'PlusJakartaSans_800ExtraBold' },
  leakMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  leakLabel: { fontFamily: 'DMSans_700Bold', color: colors.ink, fontSize: 13 },
  leakAmt: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.slate, fontSize: 13 },
  leakTrack: { height: 7, backgroundColor: colors.mist, borderRadius: 99, overflow: 'hidden' },
  leakBar: { height: '100%', borderRadius: 99 },
  empty: { fontFamily: 'DMSans_400Regular', color: colors.muted },
  goalCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.line,
  },
  goalEyebrow: { fontFamily: 'DMSans_700Bold', color: colors.gold, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' },
  goalTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: colors.ink },
  goalMeta: { fontFamily: 'DMSans_400Regular', color: colors.muted, fontSize: 12 },
  fabAsk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.tealBright,
    borderRadius: radii.lg,
    padding: 10,
    paddingRight: 16,
  },
  fabTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 16, color: colors.ink },
  fabSub: { fontFamily: 'DMSans_400Regular', color: colors.slate, fontSize: 12 },
  fabArrow: { fontSize: 22, color: colors.ink, fontFamily: 'PlusJakartaSans_800ExtraBold' },
});
