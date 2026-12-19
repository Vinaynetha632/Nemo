import React, { useEffect } from 'react';
import { Image, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../../constants/theme';

type Pose = 'wave' | 'savings';
type Mood = 'friendly' | 'happy' | 'thinking' | 'supportive' | 'proud' | 'listening';

type Props = {
  pose?: Pose;
  mood?: Mood;
  size?: number;
  style?: ViewStyle;
  bounce?: boolean;
  /** Clip Nemo into a circular avatar (default true) */
  circle?: boolean;
};

const images = {
  wave: require('../../assets/nemo/nemo-wave.png'),
  savings: require('../../assets/nemo/nemo-savings.png'),
};

export function NemoCharacter({
  pose = 'wave',
  mood = 'friendly',
  size = 180,
  style,
  bounce = true,
  circle = true,
}: Props) {
  const floatY = useSharedValue(0);
  const scale = useSharedValue(1);
  const sparkle = useSharedValue(0);

  useEffect(() => {
    // Keep bounce subtle so the circle crop stays clean
    if (bounce && !circle) {
      floatY.value = withRepeat(
        withSequence(
          withTiming(-8, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      );
    } else if (bounce && circle) {
      floatY.value = withRepeat(
        withSequence(
          withTiming(-2, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1600, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      );
    } else {
      floatY.value = 0;
    }
    sparkle.value = withRepeat(
      withSequence(withTiming(1, { duration: 900 }), withTiming(0.35, { duration: 900 })),
      -1,
      true
    );
  }, [bounce, circle]);

  useEffect(() => {
    if (mood === 'happy' || mood === 'proud') {
      scale.value = withSequence(
        withTiming(1.04, { duration: 180 }),
        withTiming(1, { duration: 220 })
      );
    } else {
      scale.value = withTiming(1, { duration: 200 });
    }
  }, [mood]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }, { scale: scale.value }],
  }));

  const sparkleStyle = useAnimatedStyle(() => ({
    opacity: sparkle.value,
  }));

  // PNGs have transparent padding — zoom with contain so the character fills the circle
  const zoom = pose === 'savings' ? 1.55 : 1.48;
  const imgSize = size * zoom;

  if (circle) {
    return (
      <View style={[{ width: size, height: size }, style]}>
        <Animated.View
          style={[
            styles.circle,
            bodyStyle,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
            },
          ]}
        >
          <Image
            source={images[pose]}
            style={{
              width: imgSize,
              height: imgSize,
              position: 'absolute',
            }}
            resizeMode="contain"
          />
        </Animated.View>
        {(mood === 'happy' || mood === 'proud') && (
          <Animated.View style={[styles.sparkles, sparkleStyle]} pointerEvents="none">
            <View style={[styles.star, { top: 0, right: 2 }]} />
            <View style={[styles.star, styles.starSm, { top: 12, right: -4 }]} />
          </Animated.View>
        )}
        {mood === 'thinking' && (
          <Animated.View style={[styles.thinkDots, sparkleStyle]} pointerEvents="none">
            <View style={styles.dot} />
            <View style={[styles.dot, { opacity: 0.7 }]} />
            <View style={[styles.dot, { opacity: 0.4 }]} />
          </Animated.View>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { width: size, height: size }, style]}>
      <Animated.View style={[styles.glow, { width: size * 0.85, height: size * 0.85 }]} />
      <Animated.View style={bodyStyle}>
        <Image source={images[pose]} style={{ width: size, height: size }} resizeMode="contain" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mist,
    borderWidth: 3,
    borderColor: colors.white,
  },
  glow: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: colors.blobTeal,
  },
  sparkles: {
    ...StyleSheet.absoluteFill,
  },
  star: {
    position: 'absolute',
    width: 8,
    height: 8,
    backgroundColor: colors.gold,
    transform: [{ rotate: '45deg' }],
    borderRadius: 2,
  },
  starSm: {
    width: 5,
    height: 5,
  },
  thinkDots: {
    position: 'absolute',
    top: -2,
    right: -4,
    flexDirection: 'row',
    gap: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.teal,
  },
});

