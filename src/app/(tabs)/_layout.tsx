import { Tabs } from 'expo-router';
import { CalendarClock, Ellipsis, House, Sparkles } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/store';
import { colors, fonts } from '@/theme';

export default function TabLayout() {
  const { notesToWrite, timesToFix } = useStore();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tealDark,
        tabBarInactiveTintColor: colors.secondary,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12 },
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          height: 72 + insets.bottom,
          paddingTop: 6,
          paddingBottom: 6 + insets.bottom,
        },
        tabBarBadgeStyle: { backgroundColor: colors.coral, color: colors.white, fontFamily: fonts.bold, fontSize: 11 },
        sceneStyle: { backgroundColor: colors.header },
      }}>
      <Tabs.Screen
        name="today"
        options={{ title: 'Today', tabBarIcon: ({ color }) => <House size={22} color={color} /> }}
      />
      <Tabs.Screen
        name="schedule"
        options={{ title: 'Schedule', tabBarIcon: ({ color }) => <CalendarClock size={22} color={color} /> }}
      />
      <Tabs.Screen
        name="notes"
        options={{
          title: 'Notes',
          tabBarIcon: ({ color }) => <Sparkles size={22} color={color} />,
          tabBarBadge: notesToWrite.length || undefined,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'More',
          tabBarIcon: ({ color }) => <Ellipsis size={22} color={color} />,
          tabBarBadge: timesToFix.length || undefined,
        }}
      />
    </Tabs>
  );
}
