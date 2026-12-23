import { useLocalSearchParams } from 'expo-router';
import { CircleCheck, Mic, Sparkles } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button, Card, Divider, Message, PageTitle, Screen, StatusTag, Text, type ScrollRef } from '@/components/ui';
import { applyFlag, coachCheck, formatDay, formatRange, sampleDictation, type CoachFlag } from '@/data/mock';
import { useStore } from '@/store';
import { colors, fonts, radius, space, tones, type } from '@/theme';

export default function Notes() {
  const params = useLocalSearchParams<{ visit?: string }>();
  const { notesToWrite, saveNote } = useStore();

  const [picked, setPicked] = useState<string | undefined>(params.visit);
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [flags, setFlags] = useState<CoachFlag[] | null>(null);
  const [savedFor, setSavedFor] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scroll = useRef<ScrollRef>(null);

  // A tap on a note row in Today opens this tab with that visit picked.
  const [seenParam, setSeenParam] = useState(params.visit);
  if (params.visit !== seenParam) {
    setSeenParam(params.visit);
    if (params.visit) setPicked(params.visit);
  }

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // After a save the page gets shorter, so go back up to where the "Note saved" message is.
  useEffect(() => {
    if (savedFor) scroll.current?.scrollTo({ y: 0, animated: false });
  }, [savedFor]);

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
      setText((t) => (t.trim() ? `${t.trim()} ${sampleDictation}` : sampleDictation));
      setFlags(null);
      setListening(false);
    }, 1200);
  }

  function approve() {
    if (!visit) return;
    saveNote(visit.id);
    setSavedFor(`${visit.client} · ${formatDay(visit.day)}`);
    setText('');
    setFlags(null);
    setPicked(undefined);
  }

  const hasText = text.trim().length > 0;
  const checked = flags !== null;

  return (
    <Screen scrollRef={scroll}>
      <PageTitle title="Care Notes" />
      <Text size={type.body} color={colors.body}>
        Say or type what you did. The AI coach points out wording the state does not accept. You decide what goes in
        the note, and you approve.
      </Text>

      {savedFor ? <Message icon={CircleCheck} tone="green" title="Note saved" line={savedFor} /> : null}

      {!visit ? (
        <Message icon={CircleCheck} tone="green" title="All notes are written" line="Nothing is waiting for you." />
      ) : (
        <>
          <Card>
            <View style={styles.cardTop}>
              <Text weight="bold" size={type.cardTitle} color={colors.text}>
                Which visit?
              </Text>
              <Text size={type.helper} color={colors.secondary}>
                {notesToWrite.length} {notesToWrite.length === 1 ? 'visit still needs' : 'visits still need'} a note
              </Text>
            </View>
            <Divider />
            <View style={styles.visits}>
              {notesToWrite.map((v) => {
                const active = v.id === visit.id;
                return (
                  <Pressable
                    key={v.id}
                    onPress={() => pick(v.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    style={[styles.visit, active && styles.visitActive]}>
                    <View style={styles.visitTop}>
                      <Text weight="bold" size={type.body} color={colors.text} style={{ flex: 1 }}>
                        {v.client}
                      </Text>
                      <StatusTag label={formatDay(v.day)} tone="blue" />
                    </View>
                    <Text size={type.helper} color={colors.body}>
                      {v.service}
                    </Text>
                    <Text size={type.helper} color={colors.secondary}>
                      {formatRange(v)}
                      {v.clockOut ? '' : (
                        <Text weight="semibold" size={type.helper} color={tones.amber.fg}>
                          {' '}
                          · not clocked out yet
                        </Text>
                      )}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <Card>
            <View style={styles.cardTop}>
              <Text weight="bold" size={type.cardTitle} color={colors.text}>
                1. What did you do?
              </Text>
              <Text size={type.helper} color={colors.secondary}>
                {visit.client} · {visit.service}
              </Text>
            </View>
            <Divider />
            <View style={styles.dictate}>
              <Pressable
                onPress={dictate}
                accessibilityRole="button"
                accessibilityLabel="Tap to dictate"
                style={({ pressed }) => [styles.mic, (pressed || listening) && { backgroundColor: colors.tealPressed }]}>
                <Mic size={32} color={colors.white} />
              </Pressable>
              <Text weight="semibold" size={type.helper} color={colors.body}>
                {listening ? 'Listening…' : 'Tap to dictate'}
              </Text>
              <TextInput
                value={text}
                onChangeText={(t) => {
                  setText(t);
                  setFlags(null);
                }}
                multiline
                placeholder="Or type here: what care did you give during this visit?"
                placeholderTextColor={colors.empty}
                accessibilityLabel="Care note"
                style={styles.input}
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
              <View style={styles.cardTop}>
                <Text weight="bold" size={type.cardTitle} color={colors.text}>
                  2. AI coach
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {flags.length
                    ? `${flags.length} ${flags.length === 1 ? 'wording' : 'wordings'} to look at`
                    : 'The wording looks good'}
                </Text>
              </View>
              {flags.map((f) => (
                <View key={f.phrase}>
                  <Divider />
                  <View style={styles.flag}>
                    <Text weight="semibold" size={type.body} color={tones.amber.fg}>
                      “{f.phrase}”
                    </Text>
                    <Text size={type.helper} color={colors.secondary}>
                      {f.why}
                    </Text>
                    <Text size={type.body} color={colors.text}>
                      Better: {f.better}
                    </Text>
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

const styles = StyleSheet.create({
  cardTop: { padding: space.card, gap: 2 },
  visits: { padding: 12, gap: 8 },
  visit: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    padding: 14,
    gap: 3,
    backgroundColor: colors.white,
  },
  visitActive: { borderColor: colors.teal, borderWidth: 2, padding: 13, backgroundColor: colors.tealRow },
  visitTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dictate: { padding: space.card, alignItems: 'center', gap: 10 },
  mic: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 16px rgba(14,163,131,0.3)',
  },
  input: {
    alignSelf: 'stretch',
    minHeight: 120,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    padding: 12,
    marginTop: 6,
  },
  flag: { padding: space.card, gap: 6 },
});
