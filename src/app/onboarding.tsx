import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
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
import { Scene, type SceneName } from '@/components/OnboardingArt';
import { GoChevrons, Tap, Text, type ScrollRef } from '@/components/ui';
import { markOnboardingSeen } from '@/onboardingSeen';
import { colors, fonts, headerGradient, shadow, type } from '@/theme';

/** The headline is one line: `lead` in light white type, then `accent` in bold mint. */
type Slide = { key: SceneName; lead: string; accent: string; body: string };

// The four slides follow a caregiver's real day in the app: Home, clocking in at the door, the
// care record, and the office, pay and papers. Each picture is drawn for that step.
const slides: Slide[] = [
  {
    key: 'day',
    lead: 'Your day,',
    accent: 'all lined up',
    body: 'Visits, hours and what is next. One glance and you are set.',
  },
  {
    key: 'clock',
    lead: 'Clock in',
    accent: 'at the door',
    body: 'We check the time and the place, so your visit counts.',
  },
  {
    key: 'care',
    lead: 'Care,',
    accent: 'tick by tick',
    body: 'Mark ADLs and Service Tasks as you go. Add a note. Done.',
  },
  {
    key: 'team',
    lead: 'Never',
    accent: 'on your own',
    body: 'Message the office, swap a shift, see your pay and papers.',
  },
];

