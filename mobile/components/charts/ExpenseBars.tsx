import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { chartPalette, colors } from '../../constants/theme';

const palette = chartPalette;

export function ExpenseBars({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const max = Math.max(...entries.map(([, v]) => v), 1);

  if (!entries.length) {
    return <Text style={styles.empty}>No expense breakdown yet</Text>;
  }

  return (
    <View style={styles.wrap}>
      {entries.map(([label, value], i) => (
        <View key={label} style={styles.row}>
          <View style={styles.meta}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>${Math.round(value).toLocaleString()}</Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.bar,
                {
                  width: `${(value / max) * 100}%`,
                  backgroundColor: palette[i % palette.length],
                },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  row: { gap: 6 },
  meta: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontFamily: 'DMSans_500Medium', color: colors.slate, fontSize: 13 },
  value: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.ink, fontSize: 13 },
  track: {
    height: 12,
    backgroundColor: colors.mist,
    borderRadius: 999,
    overflow: 'hidden',
  },
  bar: { height: '100%', borderRadius: 999 },
  empty: { color: colors.muted, fontFamily: 'DMSans_400Regular' },
});
