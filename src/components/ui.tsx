import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ArrowRight,
  Bell,
  ChevronLeft,
  Sparkle,
  type LucideIcon,
} from "lucide-react-native";
import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useState,
  useRef,
} from "react";
import type { ComponentRef, ReactNode, RefObject } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  View,
  type StyleProp,
  type PressableProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeroArt, HeroGlow } from "@/components/OnboardingArt";
import { caregiver, greeting } from "@/data/mock";
import {
  colors,
  fonts,
  headerGradient,
  noOutline,
  pageGradient,
  radius,
  shadow,
  space,
  tones,
  touch,
  type,
  type Tone,
} from "@/theme";

type Weight = keyof typeof fonts;

/** Quiet white text on the dark picture. */
export const softWhite = "rgba(255,255,255,0.72)";

export type ScrollRef = ComponentRef<typeof ScrollView>;

const native = Platform.OS !== "web";

// People who turn on "reduce motion" on their phone get the screens without the entrance movement.
let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled()
  .then((on) => {
    reduceMotion = on;
  })
  .catch(() => {});

/** True when the person has asked their phone for less movement. */
export const prefersReducedMotion = () => reduceMotion;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Anything that can be tapped. It dips a little under the finger and springs back, and on a
 * computer it lifts slightly under the pointer.
 */
