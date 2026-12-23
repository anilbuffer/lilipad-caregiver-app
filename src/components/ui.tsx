import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowRight, Bell, ChevronLeft, type LucideIcon } from 'lucide-react-native';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { caregiver, greeting } from '@/data/mock';
import { colors, fonts, pageGradient, radius, space, tones, touch, type, type Tone } from '@/theme';

type Weight = keyof typeof fonts;

export type ScrollRef = ComponentRef<typeof ScrollView>;

export function Text({
  weight = 'regular',
  size = type.body,
  color = colors.body,
  style,
  ...rest
}: TextProps & { weight?: Weight; size?: number; color?: string }) {
  return <RNText {...rest} style={[{ fontFamily: fonts[weight], fontSize: size, color }, style]} />;
}

/** Dark teal bar with the page below it starting on a rounded corner. */
export function Screen({
  title,
  back,
  scroll = true,
  scrollRef,
  footer,
  children,
}: {
  /** With a title the bar shows a back arrow instead of the greeting. */
  title?: string;
  back?: boolean;
  scroll?: boolean;
  /** Lets a screen scroll back to the top, for example to show a message after an action. */
  scrollRef?: RefObject<ScrollRef | null>;
  /** Stays at the bottom, near the thumb. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        {title ? (
          <>
            {back ? (
              <Pressable
                onPress={() => router.back()}
                accessibilityRole="button"
                accessibilityLabel="Back"
                hitSlop={8}
                style={styles.headerButton}>
                <ChevronLeft size={22} color={colors.white} />
              </Pressable>
            ) : null}
            <Text weight="bold" size={18} color={colors.white} style={styles.headerTitle} numberOfLines={1}>
              {title}
            </Text>
          </>
        ) : (
          <Text weight="bold" size={18} color={colors.white} style={styles.headerTitle} numberOfLines={1}>
            {greeting(new Date())},{' '}
            <Text weight="bold" size={18} color={colors.mint}>
              {caregiver.firstName}
            </Text>{' '}
            👋
          </Text>
        )}
        <View style={styles.headerButton} accessibilityLabel="Notifications, 1 new">
          <Bell size={20} color={colors.white} />
          <View style={styles.bellDot} />
        </View>
        <View style={styles.avatar}>
          <Text weight="bold" size={13} color={colors.header}>
            {caregiver.initials}
          </Text>
        </View>
      </View>

      <View style={styles.page}>
        <LinearGradient {...pageGradient} style={StyleSheet.absoluteFill} />
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.content, { flex: 1 }]}>{children}</View>
        )}
        {footer ? <View style={[styles.footer, { paddingBottom: space.page }]}>{footer}</View> : null}
      </View>
    </View>
  );
}

export function PageTitle({ title, chip }: { title: string; chip?: string }) {
  return (
    <View style={styles.pageTitle}>
      <Text weight="bold" size={type.pageTitle} color={colors.text}>
        {title}
      </Text>
      {chip ? (
        <View style={styles.chip}>
          <Text weight="semibold" size={type.helper} color={colors.tealDark}>
            {chip}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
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
      <Text weight="bold" size={type.cardTitle} color={colors.text} style={{ flex: 1 }}>
        {title}
      </Text>
      {link ? (
        <Pressable onPress={onLink} accessibilityRole="link" hitSlop={12} style={styles.link}>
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

/** White card with a 3 px colored left edge, small capital label, big number, one short line. */
export function NumberTile({
  label,
  value,
  line,
  tone,
  onPress,
}: {
  label: string;
  value: string;
  line: string;
  tone: Tone;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${label}: ${value}. ${line}`}
      style={[styles.card, styles.tile, { borderLeftColor: tones[tone].edge }]}>
      <Text weight="semibold" size={type.label} color={colors.secondary} style={styles.caps}>
        {label}
      </Text>
      <Text
        weight="bold"
        size={type.bigNumber}
        color={colors.text}
        style={styles.number}
        numberOfLines={1}
        adjustsFontSizeToFit>
        {value}
      </Text>
      <Text weight="semibold" size={type.helper} color={tones[tone].fg} numberOfLines={1}>
        {line}
      </Text>
    </Pressable>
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

type ButtonKind = 'main' | 'soft' | 'danger' | 'dark';

const buttonColors: Record<ButtonKind, { bg: string; pressed: string; fg: string }> = {
  main: { bg: colors.teal, pressed: colors.tealPressed, fg: colors.white },
  soft: { bg: colors.tealSoft, pressed: '#D5EFE7', fg: colors.tealDark },
  danger: { bg: colors.danger, pressed: colors.dangerPressed, fg: colors.white },
  dark: { bg: colors.header, pressed: colors.headerActive, fg: colors.white },
};

export function Button({
  label,
  onPress,
  kind = 'main',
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
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? c.pressed : c.bg, opacity: disabled ? 0.5 : 1 },
        style,
      ]}>
      {Icon ? <Icon size={18} color={c.fg} /> : null}
      <Text weight="semibold" size={type.body} color={c.fg}>
        {label}
      </Text>
      {IconAfter ? <IconAfter size={18} color={c.fg} /> : null}
    </Pressable>
  );
}

/** Lucide icon in a 36 px soft-teal square. */
export function IconSquare({ icon: Icon, tone = 'teal' }: { icon: LucideIcon; tone?: Tone }) {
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

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text weight="semibold" size={type.helper} color={colors.text} style={[{ marginBottom: 6 }, style]}>
      {children}
    </Text>
  );
}

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.header },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: space.page,
    paddingBottom: 12,
    backgroundColor: colors.header,
  },
  headerTitle: { flex: 1 },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: radius.control,
    backgroundColor: colors.headerActive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.coral,
    borderWidth: 1,
    borderColor: colors.headerActive,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  page: {
    flex: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.cream,
  },
  content: { padding: space.page, gap: space.gap, paddingBottom: 28 },
  footer: { paddingHorizontal: space.page, paddingTop: 10 },
  pageTitle: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 4 },
  chip: { backgroundColor: colors.tealSoft, borderRadius: radius.tag, paddingHorizontal: 8, paddingVertical: 3 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.8)',
    boxShadow: '0 1px 2px rgba(16,24,40,0.04)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.card,
    minHeight: touch,
    gap: 10,
  },
  link: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  divider: { height: 1, backgroundColor: colors.line },
  tile: { flex: 1, borderLeftWidth: 3, padding: 14, gap: 2 },
  caps: { textTransform: 'uppercase', letterSpacing: 0.4 },
  number: { fontVariant: ['tabular-nums'] },
  tag: { borderRadius: radius.tag, paddingHorizontal: 8, paddingVertical: 3 },
  button: {
    minHeight: touch,
    borderRadius: radius.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  iconSquare: { width: 36, height: 36, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  message: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
});
