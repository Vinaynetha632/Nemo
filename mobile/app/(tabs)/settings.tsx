import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { NemoCharacter } from '../../components/nemo/NemoCharacter';
import { AppBackground } from '../../components/ui/AppBackground';
import { api } from '../../services/api';
import { useAuth } from '../../store/auth';
import { PAGE_PAD, TAB_DOCK } from '../../constants/layout';
import { colors, radii, shadow } from '../../constants/theme';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function Settings() {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const profile = useAuth((s) => s.profile);
  const logout = useAuth((s) => s.logout);
  const refresh = useAuth((s) => s.refresh);
  const [name, setName] = useState(user?.name || '');
  const [prefs, setPrefs] = useState({
    budgetReminders: true,
    savingsReminders: true,
    spendingAlerts: true,
    monthlySummaries: true,
  });
  const [reminders, setReminders] = useState<any[]>([]);

  const load = async () => {
    const [{ preferences }, { reminders: r }] = await Promise.all([
      api.getNotificationPrefs(),
      api.reminders(),
    ]);
    setPrefs(preferences);
    setReminders(r);
  };

  useFocusEffect(
    useCallback(() => {
      setName(user?.name || '');
      load().catch(() => {});
    }, [user?.name])
  );

  const saveName = async () => {
    await api.updateMe({ name });
    await refresh();
    Alert.alert('Saved', 'Profile updated.');
  };

  const savePrefs = async (next: typeof prefs) => {
    setPrefs(next);
    await api.saveNotificationPrefs(next);
  };

  const scheduleLocalReminders = async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Enable notifications to get reminders.');
      return;
    }
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const r of reminders.slice(0, 3)) {
      await Notifications.scheduleNotificationAsync({
        content: { title: r.title, body: r.body, data: { screen: r.screen } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 8 + Math.floor(Math.random() * 10),
        },
      });
    }
    Alert.alert('Reminders scheduled', 'Sample alerts coming shortly.');
  };

  const onLogout = async () => {
    await logout();
    router.replace('/(auth)/welcome');
  };

  return (
    <AppBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <NemoCharacter pose="savings" mood="friendly" size={96} circle />
            <Text style={styles.title}>Your corner</Text>
            <Text style={styles.sub}>{user?.email}</Text>
          </View>

          <View style={[styles.card, shadow.soft]}>
            <Text style={styles.cardTitle}>Identity</Text>
            <Input label="Display name" value={name} onChangeText={setName} />
            <Button title="Save" variant="secondary" onPress={saveName} />
            <Text style={styles.meta}>
              Pocket {profile?.onboardingComplete ? 'ready' : 'incomplete'} · {profile?.ageRange || '—'}
            </Text>
            <Button title="Rebuild financial picture" variant="ghost" onPress={() => router.push('/(onboarding)')} />
          </View>

          <View style={[styles.card, shadow.soft]}>
            <Text style={styles.cardTitle}>Nudges</Text>
            {(
              [
                ['budgetReminders', 'Budget check-ins'],
                ['savingsReminders', 'Savings nudges'],
                ['spendingAlerts', 'Spending alerts'],
                ['monthlySummaries', 'Monthly wrap'],
              ] as const
            ).map(([key, label]) => (
              <View key={key} style={styles.switchRow}>
                <Text style={styles.switchLabel}>{label}</Text>
                <Switch
                  value={prefs[key]}
                  onValueChange={(v) => savePrefs({ ...prefs, [key]: v })}
                  trackColor={{ true: colors.tealBright, false: colors.line }}
                  thumbColor={prefs[key] ? colors.ink : colors.foam}
                />
              </View>
            ))}
            <Button title="Fire demo reminders" onPress={scheduleLocalReminders} />
          </View>

          <View style={[styles.card, shadow.soft]}>
            <Text style={styles.cardTitle}>Privacy</Text>
            <Text style={styles.privacy}>
              Nemo answers from your numbers only. Conversations live in your account — long-press to delete in the Nemo tab.
            </Text>
          </View>

          <Button title="Log out" variant="danger" onPress={onLogout} />
        </ScrollView>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: PAGE_PAD, gap: 14, paddingBottom: TAB_DOCK + 24 },
  hero: { alignItems: 'center', gap: 4 },
  title: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 26, color: colors.ink },
  sub: { fontFamily: 'DMSans_400Regular', color: colors.muted },
  card: {
    backgroundColor: colors.surfaceSolid,
    borderRadius: radii.lg,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  cardTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 17, color: colors.ink },
  meta: { fontFamily: 'DMSans_400Regular', color: colors.muted, fontSize: 13 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchLabel: { fontFamily: 'DMSans_500Medium', color: colors.slate, flex: 1, paddingRight: 12 },
  privacy: { fontFamily: 'DMSans_400Regular', color: colors.slate, lineHeight: 21 },
});
