import { useRouter, type Href } from 'expo-router';
import { BookOpen, ChevronRight, Clock, GraduationCap, LogOut, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Card, Divider, IconSquare, PageTitle, Screen, Text } from '@/components/ui';
import { caregiver } from '@/data/mock';
import { useStore } from '@/store';
import { colors, space, type } from '@/theme';

export default function More() {
  const router = useRouter();
  const { timesToFix } = useStore();

  const links: { icon: LucideIcon; title: string; line: string; href: Href; count?: number }[] = [
    {
      icon: Clock,
      title: 'Fix my clock times',
      line: 'Forgot to clock out? Send a correction',
      href: '/time-corrections',
      count: timesToFix.length,
    },
    {
      icon: GraduationCap,
      title: 'Training & credentials',
      line: 'CPR, First Aid, in-service hours',
      href: '/training',
    },
    {
      icon: BookOpen,
      title: 'Welcome slides',
      line: 'See the three welcome slides again',
      href: '/onboarding',
    },
  ];

  return (
    <Screen>
      <PageTitle title="More" />

      <Card style={styles.profile}>
        <View style={styles.avatar}>
          <Text weight="bold" size={18} color={colors.tealDark}>
            {caregiver.initials}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text weight="bold" size={type.cardTitle} color={colors.text}>
            {caregiver.name}
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            {caregiver.role}
          </Text>
        </View>
      </Card>

      <Card>
        {links.map((l, i) => (
          <View key={l.title}>
            {i > 0 ? <Divider /> : null}
            <Pressable
              onPress={() => router.navigate(l.href)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.tealRow }]}>
              <IconSquare icon={l.icon} />
              <View style={{ flex: 1 }}>
                <Text weight="semibold" size={type.body} color={colors.text}>
                  {l.title}
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {l.line}
                </Text>
              </View>
              {l.count ? (
                <View style={styles.count}>
                  <Text weight="bold" size={type.label} color={colors.white}>
                    {l.count}
                  </Text>
                </View>
              ) : null}
              <ChevronRight size={18} color={colors.empty} />
            </Pressable>
          </View>
        ))}
      </Card>

      <Button label="Sign out" kind="soft" icon={LogOut} onPress={() => router.replace('/login')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: space.card },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.card, minHeight: 68 },
  count: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
