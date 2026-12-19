import React, { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { PHONE } from '../../constants/layout';
import { colors } from '../../constants/theme';
import { PhoneLayoutProvider } from './PhoneLayoutContext';

/**
 * Constrains layout to phone app width (360–393).
 * No fake status bar / home indicator — just the app UI.
 */
export function PhoneShell({ children }: { children: React.ReactNode }) {
  const { width: winW, height: winH } = useWindowDimensions();

  const layout = useMemo(() => {
    const width = Math.min(winW, PHONE.maxWidth);
    return { width, height: winH, framed: winW > PHONE.maxWidth + 8 };
  }, [winW, winH]);

  return (
    <PhoneLayoutProvider value={layout}>
      <View style={[styles.root, layout.framed && styles.centered]}>
        <View style={[styles.app, { maxWidth: PHONE.maxWidth, width: '100%' }]}>{children}</View>
      </View>
    </PhoneLayoutProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  centered: { alignItems: 'center' },
  app: { flex: 1, width: '100%', alignSelf: 'center' },
});
