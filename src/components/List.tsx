import { Check, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { prefersReducedMotion, Tap, Text } from '@/components/ui';
import { colors, noOutline, tones, type, type Tone } from '@/theme';

// The app's list language: a quiet label, then floating white cards, one per row. Each card has a
// round pastel badge on the left, two lines of text in the middle, and a small action or picture on
// the right. A sheet rises from the bottom for anything you fill in.

/** The pastel behind a badge: a little deeper than the tone's page tint, so it shows on white. */
const PASTEL: Record<Tone, string> = {
  green: '#DAF5E7',
  amber: '#FDEFCF',
  red: '#FDE3E3',
  blue: '#DFEAFE',
  grey: '#E9EEF3',
  teal: '#DDF3EC',
  purple: '#EAE4FE',
};

const native = Platform.OS !== 'web';

/** The shadow under a floating card: barely there at the edge, wide and soft underneath. */
export const FLOAT = '0 1px 2px rgba(11,59,60,0.04), 0 10px 28px rgba(11,59,60,0.07)';

/** A small grey label above a group. */
export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={styles.label}>
      <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
        {children}
      </Text>
      {right}
    </View>
  );
}

/** The arrow that says "this can be tapped": dark teal on a soft teal dot, so it is easy to spot. */
export function Chevron() {
  return (
    <View style={styles.chevron}>
      <ChevronRight size={16} color={colors.tealDark} strokeWidth={2.6} />
    </View>
  );
}

/** A small teal link with an arrow, for "see all" and the like. */
export function LinkChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="link"
      style={styles.linkChip}
      pressedStyle={{ backgroundColor: '#D5EFE7' }}>
      <Text weight="semibold" size={type.helper} color={colors.tealDark}>
        {label}
      </Text>
      <ChevronRight size={14} color={colors.tealDark} strokeWidth={2.6} />
    </Tap>
  );
}

/** A round pastel badge with an icon, at the start of a card. `dot` adds a small coral "new" dot. */
export function Badge({ icon: Icon, tone = 'teal', dot }: { icon: LucideIcon; tone?: Tone; dot?: boolean }) {
  return (
    <View style={[styles.badge, { backgroundColor: PASTEL[tone] }]}>
      <Icon size={21} color={tones[tone].fg} strokeWidth={2.1} />
      {dot ? <View style={styles.badgeDot} /> : null}
    </View>
  );
}

/** A round badge that holds text instead of an icon, for example a date. */
export function TextBadge({ top, bottom, tone = 'teal' }: { top: string; bottom?: string; tone?: Tone }) {
  return (
    <View style={[styles.badge, { backgroundColor: PASTEL[tone] }]}>
      <Text weight="bold" size={15} color={colors.header} style={{ lineHeight: 17 }}>
        {top}
      </Text>
      {bottom ? (
        <Text weight="bold" size={9} color={tones[tone].fg} style={styles.badgeCaps}>
          {bottom}
        </Text>
      ) : null}
    </View>
  );
}

/** A small teal tick in a circle: this one is done, or this one is chosen. */
export function DoneMark() {
  return (
    <View style={styles.doneMark}>
      <Check size={14} color={colors.white} strokeWidth={3.2} />
    </View>
  );
}

