import { Check, ChevronRight, X, type LucideIcon } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Children, createContext, useContext, useEffect, useState, type ReactNode } from 'react';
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

import { GoChevrons, prefersReducedMotion, Tap, Text } from '@/components/ui';
import { colors, noOutline, radius, shadow, tones, type, type Tone } from '@/theme';

// The app's list language: a quiet label, then floating white cards, one per row. Each card has a
// round pastel badge on the left, two lines of text in the middle, and a small action or picture on
// the right. A sheet rises from the bottom for anything you fill in.

/** The pastel behind a badge: a little deeper than the tone's page tint, so it shows on white. */
export const PASTEL: Record<Tone, string> = {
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
export const FLOAT = '0 1px 2px rgba(11,59,60,0.04), 0 10px 24px -10px rgba(11,59,60,0.10)';

/** True for rows inside a Group, which draw flat because the group is the card. */
const InGroup = createContext(false);

/** A small grey label above a group. A label that ends in " *" is a required field: the star is red. */
export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const required = children.endsWith(' *');
  return (
    <View style={styles.label}>
      <Text
        weight="semibold"
        size={type.label}
        color={colors.secondary}
        style={styles.caps}
        accessibilityLabel={required ? `${children.slice(0, -2)}, required` : undefined}>
        {required ? children.slice(0, -2) : children}
        {required ? (
          <Text weight="bold" size={13} color="#DC2626">
            {' *'}
          </Text>
        ) : null}
      </Text>
      {right}
    </View>
  );
}

/** The arrow that says "this can be tapped": dark teal on a soft teal dot, so it is easy to spot. */
export function Chevron() {
  return (
    <View style={styles.chevron}>
      <ChevronRight size={18} color={colors.tealDark} strokeWidth={2.2} />
    </View>
  );
}

/** A small outlined teal link for "see all" and the like, ending in the three moving arrows. */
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
      <GoChevrons color={colors.tealDark} size={12} />
    </Tap>
  );
}

/** What tapping a whole row does, in a word. It only looks like a button: the row itself is what is tapped. */
export function GoPill({ label }: { label: string }) {
  return (
    <View style={styles.linkChip}>
      <Text weight="semibold" size={type.helper} color={colors.tealDark}>
        {label}
      </Text>
      <GoChevrons color={colors.tealDark} size={12} />
    </View>
  );
}

/** A round pastel badge with an icon, at the start of a card. `dot` adds a small coral "new" dot. */
export function Badge({ icon: Icon, tone = 'teal', dot }: { icon: LucideIcon; tone?: Tone; dot?: boolean }) {
  return (
    <View style={[styles.badge, { backgroundColor: PASTEL[tone] }]}>
      <Icon size={16} color={tones[tone].fg} strokeWidth={2} />
      {dot ? <View style={styles.badgeDot} /> : null}
    </View>
  );
}

