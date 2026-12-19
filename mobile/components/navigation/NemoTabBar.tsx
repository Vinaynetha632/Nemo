import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { NemoCharacter } from '../nemo/NemoCharacter';
import { colors, shadow } from '../../constants/theme';

const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
  dashboard: 'home',
  money: 'wallet',
  nemo: 'chatbubbles',
  settings: 'person',
};

type TabBarProps = {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  descriptors: Record<string, { options: { tabBarLabel?: string; title?: string } }>;
  navigateToTab: (routeKey: string) => void;
  emitter?: {
    emit: (e: any) => { defaultPrevented?: boolean };
  };
  insets?: { bottom: number };
};

export function NemoTabBar({ state, descriptors, navigateToTab, emitter, insets: propInsets }: TabBarProps) {
  const hookInsets = useSafeAreaInsets();
  const bottom = Math.max(propInsets?.bottom ?? hookInsets.bottom, 10);

  return (
    <View style={[styles.wrap, { paddingBottom: bottom }]}>
      <View style={[styles.dock, shadow.float]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel ?? options.title ?? route.name;

          const onPress = () => {
            Haptics.selectionAsync();
            const event = emitter?.emit?.({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event?.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          if (route.name === 'nemo') {
            return (
              <Pressable key={route.key} onPress={onPress} style={styles.centerSlot}>
                <View style={[styles.nemoOrb, focused && styles.nemoOrbOn, shadow.glow]}>
                  <NemoCharacter
                    pose="wave"
                    mood={focused ? 'happy' : 'friendly'}
                    size={56}
                    bounce={focused}
                    circle
                  />
                </View>
                <Text style={[styles.centerLabel, focused && styles.labelOn]}>Nemo</Text>
              </Pressable>
            );
          }

          const icon = icons[route.name] || 'ellipse';
          return (
            <Pressable key={route.key} onPress={onPress} style={styles.item}>
              <View style={[styles.iconWrap, focused && styles.iconWrapOn]}>
                <Ionicons name={icon} size={20} color={focused ? colors.ink : colors.muted} />
              </View>
              <Text style={[styles.label, focused && styles.labelOn]}>
                {route.name === 'dashboard' ? 'Home' : route.name === 'settings' ? 'You' : String(label)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 0,
    alignItems: 'center',
    maxWidth: 393,
    alignSelf: 'center',
    width: '100%',
  },
  dock: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceSolid,
    borderRadius: 24,
    paddingHorizontal: 6,
    paddingTop: 8,
    paddingBottom: 8,
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.float,
  },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  iconWrap: {
    width: 40,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapOn: { backgroundColor: colors.mist },
  label: { fontSize: 10, fontFamily: 'DMSans_500Medium', color: colors.muted },
  labelOn: { color: colors.ink, fontFamily: 'DMSans_700Bold' },
  centerSlot: { flex: 1, alignItems: 'center', marginTop: -28 },
  nemoOrb: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  nemoOrbOn: {
    transform: [{ scale: 1.06 }],
  },
  centerLabel: { marginTop: 2, fontSize: 10, fontFamily: 'DMSans_500Medium', color: colors.muted },
});
