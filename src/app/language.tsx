import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Flag } from '@/components/Flag';
import { GlobeArt } from '@/components/LightArt';
import { PrismSurface } from '@/components/PrismArt';
import { SceneLayer, type Curve } from '@/components/SceneLayer';
import { Button, GoChevrons, prefersReducedMotion, SlideIn, Tap, Text } from '@/components/ui';
import { getLanguage, languages, saveLanguage, type LanguageCode } from '@/language';
import { colors, type } from '@/theme';

const native = Platform.OS !== 'web';

// The front of the letter's way round the world, the same curve it is drawn with.
const orbit: Curve[] = [
  [[70, 204], [123, 219], [187, 209], [262, 176]], // prettier-ignore
];
/** A few words in the language itself, so the right one is recognized at a glance. */
const greeting: Record<LanguageCode, string> = { en: 'Good to have you here', es: 'Qué bueno tenerte aquí' };

// "Hello" in both languages, floating by the globe. The one for the picked language lights up.
const hellos: { code: LanguageCode; word: string; left: `${number}%`; top: `${number}%` }[] = [
  { code: 'en', word: 'Hello', left: '8%', top: '26%' },
  { code: 'es', word: 'Hola', left: '74%', top: '65%' },
];

/** One greeting: a small white bubble that bobs on its own beat and grows when its language is picked. */
function Hello({ word, on, beat, style }: { word: string; on: boolean; beat: number; style: object }) {
  const [float] = useState(() => new Animated.Value(0));
  const [pick] = useState(() => new Animated.Value(on ? 1 : 0));

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const half = (toValue: number) =>
      Animated.timing(float, {
        toValue,
        duration: 1900 + beat * 260,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: native,
      });
    const run = Animated.loop(Animated.sequence([half(1), half(0)]));
    run.start();
    return () => run.stop();
  }, [float, beat]);

  useEffect(() => {
    Animated.spring(pick, { toValue: on ? 1 : 0, friction: 5, tension: 160, useNativeDriver: native }).start();
  }, [pick, on]);

  return (
    <Animated.View
      style={[
        styles.hello,
        on && styles.helloOn,
        style,
        {
          transform: [
            { translateY: float.interpolate({ inputRange: [0, 1], outputRange: beat % 2 ? [4, -4] : [-4, 4] }) },
            { scale: pick.interpolate({ inputRange: [0, 1], outputRange: [1, 1.16] }) },
          ],
        },
      ]}>
      <Text weight="semibold" size={12} color={on ? colors.white : colors.header}>
        {word}
      </Text>
    </Animated.View>
  );
}

/** A row in the list: a light floating surface that springs in, and pops a tick when it is picked. */
function Choice({
  code,
  name,
  active,
  order,
  onPress,
}: {
  code: LanguageCode;
  name: string;
  active: boolean;
  order: number;
  onPress: () => void;
}) {
  const [enter] = useState(() => new Animated.Value(prefersReducedMotion() ? 1 : 0));
  const [tick] = useState(() => new Animated.Value(active ? 1 : 0));

  useEffect(() => {
    Animated.spring(enter, {
      toValue: 1,
      delay: 90 + order * 60,
      friction: 8,
      tension: 70,
      useNativeDriver: native,
    }).start();
  }, [enter, order]);

  useEffect(() => {
    Animated.spring(tick, { toValue: active ? 1 : 0, friction: 4, tension: 190, useNativeDriver: native }).start();
  }, [tick, active]);

  return (
    <Animated.View
      style={{
        opacity: enter,
        transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }],
      }}>
      <Tap
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ selected: active }}
        accessibilityLabel={name}
        style={[styles.row, active && styles.rowActive]}>
        <Flag code={code} size={34} />
        <View style={styles.name}>
          <Text weight="semibold" size={15} color={colors.text}>
            {name}
          </Text>
          <Text size={type.helper} color={active ? colors.tealDark : colors.secondary}>
            {greeting[code]}
          </Text>
        </View>
        <View style={[styles.radio, active && styles.radioActive]}>
          <Animated.View style={{ opacity: tick, transform: [{ scale: tick }] }}>
            <Check size={14} color={colors.white} strokeWidth={3.2} />
          </Animated.View>
        </View>
      </Tap>
    </Animated.View>
  );
}

