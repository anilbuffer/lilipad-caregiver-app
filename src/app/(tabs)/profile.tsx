import { useRouter } from 'expo-router';
import {
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Clock,
  CloudUpload,
  Globe,
  GraduationCap,
  Lock,
  LogOut,
  MapPin,
  Palette,
  Phone,
  UserCog,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAlerts } from '@/alerts';
import { Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Button, Screen, Tap, Text } from '@/components/ui';
import { Avatar, callNumber } from '@/components/visit';
import { buildCredentials, inService } from '@/data/mock';
import { services } from '@/data/services';
import { getLanguage, languages, saveLanguage, type LanguageCode } from '@/language';
import { askForLocation, locationAllowed } from '@/location';
import { useStore } from '@/store';
import { colors, radius, shadow, tones, type } from '@/theme';

// A made-up office number for the demo (555-01xx numbers are never real).
const OFFICE_PHONE = '(406) 555-0100';

type Panel = 'appearance' | 'language' | 'privacy' | 'sync' | 'location' | 'help';

/**
 * Profile: who is signed in, the caregiver's own tools, and the app's settings as one plain list.
 * Anything short opens in a sheet; the rest leads to its own screen.
 */
export default function Profile() {
  const router = useRouter();
  const { today, timesToFix, me, role, online, syncing, pendingSync, drafts } = useStore();
  const { badge } = useAlerts();
  const credentials = useMemo(() => buildCredentials(today), [today]);
  const toRenew = credentials.filter((c) => c.tone !== 'green').length;

  const [panel, setPanel] = useState<Panel | null>(null);
  const close = () => setPanel(null);
  const [language, setLanguage] = useState<LanguageCode>(() => getLanguage());
  const [located, setLocated] = useState<boolean | null>(null);

  useEffect(() => {
    let live = true;
    locationAllowed().then((ok) => {
      if (live) setLocated(ok);
    });
    return () => {
      live = false;
    };
  }, []);

  const value = (text: string, color: string = colors.secondary) => (
    <Text size={type.helper} color={color}>
      {text}
    </Text>
  );

  // Who is signed in, as one white card on the dark header.
  const hero = (
    <Tap
      onPress={() => router.navigate('/role')}
      accessibilityLabel={`${me.name}, ${me.title}. Role and access`}
      style={styles.who}>
      <Avatar name={me.name} size={56} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight="bold" size={18} color={colors.text} numberOfLines={1}>
          {me.name}
        </Text>
        <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
          {me.email}
        </Text>
        <View style={styles.role}>
          <Text weight="semibold" size={type.label} color={colors.tealDark}>
            {services[role].short} · {me.title}
          </Text>
        </View>
      </View>
      <ChevronRight size={20} color={colors.text} />
    </Tap>
  );

  return (
    <Screen eyebrow="Profile" title="My account" hero={hero}>
      <SectionLabel>My work</SectionLabel>
      <Group>
        <ListRow
          left={<Glyph icon={Clock} />}
          title="Fix my clock times"
          right={timesToFix.length ? <Count n={timesToFix.length} /> : value('None to fix')}
          onPress={() => router.navigate('/time-corrections')}
        />
        <ListRow
          left={<Glyph icon={GraduationCap} />}
          title="Training & credentials"
          right={value(
            toRenew ? `${toRenew} to renew` : `${inService.done}/${inService.required}h`,
            toRenew ? tones.amber.fg : colors.secondary,
          )}
          onPress={() => router.navigate('/training')}
        />
        <ListRow
          left={<Glyph icon={UserCog} />}
          title="My role and access"
          right={value(services[role].short)}
          onPress={() => router.navigate('/role')}
        />
      </Group>

      <SectionLabel>Settings</SectionLabel>
      <Group>
        <ListRow
          left={<Glyph icon={Bell} />}
          title="Notifications"
          right={badge ? <Count n={badge} /> : null}
          onPress={() => router.navigate('/alerts')}
        />
        <ListRow
          left={<Glyph icon={Palette} />}
          title="Appearance"
          right={value('Light')}
          onPress={() => setPanel('appearance')}
        />
        <ListRow
          left={<Glyph icon={Globe} />}
          title="Language"
          right={value(languages.find((l) => l.code === language)?.name ?? 'English')}
          onPress={() => setPanel('language')}
        />
        <ListRow left={<Glyph icon={Lock} />} title="Privacy & Security" onPress={() => setPanel('privacy')} />
        <ListRow
          left={<Glyph icon={CloudUpload} />}
          title="Offline Sync"
          right={value(!online ? 'Offline' : syncing ? 'Syncing' : 'Synced', online ? colors.secondary : tones.red.fg)}
          onPress={() => setPanel('sync')}
        />
        <ListRow
          left={<Glyph icon={MapPin} />}
          title="Location Services"
          right={value(
            located === null ? '' : located ? 'On' : 'Off',
            located === false ? tones.red.fg : colors.secondary,
          )}
          onPress={() => setPanel('location')}
        />
        <ListRow left={<Glyph icon={CircleHelp} />} title="Help & Support" onPress={() => setPanel('help')} />
      </Group>

      <Tap
        onPress={() => router.replace('/login')}
        accessibilityLabel="Log out"
        style={styles.logout}
        pressedStyle={{ backgroundColor: '#FBD5D5' }}>
        <LogOut size={19} color={tones.red.fg} />
        <Text weight="semibold" size={16} color={tones.red.fg}>
          Log out
        </Text>
      </Tap>

      <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
        LiliPad OS · Caregiver app
      </Text>

      <Sheet open={panel === 'appearance'} onClose={close} title="Appearance">
        <Group>
          <ListRow title="Light" right={<Check size={18} color={colors.teal} strokeWidth={2.6} />} />
          <ListRow title="Dark" line="Not available yet" />
        </Group>
        <Note>LiliPad OS uses its light look for now, so it stays easy to read in a bright room.</Note>
      </Sheet>

      <Sheet open={panel === 'language'} onClose={close} title="Language">
        <Group>
          {languages.map((l) => (
            <ListRow
              key={l.code}
              title={l.name}
              right={l.code === language ? <Check size={18} color={colors.teal} strokeWidth={2.6} /> : null}
              onPress={() => {
                saveLanguage(l.code);
                setLanguage(l.code);
              }}
              label={`${l.name}${l.code === language ? ', chosen' : ''}`}
            />
          ))}
        </Group>
        <Note>Your choice is saved on this phone. The screens are in English only in this demo.</Note>
      </Sheet>

      <Sheet open={panel === 'privacy'} onClose={close} title="Privacy & Security">
        <Group>
          <ListRow title="Signed in as" line={me.email} />
          <ListRow title="Change password" line="Not connected in this demo" />
          <ListRow title="Location" line="Used only to check clock in and clock out" />
          <ListRow title="Photos and files" line="Added to a visit note only when you choose them" />
        </Group>
        <Note>Demo: everything you enter stays on this phone. No real account or server is connected.</Note>
      </Sheet>

      <Sheet open={panel === 'sync'} onClose={close} title="Offline Sync">
        <Group>
          <ListRow
            title="Connection"
            right={value(online ? 'Online' : 'Offline', online ? colors.tealDark : tones.red.fg)}
          />
          <ListRow title="Waiting to sync" right={value(String(syncing ? 0 : pendingSync.length))} />
          <ListRow title="Syncing now" right={value(String(syncing ? pendingSync.length : 0))} />
          <ListRow title="Draft visits" line="Clocked in, not clocked out yet" right={value(String(drafts.length))} />
        </Group>
        <Note>
          You can keep working without a connection. Changes are saved on this phone and sent when you are back online.
          Demo: no server is connected yet, so nothing leaves this phone.
        </Note>
      </Sheet>

      <Sheet open={panel === 'location'} onClose={close} title="Location Services">
        <Group>
          <ListRow
            title="Location while using the app"
            right={value(
              located === null ? 'Checking…' : located ? 'On' : 'Off',
              located === false ? tones.red.fg : colors.tealDark,
            )}
          />
        </Group>
        {located === false ? (
          <Button
            label="Turn on location"
            icon={MapPin}
            onPress={async () => setLocated((await askForLocation()).granted)}
          />
        ) : null}
        <Note>
          Your agency asks for your location when you clock in and out, to confirm you are at the client’s home. It is
          not followed at other times. Demo: the distance to the home is not checked yet.
        </Note>
      </Sheet>

      <Sheet open={panel === 'help'} onClose={close} title="Help & Support">
        <Group>
          <ListRow
            left={<Glyph icon={Phone} />}
            title="Call the office"
            line={OFFICE_PHONE}
            onPress={() => callNumber(OFFICE_PHONE)}
          />
          <ListRow
            left={<Glyph icon={BookOpen} />}
            title="Welcome slides"
            line="See the three welcome slides again"
            onPress={() => {
              close();
              router.navigate('/onboarding');
            }}
          />
        </Group>
        <Note>In an emergency call 911 first, then your agency. The office number here is made up for the demo.</Note>
      </Sheet>
    </Screen>
  );
}

/** A plain dark icon at the start of a row. */
function Glyph({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <View style={styles.glyph}>
      <Icon size={21} color={colors.text} strokeWidth={1.9} />
    </View>
  );
}

/** A small number in a coral dot: how many things wait behind a row. */
function Count({ n }: { n: number }) {
  return (
    <View style={styles.count}>
      <Text weight="bold" size={type.label} color={colors.white}>
        {n}
      </Text>
    </View>
  );
}

/** A quiet line of explanation at the foot of a sheet. */
function Note({ children }: { children: string }) {
  return (
    <Text size={type.helper} color={colors.secondary} style={{ lineHeight: 19 }}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 16,
    boxShadow: shadow.card,
  },
  role: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 9,
    backgroundColor: colors.tealSoft,
  },
  glyph: { width: 28, alignItems: 'center' },
  count: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logout: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: radius.card,
    backgroundColor: tones.red.bg,
  },
});
