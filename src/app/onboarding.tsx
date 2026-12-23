import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowDown, ArrowRight, CircleCheck, Clock, MapPin, Mic } from 'lucide-react-native';
import { useRef, useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark } from '@/components/Logo';
import { Button, Card, NumberTile, StatusTag, Text, type ScrollRef } from '@/components/ui';
import { markOnboardingSeen } from '@/onboardingSeen';
import { colors, pageGradient, space, type } from '@/theme';

type Slide = { key: string; title: string; body: string; art: ReactNode };

const slides: Slide[] = [
  {
    key: 'day',
    title: 'Your day, in one place',
    body: "See today's visits, your week ahead and what still needs doing.",
    art: <DayArt />,
  },
  {
    key: 'notes',
    title: 'Say it, don’t type it',
    body: 'Dictate your care note. The AI coach checks the wording, and you approve it.',
    art: <NotesArt />,
  },
  {
    key: 'times',
    title: 'Forgot to clock out?',
    body: 'Send the right time in a few taps. Compliance checks it and approves.',
    art: <TimesArt />,
  },
];

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pager = useRef<ScrollRef>(null);
  const [index, setIndex] = useState(0);
  // A sideways list does not stretch its pages to full height, so the height is measured.
  const [height, setHeight] = useState(0);
  const last = index === slides.length - 1;

  function finish() {
    markOnboardingSeen();
    router.replace('/login');
  }

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index && next >= 0 && next < slides.length) setIndex(next);
  }

  function next() {
    if (last) return finish();
    pager.current?.scrollTo({ x: (index + 1) * width, animated: true });
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <LinearGradient {...pageGradient} style={StyleSheet.absoluteFill} />

      <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
        <LogoMark width={56} />
        {last ? null : (
          <Pressable onPress={finish} accessibilityRole="button" hitSlop={12} style={styles.skip}>
            <Text weight="semibold" size={type.body} color={colors.tealDark}>
              Skip
            </Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        style={{ flex: 1 }}>
        {slides.map((s) => (
          <View key={s.key} style={[styles.slide, { width, height }]}>
            <View style={styles.art}>{s.art}</View>
            <Text weight="bold" size={28} color={colors.text} style={styles.title} accessibilityRole="header">
              {s.title}
            </Text>
            <Text size={17} color={colors.body} style={styles.body}>
              {s.body}
            </Text>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.dots} accessibilityLabel={`Step ${index + 1} of ${slides.length}`}>
          {slides.map((s, i) => (
            <View key={s.key} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <Button
          label={last ? 'Get started' : 'Next'}
          iconAfter={ArrowRight}
          kind={last ? 'dark' : 'main'}
          onPress={next}
          style={{ minHeight: 52 }}
        />
      </View>
    </View>
  );
}

/** Small copies of the app's own pieces, used as the picture on each slide. */
function DayArt() {
  return (
    <View style={styles.artBox}>
      <View style={styles.tiles}>
        <NumberTile label="Visits today" value="1" line="8:00 AM" tone="blue" />
        <NumberTile label="Notes to write" value="3" line="Write them today" tone="amber" />
      </View>
      <Card style={styles.artCard}>
        <View style={styles.row}>
          <Text weight="semibold" size={type.cardTitle} color={colors.text} style={{ flex: 1 }}>
            Your client
          </Text>
          <StatusTag label="In progress" tone="blue" />
        </View>
        <View style={styles.line}>
          <MapPin size={15} color={colors.secondary} />
          <Text size={type.body} color={colors.secondary}>
            Personal Care
          </Text>
        </View>
        <View style={styles.line}>
          <Clock size={15} color={colors.secondary} />
          <Text size={type.body} color={colors.secondary}>
            8:00 AM – 12:00 PM
          </Text>
        </View>
      </Card>
    </View>
  );
}

function NotesArt() {
  return (
    <View style={[styles.artBox, { alignItems: 'center' }]}>
      <View style={styles.micRing}>
        <View style={styles.mic}>
          <Mic size={40} color={colors.white} />
        </View>
      </View>
      <Card style={[styles.artCard, styles.coach]}>
        <CircleCheck size={20} color={colors.teal} />
        <View style={{ flex: 1 }}>
          <Text weight="bold" size={type.body} color={colors.text}>
            AI coach
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            The wording looks good
          </Text>
        </View>
      </Card>
    </View>
  );
}

function TimesArt() {
  return (
    <View style={[styles.artBox, { alignItems: 'center' }]}>
      <Card style={[styles.artCard, styles.timeRow]}>
        <Text weight="semibold" size={type.body} color={colors.text} style={{ flex: 1 }}>
          3:00 PM – 7:00 PM
        </Text>
        <StatusTag label="Missing clock-out" tone="red" />
      </Card>
      <ArrowDown size={22} color={colors.empty} />
      <Card style={[styles.artCard, styles.timeRow]}>
        <Text weight="semibold" size={type.body} color={colors.text} style={{ flex: 1 }}>
          3:00 PM – 7:00 PM
        </Text>
        <StatusTag label="Correction pending" tone="amber" />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    minHeight: 56,
  },
  skip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  slide: { paddingHorizontal: 24, paddingBottom: 8 },
  art: { flex: 1, justifyContent: 'center' },
  title: { lineHeight: 34 },
  body: { lineHeight: 25, marginTop: 10 },
  bottom: { paddingHorizontal: 24, paddingTop: 20, gap: 20 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 24, backgroundColor: colors.teal },

  artBox: { gap: space.gap },
  tiles: { flexDirection: 'row', gap: space.gap },
  artCard: { alignSelf: 'stretch', padding: space.card, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  micRing: {
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  mic: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 16px rgba(14,163,131,0.3)',
  },
  coach: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
