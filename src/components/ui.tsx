import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  ArrowRight,
  Bell,
  ChevronLeft,
  MessageCircle,
  type LucideIcon,
} from "lucide-react-native";
import {
  Children,
  createContext,
  isValidElement,
  useContext,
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
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text as RNText,
  useWindowDimensions,
  View,
  type StyleProp,
  type PressableProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  HeaderScene,
  HeroArt,
  HeroGlow,
  HomeArt,
} from "@/components/OnboardingArt";
import { useAlerts } from "@/alerts";
import { useStore } from "@/store";
import {
  colors,
  fonts,
  headerGradient,
  noOutline,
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
      // Small chips and round buttons are easier to hit than they look: the touch area reaches
      // 8 pt past every edge unless the caller sets its own.
      hitSlop={8}
      {...rest}
      onPress={onPress}
      disabled={off}
      onPressIn={() => {
        setPressed(true);
        to(0.97);
      }}
      onPressOut={() => {
        setPressed(false);
        to(1);
      }}
      style={[
        style,
        pressed && styles.pressed,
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
 * A phone slides a new screen in from the right by itself. A browser does not, so there the screen
 * gets the same move here: it glides in from the right on a spring and settles. On a phone this is
 * a plain box, so the phone's own slide is the only one that plays.
 */
export function SlideIn({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const [x] = useState(() => new Animated.Value(native || reduceMotion ? 0 : 1));

  useEffect(() => {
    if (native) return;
    const run = Animated.spring(x, {
      toValue: 0,
      stiffness: 240,
      damping: 28,
      mass: 0.9,
      useNativeDriver: false,
    });
    run.start();
    return () => run.stop();
  }, [x]);

  if (native) return <View style={style}>{children}</View>;
  // The outer view clips the slide, so the page never grows wider than the screen while it moves.
  return (
    <View style={[style, { overflow: "hidden" }]}>
      <Animated.View
        style={{
          flex: 1,
          opacity: x.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }),
          transform: [
            { translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 56] }) },
          ],
        }}
      >
        {children}
      </Animated.View>
    </View>
  );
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
    shown.setValue(reduceMotion ? 1 : again ? 0.7 : 0);
    const run = Animated.timing(shown, {
      toValue: 1,
      duration: again ? 320 : 420,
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
                outputRange: [10, 0],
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
  // Small text is never set heavy: bold is kept for titles and numbers, and small print steps
  // down one weight, the way the phone's own apps do it.
  const face =
    weight === "bold" && size < 17
      ? "semibold"
      : weight === "semibold" && size < 14
        ? "medium"
        : weight;
  // Room between lines for anything that is read, so two-line text does not look packed.
  const lineHeight = size <= 16 ? Math.round(size * 1.4) : undefined;
  return (
    <RNText
      // A phone set to very large text may grow ours by a third, not more: past that the compact
      // rows and tiles would be cut off.
      maxFontSizeMultiplier={1.3}
      {...rest}
      // Android pads every line of text top and bottom by default, which makes rows look loose.
      style={[
        {
          fontFamily: fonts[face],
          fontSize: size,
          lineHeight,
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
  art,
  back,
  onBack,
  scrollRef,
  footer,
  children,
}: {
  /**
   * "home" draws the brand picture (lotus, map lines, the care route) clearly behind the header.
   * "bloom" is the same without the route, for a header with a long first line of text.
   */
  art?: "home" | "bloom" | "schedule" | "visits";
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
  /** The main action of the screen, held in a bar at the bottom so it never scrolls away. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { badge: alertCount } = useAlerts();
  const { unreadChats } = useStore();
  // The entrance plays once. Coming back to a screen shows it as it was left, as a phone does.
  const seen = 0;
  // How tall the floating footer is, so the page can scroll clear of it.
  const [footHeight, setFootHeight] = useState(0);

  const Root = back ? SlideIn : View;
  return (
    <Root style={styles.root}>
      {/* Android apps draw edge to edge, so the window no longer shrinks for the keyboard: this
          lifts the page (and its footer) above it on both phones. */}
      <KeyboardAvoidingView behavior="padding" style={styles.keyboard}>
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
            style={[
              styles.heroArt,
              art === "schedule" || art === "visits"
                ? styles.heroScene
                : art
                  ? styles.heroHomeArt
                  : styles.heroRings,
              { top: insets.top },
            ]}
            pointerEvents="none"
          >
            {art === "schedule" || art === "visits" ? (
              <HeaderScene name={art} />
            ) : art ? (
              <HomeArt route={art === "home"} />
            ) : (
              <HeroArt />
            )}
          </View>

          {back ? (
            <View style={styles.heroTop}>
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
                style={styles.headerBack}
              >
                <GoChevrons back color={colors.white} size={20} />
              </Pressable>
            </View>
          ) : null}

          {eyebrow || title || intro ? (
            <FadeIn trigger={seen} soft={!back} style={styles.heroRow}>
              <View style={styles.heroText}>
                {eyebrow ? (
                  <Text weight="medium" size={type.helper} color={softWhite}>
                    {eyebrow}
                  </Text>
                ) : null}
                {title ? (
                  <Text
                    weight="bold"
                    size={back ? 20 : 21}
                    color={colors.white}
                    style={back ? styles.heroTitle : styles.heroLargeTitle}
                    accessibilityRole="header"
                    numberOfLines={2}
                  >
                    {title}
                  </Text>
                ) : null}
                {intro ? (
                  <Text
                    size={type.helper}
                    color={softWhite}
                    style={styles.heroIntro}
                    numberOfLines={2}
                  >
                    {intro}
                  </Text>
                ) : null}
              </View>
              {/* Alerts, one tap away from every tab screen, with how many need the caregiver. */}
              {back ? null : (
                <Tap
                  onPress={() => router.navigate("/messages")}
                  accessibilityLabel={
                    unreadChats.length
                      ? `Messages, ${unreadChats.length} new`
                      : "Messages"
                  }
                  style={[styles.avatar, styles.headerChat]}
                >
                  <MessageCircle
                    size={18}
                    color={colors.white}
                    strokeWidth={2.3}
                  />
                  {unreadChats.length ? (
                    <View style={styles.bellCount}>
                      <Text weight="bold" size={11} color={colors.white}>
                        {unreadChats.length}
                      </Text>
                    </View>
                  ) : null}
                </Tap>
              )}
              {back ? null : (
                <Tap
                  onPress={() => router.navigate("/alerts")}
                  accessibilityLabel={
                    alertCount
                      ? `Alerts, ${alertCount} need you`
                      : "Alerts"
                  }
                  style={styles.avatar}
                >
                  <Bell size={18} color={colors.header} strokeWidth={2.3} />
                  {alertCount ? (
                    <View style={styles.bellCount}>
                      <Text weight="bold" size={11} color={colors.white}>
                        {alertCount > 9 ? "9+" : alertCount}
                      </Text>
                    </View>
                  ) : null}
                </Tap>
              )}
            </FadeIn>
          ) : null}
          {hero ? (
            <FadeIn trigger={seen} soft={!back} delay={70}>
              {hero}
            </FadeIn>
          ) : null}
        </LinearGradient>

        <View style={styles.sheet}>
          {/* A tab screen leaves room for the floating tab bar, which the page scrolls behind.
              A screen with a back arrow has no tab bar, so it only keeps clear of the home bar. */}
          <View
            style={[
              styles.content,
              {
                paddingBottom: footer
                  ? Math.max(footHeight, 96) + 6
                  : (back ? 24 : 74) + insets.bottom,
              },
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
      {footer ? (
        // The footer floats over the page: the content fades out under it instead of meeting a line.
        <View
          style={styles.footerFloat}
          pointerEvents="box-none"
          onLayout={(e) => setFootHeight(e.nativeEvent.layout.height)}
        >
          <LinearGradient
            colors={["rgba(247,244,238,0)", colors.page]}
            style={styles.footerFade}
            pointerEvents="none"
          />
          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom, 14) },
            ]}
          >
            {footer}
          </View>
        </View>
      ) : null}
      </KeyboardAvoidingView>
    </Root>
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

/** True for a stat inside the strip, so it can draw the hairline before it. */
const StatPlace = createContext(0);

/**
 * The stats strip at the top of a screen: one band of glass with the numbers side by side and a
 * hairline between them, the way a phone shows a summary. It replaces a row of separate boxes.
 */
export function Stats({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.stats, style]}>
      <LinearGradient
        colors={["rgba(255,255,255,0.16)", "rgba(255,255,255,0.02)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.tileSheen}
        pointerEvents="none"
      />
      {Children.toArray(children).map((child, i) => (
        <StatPlace.Provider key={i} value={i}>
          {child}
        </StatPlace.Provider>
      ))}
    </View>
  );
}

/** One stat in the strip: the number, what it counts, and one short line in a color of its own. */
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
  /** Kept so callers need not change; the strip shows numbers without icons. */
  icon?: LucideIcon;
  color?: string;
  onPress?: () => void;
}) {
  const place = useContext(StatPlace);
  // A plain whole number counts up when it appears; anything else, like "32h", is shown as it is.
  const whole = /^\d+$/.test(value) ? Number(value) : null;
  const counted = useCountUp(whole ?? 0);
  // "0/2" is shown as a big 0 and a small /2; "32h" as a big 32 and a small h.
  const parts = /^(\d+(?:\.\d+)?)(.*)$/.exec(value);
  const main = parts ? parts[1] : value;
  const rest = parts ? parts[2] : "";

  return (
    <Tap
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${label}: ${value}. ${line}`}
      hitSlop={0}
      style={[styles.stat, place > 0 && styles.statRule]}
      pressedStyle={styles.glassPressed}
    >
      <View style={styles.tileValue}>
        <Text
          weight="bold"
          size={20}
          color={colors.white}
          style={styles.tileNumber}
          numberOfLines={1}
        >
          {whole === null ? main : String(Math.round(counted))}
        </Text>
        {rest ? (
          <Text weight="medium" size={12} color={softWhite} numberOfLines={1}>
            {rest}
          </Text>
        ) : null}
      </View>
      <Text
        weight="medium"
        size={12}
        color={colors.white}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {label}
      </Text>
      <Text
        size={11}
        color={color}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
        {line}
      </Text>
    </Tap>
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

type ButtonKind = "main" | "soft" | "outline" | "danger" | "dark";

const buttonColors: Record<
  ButtonKind,
  { bg: string; pressed: string; fg: string; shadow?: string }
> = {
  // The app's one primary button: the deep teal of the header, with white text.
  main: {
    bg: colors.header,
    pressed: colors.headerActive,
    fg: colors.white,
    shadow: shadow.dark,
  },
  soft: { bg: colors.tealSoft, pressed: "#D5EFE7", fg: colors.tealDark },
  outline: { bg: colors.white, pressed: colors.fill, fg: colors.text },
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

/**
 * One arrow after a button's label: "this takes you on". Every so often it darts forward and
 * springs back, like a small nudge. It holds still when the button is off or the phone asks for
 * less motion. The arrow stands on its own, with nothing drawn behind it.
 */
export function GoChevrons({
  color,
  still,
  back,
  size = 15,
}: {
  color: string;
  still?: boolean;
  /** Points and moves the other way, for a back button. */
  back?: boolean;
  size?: number;
}) {
  const [move] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (still || prefersReducedMotion()) {
      move.setValue(0);
      return;
    }
    const run = Animated.loop(
      Animated.sequence([
        Animated.delay(1100),
        Animated.timing(move, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.quad),
          useNativeDriver: native,
        }),
        Animated.timing(move, {
          toValue: 0,
          duration: 560,
          easing: Easing.out(Easing.back(3.2)),
          useNativeDriver: native,
        }),
      ]),
    );
    run.start();
    return () => run.stop();
  }, [move, still]);

  const Arrow = back ? ChevronLeft : ArrowRight;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.chevrons, back && styles.chevronsBack]}
    >
      <Animated.View
        style={{
          transform: [
            {
              translateX: move.interpolate({
                inputRange: [0, 1],
                outputRange: [0, back ? -4 : 4],
              }),
            },
          ],
        }}
      >
        <Arrow
          size={back ? size + 6 : size + 1}
          color={color}
          strokeWidth={back ? 2.6 : 2.4}
        />
      </Animated.View>
    </View>
  );
}

export function Button({
  label,
  onPress,
  kind = "main",
  icon: Icon,
  iconAfter: IconAfter,
  go,
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  kind?: ButtonKind;
  icon?: LucideIcon;
  iconAfter?: LucideIcon;
  /** The button leads to the next screen: it shows the three moving arrows after its label. */
  go?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = buttonColors[kind];
  // An arrow after the label has always meant "go on", so it gets the moving arrows too.
  const forward = go || IconAfter === ArrowRight;
  const filled = kind === "main" || kind === "dark" || kind === "danger";
  return (
    <Tap
      onPress={
        onPress
          ? () => {
              // A light tick under the finger, as the phone's own buttons give.
              if (native) Haptics.selectionAsync().catch(() => {});
              onPress();
            }
          : undefined
      }
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      style={[
        styles.button,
        { backgroundColor: c.bg, opacity: disabled ? 0.45 : 1 },
        c.shadow && !disabled ? { boxShadow: c.shadow } : null,
        kind === "soft" ? styles.buttonSoft : null,
        kind === "outline" ? styles.buttonOutline : null,
        style,
      ]}
      pressedStyle={{ backgroundColor: c.pressed }}
    >
      {/* Filled buttons carry a soft light from the top, so they read as raised, not flat. */}
      {filled ? (
        <LinearGradient
          colors={
            kind === "danger"
              ? ["rgba(255,255,255,0.16)", "rgba(255,255,255,0)"]
              : ["rgba(94,224,181,0.26)", "rgba(94,224,181,0)"]
          }
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.7, y: 1 }}
          style={styles.buttonFill}
          pointerEvents="none"
        />
      ) : null}
      {Icon ? <Icon size={17} color={c.fg} /> : null}
      <Text weight="bold" size={14} color={c.fg} numberOfLines={1}>
        {label}
      </Text>
      {forward ? (
        <GoChevrons color={c.fg} still={disabled} size={17} />
      ) : IconAfter ? (
        <IconAfter size={17} color={c.fg} />
      ) : null}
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
      <Icon size={18} color={tones[tone].fg} />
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

/**
 * A soft band of light that sweeps from left to right, again and again, over whatever it lies on.
 * It is what makes a placeholder read as "loading" instead of "empty".
 */
export function Wave({ tint = "rgba(255,255,255,0.9)" }: { tint?: string }) {
  const { width } = useWindowDimensions();
  const [x] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.timing(x, {
        toValue: 1,
        duration: 1100,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: native,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [x]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wave,
        {
          transform: [
            { translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-180, width] }) },
          ],
        },
      ]}
    >
      <LinearGradient
        colors={["rgba(255,255,255,0)", tint, "rgba(255,255,255,0)"]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.waveFill}
      />
    </Animated.View>
  );
}

/** Placeholder cards with the wave running over them, shown for a moment while content changes. */
export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <View style={styles.skeleton} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.skeletonCard}>
          <View style={styles.skeletonDot} />
          <View style={styles.skeletonLines}>
            <View style={[styles.skeletonBar, { width: i % 2 ? "52%" : "68%" }]} />
            <View style={[styles.skeletonBar, styles.skeletonBarSmall, { width: i % 2 ? "78%" : "44%" }]} />
          </View>
        </View>
      ))}
      <Wave />
    </View>
  );
}

/**
 * Content that changes when `id` changes, for example the part chosen in a row of tabs. The new
 * content does not snap in: placeholder cards fade up with a wave of light across them, then melt
 * away as the real cards rise into place. The first time it is shown nothing is held back.
 */
export function Swap({ id, children }: { id: string; children: ReactNode }) {
  const [phase] = useState(() => new Animated.Value(1));
  const [busy, setBusy] = useState(false);
  const [seen, setSeen] = useState(id);
  if (seen !== id) {
    setSeen(id);
    if (!reduceMotion) setBusy(true);
  }
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduceMotion) return;
    phase.setValue(0);
    const run = Animated.timing(phase, {
      toValue: 1,
      duration: 620,
      easing: Easing.linear,
      useNativeDriver: native,
    });
    run.start(({ finished }) => {
      if (finished) setBusy(false);
    });
    return () => run.stop();
  }, [id, phase]);

  return (
    <View>
      <Animated.View
        style={[
          styles.block,
          {
            opacity: phase.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1] }),
            transform: [
              {
                translateY: phase.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [8, 8, 0],
                  easing: Easing.out(Easing.cubic),
                }),
              },
            ],
          },
        ]}
      >
        {children}
      </Animated.View>
      {busy ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.swapOver,
            {
              opacity: phase.interpolate({
                inputRange: [0, 0.14, 0.5, 0.86, 1],
                outputRange: [0, 1, 1, 0, 0],
              }),
            },
          ]}
        >
          <Skeleton />
        </Animated.View>
      ) : null}
    </View>
  );
}

export const styles = StyleSheet.create({
  wave: { position: "absolute", top: 0, bottom: 0, left: 0, width: 180 },
  waveFill: { flex: 1 },
  skeleton: { gap: space.gap, overflow: "hidden" },
  skeletonCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 58,
    paddingHorizontal: space.card,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: "rgba(11,59,60,0.05)",
  },
  skeletonDot: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#EDE9E1" },
  skeletonLines: { flex: 1, gap: 7 },
  skeletonBar: { height: 10, borderRadius: 5, backgroundColor: "#EDE9E1" },
  skeletonBarSmall: { height: 8, backgroundColor: "#F3EFE8" },
  swapOver: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, overflow: "hidden" },
  root: { flex: 1, backgroundColor: colors.header },
  keyboard: { flex: 1 },
  headerTitle: { flex: 1 },
  heroHeader: {
    paddingHorizontal: space.page,
    paddingBottom: 36,
    overflow: "hidden",
  },
  heroArt: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  heroRings: { opacity: 0.07 },
  // Clear enough to see, light enough that the greeting over it stays easy to read.
  heroHomeArt: { opacity: 0.5 },
  // A full scene, like the welcome slides: strong enough to be a picture, soft enough for text.
  heroScene: { opacity: 0.8 },
  // Kept above whatever the header holds, so a picture that rises beside the arrow never covers it.
  heroTop: { flexDirection: "row", alignItems: "center", gap: 8, zIndex: 2, alignSelf: "flex-start" },
  heroRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 10,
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
    height: 52,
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
  footerFloat: { position: "absolute", left: 0, right: 0, bottom: 0 },
  footerFade: { height: 26 },
  footer: {
    backgroundColor: colors.page,
    paddingHorizontal: 15,
    paddingTop: 2,
  },
  pressed: { opacity: 0.88 },
  chevrons: { flexDirection: "row", alignItems: "center", marginLeft: 2 },
  buttonFill: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  // Drawn right to left, so the wave runs toward where "back" leads.
  chevronsBack: { flexDirection: "row-reverse", marginLeft: 0 },
  // Back is the moving arrows alone, with no circle around them. The tap area stays full size.
  headerBack: { width: 48, height: 44, alignItems: "flex-start", justifyContent: "center" },
  buttonOutline: { borderWidth: 1, borderColor: "#D5DDDB" },
  // A tonal button: a flat tint with no edge, as the phone's own secondary buttons are.
  buttonSoft: { backgroundColor: "#DDF3EC" },
  heroCaps: { textTransform: "uppercase", letterSpacing: 1.4 },
  heroTitle: { letterSpacing: -0.6, lineHeight: 24 },
  heroLargeTitle: { letterSpacing: -0.7, lineHeight: 25 },
  heroIntro: { lineHeight: 16, marginTop: 1, opacity: 0.85 },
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
  glassTile: {
    flex: 1,
    paddingHorizontal: 10,
    paddingTop: 9,
    paddingBottom: 10,
    gap: 0,
    borderRadius: 20,
    overflow: "hidden",
  },
  tileSheen: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  tileTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 28,
    marginBottom: 6,
  },
  tileIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  tileValue: { flexDirection: "row", alignItems: "baseline", gap: 2, marginBottom: 2 },
  stats: {
    flexDirection: "row",
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.3)",
  },
  stat: { flex: 1, alignItems: "center", paddingVertical: 10, paddingHorizontal: 6 },
  statRule: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: "rgba(255,255,255,0.24)",
  },
  tileNumber: {
    fontVariant: ["tabular-nums"],
    letterSpacing: -0.9,
    lineHeight: 24,
  },
  tileDot: { width: 7, height: 7, borderRadius: 4 },
  tileCaps: { textTransform: "uppercase", letterSpacing: 0.6 },
  sheet: {
    flexGrow: 1,
    marginTop: -24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
    backgroundColor: colors.page,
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
  headerChat: {
    backgroundColor: "rgba(255,255,255,0.16)",
    borderColor: "rgba(255,255,255,0.3)",
    borderWidth: 1,
  },
  bellCount: {
    position: "absolute",
    top: -5,
    right: -6,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 4,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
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
    paddingTop: 16,
    gap: space.gap,
    paddingBottom: 24,
  },
  // A crisp white surface: a hairline edge so it holds its shape on the cream page, and a
  // layered shadow (tight, mid, wide) so it reads as lifted.
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "rgba(11,59,60,0.05)",
    boxShadow: shadow.card,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.card,
    minHeight: touch,
    gap: 8,
  },
  link: { flexDirection: "row", alignItems: "center", gap: 4 },
  divider: { height: 1, backgroundColor: colors.line },
  caps: { textTransform: "uppercase", letterSpacing: 0.6 },
  number: { fontVariant: ["tabular-nums"] },
  tag: { borderRadius: radius.tag, paddingHorizontal: 8, paddingVertical: 4 },
  button: {
    minHeight: touch,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
    overflow: "hidden",
  },
  iconSquare: {
    width: 36,
    height: 36,
    borderRadius: radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  message: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: space.card,
  },
});
