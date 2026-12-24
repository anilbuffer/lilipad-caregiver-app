import { LinearGradient } from 'expo-linear-gradient';
import { Tabs } from 'expo-router';
import { Bell, CalendarClock, CircleUserRound, ClipboardList, Ellipsis, House, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useAlerts } from '@/alerts';
import { prefersReducedMotion, Text } from '@/components/ui';
import { useStore } from '@/store';
import { colors, fonts, headerGradient, noOutline } from '@/theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const icons: Record<string, LucideIcon> = {
  today: House,
  schedule: CalendarClock,
  alerts: Bell,
  'care-plan': ClipboardList,
  profile: CircleUserRound,
};

export default function TabLayout() {
  const { timesToFix } = useStore();
  // Late clock times and unread office messages, as the number on the Alerts tab.
  const { badge } = useAlerts();

  return (
    <Tabs
      tabBar={(props) => <NavBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.header },
        // The next screen melts in over the last one, in place. The top bar is the same on every
        // tab so it holds still; only the content below changes, and its cards settle upward.
        transitionSpec: { animation: 'timing', config: { duration: 420, easing: Easing.bezier(0.4, 0, 0.2, 1) } },
        sceneStyleInterpolator: ({ current }) => ({
          sceneStyle: {
            opacity: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
          },
        }),
      }}>
      <Tabs.Screen name="today" options={{ title: 'Today' }} />
      <Tabs.Screen name="schedule" options={{ title: 'Schedule' }} />
      <Tabs.Screen name="alerts" options={{ title: 'Alerts', tabBarBadge: badge || undefined }} />
      <Tabs.Screen name="care-plan" options={{ title: 'Care Plan' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarBadge: timesToFix.length || undefined }} />
    </Tabs>
  );
}

/** How much wider the chosen tab is than the others. */
const GROW = 2.1;
const GAP = 2;

/**
 * A dark teal bar that floats above the bottom edge, clear of the phone's home bar. The page
 * scrolls behind it. One mint pill sits under the chosen tab. When another tab is picked the pill
 * flows across like a drop of liquid: its front edge runs ahead, its back edge catches up, and it
 * settles with a small bounce.
 */
function NavBar({ state, descriptors, navigateToTab, insets }: TabBarProps) {
  const count = state.routes.length;
  const [rowWidth, setRowWidth] = useState(0);
  const [left] = useState(() => new Animated.Value(0));
  const [right] = useState(() => new Animated.Value(0));
  const [squash] = useState(() => new Animated.Value(1));
  const placed = useRef<{ index: number; width: number } | null>(null);

  // Where the pill rests for each tab, worked out from the width of the bar.
  const unit = (rowWidth - GAP * (count - 1)) / (count - 1 + GROW);
  const target = state.index * (unit + GAP);

  useEffect(() => {
    if (rowWidth <= 0) return;
    const from = placed.current;
    const end = target + unit * GROW;
    // First showing, a new bar width, or reduced motion: put the pill straight in place.
    if (!from || from.width !== rowWidth || prefersReducedMotion()) {
      left.setValue(target);
      right.setValue(end);
    } else if (from.index !== state.index) {
      const forward = state.index > from.index;
      const lead = { friction: 11, tension: 88, useNativeDriver: false };
      // The back edge is slow to let go, so the pill stretches like a drop before it settles.
      const trail = { friction: 9, tension: 30, useNativeDriver: false };
      Animated.parallel([
        Animated.spring(left, { toValue: target, ...(forward ? trail : lead) }),
        Animated.spring(right, { toValue: end, ...(forward ? lead : trail) }),
        Animated.sequence([
          Animated.timing(squash, {
            toValue: 0.8,
            duration: 200,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.spring(squash, { toValue: 1, friction: 5, tension: 60, useNativeDriver: false }),
        ]),
      ]).start();
    }
    placed.current = { index: state.index, width: rowWidth };
  }, [rowWidth, state.index, target, unit, left, right, squash]);

  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 8) + 4 }]} pointerEvents="box-none">
      <LinearGradient {...headerGradient} style={styles.bar}>
        <View
          style={styles.row}
          accessibilityRole="tablist"
          onLayout={(e) => setRowWidth(Math.round(e.nativeEvent.layout.width))}>
          {rowWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.pill, { left, width: Animated.subtract(right, left), transform: [{ scaleY: squash }] }]}
            />
          ) : null}
          {state.routes.map((route, i) => {
            const { options } = descriptors[route.key];
            return (
              <NavItem
                key={route.key}
                icon={icons[route.name] ?? Ellipsis}
                label={options.title ?? route.name}
                badge={options.tabBarBadge}
                focused={state.index === i}
                onPress={() => navigateToTab(route.key)}
              />
            );
          })}
        </View>
      </LinearGradient>
    </View>
  );
}

function NavItem({
  icon: Icon,
  label,
  badge,
  focused,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  badge?: number | string;
  focused: boolean;
  onPress: () => void;
}) {
  // 0 when resting, 1 when chosen. It drives the width, the icon and the name together.
  const [on] = useState(() => new Animated.Value(focused ? 1 : 0));
  const [press] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (prefersReducedMotion()) {
      on.setValue(focused ? 1 : 0);
      return;
    }
    Animated.spring(on, { toValue: focused ? 1 : 0, friction: 10, tension: 46, useNativeDriver: false }).start();
  }, [on, focused]);

  const pressTo = (toValue: number) =>
    Animated.spring(press, { toValue, friction: 6, tension: 220, useNativeDriver: false }).start();

  return (
    <Animated.View style={{ flex: on.interpolate({ inputRange: [0, 1], outputRange: [1, GROW] }) }}>
      <Pressable
        onPress={onPress}
        onPressIn={() => pressTo(0.9)}
        onPressOut={() => pressTo(1)}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={badge ? `${label}, ${badge} to do` : label}
        style={styles.item}>
        <Animated.View
          style={{
            transform: [
              { scale: press },
              // The icon dips and pops as the pill arrives under it.
              { scale: on.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.86, 1] }) },
            ],
          }}>
          <Icon size={20} color={focused ? colors.header : 'rgba(255,255,255,0.78)'} strokeWidth={focused ? 2.4 : 2} />
          {badge ? (
            <View style={[styles.badge, { borderColor: focused ? colors.mint : colors.header }]}>
              <Text weight="bold" size={10} color={colors.white}>
                {badge}
              </Text>
            </View>
          ) : null}
        </Animated.View>
        {focused ? (
          <Animated.Text
            numberOfLines={1}
            style={[
              styles.label,
              {
                opacity: on.interpolate({ inputRange: [0.35, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
                transform: [
                  { translateX: on.interpolate({ inputRange: [0, 1], outputRange: [-10, 0], extrapolate: 'clamp' }) },
                ],
              },
            ]}>
            {label}
          </Animated.Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  bar: {
    width: '100%',
    maxWidth: 460,
    padding: 6,
    borderRadius: 29,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    boxShadow: '0 16px 36px rgba(4,27,28,0.42), 0 2px 6px rgba(4,27,28,0.2)',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: GAP },
  item: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 23,
    // No browser focus ring; the mint pill shows which tab is chosen.
    ...noOutline,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as const } : null),
  },
  pill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: 23,
    backgroundColor: colors.mint,
    boxShadow: '0 6px 16px rgba(94,234,212,0.32), inset 0 1px 0 rgba(255,255,255,0.45)',
  },
  label: { fontFamily: fonts.bold, fontSize: 13, color: colors.header, letterSpacing: -0.2, includeFontPadding: false },
  badge: {
    position: 'absolute',
    top: -7,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.coral,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
