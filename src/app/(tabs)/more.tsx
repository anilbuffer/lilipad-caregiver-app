import { useRouter, type Href } from 'expo-router';
import {
  BookOpen,
  ChevronRight,
  Clock,
  GraduationCap,
  LogOut,
  Mail,
  UserCog,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card, GlassTile, Screen, softWhite, Tap, Text } from '@/components/ui';
import { buildCredentials, inService } from '@/data/mock';
import { services } from '@/data/services';
import { useStore } from '@/store';
import { colors, radius, tones, touch, type, type Tone } from '@/theme';

const gold = '#FFD9A0';

type LinkRow = { icon: LucideIcon; tone: Tone; title: string; line: string; href: Href; count?: number };

export default function More() {
  const router = useRouter();
  const { today, timesToFix, me, role } = useStore();
  const credentials = useMemo(() => buildCredentials(today), [today]);
  const toRenew = credentials.filter((c) => c.tone !== 'green').length;

  const links: LinkRow[] = [
    {
      icon: Clock,
      tone: 'amber',
      title: 'Fix my clock times',
      line: 'Forgot to clock out? Send a correction',
      href: '/time-corrections',
      count: timesToFix.length,
    },
    {
      icon: GraduationCap,
      tone: 'teal',
      title: 'Training & credentials',
      line: 'CPR, First Aid, in-service hours',
      href: '/training',
    },
    {
      icon: UserCog,
      tone: 'blue',
      title: 'My role and access',
      line: `${services[role].short} · ${me.title}. Demo: try another role`,
      href: '/role',
    },
    {
      icon: BookOpen,
      tone: 'purple',
      title: 'Welcome slides',
      line: 'See the three welcome slides again',
      href: '/onboarding',
    },
  ];

  // Who is signed in, and their record at a glance, on the dark teal picture.
  const hero = (
    <>
      <View style={styles.profile}>
        <View style={styles.avatarRing}>
          <View style={styles.avatar}>
            <Text weight="bold" size={23} color={colors.header}>
              {me.initials}
            </Text>
          </View>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text
            weight="bold"
            size={23}
            color={colors.white}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}>
            {me.name}
          </Text>
          <View style={styles.role}>
            <Text weight="bold" size={11} color={colors.header} style={styles.caps}>
              {me.title}
            </Text>
          </View>
          <View style={styles.email}>
            <Mail size={13} color={softWhite} />
            <Text size={type.helper} color={softWhite} numberOfLines={1} style={{ flex: 1 }}>
              {me.email}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.tiles}>
        <GlassTile
          label="In-service"
          value={`${inService.done}/${inService.required}h`}
          line="This year"
          onPress={() => router.navigate('/training')}
        />
        <GlassTile
          label="Credentials"
          value={String(credentials.length)}
          line={toRenew ? `${toRenew} to renew` : 'All valid'}
          color={toRenew ? gold : colors.mint}
          onPress={() => router.navigate('/training')}
        />
        <GlassTile
          label="Times to fix"
          value={String(timesToFix.length)}
          line={timesToFix.length ? 'Missing' : 'All good'}
          color={timesToFix.length ? '#FFB199' : colors.mint}
          onPress={() => router.navigate('/time-corrections')}
        />
      </View>
    </>
  );

  return (
    <Screen hero={hero}>
      <Text weight="bold" size={type.label} color={colors.secondary} style={[styles.caps, styles.section]}>
        My tools
      </Text>

      {/* One card per place to go, each with its own color. */}
      {links.map((l) => (
        <Tap key={l.title} onPress={() => router.navigate(l.href)}>
          <Card style={styles.row}>
            <View style={[styles.icon, { backgroundColor: tones[l.tone].bg }]}>
              <l.icon size={22} color={tones[l.tone].fg} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text weight="bold" size={type.cardTitle} color={colors.text}>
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
            <View style={styles.chevron}>
              <ChevronRight size={18} color={colors.tealDark} />
            </View>
          </Card>
        </Tap>
      ))}

      <Text
        weight="bold"
        size={type.label}
        color={colors.secondary}
        style={[styles.caps, styles.section, { marginTop: 10 }]}>
        Account
      </Text>

      <Tap
        onPress={() => router.replace('/login')}
        style={styles.signOut}
        pressedStyle={{ backgroundColor: tones.red.bg }}>
        <LogOut size={18} color={tones.red.fg} />
        <Text weight="semibold" size={15} color={tones.red.fg}>
          Sign out
        </Text>
      </Tap>

      <Text size={type.label} color={colors.empty} style={styles.foot}>
        LiliPad OS · Caregiver app
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 28 },
  // A thin mint ring with a gap, then the white disc with the initials.
  avatarRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    borderColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  role: {
    alignSelf: 'flex-start',
    backgroundColor: colors.mint,
    borderRadius: radius.tag,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  email: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  tiles: { flexDirection: 'row', gap: 8, marginTop: 20 },

  section: { paddingHorizontal: 4, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, minHeight: 84 },
  icon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  count: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 7,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOut: {
    minHeight: touch + 4,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: 'rgba(220,38,38,0.25)',
  },
  foot: { textAlign: 'center', marginTop: 10 },
});
