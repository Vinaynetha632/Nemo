import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { NemoCharacter } from '../../components/nemo/NemoCharacter';
import { api } from '../../services/api';
import { colors, gradients, radii } from '../../constants/theme';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [messages, setMessages] = useState<any[]>([]);
  const [title, setTitle] = useState('Nemo');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [mood, setMood] = useState<'friendly' | 'thinking' | 'happy' | 'supportive' | 'proud'>('friendly');
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!id) return;
    api.getConversation(id).then((res) => {
      setMessages(res.messages);
      setTitle(res.conversation.title);
    });
  }, [id]);

  const send = async () => {
    if (!input.trim() || !id || sending) return;
    const content = input.trim();
    setInput('');
    setSending(true);
    setMood('thinking');
    Haptics.selectionAsync();
    setMessages((m) => [...m, { id: `tmp-${Date.now()}`, role: 'user', content }]);
    try {
      const res = await api.sendMessage(id, content);
      setMessages((m) => [
        ...m.filter((x) => !String(x.id).startsWith('tmp-')),
        res.userMessage,
        res.assistantMessage,
      ]);
      setMood((res.assistantMessage.expression as any) || 'friendly');
    } catch {
      setMood('supportive');
      setMessages((m) => [
        ...m,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: 'I lost the signal for a second. Is the Nemo API running?',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <LinearGradient colors={[...gradients.deep]} style={{ flex: 1 }}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.back}>‹</Text>
          </Pressable>
          <View style={styles.headerCenter}>
            <NemoCharacter pose="wave" mood={sending ? 'thinking' : mood} size={40} bounce={sending} circle />
            <Text style={styles.headerTitle} numberOfLines={1}>
              {title}
            </Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={8}
        >
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
            ListEmptyComponent={
              <View style={styles.empty}>
                <NemoCharacter pose="savings" mood="friendly" size={96} circle />
                <Text style={styles.emptyText}>Ask anything about your pocket.</Text>
              </View>
            }
            renderItem={({ item }) => {
              const mine = item.role === 'user';
              return (
                <View style={[styles.msgRow, mine && styles.msgRowMine]}>
                  {!mine && <NemoCharacter pose="wave" mood={mood} size={34} bounce={false} circle />}
                  <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleNemo]}>
                    <Text style={[styles.msgText, mine && styles.msgTextMine]}>
                      {item.content.replace(/\*\*/g, '')}
                    </Text>
                  </View>
                </View>
              );
            }}
          />

          {sending && (
            <View style={styles.typing}>
              <ActivityIndicator color={colors.tealBright} size="small" />
              <Text style={styles.typingText}>Nemo is thinking…</Text>
            </View>
          )}

          <View style={styles.composer}>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="Ask Nemo…"
              placeholderTextColor="rgba(255,255,255,0.4)"
              multiline
            />
            <Pressable style={[styles.send, !input.trim() && { opacity: 0.4 }]} onPress={send}>
              <Text style={styles.sendText}>↑</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: { fontSize: 26, color: colors.white, marginTop: -2 },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'center' },
  headerTitle: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.white, maxWidth: 160 },
  list: { padding: 16, paddingBottom: 24 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 12 },
  msgRowMine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '78%', borderRadius: 22, paddingHorizontal: 14, paddingVertical: 12 },
  bubbleNemo: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  bubbleMine: { backgroundColor: colors.gold, borderBottomRightRadius: 6 },
  msgText: { fontFamily: 'DMSans_400Regular', color: colors.white, lineHeight: 21, fontSize: 15 },
  msgTextMine: { color: colors.ink, fontFamily: 'DMSans_500Medium' },
  empty: { alignItems: 'center', marginTop: 80, gap: 12 },
  emptyText: { fontFamily: 'DMSans_500Medium', color: 'rgba(255,255,255,0.6)' },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingBottom: 6 },
  typingText: { fontFamily: 'DMSans_400Regular', color: 'rgba(255,255,255,0.55)', fontSize: 13 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radii.lg,
    fontFamily: 'DMSans_400Regular',
    color: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  send: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.tealBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { color: colors.ink, fontSize: 22, fontFamily: 'PlusJakartaSans_800ExtraBold' },
});
