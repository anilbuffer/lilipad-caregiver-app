import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { prefersReducedMotion, Text } from '@/components/ui';
import { colors, type } from '@/theme';

// What moves on top of the language and sign-in pictures. Those are drawn 360 by 300, fitted whole
// and standing on the bottom edge, so a place on the drawing can be turned into a place on screen.

export type Spot = [number, number];
/** One curve of a drawn path: where it starts, its two handles and where it ends. */
export type Curve = [Spot, Spot, Spot, Spot];
export type SceneTag = {
  icon: LucideIcon;
  label: string;
  /** The middle of the tag, on the drawing. */
  at: Spot;
  /** Left out when the picture is small, where it would cover something. */
  roomy?: boolean;
};

const native = Platform.OS !== 'web';
const DOT = 16;

/** Even steps along the curves, as points on the drawing. */
function walk(curves: Curve[]): Spot[] {
  const list: Spot[] = [];
  for (const [a, b, c, d] of curves) {
    for (let i = list.length ? 1 : 0; i <= 10; i++) {
      const t = i / 10;
      const u = 1 - t;
      const on = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
      list.push([on(0), on(1)]);
    }
  }
  return list;
}

/** A dot that travels along `route` again and again, and glass tags that hover over the picture. */
export function SceneLayer({ route, tags = [], children }: { route: Curve[]; tags?: SceneTag[]; children: ReactNode }) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [go] = useState(() => new Animated.Value(prefersReducedMotion() ? 0.5 : 0));
  const [float] = useState(() => new Animated.Value(0));
  const path = useMemo(() => walk(route), [route]);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const trip = Animated.loop(
      Animated.sequence([
        Animated.timing(go, {
          toValue: 1,
          duration: 4200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: native,
        }),
        Animated.delay(700),
      ]),
    );
    const half = (toValue: number) =>
      Animated.timing(float, { toValue, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: native });
    const drift = Animated.loop(Animated.sequence([half(1), half(0)]));
    trip.start();
    drift.start();
    return () => {
      trip.stop();
      drift.stop();
    };
  }, [go, float]);

  const scale = Math.min(box.width / 360, box.height / 300);
  const x = (n: number) => (box.width - 360 * scale) / 2 + n * scale;
  const y = (n: number) => box.height - (300 - n) * scale;
  const steps = path.map((_, i) => i / (path.length - 1));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setBox(e.nativeEvent.layout)}>
      {children}
      {scale > 0 ? (
        <>
          <Animated.View
            style={[
              styles.dot,
              {
                opacity: go.interpolate({ inputRange: [0, 0.08, 0.92, 1], outputRange: [0, 1, 1, 0] }),
                transform: [
                  {
                    translateX: go.interpolate({ inputRange: steps, outputRange: path.map((p) => x(p[0]) - DOT / 2) }),
                  },
                  {
                    translateY: go.interpolate({ inputRange: steps, outputRange: path.map((p) => y(p[1]) - DOT / 2) }),
                  },
                ],
              },
            ]}>
            <View style={styles.core} />
          </Animated.View>
          {tags
            .filter((t) => !t.roomy || scale > 0.88)
            .map(({ icon: Icon, label, at }, i) => (
              // The outer box is wider than any tag and centered on the spot, so the tag is too.
              <View key={label} style={[styles.spot, { left: x(at[0]) - 80, top: y(at[1]) - 14 }]}>
                <Animated.View
                  style={[
                    styles.tag,
                    {
                      transform: [
                        {
                          translateY: float.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [3, -3] : [-3, 3] }),
                        },
                      ],
                    },
                  ]}>
                  <Icon size={12} color={colors.tealDark} strokeWidth={2.4} />
                  <Text weight="semibold" size={type.label} color={colors.header}>
                    {label}
                  </Text>
                </Animated.View>
              </View>
            ))}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    boxShadow: '0 0 0 4px rgba(14,163,131,0.18), 0 4px 10px rgba(11,59,60,0.28)',
  },
  core: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.teal },
  spot: { position: 'absolute', width: 160, alignItems: 'center' },
  // Frosted glass: see-through white with a bright rim.
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderWidth: 1,
    borderColor: colors.white,
    boxShadow: '0 10px 22px -8px rgba(11,59,60,0.32)',
  },
});