/** A round badge that holds text instead of an icon, for example a date. */
export function TextBadge({ top, bottom, tone = 'teal' }: { top: string; bottom?: string; tone?: Tone }) {
  return (
    <View style={[styles.badge, { backgroundColor: PASTEL[tone] }]}>
      <Text weight="bold" size={13} color={colors.header} style={{ lineHeight: 15 }}>
        {top}
      </Text>
      {bottom ? (
        <Text weight="bold" size={11} color={tones[tone].fg} style={styles.badgeCaps}>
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

/** One white card that holds a list of rows, with a hairline between them, as phone settings do. */
export function Group({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children);
  return (
    <InGroup.Provider value>
      <View style={styles.group}>
        {rows.map((row, i) => (
          <View key={i}>
            {i > 0 ? <View style={styles.rule} /> : null}
            {row}
          </View>
        ))}
      </View>
    </InGroup.Provider>
  );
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
  const flat = useContext(InGroup);
  const body = (
    <>
      {left}
      <View style={{ flex: 1, gap: 1 }}>
        <Text weight="medium" size={14} color={colors.text} numberOfLines={2}>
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
      style={flat ? styles.rowFlat : styles.row}
      pressedStyle={{ backgroundColor: colors.tealRow }}>
      {body}
    </Tap>
  ) : (
    <View style={flat ? styles.rowFlat : styles.row}>{body}</View>
  );
}

/**
 * A sheet that rises from the bottom of the screen, for filling something in without leaving the
 * page. The page dims behind it while the sheet itself glides up. Its head is a white band with
 * the sheet's badge, title and one quiet line; the edge of a second sheet shows above it, so it
 * reads as the top of a stack. Tapping outside it, or the round close button, closes it.
 */
export function Sheet({
  open,
  onClose,
  title,
  line,
  icon,
  tone,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** One quiet line under the title, for example what is saved so far. */
  line?: string;
  /** With an icon, the head shows it in a round pastel badge. */
  icon?: LucideIcon;
  tone?: Tone;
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
      <KeyboardAvoidingView behavior="padding" style={styles.sheetRoot}>
        <Pressable onPress={onClose} accessibilityLabel="Close" style={styles.backdrop} />
        <Animated.View
          style={[
            styles.sheet,
            { paddingBottom: insets.bottom + 18 },
            { transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [0, 90] }) }] },
          ]}>
          {/* White at the head, easing into the page colour, so there is no edge between the two. */}
          <LinearGradient
            colors={['#FFFFFF', '#F3FAF7', colors.page]}
            locations={[0, 0.45, 1]}
            style={styles.sheetWash}
            pointerEvents="none"
          />
          <View style={styles.sheetTop}>
            <View style={styles.grabber} />
            <View style={styles.sheetHead}>
              {icon ? <Badge icon={icon} tone={tone} /> : null}
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="bold" size={15} color={colors.text} numberOfLines={1} accessibilityRole="header">
                  {title}
                </Text>
                {line ? (
                  <Text weight="medium" size={type.helper} color={colors.secondary} numberOfLines={1}>
                    {line}
                  </Text>
                ) : null}
              </View>
              <Tap
                onPress={onClose}
                accessibilityLabel={`Close ${title}`}
                hitSlop={8}
                style={styles.done}
                pressedStyle={{ backgroundColor: '#D5EFE7' }}>
                <X size={18} color={colors.tealDark} strokeWidth={2.6} />
              </Tap>
            </View>
          </View>
          <View style={styles.sheetScroll}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetBody}>
              {children}
            </ScrollView>
            {/* What scrolls up fades out under the head instead of being cut. */}
            <LinearGradient colors={['#FFFFFF', 'rgba(255,255,255,0)']} style={styles.sheetFade} pointerEvents="none" />
          </View>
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
    minHeight: 24,
    paddingHorizontal: 4,
    marginTop: 4,
    marginBottom: -6,
  },
  caps: { textTransform: 'uppercase', letterSpacing: 0.9 },
  chevron: { width: 18, height: 28, alignItems: 'center', justifyContent: 'center', opacity: 0.75 },
  linkChip: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingLeft: 10,
    paddingRight: 8,
    borderRadius: 16,
    backgroundColor: '#DDF3EC',
  },
  group: {
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  rule: { height: StyleSheet.hairlineWidth, marginLeft: 57, backgroundColor: colors.border },
  rowFlat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: colors.white,
  },
  badge: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  badgeCaps: { textTransform: 'uppercase', letterSpacing: 0.6, lineHeight: 12 },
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
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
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
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    boxShadow: '0 -14px 44px rgba(8,28,29,0.3)',
  },
  sheetWash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },
  sheetScroll: { flexShrink: 1 },
  sheetFade: { position: 'absolute', top: 0, right: 0, left: 0, height: 10 },
  // The white head of the sheet. It has no line under it: the body begins white too.
  sheetTop: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 8,
  },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#D9DFDD' },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  done: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.2)',
  },
  sheetBody: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, gap: 12 },
});