/** Shown after the welcome slides: pick a language, then go on to sign in. */
export default function Language() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // The world gives way on a short phone, so both languages and the button stay in view.
  const top = Math.round(Math.min(340, Math.max(232, height * 0.38)));
  const [picked, setPicked] = useState<LanguageCode>(getLanguage);

  function next() {
    saveLanguage(picked);
    router.push('/login');
  }

  return (
    <SlideIn style={styles.root}>
      <StatusBar style="dark" />

      {/* One prism surface behind it all; the world on top, with "hello" in both languages beside it. */}
      <PrismSurface formTop={insets.top + top} />
      <View style={{ height: top + insets.top }}>
        <View style={styles.art} pointerEvents="none">
          <SceneLayer route={orbit}>
            <GlobeArt />
          </SceneLayer>
        </View>
        <View style={[styles.hellos, { top: insets.top }]} pointerEvents="none">
          {hellos.map((h, i) => (
            <Hello key={h.code} word={h.word} on={h.code === picked} beat={i} style={{ left: h.left, top: h.top }} />
          ))}
        </View>
        <Pressable
          onPress={() => router.replace('/onboarding')}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={12}
          style={[styles.back, { top: insets.top + 6 }]}>
          <GoChevrons back color={colors.header} size={20} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.column}>
          <Text weight="bold" size={26} color={colors.text} style={styles.title} accessibilityRole="header">
            Pick your{' '}
            <Text weight="bold" size={26} color={colors.teal}>
              language
            </Text>
          </Text>
          <Text size={14} color={colors.body} style={styles.line}>
            The whole app will speak it. You can change it later.
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[styles.column, styles.list]}
          showsVerticalScrollIndicator={false}
          accessibilityRole="radiogroup">
          {languages.map((l, i) => (
            <Choice
              key={l.code}
              code={l.code}
              name={l.name}
              order={i}
              active={l.code === picked}
              onPress={() => setPicked(l.code)}
            />
          ))}
        </ScrollView>

        <View style={[styles.column, styles.bottom, { paddingBottom: insets.bottom + 18 }]}>
          <Button label="Continue" iconAfter={ArrowRight} onPress={next} style={{ minHeight: 52 }} />
        </View>
      </View>
    </SlideIn>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4FBF7' },
  art: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  hellos: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  hello: {
    position: 'absolute',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderBottomLeftRadius: 4,
    backgroundColor: colors.white,
    boxShadow: '0 8px 18px -6px rgba(11,59,60,0.28)',
  },
  helloOn: { backgroundColor: colors.teal },
  back: { position: 'absolute', left: 20, width: 48, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  // The words sit straight on the surface: no sheet, no edge.
  body: { flex: 1, paddingTop: 10 },
  // Keeps the page phone-sized on a tablet or in a browser.
  column: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20 },
  title: { letterSpacing: -0.8, lineHeight: 32 },
  line: { marginTop: 4 },
  list: { paddingTop: 16, paddingBottom: 14, gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 66,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1.5,
    borderColor: 'rgba(11,127,103,0.14)',
    boxShadow: '0 1px 2px rgba(11,59,60,0.04), 0 10px 22px -12px rgba(11,59,60,0.16)',
  },
  rowActive: {
    backgroundColor: colors.tealRow,
    borderColor: colors.teal,
    boxShadow: '0 0 0 4px rgba(14,163,131,0.12), 0 12px 24px -12px rgba(14,163,131,0.4)',
  },
  name: { flex: 1, gap: 1 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.6,
    borderColor: '#C7D1CF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: colors.teal, backgroundColor: colors.teal },
  bottom: { paddingTop: 10 },
});
