import { Check, Mic, RotateCcw, Square } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, TextInput, View } from 'react-native';

import { Sheet } from '@/components/List';
import { Button, prefersReducedMotion, Tap, Text } from '@/components/ui';
import { colors, fonts, noOutline, type } from '@/theme';

const native = Platform.OS !== 'web';

/**
 * Speaking instead of typing. The sheet listens, shows the words as they are heard, and hands
 * them back only when the caregiver has read them and tapped "Use these words": nothing spoken
 * goes into a form by itself.
 *
 * DEMO: the microphone is not connected yet. Tapping it types a sample sentence, word by word,
 * the way real speech-to-text would. The words can be changed by hand before they are used.
 */
export function VoiceSheet({
  open,
  onClose,
  title,
  hint,
  sample,
  onUse,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** What to say, in one line. */
  hint: string;
  /** What the demo "hears". */
  sample: string;
  onUse: (words: string) => void;
}) {
  const [words, setWords] = useState('');
  const [listening, setListening] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [pulse] = useState(() => new Animated.Value(0));

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setListening(false);
  };
  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
    },
    [],
  );

  // Closing the sheet throws away what was heard, so the next time starts clean.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) {
      setWords('');
      setListening(false);
    }
  }
  useEffect(() => {
    if (!open && timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
  }, [open]);

  // While listening, rings spread out from the microphone.
  useEffect(() => {
    if (!listening || prefersReducedMotion()) return;
    pulse.setValue(0);
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: native }),
    );
    loop.start();
    return () => loop.stop();
  }, [listening, pulse]);

  const listen = () => {
    if (listening) return stop();
    const said = sample.split(' ');
    let n = 0;
    setWords('');
    setListening(true);
    timer.current = setInterval(() => {
      n += 1;
      setWords(said.slice(0, n).join(' '));
      if (n >= said.length) stop();
    }, 85);
  };

  const heard = words.trim().length > 0;

  return (
    <Sheet open={open} onClose={onClose} title={title} line={hint} icon={Mic} tone="teal">
      <View style={styles.stage}>
        <View style={styles.micArea}>
          {listening ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.ring,
                {
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
                  transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }],
                },
              ]}
            />
          ) : null}
          <Tap
            onPress={listen}
            accessibilityLabel={listening ? 'Stop listening' : heard ? 'Speak again' : 'Start speaking'}
            style={[styles.mic, listening && { backgroundColor: colors.danger }]}>
            {listening ? (
              <Square size={22} color={colors.white} fill={colors.white} />
            ) : (
              <Mic size={28} color={colors.white} />
            )}
          </Tap>
        </View>
        <Text weight="semibold" size={type.body} color={colors.text}>
          {listening ? 'Listening…' : heard ? 'Read it back. Change anything that is wrong.' : 'Tap and speak'}
        </Text>
      </View>

      {heard || listening ? (
        <TextInput
          value={words}
          onChangeText={setWords}
          editable={!listening}
          multiline
          accessibilityLabel="What was heard"
          style={styles.words}
        />
      ) : null}

      {heard && !listening ? (
        <View style={styles.row}>
          <Button label="Again" kind="soft" icon={RotateCcw} onPress={listen} style={{ flex: 1 }} />
          <Button
            label="Use these words"
            icon={Check}
            onPress={() => {
              onUse(words.trim());
              onClose();
            }}
            style={{ flex: 1.6 }}
          />
        </View>
      ) : null}

      <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
        Demo: the microphone is not connected yet, so a sample sentence is typed for you. You can change it.
      </Text>
    </Sheet>
  );
}

/** A small round microphone to put next to a field or a title. */
export function MicButton({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      style={styles.small}
      pressedStyle={{ backgroundColor: '#CDEEE3' }}>
      <Mic size={16} color={colors.tealDark} strokeWidth={2.3} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', gap: 10, paddingTop: 4 },
  micArea: { width: 110, height: 110, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 76, height: 76, borderRadius: 38, backgroundColor: colors.mint },
  mic: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.teal,
    boxShadow: '0 14px 26px -10px rgba(14,163,131,0.7)',
  },
  words: {
    ...noOutline,
    minHeight: 96,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
    backgroundColor: colors.fill,
    borderRadius: 16,
    padding: 14,
  },
  row: { flexDirection: 'row', gap: 10 },
  small: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
});
