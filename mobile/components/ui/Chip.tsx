import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radii } from '../../constants/theme';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
};

export function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected && styles.selected]}>
      <Text style={[styles.text, selected && styles.textSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: radii.full,
    backgroundColor: colors.foam,
    borderWidth: 1.5,
    borderColor: colors.line,
    marginRight: 8,
    marginBottom: 8,
  },
  selected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  text: {
    fontFamily: 'DMSans_500Medium',
    color: colors.slate,
    fontSize: 13,
  },
  textSelected: {
    color: colors.tealBright,
    fontFamily: 'DMSans_700Bold',
  },
});
