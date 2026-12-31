import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { prefersReducedMotion, Tap, Text } from '@/components/ui';
import { colors, type } from '@/theme';

/** The parts of a screen on its dark header: a glass track, and a white pill that glides to the chosen one. */
export function GlassTabs<K extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { key: K; label: string; count?: number }[];
  value: K;
  onChange: (key: K) => void;
}) {
  const index = Math.max(
    0,
    tabs.findIndex((t) => t.key === value),
  );
  const [slide] = useState(() => new Animated.Value(index));
  const [width, setWidth] = useState(0);
  // The track has 4 px of padding on each side; the rest is shared equally.
  const each = width ? (width - 10) / tabs.length : 0;

  useEffect(() => {
    if (prefersReducedMotion()) {
      slide.setValue(index);
      return;
    }
    Animated.spring(slide, {
      toValue: index,
      friction: 9,
      tension: 70,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [slide, index]);

  return (
    <View style={styles.glass} accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {each ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.glassPill, { width: each }, { transform: [{ translateX: Animated.multiply(slide, each) }] }]}
        />
      ) : null}
      {tabs.map((t) => {
        const on = t.key === value;
        return (
          <Tap
            key={t.key}
            onPress={() => onChange(t.key)}
            accessibilityRole="tab"
            accessibilityLabel={t.count == null ? t.label : `${t.label}, ${t.count}`}
            accessibilityState={{ selected: on }}
            style={styles.glassTab}>
            <Text weight="semibold" size={type.helper} color={on ? colors.header : colors.white} numberOfLines={1}>
              {t.label}
            </Text>
            {t.count ? (
              <View style={[styles.glassCount, on && { backgroundColor: colors.tealSoft }]}>
                <Text weight="bold" size={type.label} color={on ? colors.tealDark : colors.white}>
                  {t.count}
                </Text>
              </View>
            ) : null}
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  glass: {
    flexDirection: 'row',
    padding: 4,
    marginTop: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  glassPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 999,
    backgroundColor: colors.white,
    boxShadow: '0 6px 14px rgba(4,27,28,0.28)',
  },
  glassTab: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 999,
  },
  glassCount: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
});
