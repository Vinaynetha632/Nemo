import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { NemoCharacter } from '../../components/nemo/NemoCharacter';
import { AppBackground } from '../../components/ui/AppBackground';
import { useAuth } from '../../store/auth';
import { PAGE_PAD } from '../../constants/layout';
import { colors, radii, shadow } from '../../constants/theme';

export default function Login() {
  const router = useRouter();
  const login = useAuth((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async () => {
    setError('');
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    try {
      setLoading(true);
      await login(email.trim().toLowerCase(), password);
      const profile = useAuth.getState().profile;
      if (profile?.onboardingComplete) router.replace('/(tabs)/dashboard');
      else router.replace('/(onboarding)');
    } catch (e: any) {
      const raw = e?.message || '';
      const msg =
        raw === 'Invalid email or password'
          ? 'Wrong email or password. Try demo@nemo.app / nemo123, or create a new account.'
          : raw.includes('Cannot reach API')
            ? raw
            : raw || 'Could not reach the server. Is the API running on port 4000?';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppBackground>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Text style={styles.back}>‹</Text>
            </Pressable>

            <View style={styles.mascot}>
              <NemoCharacter pose="wave" mood="friendly" size={96} circle />
            </View>

            <View style={[styles.sheet, shadow.float]}>
              <Text style={styles.title}>Welcome back</Text>
              <Text style={styles.sub}>Sign in to your Nemo account</Text>
              <Text style={styles.demoHint}>Demo: demo@nemo.app / nemo123</Text>

              {!!error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <View style={styles.form}>
                <Input
                  label="Email"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    setError('');
                  }}
                  placeholder="you@email.com"
                />
                <Input
                  label="Password"
                  secureTextEntry
                  textContentType="password"
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    setError('');
                  }}
                  placeholder="Your password"
                  onSubmitEditing={onSubmit}
                />
                <Button title="Log in" onPress={onSubmit} loading={loading} />
                <Pressable onPress={() => router.push('/(auth)/signup')}>
                  <Text style={styles.switch}>New here? Create an account</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, width: '100%' },
  scroll: { flexGrow: 1, paddingHorizontal: PAGE_PAD, paddingBottom: 24 },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  back: { fontSize: 28, color: colors.ink, marginTop: -2 },
  mascot: { alignItems: 'center', marginVertical: 4 },
  sheet: {
    backgroundColor: colors.surfaceSolid,
    borderRadius: radii.lg,
    padding: 20,
    marginTop: 4,
    borderWidth: 1,
    borderColor: colors.line,
  },
  title: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 26, color: colors.ink },
  sub: { fontFamily: 'DMSans_400Regular', color: colors.muted, marginTop: 4 },
  demoHint: {
    fontFamily: 'DMSans_500Medium',
    color: colors.tealDeep,
    fontSize: 12,
    marginTop: 6,
    marginBottom: 14,
  },
  errorBox: {
    backgroundColor: colors.coralSoft,
    borderRadius: radii.sm,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { fontFamily: 'DMSans_500Medium', color: colors.danger, fontSize: 13, lineHeight: 18 },
  form: { gap: 14 },
  switch: {
    textAlign: 'center',
    marginTop: 8,
    fontFamily: 'DMSans_700Bold',
    color: colors.tealDeep,
  },
});
