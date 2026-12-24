import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Tap, Text } from '@/components/ui';
import { colors, noOutline, radius, type } from '@/theme';

// The plain building blocks the phone's own apps use: a quiet label, a white group of rows with
// hairlines between them, and a sheet that slides up from the bottom for anything you fill in.

/** A small grey label above a group. */
export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={styles.label}>
      <Text weight="semibold" size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
        {children}
      </Text>
      {right}
    </View>
  );
}

/** A white block that holds rows. A hairline is drawn between each pair of rows. */
export function Group({ children }: { children: ReactNode }) {
  const rows = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean);
  return (
    <View style={styles.group}>
      {rows.map((row, i) => (
        <View key={i}>
          {i > 0 ? <View style={styles.hairline} /> : null}
          {row}
        </View>
      ))}
    </View>
  );
}

/** One row of a group: something on the left, a title with an optional line, and something on the right. */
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
  /** With this the row can be tapped and shows a small arrow. */
  onPress?: () => void;
  /** What a screen reader says for the row, when the title alone is not enough. */
  label?: string;
}) {
  const body = (
    <>
      {left}
      <View style={{ flex: 1, gap: 1 }}>
        <Text weight="semibold" size={15} color={colors.text} numberOfLines={1}>
          {title}
        </Text>
        {line ? (
          <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
            {line}
          </Text>
        ) : null}
      </View>
      {right}
      {onPress ? <ChevronRight size={18} color={colors.empty} /> : null}
    </>
  );
  return onPress ? (
    <Tap
      onPress={onPress}
      accessibilityLabel={label ?? title}
      style={styles.row}
      pressedStyle={{ backgroundColor: colors.fill }}>
      {body}
    </Tap>
  ) : (
    <View style={styles.row}>{body}</View>
  );
}

/**
 * A sheet that slides up from the bottom of the screen, for filling something in without leaving
 * the page. Tapping outside it, or "Done", closes it.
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
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheetRoot}>
        <Pressable onPress={onClose} accessibilityLabel="Close" style={styles.backdrop} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.grabber} />
          <View style={styles.sheetHead}>
            <Text weight="bold" size={18} color={colors.text} style={{ flex: 1 }} accessibilityRole="header">
              {title}
            </Text>
            <Tap onPress={onClose} accessibilityLabel={`Done with ${title}`} style={styles.done}>
              <Text weight="semibold" size={15} color={colors.tealDark}>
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
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  label: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, marginTop: 6, marginBottom: -4 },
  group: { backgroundColor: colors.white, borderRadius: radius.card, overflow: 'hidden' },
  hairline: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },

  sheetRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    ...noOutline,
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(8,28,29,0.45)',
  },
  sheet: {
    maxHeight: '88%',
    backgroundColor: colors.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 8,
  },
  grabber: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3, backgroundColor: colors.border },
  sheetHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 },
  done: { minHeight: 40, paddingHorizontal: 8, justifyContent: 'center' },
  sheetBody: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8, gap: 14 },
});
