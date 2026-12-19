import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, shadow } from '../../constants/theme';

type Props = {
  label: string;
  value: string;
  hint?: string;
  accent?: string;
  estimated?: boolean;
};

export function MoneyCard({ label, value, hint, accent = colors.teal, estimated }: Props) {
  return (
    <View style={[styles.card, shadow.soft]}>
      <View style={[styles.dot, { backgroundColor: accent }]} />
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
      {estimated && <Text style={styles.badge}>Estimated</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surfaceSolid,
    borderRadius: radii.md,
    padding: 16,
    minWidth: '45%',
    borderWidth: 1,
    borderColor: colors.line,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 10,
  },
  label: {
    fontFamily: 'DMSans_500Medium',
    color: colors.muted,
    fontSize: 12,
    marginBottom: 4,
  },
  value: {
    fontFamily: 'PlusJakartaSans_700Bold',
    color: colors.ink,
    fontSize: 22,
  },
  hint: {
    marginTop: 4,
    fontSize: 11,
    color: colors.muted,
    fontFamily: 'DMSans_400Regular',
  },
  badge: {
    marginTop: 8,
    alignSelf: 'flex-start',
    fontSize: 10,
    color: colors.tealDeep,
    backgroundColor: colors.mist,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
    overflow: 'hidden',
    fontFamily: 'DMSans_500Medium',
  },
});
