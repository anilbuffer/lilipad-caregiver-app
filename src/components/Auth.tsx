import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Eye, EyeOff, MapPin, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark } from '@/components/Logo';
import { lightSky, RoadArt } from '@/components/LightArt';
import { HeroArt } from '@/components/OnboardingArt';
import { FadeIn, GoChevrons, Label, prefersReducedMotion, SlideIn, Tap, Text } from '@/components/ui';
import { colors, fonts, headerGradient, shadow, tones, type, noOutline } from '@/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const native = Platform.OS !== 'web';

/** The logo badge. It drifts gently up and down, and wobbles when it is tapped. */
function FloatingBadge({ size, mark }: { size: number; mark: number }) {
  const [float] = useState(() => new Animated.Value(0));
  const [poke] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const half = (toValue: number) =>
      Animated.timing(float, { toValue, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: native });
    const drift = Animated.loop(Animated.sequence([half(1), half(0)]));
    drift.start();
    return () => drift.stop();
  }, [float]);

  function wobble() {
    poke.setValue(0);
    Animated.timing(poke, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.quad),
      useNativeDriver: native,
    }).start();
  }

  return (
    // Only for fun, so screen readers and the keyboard skip it.
    <Pressable onPress={wobble} accessible={false} focusable={false} style={styles.badgeTap}>
      <Animated.View
        style={[
          styles.badge,
          { width: size, height: size, borderRadius: size / 2 },
          {
            transform: [
              { translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
              { scale: poke.interpolate({ inputRange: [0, 0.25, 1], outputRange: [1, 1.12, 1] }) },
              {
                rotate: poke.interpolate({
                  inputRange: [0, 0.2, 0.45, 0.7, 1],
                  outputRange: ['0deg', '-13deg', '10deg', '-5deg', '0deg'],
                }),
              },
            ],
          },
        ]}>
        <LogoMark width={mark} />
      </Animated.View>
    </Pressable>
  );
}

