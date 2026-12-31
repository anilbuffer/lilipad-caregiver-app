import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowUp,
  Bot,
  Building2,
  CheckCheck,
  FileText,
  Phone,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoChevrons, prefersReducedMotion, softWhite, Tap, Text } from '@/components/ui';
import { callNumber, Rise } from '@/components/visit';
import { assistantQuestions, chatContacts, quickWords, type ChatId } from '@/data/chat';
import { useStore } from '@/store';
import { colors, fonts, headerGradient, noOutline, shadow, type } from '@/theme';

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
  // An answer always follows in the demo, so a message of mine at the end means one is on its way.
  const waiting = !!list[list.length - 1]?.mine;
  const quick = contact.bot ? assistantQuestions : quickWords[chatId as 'office' | 'supervisor'];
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
      <LinearGradient {...headerGradient} style={[styles.head, { paddingTop: insets.top + 6 }]}>
        <Tap onPress={back} accessibilityLabel="Back" style={styles.headButton}>
          <GoChevrons back color={colors.white} size={20} />
        </Tap>
        <View>
          <View style={styles.who}>
            <Who size={18} color={colors.header} strokeWidth={2.1} />
          </View>
          {/* Only the assistant is always there; people have hours, written beside the name. */}
          {contact.bot ? <View style={styles.online} /> : null}
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="bold" size={15} color={colors.white} numberOfLines={1} accessibilityRole="header">
            {contact.name}
          </Text>
          <Text size={type.label} color={softWhite} numberOfLines={1}>
            {waiting ? 'Writing…' : contact.hours}
          </Text>
        </View>
        {contact.phone ? (
          <Tap
            onPress={() => callNumber(contact.phone!)}
            accessibilityLabel={`Call ${contact.name}`}
            style={[styles.headButton, styles.headCall]}>
            <Phone size={17} color={colors.white} strokeWidth={2.2} />
          </Tap>
        ) : null}
      </LinearGradient>

      {/* The same cream sheet every screen has, coming up over the header. */}
      <View style={styles.sheet}>
        <ScrollView
          ref={scroll}
          style={styles.body}
          contentContainerStyle={styles.thread}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          <Text size={type.label} color={colors.secondary} style={styles.intro}>
            {contact.bot
              ? 'Answers come only from documents your agency approved. Demo: set answers, not a real assistant yet.'
              : 'Demo: nobody is on the other end. A set reply comes back.'}
          </Text>
          {list.map((m, i) => {
            const day = dayOf(m.at);
            const next = list[i + 1];
            // Messages in a row from one person sit close together; the last one carries the picture and the time.
            const ends = !next || next.mine !== m.mine || dayOf(next.at) !== day;
            return (
              <View key={m.id} style={{ gap: 10 }}>
                {i === 0 || dayOf(list[i - 1].at) !== day ? (
                  <Text weight="semibold" size={type.label} color={colors.secondary} style={styles.day}>
                    {day}
                  </Text>
                ) : null}
                <Rise order={0} style={[styles.row, m.mine && styles.rowMine, ends && { marginBottom: 10 }]}>
                  {m.mine ? null : (
                    <View style={[styles.face, !ends && { opacity: 0 }]}>
                      <Who size={14} color={colors.tealDark} strokeWidth={2.2} />
                    </View>
                  )}
                  <View style={[styles.said, m.mine && { alignItems: 'flex-end' }]}>
                    <View
                      style={[
                        styles.bubble,
                        m.mine ? styles.mine : styles.theirs,
                        ends && (m.mine ? styles.mineEnd : styles.theirsEnd),
                      ]}>
                      <Text
                        size={type.cardTitle}
                        color={m.mine ? colors.white : colors.text}
                        style={{ lineHeight: 20 }}>
                        {m.text}
                      </Text>
                      {/* Which approved document an answer came from. */}
                      {m.source ? (
                        <View style={styles.source}>
                          <FileText size={13} color={colors.tealDark} strokeWidth={2.2} />
                          <Text weight="medium" size={type.label} color={colors.tealDark} style={{ flexShrink: 1 }}>
                            {m.source}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    {ends ? (
                      <View style={styles.meta}>
                        <Text size={type.label} color={colors.secondary}>
                          {m.at === day ? (m.mine ? 'Sent' : contact.name) : m.at}
                        </Text>
                        {m.mine ? <CheckCheck size={13} color={colors.teal} strokeWidth={2.4} /> : null}
                      </View>
                    ) : null}
                  </View>
                </Rise>
              </View>
            );
          })}
          {waiting ? <Typing icon={Who} /> : null}
        </ScrollView>

        {/* Things to say in one tap. A question goes to the assistant at once; to a person, the words land in the box first. */}
        {quick.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.asks}
            contentContainerStyle={styles.asksRow}
            keyboardShouldPersistTaps="handled">
            {quick.map((q) => (
              <Tap
                key={q}
                onPress={() => (contact.bot ? send(q) : setText(q))}
                accessibilityLabel={contact.bot ? `Ask: ${q}` : `Write: ${q}`}
                style={styles.ask}>
                <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                  {q}
                </Text>
              </Tap>
            ))}
          </ScrollView>
        ) : null}

        <View style={[styles.write, { marginBottom: Math.max(insets.bottom, 12) }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={contact.bot ? 'Ask a question' : 'Write a message'}
            placeholderTextColor={colors.empty}
            accessibilityLabel="Message"
            multiline
            rows={1}
            returnKeyType="send"
            blurOnSubmit
            onSubmitEditing={() => send(text)}
            style={styles.box}
          />
          <Tap
            onPress={() => send(text)}
            disabled={!text.trim()}
            accessibilityLabel="Send"
            style={[styles.send, !text.trim() && styles.sendOff]}>
            <ArrowUp size={19} color={text.trim() ? colors.white : colors.secondary} strokeWidth={2.5} />
          </Tap>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** The day a message belongs to. The demo writes older ones as "Yesterday" and today's with their time. */
const dayOf = (at: string) => (at === 'Yesterday' ? 'Yesterday' : 'Today');

/** Three dots that breathe while an answer is on its way. */
function Typing({ icon: Icon }: { icon: LucideIcon }) {
  const [beat] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const run = Animated.loop(
      Animated.timing(beat, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    run.start();
    return () => run.stop();
  }, [beat]);
  return (
    <View style={styles.row} accessibilityLabel="An answer is being written">
      <View style={styles.face}>
        <Icon size={14} color={colors.tealDark} strokeWidth={2.2} />
      </View>
      <View style={[styles.bubble, styles.theirs, styles.theirsEnd, styles.dots]}>
        {[0, 1, 2].map((i) => {
          const at = 0.15 + i * 0.2;
          return (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                { opacity: beat.interpolate({ inputRange: [0, at, at + 0.2, 1], outputRange: [0.35, 0.35, 1, 0.35] }) },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.header },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 6, paddingRight: 14, paddingBottom: 34 },
  headButton: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  headCall: {
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  who: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mint,
  },
  online: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: colors.header,
  },
  sheet: {
    flex: 1,
    marginTop: -24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    backgroundColor: colors.page,
  },
  body: { flex: 1 },
  // Short chats sit at the bottom, next to the box, as in a phone's own messages.
  thread: { flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 14, paddingTop: 16, paddingBottom: 6, gap: 4 },
  intro: { textAlign: 'center', alignSelf: 'center', maxWidth: 300, marginBottom: 10 },
  day: {
    alignSelf: 'center',
    marginBottom: 2,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(11,59,60,0.06)',
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  rowMine: { justifyContent: 'flex-end' },
  face: {
    width: 28,
    height: 28,
    marginTop: 6,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DDF3EC',
  },
  said: { flexShrink: 1, maxWidth: '80%', gap: 4 },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  theirs: { backgroundColor: colors.white, boxShadow: shadow.card },
  theirsEnd: { borderBottomLeftRadius: 6 },
  mine: { backgroundColor: colors.header },
  mineEnd: { borderBottomRightRadius: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 40 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.tealDark },
  asks: { flexGrow: 0 },
  asksRow: { gap: 8, paddingHorizontal: 13, paddingVertical: 8 },
  ask: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.28)',
  },
  // The box floats: the send button sits inside it, and lights up once there is something to send.
  write: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    marginHorizontal: 14,
    marginTop: 4,
    padding: 5,
    borderRadius: 27,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.08)',
    boxShadow: shadow.card,
  },
  box: {
    ...noOutline,
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 10,
  },
  send: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.header,
  },
  sendOff: { backgroundColor: '#E9EEEC' },
});