/** A tiny bar chart for the right side of a card. The last bar is the bright one. */
export function MiniBars({ values, tone = 'teal' }: { values: number[]; tone?: Tone }) {
  const most = Math.max(1, ...values);
  return (
    <View style={styles.miniBars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {values.map((n, i) => (
        <View
          key={i}
          style={[
            styles.miniBar,
            { height: Math.max(5, Math.round((n / most) * 26)) },
            { backgroundColor: n === 0 ? '#E5EBEA' : i === values.length - 1 ? tones[tone].edge : PASTEL[tone] },
          ]}
        />
      ))}
    </View>
  );
}

/** A stack of floating cards with a small, even space between them. */
export function Group({ children }: { children: ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

/** One floating card: a badge on the left, a title with an optional line, and something small on the right. */
export function ListRow({
  left,
  title,
  line,
  right,
  onPress,
  label,
}: {
  left?: ReactNode;
  title: string;
  line?: string;
  right?: ReactNode;
  /** With this the row can be tapped and shows its arrow. */
  onPress?: () => void;
  /** What a screen reader says for the row, when the title alone is not enough. */
  label?: string;
}) {
  const body = (
    <>
      {left}
      <View style={{ flex: 1, gap: 3 }}>
        <Text weight="semibold" size={16} color={colors.text} numberOfLines={2}>
          {title}
        </Text>
        {line ? (
          <Text size={type.helper} color={colors.secondary} numberOfLines={2}>
            {line}
          </Text>
        ) : null}
      </View>
      {right}
      {onPress ? <Chevron /> : null}
    </>
  );
  return onPress ? (
    <Tap
      onPress={onPress}
      accessibilityLabel={label ?? title}
      style={styles.row}
      pressedStyle={{ backgroundColor: colors.tealRow }}>
      {body}
    </Tap>
  ) : (
    <View style={styles.row}>{body}</View>
  );
}

/**
 * A sheet that rises from the bottom of the screen, for filling something in without leaving the
 * page. The page dims behind it while the sheet itself glides up. Tapping outside it, or "Done",
 * closes it.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  // 1 while the sheet waits below its resting place, 0 once it has risen.
  const [drop] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!open) drop.setValue(1);
  }, [open, drop]);

  const rise = () => {
    if (prefersReducedMotion()) return drop.setValue(0);
    Animated.timing(drop, {
      toValue: 0,
      duration: 320,
      easing: Easing.bezier(0.2, 0.8, 0.2, 1),
      useNativeDriver: native,
    }).start();
  };

  return (
    <Modal visible={open} transparent animationType="fade" onShow={rise} onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheetRoot}>
        <Pressable onPress={onClose} accessibilityLabel="Close" style={styles.backdrop} />
        <Animated.View
          style={[
            styles.sheet,
            { paddingBottom: insets.bottom + 18 },
            { transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [0, 90] }) }] },
          ]}>
          <View style={styles.grabber} />
          <View style={styles.sheetHead}>
            <Text weight="bold" size={19} color={colors.text} style={{ flex: 1 }} accessibilityRole="header">
              {title}
            </Text>
            <Tap
              onPress={onClose}
              accessibilityLabel={`Done with ${title}`}
              style={styles.done}
              pressedStyle={{ backgroundColor: '#D5EFE7' }}>
              <Text weight="bold" size={type.body} color={colors.tealDark}>
                Done
              </Text>
            </Tap>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetBody}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 30,
    paddingHorizontal: 6,
    marginTop: 8,
    marginBottom: -6,
  },
  caps: { textTransform: 'uppercase', letterSpacing: 0.9 },
  chevron: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkChip: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingLeft: 12,
    paddingRight: 8,
    borderRadius: 15,
    backgroundColor: colors.tealSoft,
  },
  group: { gap: 10 },
  badge: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  badgeCaps: { textTransform: 'uppercase', letterSpacing: 0.6, lineHeight: 11 },
  badgeDot: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.coral,
    borderWidth: 2,
    borderColor: colors.white,
  },
  doneMark: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBars: { height: 26, flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  miniBar: { width: 5, borderRadius: 3 },
  // A crisp white surface that floats: a generous radius and a wide, faint shadow.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 74,
    paddingLeft: 14,
    paddingRight: 16,
    paddingVertical: 14,
    borderRadius: 24,
    backgroundColor: colors.white,
    boxShadow: FLOAT,
  },

  sheetRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    ...noOutline,
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(8,28,29,0.5)',
  },
  sheet: {
    maxHeight: '88%',
    backgroundColor: colors.page,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 8,
    boxShadow: '0 -10px 40px rgba(8,28,29,0.25)',
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#CBD5E1' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingTop: 14, paddingBottom: 6 },
  done: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  sheetBody: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 10, gap: 16 },
});