const native = Platform.OS !== 'web';
// The page bars at the bottom: how wide each is, the gap between them, and so how far apart they sit.
const DOT_WIDTH = 16;
const DOT_GAP = 6;
const DOT_STEP = DOT_WIDTH + DOT_GAP;
// The whole screen is one deep teal; the picture melts into it at the bottom.
const deep = '#072628';
const soft = 'rgba(255,255,255,0.72)';

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pager = useRef<ScrollRef>(null);
  const [index, setIndex] = useState(0);
  // On a phone a sideways list does not stretch its pages to full height, so the height is measured.
  // In a browser the measurement can go stale when the window changes, so the pages use 100% there.
  const [height, setHeight] = useState(0);
  const last = index === slides.length - 1;

  // useAnimatedValue is missing on web, so the values are kept in state.
  const [scrollX] = useState(() => new Animated.Value(0));
  const [float] = useState(() => new Animated.Value(0));

  // The front of each picture drifts up and down slowly.
  useEffect(() => {
    const step = (toValue: number) =>
      Animated.timing(float, { toValue, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: native });
    const loop = Animated.loop(Animated.sequence([step(1), step(0)]));
    loop.start();
    return () => loop.stop();
  }, [float]);

  function finish() {
    markOnboardingSeen();
    router.replace('/language');
  }

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index && next >= 0 && next < slides.length) setIndex(next);
  }

  function next() {
    if (last) return finish();
    pager.current?.scrollTo({ x: (index + 1) * width, animated: true });
  }

  const drift = float.interpolate({ inputRange: [0, 1], outputRange: [-5, 5] });

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: false,
          listener: onScroll,
        })}
        scrollEventThrottle={16}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        contentContainerStyle={native ? undefined : styles.fill}
        style={{ flex: 1 }}>
        {slides.map((s, i) => {
          // -1 while this slide waits on the right, 0 when it is on screen, 1 once it has left.
          const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
          const move = (px: number) =>
            scrollX.interpolate({ inputRange, outputRange: [px, 0, -px], extrapolate: 'clamp' });
          const fade = scrollX.interpolate({ inputRange, outputRange: [0, 1, 0], extrapolate: 'clamp' });
          return (
            <View key={s.key} style={{ width, height: native ? height : '100%' }}>
              {/* The picture's color runs edge to edge under the status bar and melts into the page color.
                  The drawing itself starts below the logo and Skip, so they never sit on top of it. */}
              <LinearGradient {...headerGradient} style={styles.hero}>
                <Animated.View style={[styles.layer, { top: insets.top + 56, transform: [{ translateX: move(-18) }] }]}>
                  <Scene name={s.key} layer="back" />
                </Animated.View>
                {/* Two views on purpose. The sideways slide follows the finger and runs in JavaScript; the
                    slow drift runs natively. A phone refuses one view that mixes the two. */}
                <Animated.View style={[styles.layer, { top: insets.top + 56, transform: [{ translateX: move(44) }] }]}>
                  <Animated.View style={[styles.fillBox, { transform: [{ translateY: drift }] }]}>
                    <Scene name={s.key} layer="front" />
                  </Animated.View>
                </Animated.View>
                <LinearGradient
                  colors={['rgba(7,38,40,0)', 'rgba(7,38,40,0.78)', deep]}
                  locations={[0, 0.6, 1]}
                  style={styles.heroFade}
                />
              </LinearGradient>

              <Animated.View style={[styles.copy, { opacity: fade, transform: [{ translateX: move(36) }] }]}>
                {/* One line; on a narrow phone the type shrinks to fit instead of wrapping. */}
                <Text
                  size={24}
                  color={colors.white}
                  style={styles.title}
                  accessibilityRole="header"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}>
                  {s.lead}{' '}
                  <Text weight="bold" size={24} color={colors.mint}>
                    {s.accent}
                  </Text>
                </Text>
                <Text weight="regular" size={14} color={soft} style={styles.body}>
                  {s.body}
                </Text>
              </Animated.View>
            </View>
          );
        })}
      </ScrollView>

      {/* Over the picture: the mark on the left, Skip on the right. */}
      <View style={[styles.top, { top: insets.top + 10 }]} pointerEvents="box-none">
        <View style={styles.mark}>
          <LogoMark width={34} />
        </View>
        {last ? null : (
          <Pressable onPress={finish} accessibilityRole="button" hitSlop={12} style={styles.skip}>
            <Text weight="semibold" size={type.helper} color={colors.white}>
              Skip
            </Text>
          </Pressable>
        )}
      </View>

      {/* Dots on the left, the way forward on the right. */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]}>
        {/* Three faint bars with one mint bar that slides over them. The mint bar only moves and
            stretches (a transform), which every phone can animate. Its size and color never change, so
            the phone has nothing to refuse. */}
        <View style={styles.dots} accessibilityLabel={`Step ${index + 1} of ${slides.length}`}>
          {slides.map((s) => (
            <View key={s.key} style={styles.dot} />
          ))}
          <Animated.View
            style={[
              styles.dotOn,
              {
                transform: [
                  {
                    translateX: scrollX.interpolate({
                      inputRange: [0, (slides.length - 1) * width],
                      outputRange: [0, (slides.length - 1) * DOT_STEP],
                      extrapolate: 'clamp',
                    }),
                  },
                  {
                    // Stretches a little between two slides, like a drop being pulled along.
                    scaleX: scrollX.interpolate({
                      inputRange: slides.flatMap((_, i) => (i ? [(i - 0.5) * width, i * width] : [0])),
                      outputRange: slides.flatMap((_, i) => (i ? [1.5, 1] : [1])),
                      extrapolate: 'clamp',
                    }),
                  },
                ],
              },
            ]}
          />
        </View>
        <Tap
          onPress={next}
          accessibilityLabel={last ? 'Get started' : 'Next'}
          style={[styles.go, last && styles.goWide]}
          pressedStyle={{ backgroundColor: colors.white }}>
          {last ? <Text style={styles.goLabel}>Get started</Text> : null}
          {last ? <GoChevrons color={colors.header} size={17} /> : <ArrowRight size={20} color={colors.header} />}
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: deep },
  fill: { height: '100%' },
  fillBox: { flex: 1 },
  // The picture takes all the room the words do not need.
  hero: { flex: 1, overflow: 'hidden' },
  layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  heroFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '22%' },
  // The words sit at the bottom of the page, right above the dots.
  copy: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 44, marginTop: -22 },
  title: { lineHeight: 30, letterSpacing: -0.7, textAlign: 'center' },
  body: { lineHeight: 21, marginTop: 8, textAlign: 'center', paddingHorizontal: 12 },
  top: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mark: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadow.dark,
  },
  skip: {
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  bottom: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 4,
  },
  dots: { flexDirection: 'row', alignItems: 'center', gap: DOT_GAP },
  dot: { width: DOT_WIDTH, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.26)' },
  dotOn: { position: 'absolute', left: 0, width: DOT_WIDTH, height: 6, borderRadius: 3, backgroundColor: colors.mint },
  // A mint circle with an arrow; on the last slide it widens to hold "Get started".
  go: {
    height: 48,
    minWidth: 48,
    borderRadius: 24,
    backgroundColor: colors.mint,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    boxShadow: '0 8px 20px rgba(94,224,181,0.3)',
  },
  goWide: { paddingHorizontal: 20 },
  goLabel: { fontFamily: fonts.bold, fontSize: 15, color: colors.header },
});