export function Tap({
  onPress,
  disabled,
  style,
  pressedStyle,
  children,
  ...rest
}: Omit<PressableProps, "style" | "children"> & {
  style?: StyleProp<ViewStyle>;
  /** Added while the finger is down, for example a darker background. */
  pressedStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const [scale] = useState(() => new Animated.Value(1));
  const [pressed, setPressed] = useState(false);
  const off = disabled || !onPress;
  const to = (toValue: number) =>
    Animated.spring(scale, {
      toValue,
      friction: 6,
      tension: 240,
      useNativeDriver: native,
    }).start();

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPress={onPress}
      disabled={off}
      onPressIn={() => {
        setPressed(true);
        to(0.96);
      }}
      onPressOut={() => {
        setPressed(false);
        to(1);
      }}
      onHoverIn={() => (off ? undefined : to(1.02))}
      onHoverOut={() => to(1)}
      style={[
        style,
        pressed && pressedStyle,
        { transform: [{ scale }] },
        // A browser draws a black ring around whatever was clicked last. The app has its own pressed look.
        !native && noOutline,
        !native && !off && styles.pointer,
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}

/** A number that runs up (or down) to `target` instead of jumping there. */
export function useCountUp(target: number, duration = 800) {
  const [value] = useState(() => new Animated.Value(0));
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const id = value.addListener((v) => setShown(v.value));
    const run = Animated.timing(value, {
      toValue: target,
      duration: reduceMotion ? 0 : duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    run.start();
    return () => {
      run.stop();
      value.removeListener(id);
    };
  }, [value, target, duration]);

  return shown;
}

/**
 * Content that fades in and rises into place the first time it is shown. When `trigger` changes
 * (coming back to a tab) it does not disappear again: it only settles the last part of the way,
 * so the screen never blinks empty.
 */
export function FadeIn({
  delay = 0,
  trigger,
  soft = false,
  style,
  children,
}: {
  delay?: number;
  trigger?: number;
  /** Never start from empty, not even the first time. For screens that already fade in as a whole. */
  soft?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const [shown] = useState(() => new Animated.Value(0));
  const first = useRef(true);

  useEffect(() => {
    const again = soft || !first.current;
    first.current = false;
    shown.setValue(reduceMotion ? 1 : again ? 0.55 : 0);
    const run = Animated.timing(shown, {
      toValue: 1,
      duration: again ? 520 : 640,
      delay: again ? delay * 0.45 : delay,
      // Quick to start, very slow to finish, so each block glides to a stop.
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: native,
    });
    run.start();
    return () => run.stop();
  }, [shown, delay, trigger, soft]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: shown.interpolate({
            inputRange: [0, 0.7, 1],
            outputRange: [0, 1, 1],
          }),
          transform: [
            {
              translateY: shown.interpolate({
                inputRange: [0, 1],
                outputRange: [26, 0],
              }),
            },
            {
              scale: shown.interpolate({
                inputRange: [0, 1],
                outputRange: [0.975, 1],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export function Text({
  weight = "regular",
  size = type.body,
  color = colors.body,
  style,
  ...rest
}: TextProps & { weight?: Weight; size?: number; color?: string }) {
  // Inter reads crisper set slightly tighter, more so the larger it gets.
  const letterSpacing =
    size >= 24 ? -0.6 : size >= 17 ? -0.3 : size >= 14 ? -0.1 : 0;
  return (
    <RNText
      {...rest}
      // Android pads every line of text top and bottom by default, which makes rows look loose.
      style={[
        {
          fontFamily: fonts[weight],
          fontSize: size,
          color,
          letterSpacing,
          includeFontPadding: false,
        },
        style,
      ]}
    />
  );
}

/**
 * Every signed-in screen: a dark teal picture at the top with the page headline on it, and the
 * content on a rounded sheet that rises over it. The whole screen scrolls together.
 */
export function Screen({
  eyebrow,
  title,
  intro,
  heroIcon,
  hero,
  back,
  onBack,
  scrollRef,
  children,
}: {
  /** Small capital line above the headline, for example the date. */
  eyebrow?: string;
  /** The headline on the picture. */
  title?: string;
  /** One or two plain sentences under the headline. */
  intro?: string;
  /** A large icon in a mint medal, shown to the right of the headline. */
  heroIcon?: LucideIcon;
  /** Anything else for the picture, under the headline: glass tiles, a switch, a profile. */
  hero?: ReactNode;
  /** Shows a back arrow instead of the greeting. */
  back?: boolean;
  /** What the back arrow does, for a screen with its own steps. Without it, Back leaves the screen. */
  onBack?: () => void;
  /** Lets a screen scroll back to the top, for example to show a message after an action. */
  scrollRef?: RefObject<ScrollRef | null>;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // Goes up by one each time this screen comes into view, which plays the entrance again.
  const [seen, setSeen] = useState(0);
  useFocusEffect(useCallback(() => setSeen((n) => n + 1), []));

  return (
    <View style={styles.root}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          {...headerGradient}
          style={[styles.heroHeader, { paddingTop: insets.top + 12 }]}
        >
          <View style={styles.heroArt} pointerEvents="none">
            <HeroGlow />
          </View>
          {/* The rings and sparkles from the welcome screens, kept very faint so text stays clear. */}
          <View
            style={[styles.heroArt, styles.heroRings, { top: insets.top }]}
            pointerEvents="none"
          >
            <HeroArt />
          </View>

          <View style={styles.heroTop}>
            {back ? (
              <>
                <Pressable
                  // A screen opened directly (a link, or after a reload) has nothing to go back to,
                  // so Back goes to Today instead of doing nothing.
                  onPress={() =>
                    onBack
                      ? onBack()
                      : router.canGoBack()
                        ? router.back()
                        : router.replace("/today")
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Back"
                  hitSlop={8}
                  style={styles.headerButton}
                >
                  <ChevronLeft size={22} color={colors.white} />
                </Pressable>
                <View style={styles.headerTitle} />
              </>
            ) : (
              <>
                {/* Who is signed in, on the left as in the phone's own apps. */}
                <View style={styles.avatar}>
                  <Text weight="bold" size={13} color={colors.header}>
                    {caregiver.initials}
                  </Text>
                </View>
                <View style={styles.headerTitle}>
                  <Text
                    weight="medium"
                    size={type.label}
                    color={softWhite}
                    numberOfLines={1}
                  >
                    {greeting(new Date())}
                  </Text>
                  <Text
                    weight="bold"
                    size={17}
                    color={colors.white}
                    numberOfLines={1}
                  >
                    {caregiver.firstName}
                  </Text>
                </View>
              </>
            )}
            <View
              style={styles.headerButton}
              accessibilityLabel="Notifications, 1 new"
            >
              <Bell size={19} color={colors.white} />
              <View style={styles.bellDot} />
            </View>
            {back ? (
              <View style={styles.avatar}>
                <Text weight="bold" size={13} color={colors.header}>
                  {caregiver.initials}
                </Text>
              </View>
            ) : null}
          </View>

          {eyebrow || title || intro ? (
            <FadeIn trigger={seen} soft={!back} style={styles.heroRow}>
              <View style={styles.heroText}>
                {eyebrow ? (
                  <Text
                    weight="bold"
                    size={type.label}
                    color={colors.mint}
                    style={styles.heroCaps}
                  >
                    {eyebrow}
                  </Text>
                ) : null}
                {title ? (
                  <Text
                    weight="bold"
                    size={24}
                    color={colors.white}
                    style={styles.heroTitle}
                    accessibilityRole="header"
                  >
                    {title}
                  </Text>
                ) : null}
                {intro ? (
                  <Text
                    size={type.body}
                    color={softWhite}
                    style={styles.heroIntro}
                  >
                    {intro}
                  </Text>
                ) : null}
              </View>
              {heroIcon ? <HeroMedal icon={heroIcon} /> : null}
            </FadeIn>
          ) : null}
          {hero ? (
            <FadeIn trigger={seen} soft={!back} delay={70}>
              {hero}
            </FadeIn>
          ) : null}
        </LinearGradient>

        <View style={styles.sheet}>
          <LinearGradient {...pageGradient} style={StyleSheet.absoluteFill} />
          {/* A tab screen leaves room for the floating tab bar, which the page scrolls behind.
              A screen with a back arrow has no tab bar, so it only keeps clear of the home bar. */}
          <View
            style={[
              styles.content,
              { paddingBottom: (back ? 28 : 98) + insets.bottom },
            ]}
          >
            {/* Each block rises in a moment after the one above it. */}
            {Children.toArray(children).map((child, i) => (
              <FadeIn
                key={isValidElement(child) && child.key != null ? child.key : i}
                trigger={seen}
                soft={!back}
                delay={140 + Math.min(i, 6) * 55}
                style={styles.block}
              >
                {child}
              </FadeIn>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/** The icon beside the headline: a mint disc inside two faint glass rings, with a small sparkle. */
function HeroMedal({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <View style={styles.medal} pointerEvents="none">
      <View style={styles.medalRing}>
        <LinearGradient
          colors={["#9AF0D2", colors.mint, "#22CFA8"]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.medalDisc}
        >
          <Icon size={24} color={colors.header} strokeWidth={2.2} />
        </LinearGradient>
      </View>
      <View style={styles.medalSpark}>
        <Sparkle size={13} color={colors.white} fill={colors.white} />
      </View>
    </View>
  );
}

export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** List card: title on the left, teal link with an arrow on the right. */
export function CardHeader({
  title,
  link,
  onLink,
}: {
  title: string;
  link?: string;
  onLink?: () => void;
}) {
  return (
    <View style={styles.cardHeader}>
      <Text
        weight="bold"
        size={type.cardTitle}
        color={colors.text}
        style={{ flex: 1 }}
      >
        {title}
      </Text>
      {link ? (
        <Pressable
          onPress={onLink}
          accessibilityRole="link"
          hitSlop={12}
          style={styles.link}
        >
          <Text weight="semibold" size={type.helper} color={colors.tealDark}>
            {link}
          </Text>
          <ArrowRight size={14} color={colors.tealDark} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

/** A see-through, pressable panel for the dark picture. */
export function Glass({
  onPress,
  accessibilityLabel,
  style,
  children,
}: {
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <Tap
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={accessibilityLabel}
      style={[styles.glass, style]}
      pressedStyle={styles.glassPressed}
    >
      {children}
    </Tap>
  );
}

/** A glass tile: small capital label, big number, one short line in a color of its own. */
export function GlassTile({
  label,
  value,
  line,
  color = colors.mint,
  onPress,
}: {
  label: string;
  value: string;
  line: string;
  color?: string;
  onPress?: () => void;
}) {
  // A plain whole number counts up when it appears; anything else, like "32h", is shown as it is.
  const whole = /^\d+$/.test(value) ? Number(value) : null;
  const counted = useCountUp(whole ?? 0);

  return (
    <Glass
      onPress={onPress}
      accessibilityLabel={`${label}: ${value}. ${line}`}
      style={styles.glassTile}
    >
      <View style={styles.tileTop}>
        <View style={[styles.tileDot, { backgroundColor: color }]} />
        <Text
          weight="semibold"
          size={11}
          color={softWhite}
          style={[styles.tileCaps, { flexShrink: 1 }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {label}
        </Text>
      </View>
      <Text
        weight="bold"
        size={24}
        color={colors.white}
        style={styles.number}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
      >
        {whole === null ? value : String(Math.round(counted))}
      </Text>
      <Text
        weight="semibold"
        size={type.helper}
        color={color}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {line}
      </Text>
    </Glass>
  );
}

export function StatusTag({ label, tone }: { label: string; tone: Tone }) {
  return (
    <View style={[styles.tag, { backgroundColor: tones[tone].bg }]}>
      <Text weight="semibold" size={type.label} color={tones[tone].fg}>
        {label}
      </Text>
    </View>
  );
}

type ButtonKind = "main" | "soft" | "danger" | "dark";

const buttonColors: Record<
  ButtonKind,
  { bg: string; pressed: string; fg: string; shadow?: string }
> = {
  main: {
    bg: colors.teal,
    pressed: colors.tealPressed,
    fg: colors.white,
    shadow: shadow.teal,
  },
  soft: { bg: colors.tealSoft, pressed: "#D5EFE7", fg: colors.tealDark },
  danger: {
    bg: colors.danger,
    pressed: colors.dangerPressed,
    fg: colors.white,
  },
  dark: {
    bg: colors.header,
    pressed: colors.headerActive,
    fg: colors.white,
    shadow: shadow.dark,
  },
};

export function Button({
  label,
  onPress,
  kind = "main",
  icon: Icon,
  iconAfter: IconAfter,
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  kind?: ButtonKind;
  icon?: LucideIcon;
  iconAfter?: LucideIcon;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = buttonColors[kind];
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      style={[
        styles.button,
        { backgroundColor: c.bg, opacity: disabled ? 0.45 : 1 },
        c.shadow && !disabled ? { boxShadow: c.shadow } : null,
        style,
      ]}
      pressedStyle={{ backgroundColor: c.pressed }}
    >
      {Icon ? <Icon size={17} color={c.fg} /> : null}
      <Text weight="semibold" size={15} color={c.fg}>
        {label}
      </Text>
      {IconAfter ? <IconAfter size={17} color={c.fg} /> : null}
    </Tap>
  );
}

/** Lucide icon in a 42 px soft-teal square. */
export function IconSquare({
  icon: Icon,
  tone = "teal",
}: {
  icon: LucideIcon;
  tone?: Tone;
}) {
  return (
    <View style={[styles.iconSquare, { backgroundColor: tones[tone].bg }]}>
      <Icon size={20} color={tones[tone].fg} />
    </View>
  );
}

/** Small white card shown after an action: colored icon, short title, one short line. */
export function Message({
  icon,
  tone,
  title,
  line,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  line: string;
}) {
  return (
    <Card style={styles.message}>
      <IconSquare icon={icon} tone={tone} />
      <View style={{ flex: 1 }}>
        <Text weight="bold" size={type.body} color={colors.text}>
          {title}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {line}
        </Text>
      </View>
    </Card>
  );
}

export function Label({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <Text
      weight="semibold"
      size={type.helper}
      color={colors.text}
      style={[{ marginBottom: 6 }, style]}
    >
      {children}
    </Text>
  );
}

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.header },
  headerTitle: { flex: 1 },
  heroHeader: {
    paddingHorizontal: space.page,
    paddingBottom: 48,
    overflow: "hidden",
  },
  heroArt: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  heroRings: { opacity: 0.2 },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 18,
  },
  heroText: { flex: 1, gap: 3 },
  medal: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  medalRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
  },
  medalDisc: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    boxShadow:
      "0 8px 20px rgba(94,224,181,0.45), inset 0 1px 0 rgba(255,255,255,0.6)",
  },
  medalSpark: { position: "absolute", top: 6, right: 8 },
  heroCaps: { textTransform: "uppercase", letterSpacing: 1.4 },
  heroTitle: { letterSpacing: -0.6, lineHeight: 29 },
  heroIntro: { lineHeight: 20, marginTop: 2 },
  glass: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.34)",
    borderRadius: 22,
    boxShadow: "0 12px 28px rgba(4,27,28,0.3)",
  },
  pointer: { cursor: "pointer" },
  // A block of the page; keeps the page's spacing between the things inside it.
  block: { gap: space.gap },
  glassPressed: { backgroundColor: "rgba(255,255,255,0.24)" },
  // On a narrow phone the text in a tile shrinks to fit; it is never cut off.
  glassTile: { flex: 1, paddingVertical: 14, paddingHorizontal: 12, gap: 2 },
  tileTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  tileDot: { width: 7, height: 7, borderRadius: 4 },
  tileCaps: { textTransform: "uppercase", letterSpacing: 0.6 },
  sheet: {
    flexGrow: 1,
    marginTop: -28,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
    backgroundColor: colors.cream,
  },
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  bellDot: {
    position: "absolute",
    top: 8,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.coral,
    borderWidth: 1.5,
    borderColor: colors.header,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: space.page,
    paddingTop: 20,
    gap: space.gap,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.9)",
    boxShadow: shadow.card,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.card,
    minHeight: touch,
    gap: 10,
  },
  link: { flexDirection: "row", alignItems: "center", gap: 4 },
  divider: { height: 1, backgroundColor: colors.line },
  caps: { textTransform: "uppercase", letterSpacing: 0.6 },
  number: { fontVariant: ["tabular-nums"] },
  tag: { borderRadius: radius.tag, paddingHorizontal: 10, paddingVertical: 4 },
  button: {
    minHeight: touch,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 18,
  },
  iconSquare: {
    width: 42,
    height: 42,
    borderRadius: radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  message: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: space.card,
  },
});
