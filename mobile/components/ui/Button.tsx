import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radii, shadow } from '../../constants/theme';

type Props = {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  style,
}: Props) {
  const handle = () => {
    if (disabled || loading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress?.();
  };

  if (variant === 'primary' || variant === 'gold') {
    const grads = variant === 'gold' ? gradients.gold : gradients.primary;
    return (
      <Pressable
        onPress={handle}
        style={({ pressed }) => [
          styles.wrap,
          (disabled || loading) && styles.disabled,
          pressed && { transform: [{ scale: 0.97 }] },
          style,
        ]}
      >
        <LinearGradient
          colors={[...grads]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.base, shadow.glow]}
        >
          {loading ? (
            <ActivityIndicator color={colors.ink} />
          ) : (
            <Text
              style={[
                styles.text,
                { color: variant === 'gold' ? colors.ink : colors.white },
              ]}
            >
              {title}
            </Text>
          )}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={handle}
      style={({ pressed }) => [
        styles.base,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        variant === 'danger' && styles.danger,
        (disabled || loading) && styles.disabled,
        pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'danger' ? colors.white : colors.tealDeep} />
      ) : (
        <Text
          style={[
            styles.text,
            variant === 'secondary' && { color: colors.ink },
            variant === 'ghost' && { color: colors.slate },
            variant === 'danger' && { color: colors.white },
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radii.full, overflow: 'hidden' },
  base: {
    height: 56,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  secondary: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  ghost: { backgroundColor: 'transparent' },
  danger: { backgroundColor: colors.danger },
  disabled: { opacity: 0.45 },
  text: {
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: 0.2,
  },
});
