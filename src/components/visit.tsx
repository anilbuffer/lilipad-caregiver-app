import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Easing, Linking, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { prefersReducedMotion, Tap, Text } from '@/components/ui';
import { formatTime, type Visit } from '@/data/mock';
import { colors, type } from '@/theme';

const native = Platform.OS !== 'web';

function minutesNow() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

/** Minutes since midnight, refreshed twice a minute. */
export function useNowMinutes() {
  const [now, setNow] = useState(minutesNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(minutesNow()), 30000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** The time in milliseconds, refreshed every second while `running` is true. */
export function useSeconds(running: boolean) {
  const [at, setAt] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setAt(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return at;
}

/** Time since `startedAt` as "04:09", or "1:04:09" after an hour. */
export function asTimer(startedAt: number, at: number) {
  const total = Math.max(0, Math.floor((at - startedAt) / 1000));
  const two = (n: number) => (n < 10 ? `0${n}` : String(n));
  const h = Math.floor(total / 3600);
  const rest = `${two(Math.floor((total % 3600) / 60))}:${two(total % 60)}`;
  return h ? `${h}:${rest}` : rest;
}

/** Whole minutes since `startedAt`, never less than one. */
export const minutesSince = (startedAt: number) => Math.max(1, Math.round((Date.now() - startedAt) / 60000));

export const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/** 135 becomes "2h 15m". */
export function asHours(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

/** Opens the phone's maps app (or Google Maps in a browser) at the address. */
export function openInMaps(address: string) {
  const q = encodeURIComponent(address);
  const url = Platform.select({ ios: `maps:0,0?q=${q}`, android: `geo:0,0?q=${q}` });
  const web = `https://www.google.com/maps/search/?api=1&query=${q}`;
  // If the phone has no maps app for the first link, fall back to the web one.
  Linking.openURL(url ?? web).catch(() => Linking.openURL(web).catch(() => {}));
}

export function callNumber(phone: string) {
  Linking.openURL(`tel:${phone.replace(/[^0-9+]/g, '')}`).catch(() => {});
}

/** The client's initials in a teal circle. */
export function Avatar({ name, size = 50 }: { name: string; size?: number }) {
  return (
    <LinearGradient
      colors={['#22CFA8', colors.teal]}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text weight="bold" size={size * 0.32} color={colors.white}>
        {initials(name)}
      </Text>
    </LinearGradient>
  );
}

/** A green dot with a slow ring going out from it: the visit is happening now. */
export function LiveDot({ color = colors.teal }: { color?: string }) {
  const [ring] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const pulse = Animated.loop(
      Animated.timing(ring, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: native }),
    );
    pulse.start();
    return () => pulse.stop();
  }, [ring]);

  return (
    <View style={[styles.liveDot, { backgroundColor: color }]}>
      <Animated.View
        style={[
          styles.liveRing,
          { backgroundColor: color },
          {
            opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }),
            transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] }) }],
          },
        ]}
      />
    </View>
  );
}

/** The "Live" badge shown on a visit that is in progress. */
export function LiveBadge() {
  return (
    <View style={styles.live}>
      <LiveDot />
      <Text weight="bold" size={type.label} color={colors.tealDark}>
        Live
      </Text>
    </View>
  );
}

/**
 * How far through the planned visit the day is: a bar from the start time to the end time. It goes
 * by the planned hours, not by the clock-in.
 */
export function ShiftProgress({ visit, now }: { visit: Visit; now: number }) {
  const length = Math.max(1, visit.end - visit.start);
  const done = visit.status !== 'in_progress' && visit.status !== 'scheduled';
  const share = done ? 1 : Math.min(1, Math.max(0, (now - visit.start) / length));
  const [fill] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      fill.setValue(share);
      return;
    }
    Animated.spring(fill, { toValue: share, friction: 9, tension: 40, useNativeDriver: false }).start();
  }, [fill, share]);

  const line = done
    ? 'Visit finished'
    : now < visit.start
      ? `Starts at ${formatTime(visit.start)}`
      : now >= visit.end
        ? 'Planned end time has passed'
        : `${asHours(now - visit.start)} in · ${asHours(visit.end - now)} left`;
  const width = fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' });

  return (
    <View style={styles.shift}>
      <View style={styles.shiftTop}>
        <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
          Planned visit
        </Text>
        <Text weight="semibold" size={type.helper} color={colors.text}>
          {line}
        </Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.trackFill, { width }]}>
          <LinearGradient
            colors={['#22CFA8', colors.teal]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        {share > 0 && share < 1 ? <Animated.View style={[styles.knob, { left: width }]} /> : null}
      </View>
      <View style={styles.shiftTop}>
        <Text size={type.helper} color={colors.secondary}>
          {formatTime(visit.start)}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {formatTime(visit.end)}
        </Text>
      </View>
    </View>
  );
}

/** A small rounded button with an icon, for "Open in Maps", "Call" and the like. */
export function PillAction({
  icon: Icon,
  label,
  onPress,
  kind = 'soft',
  style,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  kind?: 'soft' | 'solid' | 'glass';
  style?: StyleProp<ViewStyle>;
}) {
  const fg = kind === 'soft' ? colors.tealDark : colors.white;
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      style={[
        styles.action,
        kind === 'solid' ? styles.actionSolid : kind === 'glass' ? styles.actionGlass : null,
        style,
      ]}>
      <Icon size={16} color={kind === 'glass' ? colors.mint : fg} />
      <Text weight="semibold" size={type.helper} color={fg} numberOfLines={1}>
        {label}
      </Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase', letterSpacing: 1.4 },
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingLeft: 10,
    paddingRight: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveRing: { position: 'absolute', width: 8, height: 8, borderRadius: 4 },
  shift: {
    gap: 8,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shiftTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.border, justifyContent: 'center' },
  trackFill: { height: 10, borderRadius: 5, overflow: 'hidden' },
  knob: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -9,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.teal,
    boxShadow: '0 2px 6px rgba(11,59,60,0.25)',
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },
  actionSolid: { backgroundColor: colors.teal, borderColor: colors.teal },
  actionGlass: { backgroundColor: 'rgba(255,255,255,0.14)', borderColor: 'rgba(255,255,255,0.24)' },
});
