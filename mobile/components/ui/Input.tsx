import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, radii } from '../../constants/theme';

type Props = TextInputProps & {
  label?: string;
  hint?: string;
};

export function Input({ label, hint, style, ...rest }: Props) {
  return (
    <View style={styles.wrap}>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, style]}
        {...rest}
      />
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: colors.slate,
    fontSize: 13,
  },
  input: {
    backgroundColor: colors.surfaceSolid,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 16,
    color: colors.ink,
    fontFamily: 'DMSans_400Regular',
  },
  hint: {
    fontSize: 12,
    color: colors.muted,
    fontFamily: 'DMSans_400Regular',
  },
});
