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
import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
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
 * The phone's usual tab bar: it sits on the bottom edge, every tab shows its icon with its name
 * under it, and the chosen tab is teal. It keeps clear of the phone's home bar.
 */
function NavBar({ state, descriptors, navigateToTab, insets }: TabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 6) }]} accessibilityRole="tablist">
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
  const tint = focused ? colors.tealDark : colors.secondary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={badge ? `${label}, ${badge} to do` : label}
      android_ripple={{ color: 'rgba(14,163,131,0.14)', borderless: true, radius: 36 }}
      style={({ pressed }) => [styles.item, pressed && Platform.OS === 'ios' && { opacity: 0.6 }]}>
      <View>
        <Icon size={23} color={tint} strokeWidth={focused ? 2.3 : 1.9} />
        {badge ? (
          <View style={styles.badge}>
            <Text weight="bold" size={10} color={colors.white}>
              {badge}
            </Text>
          </View>
        ) : null}
      </View>
      <Text weight={focused ? 'semibold' : 'medium'} size={11} color={tint} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    paddingTop: 6,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(11,59,60,0.14)',
    boxShadow: '0 -4px 16px rgba(11,59,60,0.06)',
  },
  item: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    ...noOutline,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as const } : null),
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -11,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.coral,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
});
