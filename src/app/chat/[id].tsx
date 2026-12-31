import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Bot, Building2, ChevronLeft, Phone, SendHorizontal, Stethoscope, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Tap, Text } from '@/components/ui';
import { callNumber } from '@/components/visit';
import { assistantQuestions, chatContacts, type ChatId } from '@/data/chat';
import { useStore } from '@/store';
import { colors, fonts, headerGradient, noOutline, type } from '@/theme';

const WHO: Record<ChatId, LucideIcon> = { office: Building2, supervisor: Stethoscope, assistant: Bot };

/**
 * One chat, the way a phone's own messaging app shows it: who it is with at the top, the messages
 * in bubbles, and the box to write in held above the keyboard.
 */
export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { chats, sendChat, openChat } = useStore();
  const contact = chatContacts.find((c) => c.id === id) ?? chatContacts[0];
  const chatId = contact.id as ChatId;
  const Who = WHO[chatId];
  const list = chats[chatId];
  const [text, setText] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  // Opening a chat marks it read, and so does an answer arriving while it is open.
  useEffect(() => {
    openChat(chatId);
  }, [chatId, list.length, openChat]);

  const send = (body: string) => {
    const clean = body.trim();
    if (!clean) return;
    sendChat(chatId, clean);
    setText('');
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/messages'));

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <LinearGradient {...headerGradient} style={[styles.head, { paddingTop: insets.top + 8 }]}>
        <Tap onPress={back} accessibilityLabel="Back" style={styles.headButton}>
          <ChevronLeft size={26} color={colors.white} strokeWidth={2.4} />
        </Tap>
        <View style={styles.who}>
          <Who size={19} color={colors.header} strokeWidth={2.1} />
        </View>
        <View style={{ flex: 1 }}>
          <Text weight="bold" size={type.cardTitle} color={colors.white} numberOfLines={1}>
            {contact.name}
          </Text>
          <Text size={type.label} color="rgba(255,255,255,0.75)" numberOfLines={1}>
            {contact.hours}
          </Text>
        </View>
        {contact.phone ? (
          <Tap
            onPress={() => callNumber(contact.phone!)}
            accessibilityLabel={`Call ${contact.name}`}
            style={[styles.headButton, styles.headCall]}>
            <Phone size={18} color={colors.white} strokeWidth={2.2} />
          </Tap>
        ) : null}
      </LinearGradient>

      <ScrollView
        ref={scroll}
        style={styles.body}
        contentContainerStyle={styles.thread}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
        <Text size={type.label} color={colors.secondary} style={styles.intro}>
          {contact.bot
            ? 'Answers come only from documents your agency approved, and fit your role. Demo: set answers, not a real assistant yet.'
            : 'Demo: nobody is on the other end. A set reply comes back.'}
        </Text>
        {list.map((m) => (
          <View key={m.id} style={[styles.row, m.mine && styles.rowMine]}>
            <View style={[styles.bubble, m.mine ? styles.mine : styles.theirs]}>
              <Text size={type.body} color={m.mine ? colors.white : colors.text} style={{ lineHeight: 19 }}>
                {m.text}
              </Text>
            </View>
            <Text size={11} color={colors.secondary}>
              {m.source ? `Source: ${m.source} · ` : ''}
              {m.at}
            </Text>
          </View>
        ))}
      </ScrollView>

      {/* The assistant offers its questions as buttons, so nothing has to be typed. */}
      {contact.bot ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.asks}
          contentContainerStyle={styles.asksRow}
          keyboardShouldPersistTaps="handled">
          {assistantQuestions.map((q) => (
            <Tap key={q} onPress={() => send(q)} accessibilityLabel={`Ask: ${q}`} style={styles.ask}>
              <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                {q}
              </Text>
            </Tap>
          ))}
        </ScrollView>
      ) : null}

      <View style={[styles.write, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={contact.bot ? 'Ask a question' : 'Write a message'}
          placeholderTextColor={colors.empty}
          accessibilityLabel="Message"
          multiline
          returnKeyType="send"
          blurOnSubmit
          onSubmitEditing={() => send(text)}
          style={styles.box}
        />
        <Tap
          onPress={() => send(text)}
          disabled={!text.trim()}
          accessibilityLabel="Send"
          style={[styles.send, !text.trim() && { opacity: 0.4 }]}>
          <SendHorizontal size={19} color={colors.white} strokeWidth={2.3} />
        </Tap>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  intro: {
    textAlign: 'center',
    alignSelf: 'center',
    maxWidth: 320,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(11,59,60,0.05)',
  },
  who: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mint,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingBottom: 8 },
  headButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  headCall: { backgroundColor: 'rgba(255,255,255,0.14)' },
  body: { flex: 1 },
  thread: { padding: 13, gap: 8 },
  row: { alignItems: 'flex-start', gap: 3 },
  rowMine: { alignItems: 'flex-end' },
  bubble: { maxWidth: '82%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18 },
  theirs: {
    backgroundColor: colors.white,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.06)',
  },
  mine: { backgroundColor: colors.header, borderBottomRightRadius: 6 },
  asks: { flexGrow: 0 },
  asksRow: { gap: 8, paddingHorizontal: 13, paddingVertical: 8 },
  ask: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.25)',
  },
  write: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 10,
    paddingTop: 8,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(11,59,60,0.14)',
  },
  box: {
    ...noOutline,
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.page,
    borderRadius: 22,
    paddingHorizontal: 13,
    paddingTop: 9,
    paddingBottom: 9,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.header,
  },
});
