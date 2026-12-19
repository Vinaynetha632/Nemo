import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { NemoCharacter } from '../../components/nemo/NemoCharacter';
import { Button } from '../../components/ui/Button';
import { AppBackground } from '../../components/ui/AppBackground';
import { api } from '../../services/api';
import { PAGE_PAD, TAB_DOCK } from '../../constants/layout';
import { colors, radii, shadow } from '../../constants/theme';

const prompts = [
  { q: 'How much is left?', emoji: '💧' },
  { q: 'Where am I leaking money?', emoji: '🕳️' },
  { q: 'How much should I save?', emoji: '🏦' },
  { q: 'What about subscriptions?', emoji: '🔁' },
  { q: 'Am I overspending?', emoji: '⚠️' },
];

export default function NemoTab() {
  const router = useRouter();
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const { conversations: list } = await api.conversations();
    setConversations(list);
  };

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [])
  );

  const startChat = async (seed?: string) => {
    try {
      setLoading(true);
      const { id } = await api.createConversation(seed?.slice(0, 40) || 'Chat with Nemo');
      if (seed) await api.sendMessage(id, seed);
      router.push(`/chat/${id}`);
    } catch (e: any) {
      Alert.alert('Couldn’t start chat', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppBackground variant="deep">
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeInUp.springify()} style={styles.hero}>
            <View style={styles.glow} />
            <NemoCharacter pose="wave" mood="happy" size={140} circle />
            <Text style={styles.title}>Talk to me</Text>
            <Text style={styles.sub}>I only use your real numbers. No fake pep talks.</Text>
            <Button title="New conversation" onPress={() => startChat()} loading={loading} variant="gold" />
          </Animated.View>

          <Text style={styles.section}>Quick pokes</Text>
          <View style={styles.promptGrid}>
            {prompts.map((p) => (
              <Pressable key={p.q} style={[styles.prompt, shadow.soft]} onPress={() => startChat(p.q)}>
                <Text style={styles.promptEmoji}>{p.emoji}</Text>
                <Text style={styles.promptText}>{p.q}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.section}>Earlier chats</Text>
          {conversations.map((c) => (
            <Pressable
              key={c.id}
              style={styles.convo}
              onPress={() => router.push(`/chat/${c.id}`)}
              onLongPress={() =>
                Alert.alert('Delete?', c.title, [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                      await api.deleteConversation(c.id);
                      load();
                    },
                  },
                ])
              }
            >
              <View style={styles.convoDot} />
              <View style={{ flex: 1 }}>
                <Text style={styles.convoTitle} numberOfLines={1}>
                  {c.title}
                </Text>
                <Text style={styles.convoMeta}>{new Date(c.updatedAt).toLocaleString()}</Text>
              </View>
            </Pressable>
          ))}
          {!conversations.length && <Text style={styles.empty}>No threads yet — poke Nemo above.</Text>}
        </ScrollView>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: PAGE_PAD, paddingBottom: TAB_DOCK + 24 },
  hero: { alignItems: 'center', gap: 8, marginBottom: 18 },
  glow: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.blobDeep,
    top: 10,
  },
  title: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 28, color: colors.white, letterSpacing: -0.5 },
  sub: {
    fontFamily: 'DMSans_400Regular',
    color: 'rgba(255,255,255,0.72)',
    textAlign: 'center',
    marginBottom: 6,
    lineHeight: 20,
  },
  section: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    color: colors.tealBright,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 12,
    marginTop: 8,
  },
  promptGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  prompt: {
    width: '47%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  promptEmoji: { fontSize: 20, marginBottom: 8 },
  promptText: { fontFamily: 'DMSans_700Bold', color: colors.white, fontSize: 13, lineHeight: 18 },
  convo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  convoDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold },
  convoTitle: { fontFamily: 'DMSans_700Bold', color: colors.white },
  convoMeta: { fontFamily: 'DMSans_400Regular', color: 'rgba(255,255,255,0.5)', fontSize: 11, marginTop: 2 },
  empty: { fontFamily: 'DMSans_400Regular', color: 'rgba(255,255,255,0.5)' },
});
