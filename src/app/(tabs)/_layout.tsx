import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import {
  CalendarClock,
  CircleUserRound,
  ClipboardList,
  Ellipsis,
  House,
  UsersRound,
  type LucideIcon,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';

import { prefersReducedMotion, Text } from '@/components/ui';
import { useStore } from '@/store';
import { colors, noOutline } from '@/theme';
import { docsMissing } from '@/visitRules';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const icons: Record<string, LucideIcon> = {
  today: House,
  schedule: CalendarClock,
  'care-plan': UsersRound,
  visits: ClipboardList,
  profile: CircleUserRound,
};

export default function TabLayout() {
  const { timesToFix, visits } = useStore();
  // Visits whose records are not finished, as the number on the Visits tab.
  const toFinish = visits.filter((v) => docsMissing(v).length).length;

  return (
    <Tabs
      tabBar={(props) => <NavBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.header },
        // Changing tab shifts the new screen in sideways a little while it fades, on a spring.
        animation: 'shift',
        transitionSpec: { animation: 'spring', config: { stiffness: 320, damping: 32, mass: 0.9 } },
      }}>
      <Tabs.Screen name="today" options={{ title: 'Home' }} />
      <Tabs.Screen name="schedule" options={{ title: 'Schedule' }} />
      <Tabs.Screen name="care-plan" options={{ title: 'Clients' }} />
      <Tabs.Screen name="visits" options={{ title: 'Visits', tabBarBadge: toFinish || undefined }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarBadge: timesToFix.length || undefined }} />
    </Tabs>
  );
}

/**
 * The phone's usual tab bar: it sits on the bottom edge and every tab shows its icon with its name
 * under it. The chosen tab's icon turns white on a dark teal pill, the same pill and light as the
 * app's main buttons. It keeps clear of the phone's home bar.
 */
function NavBar({ state, descriptors, navigateToTab, insets }: TabBarProps) {
  const [width, setWidth] = useState(0);
  const each = width / state.routes.length;
  // The soft pill behind the chosen icon. Its two edges move on their own springs, the leading
  // one faster, so it stretches toward the new tab like a drop of liquid and then settles.
  const [left] = useState(() => new Animated.Value(0));
  const [right] = useState(() => new Animated.Value(0));
  const [sheen] = useState(() => new Animated.Value(1));
  const placed = useRef(false);
  const index = state.index;

  useEffect(() => {
    if (!each) return;
    const from = index * each + (each - PILL) / 2;
    if (!placed.current || prefersReducedMotion()) {
      placed.current = true;
      left.setValue(from);
      right.setValue(from + PILL);
      return;
    }
    left.stopAnimation((now) => {
      const forward = from >= now;
      const quick = { stiffness: 380, damping: 28, mass: 0.8, useNativeDriver: false };
      const soft = { stiffness: 170, damping: 21, mass: 0.9, useNativeDriver: false };
      Animated.parallel([
        Animated.spring(left, { toValue: from, ...(forward ? soft : quick) }),
        Animated.spring(right, { toValue: from + PILL, ...(forward ? quick : soft) }),
      ]).start();
      sheen.setValue(0);
      Animated.timing(sheen, {
        toValue: 1,
        duration: 640,
        delay: 110,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    });
  }, [index, each, left, right, sheen]);

  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 6) }]}
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {each ? (
        <Animated.View pointerEvents="none" style={[styles.pill, { left, width: Animated.subtract(right, left) }]}>
          <LinearGradient
            colors={['#21665B', colors.header]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.gloss} />
          <Animated.View
            style={[
              styles.sheen,
              {
                opacity: sheen.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 1, 1, 0] }),
                transform: [{ translateX: sheen.interpolate({ inputRange: [0, 1], outputRange: [-40, 100] }) }],
              },
            ]}>
            <LinearGradient
              colors={['rgba(94,224,181,0)', 'rgba(94,224,181,0.5)', 'rgba(94,224,181,0)']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={{ flex: 1 }}
            />
          </Animated.View>
        </Animated.View>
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
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
              navigateToTab(route.key);
            }}
          />
        );
      })}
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
  // The icon gives a small bounce as its tab is chosen, and turns white as the pill arrives under it.
  const [lit] = useState(() => new Animated.Value(focused ? 1 : 0));
  const [pop] = useState(() => new Animated.Value(1));
  const was = useRef(focused);
  useEffect(() => {
    if (prefersReducedMotion()) lit.setValue(focused ? 1 : 0);
    else {
      Animated.timing(lit, {
        toValue: focused ? 1 : 0,
        duration: focused ? 200 : 120,
        delay: focused ? 60 : 0,
        useNativeDriver: native,
      }).start();
    }
    if (focused && !was.current && !prefersReducedMotion()) {
      pop.setValue(0.82);
      Animated.spring(pop, { toValue: 1, stiffness: 320, damping: 14, mass: 0.7, useNativeDriver: native }).start();
    }
    was.current = focused;
  }, [focused, pop, lit]);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={badge ? `${label}, ${badge} to do` : label}
      android_ripple={{ color: 'rgba(14,163,131,0.14)', borderless: true, radius: 36 }}
      style={({ pressed }) => [styles.item, pressed && Platform.OS === 'ios' && { opacity: 0.6 }]}>
      <Animated.View style={[styles.icon, { transform: [{ scale: pop }] }]}>
        <Icon size={ICON} color={colors.secondary} strokeWidth={1.75} />
        {/* The white icon lies exactly over the grey one and fades in. */}
        <Animated.View style={[styles.lit, { opacity: lit }]}>
          <Icon size={ICON} color={colors.white} strokeWidth={2} />
        </Animated.View>
        {badge ? (
          <View style={styles.badge}>
            <Text weight="bold" size={10} color={colors.white} style={{ lineHeight: 12 }}>
              {badge}
            </Text>
          </View>
        ) : null}
      </Animated.View>
      <Text
        weight={focused ? 'semibold' : 'medium'}
        size={11}
        color={focused ? colors.header : colors.secondary}
        numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const native = Platform.OS !== 'web';
/** How wide the pill behind the chosen icon is when it is at rest. */
const PILL = 46;
const PILL_HEIGHT = 27;
const ICON = 18;

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    top: 7,
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    backgroundColor: colors.header,
    overflow: 'hidden',
    boxShadow: '0 4px 10px -4px rgba(11,59,60,0.45)',
  },
  gloss: {
    position: 'absolute',
    top: 1,
    left: 12,
    right: 12,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  sheen: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 40 },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    paddingTop: 7,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: colors.white,
    boxShadow: '0 -1px 2px rgba(11,59,60,0.04), 0 -10px 28px rgba(11,59,60,0.1)',
  },
  item: {
    flex: 1,
    height: 46,
    alignItems: 'center',
    gap: 2,
    ...noOutline,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as const } : null),
  },
  // As tall as the pill, so the icon sits in the middle of it.
  icon: { height: PILL_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  lit: { position: 'absolute', top: (PILL_HEIGHT - ICON) / 2, left: 0 },
  badge: {
    position: 'absolute',
    top: -1,
    right: -11,
    minWidth: 15,
    height: 15,
    paddingHorizontal: 3,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.coral,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
});
