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

export default function Signup() {
  const router = useRouter();
  const signup = useAuth((s) => s.signup);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async () => {
    setError('');
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError('Add your name, email, and a password (6+ characters).');
      return;
    }
    try {
      setLoading(true);
      await signup(email.trim().toLowerCase(), password, name.trim());
      router.replace('/(onboarding)');
    } catch (e: any) {
      setError(
        e?.message === 'Account already exists'
          ? 'That email is already registered — try logging in instead.'
          : e?.message || 'Could not create account. Is the API running?'
      );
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
              <NemoCharacter pose="savings" mood="proud" size={100} circle />
            </View>

            <View style={[styles.sheet, shadow.float]}>
              <Text style={styles.title}>Create account</Text>
              <Text style={styles.sub}>Takes a minute. Your numbers stay yours.</Text>

              {!!error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <View style={styles.form}>
                <Input label="Name" value={name} onChangeText={setName} placeholder="Alex" />
                <Input
                  label="Email"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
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
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    setError('');
                  }}
                  placeholder="At least 6 characters"
                />
                <Button title="Create account" onPress={onSubmit} loading={loading} />
                <Pressable onPress={() => router.push('/(auth)/login')}>
                  <Text style={styles.switch}>Already have an account? Log in</Text>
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
    borderWidth: 1,
    borderColor: colors.line,
  },
  title: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 26, color: colors.ink },
  sub: { fontFamily: 'DMSans_400Regular', color: colors.muted, marginTop: 4, marginBottom: 14 },
  errorBox: {
    backgroundColor: colors.coralSoft,
    borderRadius: radii.sm,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { fontFamily: 'DMSans_500Medium', color: colors.danger, fontSize: 13, lineHeight: 18 },
  form: { gap: 12 },
  switch: {
    textAlign: 'center',
    marginTop: 8,
    fontFamily: 'DMSans_700Bold',
    color: colors.tealDeep,
  },
});
