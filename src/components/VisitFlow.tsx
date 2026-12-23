import { Check, MapPin, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { Card, prefersReducedMotion, Text } from '@/components/ui';
import { Avatar } from '@/components/visit';
import { colors, space, type } from '@/theme';

// The parts the visit's own screens share: starting a visit, and clocking out of it.

const native = Platform.OS !== 'web';

/** The client on a card: initials, name, and one line underneath. `right` is for a button such as Call. */
export function ClientCard({ name, line, right }: { name: string; line: string; right?: ReactNode }) {
  return (
    <Card style={styles.client}>
      <Avatar name={name} size={48} />
      <View style={{ flex: 1 }}>
        <Text weight="bold" size={type.cardTitle} color={colors.text} numberOfLines={1}>
          {name}
        </Text>
        <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
          {line}
        </Text>
      </View>
      {right}
    </Card>
  );
}

/** A white card holding rows, with a hairline between them. */
export function Rows({ children }: { children: ReactNode }) {
  return <Card style={styles.rows}>{children}</Card>;
}

export function RowRule() {
  return <View style={styles.rule} />;
}

/** One fact on a line: an icon, what it is, and its value. `stacked` puts the value under the label. */
export function Row({
  icon: Icon,
  label,
  value,
  stacked,
  done,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  stacked?: boolean;
  /** Shows a small green tick at the end of the line. */
  done?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Icon size={16} color={colors.tealDark} />
      </View>
      {stacked ? (
        <View style={{ flex: 1 }}>
          <Text size={type.label} color={colors.secondary}>
            {label}
          </Text>
          <Text weight="semibold" size={type.body} color={colors.text}>
            {value}
          </Text>
        </View>
      ) : (
        <>
          <Text size={type.body} color={colors.secondary} style={{ flex: 1 }}>
            {label}
          </Text>
          <Text weight="semibold" size={type.body} color={colors.text}>
            {value}
          </Text>
        </>
      )}
      {done ? (
        <View style={styles.rowDone}>
          <Check size={11} color={colors.white} strokeWidth={4} />
        </View>
      ) : null}
    </View>
  );
}

/** A soft panel with a round mark: a tick when all is well, a pin when something is needed. */
export function Status({ ok, wait, title, line }: { ok: boolean; wait?: boolean; title: string; line: string }) {
  const good = ok || wait;
  return (
    <View style={[styles.status, !good && styles.statusOff]}>
      <Bounce on={ok} style={[styles.statusMark, { backgroundColor: good ? colors.teal : colors.coral }]}>
        {ok ? <Check size={18} color={colors.white} strokeWidth={3} /> : <MapPin size={17} color={colors.white} />}
      </Bounce>
      <View style={{ flex: 1 }}>
        <Text weight="bold" size={type.cardTitle} color={colors.text}>
          {title}
        </Text>
        <Text size={type.helper} color={colors.body}>
          {line}
        </Text>
      </View>
    </View>
  );
}

/** Bounces what is inside it once, each time `on` changes. */
function Bounce({ on, style, children }: { on: unknown; style?: object; children: ReactNode }) {
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (prefersReducedMotion()) return;
    scale.setValue(0.6);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 180, useNativeDriver: native }).start();
  }, [on, scale]);
  return <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>;
}

/**
 * A drawn picture of streets with the client's home in the middle. It is not a live map: it only
 * shows where the visit is, with a ring that pulses while the phone's location is on.
 */
export function MapArt({ address, on }: { address: string; on: boolean }) {
  const [ring] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!on || prefersReducedMotion()) return;
    const pulse = Animated.loop(
      Animated.timing(ring, { toValue: 1, duration: 2000, easing: Easing.out(Easing.quad), useNativeDriver: native }),
    );
    pulse.start();
    return () => {
      pulse.stop();
      ring.setValue(0);
    };
  }, [on, ring]);

  return (
    <View style={styles.map} accessibilityLabel={`Picture of the area around ${address}`}>
      <Svg width="100%" height="100%" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">
        <Rect width="320" height="180" fill="#E8F1ED" />
        {/* Streets */}
        <Path d="M-10 52 L330 20" stroke="#FFFFFF" strokeWidth="14" />
        <Path d="M-10 140 L330 112" stroke="#FFFFFF" strokeWidth="18" />
        <Path d="M70 -10 L104 190" stroke="#FFFFFF" strokeWidth="14" />
        <Path d="M214 -10 L250 190" stroke="#FFFFFF" strokeWidth="12" />
        <Path d="M150 -10 L40 190" stroke="#FFFFFF" strokeWidth="8" />
        {/* Blocks */}
        <Rect x="118" y="52" width="74" height="40" rx="8" fill="#DCE9E3" />
        <Rect x="262" y="44" width="50" height="46" rx="8" fill="#DCE9E3" />
        <Rect x="6" y="70" width="52" height="44" rx="8" fill="#DCE9E3" />
        <Rect x="128" y="142" width="80" height="30" rx="8" fill="#DCE9E3" />
      </Svg>
      <View pointerEvents="none" style={styles.mapCentre}>
        <View style={styles.mapZone} />
        {on ? (
          <Animated.View
            style={[
              styles.mapZone,
              styles.mapPulse,
              {
                opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
                transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.5] }) }],
              },
            ]}
          />
        ) : null}
        <View style={styles.mapPin}>
          <MapPin size={18} color={colors.white} />
        </View>
      </View>
      <View pointerEvents="none" style={styles.mapLabel}>
        <Text weight="semibold" size={type.label} color={colors.text} numberOfLines={2}>
          {address}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  client: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  rows: { paddingHorizontal: space.card, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 8 },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  rowDone: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.teal,
  },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
  statusOff: { backgroundColor: '#FDF1EC', borderColor: 'rgba(242,140,111,0.4)' },
  statusMark: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  map: {
    height: 180,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#E8F1ED',
    borderWidth: 1,
    borderColor: colors.border,
  },
  mapCentre: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapZone: {
    position: 'absolute',
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: 'rgba(14,163,131,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.4)',
  },
  mapPulse: { backgroundColor: 'rgba(14,163,131,0.2)', borderWidth: 0 },
  mapPin: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.teal,
    borderWidth: 3,
    borderColor: colors.white,
    boxShadow: '0 6px 14px rgba(11,59,60,0.3)',
  },
  mapLabel: {
    position: 'absolute',
    top: 12,
    right: 12,
    maxWidth: 170,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: colors.white,
    boxShadow: '0 4px 12px rgba(11,59,60,0.14)',
  },
});
