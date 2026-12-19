import React, { useEffect } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { NemoCharacter } from '../../components/nemo/NemoCharacter';
import { Button } from '../../components/ui/Button';
import { AppBackground } from '../../components/ui/AppBackground';
import { usePhoneLayout } from '../../components/ui/PhoneLayoutContext';
import { PAGE_PAD } from '../../constants/layout';
import { colors, shadow } from '../../constants/theme';

export default function Welcome() {
  const router = useRouter();
  const { width, height } = usePhoneLayout();
  const brandScale = useSharedValue(0.85);
  const ring = useSharedValue(0.9);

  useEffect(() => {
    brandScale.value = withDelay(200, withSpring(1, { damping: 12 }));
    ring.value = withDelay(100, withSpring(1, { damping: 14 }));
  }, []);

  const brandStyle = useAnimatedStyle(() => ({
    transform: [{ scale: brandScale.value }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ring.value }],
    opacity: 0.5 + ring.value * 0.4,
  }));

  const charSize = Math.min(width * 0.72, 260);
  const ringOuter = width * 0.82;
  const ringInner = width * 0.62;

  return (
    <AppBackground>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={[styles.stage, { minHeight: height * 0.52 }]}>
          <Animated.View
            style={[
              styles.ring,
              ringStyle,
              { width: ringOuter, height: ringOuter, borderRadius: ringOuter / 2 },
            ]}
          />
          <Animated.View
            style={[
              styles.ringInner,
              ringStyle,
              { width: ringInner, height: ringInner, borderRadius: ringInner / 2 },
            ]}
          />
          <Animated.View entering={FadeIn.duration(800)} style={styles.character}>
            <NemoCharacter pose="savings" mood="happy" size={charSize} circle />
          </Animated.View>

          <Animated.View style={[styles.brandBlock, brandStyle]}>
            <Text style={styles.brand}>NEMO</Text>
            <View style={styles.tag}>
              <Text style={styles.tagText}>pocket money companion</Text>
            </View>
          </Animated.View>
        </View>

        <Animated.View entering={FadeInUp.delay(350).springify()} style={styles.bottomDock}>
          <Text style={styles.line}>See where it goes.{'\n'}Ask what to do next.</Text>
          <Button title="Open your pocket" onPress={() => router.push('/(auth)/signup')} />
          <Pressable onPress={() => router.push('/(auth)/login')} hitSlop={12}>
            <Text style={styles.login}>Already in? Slip back in</Text>
          </Pressable>
        </Animated.View>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, width: '100%' },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: 'rgba(14,159,144,0.35)',
  },
  ringInner: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  character: { zIndex: 2, marginTop: -12 },
  brandBlock: {
    position: 'absolute',
    bottom: 4,
    alignItems: 'center',
    zIndex: 3,
  },
  brand: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 52,
    letterSpacing: -2,
    color: colors.ink,
    textShadowColor: 'rgba(255,255,255,0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  tag: {
    marginTop: -2,
    backgroundColor: colors.ink,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    ...shadow.soft,
  },
  tagText: {
    fontFamily: 'DMSans_700Bold',
    color: colors.tealBright,
    fontSize: 10,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  bottomDock: {
    paddingHorizontal: PAGE_PAD,
    paddingBottom: 12,
    gap: 12,
  },
  line: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 20,
    lineHeight: 26,
    color: colors.ink,
    textAlign: 'center',
    marginBottom: 2,
  },
  login: {
    textAlign: 'center',
    fontFamily: 'DMSans_500Medium',
    color: colors.slate,
    fontSize: 14,
    paddingVertical: 4,
  },
});
