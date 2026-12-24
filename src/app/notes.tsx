import { useLocalSearchParams } from 'expo-router';
import { Check, CircleCheck, Clock, MapPin, Mic, Sparkles } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button, Card, Divider, Message, Screen, softWhite, Tap, Text, type ScrollRef } from '@/components/ui';
import { applyFlag, coachCheck, formatRange, sampleDictation, type CoachFlag } from '@/data/mock';
import { useStore } from '@/store';
import { colors, fonts, radius, shadow, space, tones, type, noOutline } from '@/theme';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const STEPS = ['Dictate', 'Check', 'Approve'];
const native = Platform.OS !== 'web';

export default function Notes() {
  const params = useLocalSearchParams<{ visit?: string }>();
  const { notesToWrite, saveNote } = useStore();

  const [picked, setPicked] = useState<string | undefined>(params.visit);
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [flags, setFlags] = useState<CoachFlag[] | null>(null);
  const [savedFor, setSavedFor] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scroll = useRef<ScrollRef>(null);
  const [pulse] = useState(() => new Animated.Value(0));

  // A tap on a note row in Today opens this tab with that visit picked.
  const [seenParam, setSeenParam] = useState(params.visit);
  if (params.visit !== seenParam) {
    setSeenParam(params.visit);
    if (params.visit) setPicked(params.visit);
  }

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // After a save the page gets shorter, so go back up to where the "Note saved" message is.
  useEffect(() => {
    if (savedFor) scroll.current?.scrollTo({ y: 0, animated: false });
  }, [savedFor]);

  // While listening, a ring spreads out from the microphone again and again.
  useEffect(() => {
    if (!listening) return;
    pulse.setValue(0);
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: native }),
    );
    loop.start();
    return () => loop.stop();
  }, [listening, pulse]);

  const visit = notesToWrite.find((v) => v.id === picked) ?? notesToWrite[0];

  function pick(id: string) {
    setPicked(id);
    setFlags(null);
    setSavedFor(null);
  }

  function dictate() {
    if (listening) return;
    setListening(true);
    setSavedFor(null);
    // Stand-in for speech-to-text: fills in a sample sentence.
    timer.current = setTimeout(() => {
      const sample = sampleDictation(visit?.client ?? 'the client');
      setText((t) => (t.trim() ? `${t.trim()} ${sample}` : sample));
      setFlags(null);
      setListening(false);
    }, 1200);
  }

  function approve() {
    if (!visit) return;
    saveNote(visit.id);
    setSavedFor(`${visit.client} · ${WEEKDAYS[visit.day.getDay()]} ${visit.day.getDate()}`);
    setText('');
    setFlags(null);
    setPicked(undefined);
  }

  const hasText = text.trim().length > 0;
  const checked = flags !== null;
  // Where the caregiver is: 1 say it, 2 check the wording, 3 approve.
  const step = !hasText ? 1 : !checked ? 2 : 3;

  const hero = visit ? (
    <View style={styles.steps} accessibilityLabel={`Step ${step} of 3: ${STEPS[step - 1]}`}>
      {STEPS.map((name, i) => {
        const n = i + 1;
        const active = n === step;
        const done = n < step;
        return (
          <View key={name} style={[styles.step, active && styles.stepActive]}>
            <View
              style={[
                styles.stepNo,
                active && { backgroundColor: colors.teal },
                done && { backgroundColor: colors.mint },
              ]}>
              {done ? (
                <Check size={13} color={colors.header} strokeWidth={3} />
              ) : (
                <Text weight="bold" size={12} color={colors.white}>
                  {n}
                </Text>
              )}
            </View>
            <Text
              weight="semibold"
              size={type.helper}
              color={active ? colors.header : softWhite}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={{ flexShrink: 1 }}>
              {name}
            </Text>
          </View>
        );
      })}
    </View>
  ) : null;

  return (
    <Screen
      back
      scrollRef={scroll}
      eyebrow={notesToWrite.length ? `${notesToWrite.length} to write · AI coach` : 'AI coach'}
      title="Care Notes"
      intro="Say or type what you did. The AI coach points out wording the state does not accept. You decide what goes in the note, and you approve."
      hero={hero}>
      {savedFor ? <Message icon={CircleCheck} tone="green" title="Note saved" line={savedFor} /> : null}

      {!visit ? (
        <Message icon={CircleCheck} tone="green" title="All notes are written" line="Nothing is waiting for you." />
      ) : (
        <>
          <View style={styles.sectionTop}>
            <Text weight="bold" size={type.cardTitle} color={colors.text}>
              Which visit?
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              {notesToWrite.length} {notesToWrite.length === 1 ? 'visit still needs' : 'visits still need'} a note
            </Text>
          </View>

          {/* One card per visit, with the date on the left like the schedule. */}
          {notesToWrite.map((v) => {
            const active = v.id === visit.id;
            return (
              <Tap
                key={v.id}
                onPress={() => pick(v.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}>
                <Card style={[styles.visit, active && styles.visitActive]}>
                  <View style={[styles.date, active && { backgroundColor: colors.teal }]}>
                    <Text weight="bold" size={11} color={active ? colors.white : colors.tealDark} style={styles.caps}>
                      {WEEKDAYS[v.day.getDay()]}
                    </Text>
                    <Text weight="bold" size={21} color={active ? colors.white : colors.header}>
                      {v.day.getDate()}
                    </Text>
                  </View>
                  <View style={styles.visitText}>
                    <Text weight="bold" size={16} color={colors.text}>
                      {v.client}
                    </Text>
                    <View style={styles.line}>
                      <Clock size={14} color={colors.secondary} />
                      <Text weight="semibold" size={type.helper} color={colors.body}>
                        {formatRange(v)}
                      </Text>
                    </View>
                    <View style={styles.line}>
                      <MapPin size={14} color={colors.secondary} />
                      <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
                        {v.service}
                      </Text>
                    </View>
                    {v.clockOut ? null : (
                      <View style={styles.warn}>
                        <Text weight="semibold" size={type.label} color={tones.amber.fg}>
                          Not clocked out yet
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={[styles.radio, active && styles.radioActive]}>
                    {active ? <Check size={14} color={colors.white} strokeWidth={3} /> : null}
                  </View>
                </Card>
              </Tap>
            );
          })}

          <Card>
            <CardTop n={1} title="What did you do?" line={`${visit.client} · ${visit.service}`} />
            <Divider />
            <View style={styles.dictate}>
              <View style={styles.micArea}>
                {listening ? (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.micPulse,
                      {
                        opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
                        transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }],
                      },
                    ]}
                  />
                ) : null}
                <View style={styles.micRing}>
                  <Pressable
                    onPress={dictate}
                    accessibilityRole="button"
                    accessibilityLabel="Tap to dictate"
                    style={({ pressed }) => [
                      styles.mic,
                      (pressed || listening) && { backgroundColor: colors.tealPressed },
                    ]}>
                    <Mic size={34} color={colors.white} />
                  </Pressable>
                </View>
              </View>
              <Text weight="bold" size={type.cardTitle} color={colors.text}>
                {listening ? 'Listening…' : 'Tap to dictate'}
              </Text>
              <Text size={type.helper} color={colors.secondary}>
                Or type your note below
              </Text>
              <TextInput
                value={text}
                onChangeText={(t) => {
                  setText(t);
                  setFlags(null);
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                multiline
                placeholder="What care did you give during this visit?"
                placeholderTextColor={colors.empty}
                accessibilityLabel="Care note"
                style={[styles.input, focused && styles.inputFocus]}
              />
              <Button
                label="Check my wording"
                kind="soft"
                icon={Sparkles}
                disabled={!hasText}
                onPress={() => setFlags(coachCheck(text))}
                style={{ alignSelf: 'stretch' }}
              />
            </View>
          </Card>

          {checked ? (
            <Card>
              <CardTop
                n={2}
                title="AI coach"
                line={
                  flags.length
                    ? `${flags.length} ${flags.length === 1 ? 'wording' : 'wordings'} to look at`
                    : 'The wording looks good'
                }
              />
              {flags.length === 0 ? (
                <>
                  <Divider />
                  <View style={styles.good}>
                    <CircleCheck size={20} color={tones.green.fg} />
                    <Text weight="semibold" size={type.body} color={tones.green.fg} style={{ flex: 1 }}>
                      The wording looks good
                    </Text>
                  </View>
                </>
              ) : null}
              {flags.map((f) => (
                <View key={f.phrase}>
                  <Divider />
                  <View style={styles.flag}>
                    <View style={styles.phrase}>
                      <Text weight="bold" size={type.body} color={tones.amber.fg}>
                        “{f.phrase}”
                      </Text>
                      <Text size={type.helper} color={colors.body}>
                        {f.why}
                      </Text>
                    </View>
                    <View style={styles.better}>
                      <Text weight="bold" size={11} color={colors.tealDark} style={styles.caps}>
                        Better
                      </Text>
                      <Text weight="semibold" size={type.body} color={colors.text}>
                        {f.better}
                      </Text>
                    </View>
                    <Button
                      label="Use this wording"
                      kind="soft"
                      onPress={() => {
                        const next = applyFlag(text, f);
                        setText(next);
                        setFlags(coachCheck(next));
                      }}
                    />
                  </View>
                </View>
              ))}
            </Card>
          ) : null}

          <Button
            label="Approve and save note"
            icon={CircleCheck}
            disabled={!hasText || !checked}
            onPress={approve}
            style={{ minHeight: 50 }}
          />
          {hasText && !checked ? (
            <Text size={type.helper} color={colors.secondary} style={{ textAlign: 'center' }}>
              Check your wording first, then approve.
            </Text>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** The top of a step card: the step number in a teal circle, a title and one short line. */
function CardTop({ n, title, line }: { n: number; title: string; line: string }) {
  return (
    <View style={styles.cardTop}>
      <View style={styles.cardNo}>
        <Text weight="bold" size={14} color={colors.white}>
          {n}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text weight="bold" size={type.cardTitle} color={colors.text}>
          {title}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {line}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase', letterSpacing: 0.8 },

  // Three steps on the dark picture; the current one is the white pill.
  steps: { flexDirection: 'row', gap: 6, marginTop: 18 },
  step: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 46,
    paddingHorizontal: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  stepActive: { backgroundColor: colors.white, borderColor: colors.white, boxShadow: shadow.dark },
  stepNo: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionTop: { gap: 2, paddingHorizontal: 4, marginBottom: 2 },
  visit: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  visitActive: { borderColor: colors.teal, borderWidth: 1.5, padding: 13.5, backgroundColor: colors.tealRow },
  date: {
    width: 62,
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 1,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: colors.tealSoft,
  },
  visitText: { flex: 1, gap: 5 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  warn: {
    alignSelf: 'flex-start',
    marginTop: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.tag,
    backgroundColor: tones.amber.bg,
  },
  radio: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.empty,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: colors.teal, backgroundColor: colors.teal },

  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.card },
  cardNo: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dictate: { padding: space.card, alignItems: 'center', gap: 6 },
  micArea: { width: 132, height: 132, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  micPulse: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: colors.mint },
  micRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mic: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadow.teal,
  },
  input: {
    // No browser focus ring; the teal border shows focus instead.
    ...noOutline,
    alignSelf: 'stretch',
    minHeight: 124,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 23,
    color: colors.text,
    backgroundColor: colors.fill,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.control,
    padding: 14,
    marginTop: 12,
    marginBottom: 8,
  },
  inputFocus: { borderColor: colors.teal, backgroundColor: colors.white, boxShadow: '0 0 0 4px rgba(14,163,131,0.12)' },

  good: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    margin: space.card,
    padding: 14,
    borderRadius: 14,
    backgroundColor: tones.green.bg,
  },
  flag: { padding: space.card, gap: 10 },
  phrase: { gap: 4, padding: 14, borderRadius: 14, backgroundColor: tones.amber.bg },
  better: {
    gap: 4,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.tealRow,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.2)',
  },
});
