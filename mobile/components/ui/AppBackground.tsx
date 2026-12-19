import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors, gradients } from '../../constants/theme';
import { usePhoneLayout } from './PhoneLayoutContext';

export function AppBackground({
  children,
  variant = 'day',
}: {
  children: React.ReactNode;
  variant?: 'day' | 'deep';
}) {
  const { width, height } = usePhoneLayout();
  const a = useSharedValue(0);
  const b = useSharedValue(0);

  useEffect(() => {
    a.value = withRepeat(withTiming(1, { duration: 8000, easing: Easing.inOut(Easing.sin) }), -1, true);
    b.value = withRepeat(withTiming(1, { duration: 10000, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, []);

  const blobA = useAnimatedStyle(() => ({
    transform: [
      { translateX: a.value * 16 },
      { translateY: a.value * -10 },
      { scale: 1 + a.value * 0.05 },
    ],
  }));
  const blobB = useAnimatedStyle(() => ({
    transform: [
      { translateX: b.value * -18 },
      { translateY: b.value * 14 },
      { scale: 1.03 - b.value * 0.04 },
    ],
  }));

  const gradient = variant === 'deep' ? gradients.deep : gradients.day;

  return (
    <View style={[styles.root, { width, maxWidth: width }]}>
      <LinearGradient colors={[...gradient]} style={StyleSheet.absoluteFill} />
      <Animated.View
        style={[
          styles.blob,
          blobA,
          {
            backgroundColor: variant === 'deep' ? colors.blobDeep : colors.blobTeal,
            top: height * 0.05,
            left: -width * 0.2,
            width: width * 0.72,
            height: width * 0.72,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.blob,
          blobB,
          {
            backgroundColor: variant === 'deep' ? colors.blobDeepWarm : colors.blobAmber,
            bottom: height * 0.12,
            right: -width * 0.18,
            width: width * 0.65,
            height: width * 0.65,
          },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, overflow: 'hidden', alignSelf: 'center' },
  blob: { position: 'absolute', borderRadius: 999 },
});
