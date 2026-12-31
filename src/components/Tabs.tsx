import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, View } from 'react-native';

import { prefersReducedMotion, Tap, Text } from '@/components/ui';
import { colors, type } from '@/theme';

type Box = { x: number; w: number };

/**
 * The parts of a screen as one white track with a dark pill on the chosen part. The pill moves
 * like a drop of liquid: its leading edge reaches the new part first and the trailing edge follows,
 * so it stretches and then settles, and a streak of light runs across it as it lands. The track
 * scrolls sideways when the names do not fit, so nothing is ever squeezed or cut.
 */
export function Tabs<K extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { key: K; label: string; icon?: LucideIcon; count?: number }[];
  value: K;
  onChange: (key: K) => void;
}) {
  const [boxes, setBoxes] = useState<Record<string, Box>>({});
  const [left] = useState(() => new Animated.Value(0));
  const [right] = useState(() => new Animated.Value(0));
  const [sheen] = useState(() => new Animated.Value(1));
  const placed = useRef(false);
  const target = boxes[value];
  const x = target?.x;
  const w = target?.w;

  useEffect(() => {
    if (x == null || w == null) return;
    // The first time, and for people who asked for less motion, the pill is simply there.
    if (!placed.current || prefersReducedMotion()) {
      placed.current = true;
      left.setValue(x);
      right.setValue(x + w);
      return;
    }
    left.stopAnimation((from) => {
      const forward = x >= from;
      // Leading edge quick, trailing edge soft: the pill stretches toward where it is going.
      const quick = { stiffness: 420, damping: 30, mass: 0.8, useNativeDriver: false };
      const soft = { stiffness: 190, damping: 22, mass: 0.9, useNativeDriver: false };
      Animated.parallel([
        Animated.spring(left, { toValue: x, ...(forward ? soft : quick) }),
        Animated.spring(right, { toValue: x + w, ...(forward ? quick : soft) }),
      ]).start();
      sheen.setValue(0);
      Animated.timing(sheen, {
        toValue: 1,
        duration: 620,
        delay: 90,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    });
  }, [x, w, left, right, sheen]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.bleed}>
      <View style={styles.track} accessibilityRole="tablist">
        {tabs.map((t) => {
          const on = t.key === value;
          return (
            <Tap
              key={t.key}
              onPress={() => onChange(t.key)}
              onLayout={(e) => {
                const { x: bx, width: bw } = e.nativeEvent.layout;
                setBoxes((all) =>
                  all[t.key]?.x === bx && all[t.key]?.w === bw ? all : { ...all, [t.key]: { x: bx, w: bw } },
                );
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t.count ? `${t.label}, ${t.count}` : t.label}
              style={styles.tab}>
              <Face tab={t} />
            </Tap>
          );
        })}
        {/* Drawn over the names, so the pill covers the dark ones and shows its own white ones. */}
        {target ? (
          <Animated.View pointerEvents="none" style={[styles.pill, { left, width: Animated.subtract(right, left) }]}>
            {/* The same names in white, held still while the pill slides over them: whatever part
                of a name is under the pill reads white, the rest stays dark. Nothing flips colour
                before the pill gets there. */}
            <Animated.View style={[styles.under, { transform: [{ translateX: Animated.multiply(left, -1) }] }]}>
              {tabs.map((t) => (
                <View key={t.key} style={styles.tab}>
                  <Face tab={t} on />
                </View>
              ))}
            </Animated.View>
            {/* The light along the top edge, as on a drop of liquid. */}
            <View style={styles.gloss} />
            <Animated.View
              style={[
                styles.sheen,
                {
                  opacity: sheen.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 1, 1, 0] }),
                  transform: [{ translateX: sheen.interpolate({ inputRange: [0, 1], outputRange: [-60, 220] }) }],
                },
              ]}>
              <LinearGradient
                colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{ flex: 1 }}
              />
            </Animated.View>
          </Animated.View>
        ) : null}
      </View>
    </ScrollView>
  );
}

/** What a tab shows: its icon, name and count. `on` is the white version drawn inside the pill. */
function Face({ tab: t, on }: { tab: { label: string; icon?: LucideIcon; count?: number }; on?: boolean }) {
  return (
    <>
      {t.icon ? <t.icon size={15} color={on ? colors.white : colors.tealDark} strokeWidth={2.2} /> : null}
      <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.body}>
        {t.label}
      </Text>
      {t.count ? (
        <View style={[styles.count, on && { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
          <Text weight="bold" size={type.label} color={on ? colors.white : colors.tealDark}>
            {t.count}
          </Text>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  under: { position: 'absolute', top: 0, left: 0, flexDirection: 'row', gap: 2, paddingLeft: 3 },
  // The row runs to the edges of the screen, so a tab that does not fit slides out of sight
  // instead of stopping short of the edge.
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  row: { paddingHorizontal: 16, paddingVertical: 2 },
  track: {
    flexDirection: 'row',
    gap: 2,
    padding: 3,
    borderRadius: 22,
    backgroundColor: colors.white,
    // No border: the pill and its white names are placed from the same edge as the tabs.
    boxShadow: '0 0 0 1px rgba(11,59,60,0.06), 0 1px 2px rgba(11,59,60,0.05)',
  },
  pill: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    borderRadius: 19,
    backgroundColor: colors.header,
    overflow: 'hidden',
    boxShadow: '0 4px 10px -3px rgba(11,59,60,0.45)',
  },
  gloss: {
    position: 'absolute',
    top: 1,
    left: 10,
    right: 10,
    height: 1,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  sheen: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 60 },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 19,
  },
  count: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
});