/** A bar that fills from the left when `on` turns true, and stretches while it is the current one. */
function FillBar({ on, current, color = colors.teal }: { on: boolean; current?: boolean; color?: string }) {
  const [fill] = useState(() => new Animated.Value(on ? 1 : 0));
  const [wide] = useState(() => new Animated.Value(current ? 1 : 0));

  useEffect(() => {
    const still = prefersReducedMotion();
    const move = (value: Animated.Value, toValue: number) =>
      still
        ? value.setValue(toValue)
        : Animated.spring(value, { toValue, friction: 7, tension: 70, useNativeDriver: false }).start();
    move(fill, on ? 1 : 0);
    move(wide, current ? 1 : 0);
  }, [fill, wide, on, current]);

  return (
    <Animated.View style={[styles.bar, { width: wide.interpolate({ inputRange: [0, 1], outputRange: [26, 46] }) }]}>
      <Animated.View
        style={[
          styles.barFill,
          { backgroundColor: color },
          { width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' }) },
        ]}
      />
    </Animated.View>
  );
}

/** "Step 2 of 3" as bars: finished steps are filled, the current one is longer. */
export function StepBars({ step, total }: { step: number; total: number }) {
  return (
    <View style={styles.steps} accessibilityLabel={`Step ${step} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <FillBar key={i} on={i < step} current={i === step - 1} />
      ))}
      <Text weight="semibold" size={type.label} color={colors.secondary} style={styles.stepText}>
        Step {step} of {total}
      </Text>
    </View>
  );
}

/** Bars under a new password that fill up as it gets stronger, with one word saying how it is doing. */
export function PasswordStrength({ password }: { password: string }) {
  const long = password.length >= 8;
  const mixed = /[0-9]/.test(password) && /[a-zA-Z]/.test(password);
  const extra =
    password.length >= 12 || /[^a-zA-Z0-9]/.test(password) || (/[a-z]/.test(password) && /[A-Z]/.test(password));
  const score = !long ? 0 : 1 + (mixed ? 1 : 0) + (mixed && extra ? 1 : 0);
  const word = !password ? 'At least 8 characters.' : !long ? 'Keep going…' : ['', 'Okay', 'Good', 'Strong'][score];
  const color = score >= 2 ? colors.teal : tones.amber.edge;

  return (
    <View style={styles.strength} accessibilityLabel={`Password strength: ${word}`}>
      {[1, 2, 3].map((n) => (
        <FillBar key={n} on={score >= n || (n === 1 && password.length > 0)} color={color} />
      ))}
      <Text
        weight={score ? 'semibold' : 'regular'}
        size={type.helper}
        color={score >= 2 ? colors.tealDark : colors.secondary}>
        {word}
      </Text>
    </View>
  );
}

/** An icon tile that drops in with a bounce and sends out a slow ring, to draw the eye. */
export function PulseIcon({ icon: Icon }: { icon: LucideIcon }) {
  const [drop] = useState(() => new Animated.Value(0));
  const [ring] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      drop.setValue(1);
      return;
    }
    Animated.spring(drop, { toValue: 1, friction: 4, tension: 90, delay: 250, useNativeDriver: native }).start();
    const pulse = Animated.loop(
      Animated.timing(ring, { toValue: 1, duration: 1900, easing: Easing.out(Easing.quad), useNativeDriver: native }),
    );
    pulse.start();
    return () => pulse.stop();
  }, [drop, ring]);

  return (
    <View style={styles.pulse}>
      <Animated.View
        style={[
          styles.pulseRing,
          {
            opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
            transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.pulseTile,
          {
            opacity: drop.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-22, 0] }) }],
          },
        ]}>
        <Icon size={26} color={colors.tealDark} />
      </Animated.View>
    </View>
  );
}

/** The eye at the end of a password box. It pops when tapped. */
export function EyeToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  const [pop] = useState(() => new Animated.Value(1));

  function toggle() {
    pop.setValue(0.6);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 200, useNativeDriver: native }).start();
    onToggle();
  }

  return (
    <Pressable
      onPress={toggle}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={shown ? 'Hide password' : 'Show password'}
      style={styles.link}>
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        {shown ? <EyeOff size={18} color={colors.tealDark} /> : <Eye size={18} color={colors.empty} />}
      </Animated.View>
    </Pressable>
  );
}

/** A surface that springs up into place once, with a little overshoot. */
function SpringUp({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const [up] = useState(() => new Animated.Value(prefersReducedMotion() ? 1 : 0));
  useEffect(() => {
    Animated.spring(up, { toValue: 1, delay: 80, friction: 7, tension: 60, useNativeDriver: native }).start();
  }, [up]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: up.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
          transform: [{ translateY: up.interpolate({ inputRange: [0, 1], outputRange: [46, 0] }) }],
        },
      ]}>
      {children}
    </Animated.View>
  );
}

/**
 * The frame shared by every screen before the caregiver is signed in: a short dark teal picture
 * with the logo, and one white sheet that rises over it and holds the form, edge to edge. The two
 * trust lines sit quietly at the bottom.
 * `small` gives a shorter picture, for screens with a longer form.
 */
export function AuthShell({
  onBack,
  backLabel = 'Back',
  small,
  hero,
  light,
  below,
  children,
}: {
  onBack?: () => void;
  backLabel?: string;
  small?: boolean;
  /** No longer drawn; kept so screens that pass it need not change. */
  stacked?: boolean;
  /** A bright morning picture and a floating white form, in place of the dark picture. For sign-in. */
  light?: boolean;
  /** A picture for the dark area, in place of the logo and name. */
  hero?: ReactNode;
  /** Shown under the white card. */
  below?: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const badge = small ? 56 : 68;
  const nameSize = small ? 20 : 22;

  return (
    <SlideIn style={[styles.root, light && styles.rootLight]}>
      <StatusBar style={light ? 'dark' : 'light'} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}>
          <LinearGradient
            {...(light ? { colors: lightSky } : headerGradient)}
            style={[
              styles.hero,
              light && styles.heroLight,
              { paddingTop: insets.top + (light ? 14 : 0), height: (small ? 208 : light ? 300 : 256) + insets.top },
            ]}>
            <View style={[styles.art, { top: light ? 0 : insets.top }]}>{light ? <RoadArt /> : <HeroArt />}</View>
            {onBack ? (
              <Tap
                onPress={onBack}
                accessibilityLabel={backLabel}
                hitSlop={12}
                style={[styles.back, { top: insets.top + 10 }]}>
                <GoChevrons back color={light ? colors.header : colors.white} size={20} />
              </Tap>
            ) : null}
            {hero ?? (
              <>
                <FloatingBadge size={badge} mark={small ? 36 : 44} />
                <Text
                  weight="bold"
                  size={nameSize}
                  color={light ? colors.header : colors.white}
                  style={styles.name}
                  accessibilityRole="header">
                  LiliPad{' '}
                  <Text weight="bold" size={nameSize} color={light ? colors.teal : colors.mint}>
                    OS
                  </Text>
                </Text>
                <Text
                  weight="semibold"
                  size={type.label}
                  color={light ? colors.tealDark : 'rgba(255,255,255,0.72)'}
                  style={styles.product}>
                  Caregiver app
                </Text>
              </>
            )}
          </LinearGradient>

          <View style={[styles.page, light && styles.pageLight, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.column}>
              {light ? (
                <SpringUp style={styles.cardLight}>{children}</SpringUp>
              ) : (
                <FadeIn delay={60} style={styles.card}>
                  {children}
                </FadeIn>
              )}

              {below ? (
                <FadeIn delay={220} style={styles.below}>
                  {below}
                </FadeIn>
              ) : null}

              <View style={styles.trust}>
                <FadeIn delay={340} style={styles.trustItem}>
                  <ShieldCheck size={13} color={colors.secondary} />
                  <Text weight="medium" size={type.label} color={colors.secondary}>
                    HIPAA compliant
                  </Text>
                </FadeIn>
                <FadeIn delay={430} style={styles.trustItem}>
                  <MapPin size={13} color={colors.secondary} />
                  <Text weight="medium" size={type.label} color={colors.secondary}>
                    EVV verified
                  </Text>
                </FadeIn>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SlideIn>
  );
}

/** The heading of the form: a small line above, the title, and a sentence under it, set left. */
export function AuthTitle({ eyebrow, title, line }: { eyebrow?: string; title: string; line?: ReactNode }) {
  return (
    <View style={styles.titleBlock}>
      {eyebrow ? (
        <Text weight="bold" size={type.label} color={colors.tealDark} style={styles.eyebrow}>
          {eyebrow}
        </Text>
      ) : null}
      <Text weight="bold" size={24} color={colors.text} style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {line ? (
        <Text size={type.body} color={colors.secondary} style={styles.titleLine}>
          {line}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * The picture in the dark area of a screen: a round badge with an icon that drops in and sends out
 * slow rings, with two small glass tags floating beside it. `small` fits the shorter dark area.
 */
export function HeroPicture({
  icon: Icon,
  tags,
  small,
}: {
  icon: LucideIcon;
  tags: [{ icon?: LucideIcon; label: string }, { icon?: LucideIcon; label: string }];
  small?: boolean;
}) {
  const [rings] = useState(() => [0, 1, 2].map(() => new Animated.Value(0)));
  const [drop] = useState(() => new Animated.Value(0));
  const [float] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      drop.setValue(1);
      return;
    }
    Animated.spring(drop, { toValue: 1, friction: 4, tension: 80, delay: 200, useNativeDriver: native }).start();
    // Three rings, one after the other, so there is always one on its way out.
    const pulses = rings.map((ring, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 800),
          Animated.timing(ring, {
            toValue: 1,
            duration: 2400,
            easing: Easing.out(Easing.quad),
            useNativeDriver: native,
          }),
        ]),
      ),
    );
    const half = (toValue: number) =>
      Animated.timing(float, { toValue, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: native });
    const drift = Animated.loop(Animated.sequence([half(1), half(0)]));
    pulses.forEach((p) => p.start());
    drift.start();
    return () => {
      pulses.forEach((p) => p.stop());
      drift.stop();
    };
  }, [rings, drop, float]);

  const badge = small ? 84 : 108;
  const ring = small ? 150 : 190;
  const drifts = [
    float.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }),
    float.interpolate({ inputRange: [0, 1], outputRange: [0, 7] }),
  ];

  return (
    <View style={[styles.picture, { height: small ? 164 : 220 }]} accessible={false}>
      {rings.map((value, i) => (
        <Animated.View
          key={i}
          style={[
            styles.pictureRing,
            { width: ring, height: ring, borderRadius: ring / 2 },
            {
              opacity: value.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.5, 0] }),
              transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1.55] }) }],
            },
          ]}
        />
      ))}

      {tags.map((tag, i) => (
        <Animated.View
          key={tag.label}
          style={[
            styles.pictureTag,
            i === 0 ? { left: 0, top: small ? 10 : 22 } : { right: 0, bottom: small ? 12 : 26 },
            { transform: [{ translateY: drifts[i] }] },
          ]}>
          {tag.icon ? <tag.icon size={14} color={colors.mint} /> : <View style={styles.pictureDot} />}
          <Text weight="semibold" size={type.label} color={colors.white}>
            {tag.label}
          </Text>
        </Animated.View>
      ))}

      <Animated.View
        style={[
          styles.pictureBadge,
          { width: badge, height: badge, borderRadius: badge / 2 },
          {
            opacity: drop.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-34, 0] }) }],
          },
        ]}>
        <Icon size={small ? 36 : 46} color={colors.tealDark} />
      </Animated.View>
    </View>
  );
}

/** A soft panel with an icon, a bold line and a quieter line: for help that should be easy to see. */
export function InfoPanel({ icon: Icon, title, line }: { icon: LucideIcon; title: string; line: string }) {
  return (
    <View style={styles.info}>
      <View style={styles.infoIcon}>
        <Icon size={20} color={colors.tealDark} />
      </View>
      <View style={{ flex: 1 }}>
        <Text weight="bold" size={12} color={colors.text}>
          {title}
        </Text>
        <Text size={type.helper} color={colors.secondary} style={{ marginTop: 2, lineHeight: 19 }}>
          {line}
        </Text>
      </View>
    </View>
  );
}

function CodeBox({ char, active, error }: { char?: string; active: boolean; error: boolean }) {
  const [pop] = useState(() => new Animated.Value(1));

  // Each digit lands with a little bounce.
  useEffect(() => {
    if (!char || prefersReducedMotion()) return;
    pop.setValue(0.6);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 200, useNativeDriver: native }).start();
  }, [char, pop]);

  return (
    <View
      style={[
        styles.codeBox,
        char ? styles.codeBoxFilled : null,
        active ? styles.fieldFocus : null,
        error ? styles.fieldError : null,
      ]}>
      <Animated.Text style={[styles.codeChar, { transform: [{ scale: pop }] }]}>{char ?? ''}</Animated.Text>
    </View>
  );
}

/**
 * A code typed one digit per box. One see-through text box lies over the row and does the typing,
 * so the phone can still offer the code from an email or text message.
 */
export function CodeBoxes({
  label,
  labelRight,
  value,
  onChangeText,
  length = 6,
  error,
}: {
  label: string;
  labelRight?: ReactNode;
  value: string;
  onChangeText: (code: string) => void;
  length?: number;
  error?: string;
}) {
  const [focused, setFocused] = useState(false);
  const [shake] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!error || prefersReducedMotion()) return;
    shake.setValue(0);
    Animated.timing(shake, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: native }).start();
  }, [error, shake]);

  return (
    <View>
      <View style={styles.labelRow}>
        <Label style={{ marginBottom: 0 }}>{label}</Label>
        {labelRight}
      </View>
      <Animated.View
        style={[
          styles.codeRow,
          {
            transform: [
              {
                translateX: shake.interpolate({
                  inputRange: [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1],
                  outputRange: [0, -9, 8, -6, 5, -2, 0],
                }),
              },
            ],
          },
        ]}>
        {Array.from({ length }, (_, i) => (
          <CodeBox
            key={i}
            char={value[i]}
            active={focused && i === Math.min(value.length, length - 1)}
            error={!!error}
          />
        ))}
        <TextInput
          value={value}
          onChangeText={(t) => onChangeText(t.replace(/[^0-9]/g, '').slice(0, length))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={length}
          caretHidden
          accessibilityLabel={label}
          style={styles.codeInput}
        />
      </Animated.View>
      {error ? (
        <FadeIn key={error}>
          <Text size={type.helper} color={tones.red.fg} style={styles.under}>
            {error}
          </Text>
        </FadeIn>
      ) : null}
    </View>
  );
}

/** A labelled text box with an icon. The border turns teal while typing, red when `error` is set. */
export function Field({
  label,
  labelRight,
  icon: Icon,
  right,
  hint,
  error,
  boxStyle,
  ...input
}: TextInputProps & {
  label: string;
  /** Shown at the right end of the label row, for example "Forgot Password?". */
  labelRight?: ReactNode;
  icon: LucideIcon;
  /** Shown inside the box at its right end, for example the show-password eye. */
  right?: ReactNode;
  hint?: string;
  error?: string;
  boxStyle?: StyleProp<ViewStyle>;
}) {
  const [focused, setFocused] = useState(false);
  const [pop] = useState(() => new Animated.Value(1));
  const [shake] = useState(() => new Animated.Value(0));

  // A mistake makes the box shake its head once.
  useEffect(() => {
    if (!error || prefersReducedMotion()) return;
    shake.setValue(0);
    Animated.timing(shake, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: native }).start();
  }, [error, shake]);

  function popIcon() {
    if (prefersReducedMotion()) return;
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 170, useNativeDriver: native }).start();
  }

  return (
    <View style={boxStyle}>
      <View style={styles.labelRow}>
        <Label style={{ marginBottom: 0 }}>{label}</Label>
        {labelRight}
      </View>
      <Animated.View
        style={[
          styles.field,
          focused && styles.fieldFocus,
          error ? styles.fieldError : null,
          {
            transform: [
              {
                translateX: shake.interpolate({
                  inputRange: [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1],
                  outputRange: [0, -9, 8, -6, 5, -2, 0],
                }),
              },
            ],
          },
        ]}>
        <Animated.View
          style={[
            styles.fieldIcon,
            {
              transform: [
                { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }) },
                { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-16deg', '0deg'] }) },
              ],
            },
          ]}>
          <Icon size={20} color={focused ? colors.teal : colors.tealDark} strokeWidth={2.1} />
        </Animated.View>
        <TextInput
          placeholderTextColor={colors.empty}
          accessibilityLabel={label}
          {...input}
          onFocus={(e) => {
            setFocused(true);
            popIcon();
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={styles.input}
        />
        {right}
      </Animated.View>
      {error ? (
        <FadeIn key={error}>
          <Text size={type.helper} color={tones.red.fg} style={styles.under}>
            {error}
          </Text>
        </FadeIn>
      ) : hint ? (
        <Text size={type.helper} color={colors.secondary} style={styles.under}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

type PillProps = {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  /** A ready-made picture to show before the label instead of an icon, such as the Google mark. */
  mark?: ReactNode;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * The pill button behind both PrimaryButton and SecondaryButton, so the two move the same way.
 * Under the pointer the button lifts, a soft light sweeps across it and the arrow slides forward;
 * pressing it pushes the button in.
 */
function PillButton({ label, onPress, icon: Icon, mark, disabled, style, dark }: PillProps & { dark: boolean }) {
  const [hover] = useState(() => new Animated.Value(0));
  const [press] = useState(() => new Animated.Value(0));
  const [width, setWidth] = useState(0);

  const to = (value: Animated.Value, toValue: number) =>
    Animated.spring(value, { toValue, friction: 7, tension: 140, useNativeDriver: Platform.OS !== 'web' }).start();

  // The arrow moves forward on hover and a little further while pressed.
  const active = Animated.add(hover, press);
  const ink = dark ? colors.white : colors.text;

  const inside = (
    <>
      {/* A band of light that crosses the button once when the pointer arrives. */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.sheen,
          { backgroundColor: dark ? 'rgba(255,255,255,0.14)' : 'rgba(14,163,131,0.1)' },
          {
            opacity: hover.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateX: hover.interpolate({ inputRange: [0, 1], outputRange: [-90, width + 20] }) },
              { skewX: '-20deg' },
            ],
          },
        ]}
      />
      <View style={styles.pillLabel}>
        {mark}
        {Icon ? <Icon size={18} color={dark ? colors.mint : colors.tealDark} /> : null}
        <Text weight="bold" size={14} color={ink} numberOfLines={1}>
          {label}
        </Text>
        {/* The main button ends in the same three moving arrows as every other primary button. */}
        {dark && !mark ? <GoChevrons color={colors.white} still={disabled} /> : null}
      </View>
      {/* A button with its own mark, such as Google, shows the mark alone, with no arrow. */}
      {mark || dark ? null : (
        <Animated.View
          style={[
            styles.pillArrow,
            {
              transform: [
                { scale: hover.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
                { rotate: hover.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-8deg'] }) },
              ],
            },
          ]}>
          <Animated.View
            style={{ transform: [{ translateX: active.interpolate({ inputRange: [0, 2], outputRange: [0, 6] }) }] }}>
            <ArrowRight size={20} color={dark ? colors.header : colors.tealDark} />
          </Animated.View>
        </Animated.View>
      )}
    </>
  );

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      onHoverIn={() => (disabled ? undefined : to(hover, 1))}
      onHoverOut={() => to(hover, 0)}
      onPressIn={() => to(press, 1)}
      onPressOut={() => to(press, 0)}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={[
        styles.pill,
        { boxShadow: dark ? shadow.dark : shadow.card },
        disabled ? styles.pillOff : null,
        style,
        {
          transform: [
            { translateY: hover.interpolate({ inputRange: [0, 1], outputRange: [0, -2] }) },
            { scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] }) },
          ],
        },
      ]}>
      {dark ? (
        <View style={[styles.pillFill, styles.pillFillEven, { backgroundColor: colors.header }]}>{inside}</View>
      ) : (
        <View style={[styles.pillFill, styles.pillFillLight, mark ? styles.pillFillEven : null]}>{inside}</View>
      )}
    </AnimatedPressable>
  );
}

/** The main dark pill button, with the three moving arrows after its label. */
export function PrimaryButton({ style, ...rest }: PillProps) {
  return <PillButton dark style={[styles.primarySpace, style]} {...rest} />;
}

/** The quieter white pill button. Same shape and movement as the main one. */
export function SecondaryButton(props: PillProps) {
  return <PillButton dark={false} {...props} />;
}

/** A small text link, such as "Forgot Password?". */
export function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} hitSlop={10} style={styles.link}>
      <Text weight="semibold" size={type.helper} color={colors.tealDark}>
        {label}
      </Text>
    </Tap>
  );
}

/** A soft coloured note inside a card. */
export function Note({ tone = 'teal', children }: { tone?: 'teal' | 'amber' | 'green'; children: ReactNode }) {
  const c = tones[tone];
  return (
    <FadeIn key={tone} style={[styles.note, { backgroundColor: c.bg }]}>
      <Text size={type.helper} color={c.fg} style={{ lineHeight: 19 }}>
        {children}
      </Text>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  // Dark behind everything, so the status bar area matches the picture.
  root: { flex: 1, backgroundColor: colors.header },
  hero: { alignItems: 'center', justifyContent: 'center', paddingBottom: 30, overflow: 'hidden' },
  art: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  back: {
    position: 'absolute',
    left: 20,
    width: 48,
    height: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
    ...noOutline,
  },
  badgeTap: { ...noOutline },
  badge: {
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(94,224,181,0.55)',
    boxShadow: shadow.dark,
  },
  name: { marginTop: 12, letterSpacing: -0.6 },
  product: { marginTop: 4, textTransform: 'uppercase', letterSpacing: 1.8 },
  // One white sheet with a round top that rises over the picture and runs to the bottom.
  page: {
    flexGrow: 1,
    marginTop: -28,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.white,
  },
  // Keeps the form phone-sized on a tablet or in a browser.
  column: { flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  // The bright version: a pale page, the logo high in the sky, and the form on a white surface
  // that floats over the foot of the picture.
  rootLight: { backgroundColor: '#F4FBF7' },
  heroLight: { justifyContent: 'flex-start', paddingBottom: 0 },
  pageLight: { marginTop: -58, paddingHorizontal: 16, backgroundColor: 'transparent' },
  cardLight: {
    padding: 22,
    paddingTop: 24,
    borderRadius: 28,
    backgroundColor: colors.white,
    boxShadow: '0 2px 4px rgba(11,59,60,0.04), 0 24px 48px -20px rgba(11,59,60,0.28)',
  },
  // The form sits straight on the sheet: no box, edge or shadow of its own.
  card: { paddingTop: 30 },
  below: { marginTop: 26 },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 8,
  },
  // A flat tinted box with no edge until it is in use.
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingLeft: 14,
    paddingRight: 14,
    backgroundColor: '#F3F6F5',
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 14,
  },
  // The icon alone, with no chip behind it. It turns the brighter teal while typing.
  fieldIcon: { width: 24, height: 40, alignItems: 'center', justifyContent: 'center' },
  // While typing: white box, teal edge and a soft teal halo. The border keeps its width, so nothing shifts.
  fieldFocus: {
    borderColor: colors.teal,
    backgroundColor: colors.white,
    boxShadow: '0 0 0 4px rgba(14,163,131,0.12)',
  },
  fieldError: { borderColor: tones.red.edge },
  // No browser focus ring; the field's own teal border shows focus instead.
  input: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    paddingVertical: 12,
    ...noOutline,
  },
  under: { marginTop: 6, marginLeft: 4, lineHeight: 18 },
  pill: {
    borderRadius: 999,
    ...noOutline,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as const } : null),
  },
  primarySpace: { marginTop: 28 },
  pillOff: { opacity: 0.45, boxShadow: 'none' },
  pillFill: {
    minHeight: 52,
    borderRadius: 999,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
    paddingRight: 20,
  },
  // Without the arrow there is nothing to balance, so the padding is the same on both sides.
  pillFillEven: { paddingLeft: 20, paddingRight: 20 },
  pillFillLight: { backgroundColor: colors.white, borderWidth: 1, borderColor: 'rgba(11,59,60,0.12)' },
  // The label is centered; the arrow sits in a disc at the right end.
  pillLabel: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  // The arrow stands alone at the end of the label, with nothing behind it.
  pillArrow: { position: 'absolute', right: 18, top: 0, bottom: 0, justifyContent: 'center' },
  sheen: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 70 },
  link: { ...noOutline },
  titleBlock: { alignItems: 'flex-start', marginBottom: 4 },
  eyebrow: { textTransform: 'uppercase', letterSpacing: 1.4, marginBottom: 8 },
  title: { letterSpacing: -0.7 },
  titleLine: { marginTop: 6, lineHeight: 20 },
  picture: { width: 300, alignItems: 'center', justifyContent: 'center' },
  pictureRing: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: colors.mint,
    backgroundColor: 'rgba(94,224,181,0.10)',
  },
  pictureBadge: {
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: 'rgba(94,224,181,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadow.dark,
  },
  pictureTag: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  pictureDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.mint },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 18,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeRow: { flexDirection: 'row', gap: 8 },
  codeBox: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F3F6F5',
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxFilled: { backgroundColor: colors.white, borderColor: 'rgba(14,163,131,0.45)' },
  codeChar: { fontFamily: fonts.bold, fontSize: 22, color: colors.text },
  // Lies over the boxes and takes the typing; what it holds is drawn by the boxes instead.
  codeInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.02,
    color: 'transparent',
    fontSize: 16,
    ...noOutline,
  },
  steps: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 18 },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  stepText: { marginLeft: 6, textTransform: 'uppercase', letterSpacing: 1.2 },
  strength: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, marginLeft: 4 },
  pulse: { width: 56, height: 56, marginBottom: 14, alignItems: 'center', justifyContent: 'center' },
  pulseRing: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: 'rgba(14,163,131,0.28)',
  },
  pulseTile: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: { marginTop: 16, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 14 },
  // Pushed to the bottom of the sheet on tall phones.
  trust: { flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 'auto', paddingTop: 28 },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
