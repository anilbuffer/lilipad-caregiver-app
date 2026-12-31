import { useRouter } from 'expo-router';
import {
  Banknote,
  NotebookPen,
  MessagesSquare,
  Bell,
  BookOpen,
  FileText,
  CircleHelp,
  Clock,
  CloudUpload,
  Globe,
  CalendarCheck,
  CalendarClock,
  Check,
  GraduationCap,
  Hourglass,
  Lock,
  LogOut,
  MapPin,
  Palette,
  Phone,
  UserCog,
  UserRound,
  Wrench,
  Video,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { Badge, Chevron, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { LinearGradient } from 'expo-linear-gradient';

import { CardArt } from '@/components/OnboardingArt';
import { Button, GlassTile, GoChevrons, Screen, softWhite, Stats, Tap, Text } from '@/components/ui';
import { Avatar, callNumber, useNowMinutes } from '@/components/visit';
import { formatShortDay, formatTime, inService, officePhone } from '@/data/mock';
import { services } from '@/data/services';
import { notifyTopics } from '@/data/work';
import { getLanguage, languages, saveLanguage, type LanguageCode } from '@/language';
import { askForLocation, locationAllowed } from '@/location';
import { useRecordings } from '@/recordings';
import { useStore } from '@/store';
import { colors, headerGradient, shadow, tones, type } from '@/theme';
import { callWindow, clockOutMissed } from '@/visitRules';

const OFFICE_PHONE = officePhone;

type Panel = 'appearance' | 'language' | 'privacy' | 'sync' | 'location' | 'help' | 'notify' | 'logout';

/**
 * Profile: who is signed in, the caregiver's own tools, and the app's settings as one plain list.
 * Anything short opens in a sheet; the rest leads to its own screen.
 */
export default function Profile() {
  const router = useRouter();
  const {
    today,
    timesToFix,
    me,
    role,
    online,
    syncing,
    pendingSync,
    drafts,
    thisWeek,
    credentials,
    restricted,
    timeOff,
    trainingHours,
    documents,
    pay,
    unreadChats,
    mutedTopics,
    toggleTopic,
    notesToWrite,
  } = useStore();
  const now = useNowMinutes();
  // Visits that must be confirmed and clocked out of before logging out.
  const mustClose = drafts.filter((v) => !clockOutMissed(v, today, now));
  const gate = mustClose.length ? callWindow('out', mustClose[0], today, now) : undefined;
  const closeLine = gate?.ok ? gate.line.replace('Open', 'Clock out is open') : gate?.line;
  const { live, myTodos, recordings } = useRecordings();
  // Hours are rounded to the half hour; a daily log counts as four.
  const weekHours = Math.round(thisWeek.reduce((sum, v) => sum + (v.daily ? 4 : (v.end - v.start) / 60), 0) * 2) / 2;
  const toRenew = credentials.filter((c) => c.tone !== 'green').length;
  const toSign = documents.filter((d) => d.status === 'to_sign').length;
  const pendingOff = timeOff.filter((t) => t.status === 'pending').length;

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
    <>
      <View style={styles.stack}>
        <Tap
          onPress={() => router.navigate('/account')}
          accessibilityLabel={`${me.name}, ${me.title}. My account`}
          style={styles.who}>
          <View style={styles.ring}>
            <Avatar name={me.name} size={56} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text weight="bold" size={14} color={colors.text} style={{ letterSpacing: -0.3 }} numberOfLines={1}>
              {me.name}
            </Text>
            <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
              {me.email}
            </Text>
            <View style={[styles.role, restricted && { backgroundColor: tones.red.fg }]}>
              <Text weight="bold" size={type.label} color={colors.white}>
                {restricted ? 'Restricted' : services[role].short}
              </Text>
              <Text weight="medium" size={type.label} color="rgba(255,255,255,0.82)" numberOfLines={1}>
                {me.title}
              </Text>
            </View>
          </View>
          <Chevron />
        </Tap>
      </View>

      {/* The caregiver's week and training, as three small tiles. */}
      <Stats style={styles.tiles}>
        <GlassTile
          label="Visits"
          value={String(thisWeek.length)}
          line="This week"
          icon={CalendarCheck}
          onPress={() => router.navigate('/schedule')}
        />
        <GlassTile label="Hours" value={String(Math.round(weekHours))} line="This week" icon={Hourglass} />
        <GlassTile
          label="Training h"
          value={String(trainingHours)}
          line={toRenew ? `${toRenew} to renew` : `Of ${inService.required} hours`}
          icon={GraduationCap}
          color={toRenew ? '#FFD08A' : colors.mint}
          onPress={() => router.navigate('/training')}
        />
      </Stats>
    </>
  );

  return (
    <Screen eyebrow="Profile" title="My account" art="bloom" hero={hero}>
      <SectionLabel>My account</SectionLabel>
      <Group>
        <ListRow
          left={<Badge icon={UserRound} tone="teal" />}
          title="Profile and employment"
          line="Contact details, employee ID, services, password"
          onPress={() => router.navigate('/account')}
        />
      </Group>

      <SectionLabel>My work</SectionLabel>
      <Group>
        <ListRow
          left={<Badge icon={Clock} tone="red" />}
          title="Fix my clock times"
          right={timesToFix.length ? <Count n={timesToFix.length} /> : value('None to fix')}
          onPress={() => router.navigate('/time-corrections')}
        />
        <ListRow
          left={<Badge icon={GraduationCap} tone="purple" />}
          title="Training & credentials"
          right={value(
            restricted ? 'Expired' : toRenew ? `${toRenew} to renew` : `${trainingHours}/${inService.required}h`,
            restricted ? tones.red.fg : toRenew ? tones.amber.fg : colors.secondary,
          )}
          onPress={() => router.navigate('/training')}
        />
        <ListRow
          left={<Badge icon={CalendarClock} tone="blue" />}
          title="Availability & time off"
          right={value(pendingOff ? `${pendingOff} waiting` : '')}
          onPress={() => router.navigate('/availability')}
        />
        {/* Care notes only exist for services that ask for them. */}
        {services[role].notes ? (
          <ListRow
            left={<Badge icon={NotebookPen} tone="purple" />}
            title="Care notes"
            right={value(notesToWrite.length ? `${notesToWrite.length} to write` : 'Notes assistant')}
            onPress={() => router.navigate('/notes')}
          />
        ) : null}
        <ListRow
          left={<Badge icon={Video} tone="red" />}
          title="Recordings"
          right={value(
            live ? 'Recording now' : myTodos.length ? `${myTodos.length} to-do` : `${recordings.length} saved`,
          )}
          onPress={() => router.navigate('/recordings')}
        />
        <ListRow
          left={<Badge icon={Banknote} tone="green" />}
          title="Pay and earnings"
          right={value(`Pay day ${formatShortDay(pay[0].payDay)}`)}
          onPress={() => router.navigate('/payroll')}
        />
        <ListRow
          left={<Badge icon={FileText} tone="amber" />}
          title="Documents"
          right={toSign ? <Count n={toSign} /> : value('All signed')}
          onPress={() => router.navigate('/documents')}
        />
        <ListRow
          left={<Badge icon={UserCog} tone="teal" />}
          title="My role and access"
          right={value(services[role].short)}
          onPress={() => router.navigate('/role')}
        />
      </Group>

      <SectionLabel>Stay in touch</SectionLabel>
      <Group>
        <ListRow
          left={<Badge icon={MessagesSquare} tone="teal" />}
          title="Communication"
          line="Office, supervisor, assistant, requests"
          right={unreadChats.length ? <Count n={unreadChats.length} /> : null}
          onPress={() => router.navigate('/messages')}
        />
      </Group>

      <SectionLabel>Preferences</SectionLabel>
      <Group>
        <ListRow
          left={<Badge icon={Bell} tone="amber" />}
          title="Notification settings"
          right={value(
            mutedTopics.length ? `${notifyTopics.length - mutedTopics.length} of ${notifyTopics.length} on` : 'All on',
          )}
          onPress={() => setPanel('notify')}
        />
        <ListRow
          left={<Badge icon={Palette} tone="purple" />}
          title="Appearance"
          right={value('Light')}
          onPress={() => setPanel('appearance')}
        />
        <ListRow
          left={<Badge icon={Globe} tone="blue" />}
          title="Language"
          right={value(languages.find((l) => l.code === language)?.name ?? 'English')}
          onPress={() => setPanel('language')}
        />
      </Group>

      <SectionLabel>This phone</SectionLabel>
      <Group>
        <ListRow
          left={<Badge icon={Lock} tone="grey" />}
          title="Privacy & Security"
          onPress={() => setPanel('privacy')}
        />
        <ListRow
          left={<Badge icon={CloudUpload} tone="teal" />}
          title="Offline Sync"
          right={value(!online ? 'Offline' : syncing ? 'Syncing' : 'Synced', online ? colors.secondary : tones.red.fg)}
          onPress={() => setPanel('sync')}
        />
        <ListRow
          left={<Badge icon={MapPin} tone="green" />}
          title="Location Services"
          right={value(
            located === null ? '' : located ? 'On' : 'Off',
            located === false ? tones.red.fg : colors.secondary,
          )}
          onPress={() => setPanel('location')}
        />
      </Group>

      {/* Help is one call away: the office number, and the rest of the help behind a quieter button. */}
      <View style={styles.help}>
        <LinearGradient {...headerGradient} style={styles.fill} pointerEvents="none" />
        <View style={[styles.fill, { opacity: 0.55 }]} pointerEvents="none">
          <CardArt />
        </View>
        <Text weight="bold" size={12} color={colors.mint} style={styles.caps}>
          Help & support
        </Text>
        <Text weight="bold" size={14} color={colors.white} style={{ letterSpacing: -0.3 }}>
          Need a hand?
        </Text>
        <Text size={type.helper} color={softWhite}>
          Your agency’s office is one call away. In an emergency call 911 first.
        </Text>
        <View style={styles.helpRow}>
          <Tap
            onPress={() => callNumber(OFFICE_PHONE)}
            accessibilityLabel={`Call the office, ${OFFICE_PHONE}`}
            style={styles.helpCall}
            pressedStyle={{ backgroundColor: '#8BEACB' }}>
            <Phone size={17} color={colors.header} strokeWidth={2.4} />
            <Text weight="bold" size={type.body} color={colors.header}>
              Call the office
            </Text>
          </Tap>
          <Tap
            onPress={() => setPanel('help')}
            accessibilityLabel="More help"
            style={styles.helpMore}
            pressedStyle={{ backgroundColor: 'rgba(255,255,255,0.26)' }}>
            <CircleHelp size={17} color={colors.white} strokeWidth={2.2} />
            <Text weight="semibold" size={type.body} color={colors.white}>
              More
            </Text>
          </Tap>
        </View>
      </View>

      <Tap
        onPress={() => setPanel('logout')}
        accessibilityLabel="Log out"
        style={styles.logout}
        pressedStyle={{ backgroundColor: tones.red.bg }}>
        <LogOut size={18} color={tones.red.fg} />
        <Text weight="semibold" size={13} color={tones.red.fg} style={{ flex: 1 }}>
          Log out
        </Text>
        <GoChevrons color={tones.red.fg} size={14} still />
      </Tap>

      <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
        LiliPad OS · Caregiver app
      </Text>

      <Sheet open={panel === 'appearance'} onClose={close} title="Appearance">
        <Choices
          value="light"
          options={[
            { key: 'light', name: 'Light', line: 'Easy to read in a bright room' },
            { key: 'dark', name: 'Dark', line: 'Not available yet', off: true },
          ]}
        />
        <Note>LiliPad OS uses its light look for now, so it stays easy to read in a bright room.</Note>
      </Sheet>

      <Sheet open={panel === 'language'} onClose={close} title="Language">
        <Choices
          value={language}
          options={languages.map((l) => ({ key: l.code, name: l.name, line: LANGUAGE_NAMES[l.code] }))}
          onChange={(code) => {
            saveLanguage(code);
            setLanguage(code);
          }}
        />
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
          Your state requires the location of each visit to be recorded for the services you provide (electronic visit
          verification). It is read when you clock in and out and not followed at other times. Your phone lets you turn
          it off, so the app reminds you on Home and at each clock in instead of blocking you. Demo: the distance to the
          home is not checked yet.
        </Note>
      </Sheet>

      <Sheet
        open={panel === 'notify'}
        onClose={close}
        title="Notification settings"
        line="Choose what you are told about">
        <View style={styles.switches}>
          {notifyTopics.map((t, i) => (
            <View key={t.key} style={[styles.switchRow, i > 0 && styles.switchRule]}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text weight="semibold" size={type.body} color={colors.text}>
                  {t.title}
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {t.line}
                </Text>
              </View>
              <Switch
                value={!mutedTopics.includes(t.key)}
                onValueChange={() => toggleTopic(t.key)}
                accessibilityLabel={t.title}
                trackColor={{ false: colors.empty, true: colors.teal }}
                thumbColor={colors.white}
              />
            </View>
          ))}
        </View>
        <Note>
          Critical alerts, such as a cancelled visit, always reach you. Choose push or text message for those under
          Communication. Demo: no notification is really sent yet.
        </Note>
      </Sheet>

      {/* No logging out during a visit: the client confirms and signs at clock-out first. A caregiver who
          has to leave early calls the office. */}
      <Sheet
        open={panel === 'logout'}
        onClose={close}
        title={mustClose.length ? 'Clock out before you log out' : 'Log out?'}
        line={`Signed in as ${me.email}`}
        icon={mustClose.length ? Clock : undefined}
        tone="amber">
        {mustClose.length ? (
          <Group>
            {mustClose.map((v) => (
              <ListRow
                key={v.id}
                left={<Avatar name={v.client} size={34} />}
                title={v.client}
                line={`Clocked in at ${v.clockIn} · ends ${formatTime(v.end)}`}
              />
            ))}
          </Group>
        ) : null}
        <Note>
          {mustClose.length
            ? `The client needs to confirm and sign before you leave. ${closeLine} If you must leave early, call the office.`
            : drafts.length
              ? 'The time to clock out of your visit has passed. You can log out, but call the office to have the visit closed.'
              : pendingSync.length
                ? 'You have changes not sent yet. They stay on this phone and are there when you sign in again.'
                : 'You will need your email, password and a new code to sign in again.'}
        </Note>
        {mustClose.map((v) => (
          <Button
            key={v.id}
            label={mustClose.length > 1 ? `Clock out: ${v.client}` : 'Go to clock out'}
            go
            onPress={() => {
              close();
              router.navigate({ pathname: '/clock-out/[id]', params: { id: v.id, then: 'logout' } });
            }}
          />
        ))}
        {drafts.length ? (
          <Button label="Call the office" kind="outline" icon={Phone} onPress={() => callNumber(OFFICE_PHONE)} />
        ) : null}
        {mustClose.length ? null : (
          <Button
            label="Log out"
            kind="danger"
            icon={LogOut}
            onPress={() => {
              close();
              router.replace('/login');
            }}
          />
        )}
        <Button label="Stay signed in" kind="soft" onPress={close} />
      </Sheet>

      <Sheet open={panel === 'help'} onClose={close} title="Help & Support">
        <Group>
          <ListRow
            left={<Badge icon={Phone} tone="teal" />}
            title="Call the office"
            line={OFFICE_PHONE}
            onPress={() => callNumber(OFFICE_PHONE)}
          />
          <ListRow
            left={<Badge icon={Wrench} tone="blue" />}
            title="Technical support"
            line="The app is not working: (406) 555-0123"
            onPress={() => callNumber('(406) 555-0123')}
          />
          <ListRow
            left={<Badge icon={MessagesSquare} tone="teal" />}
            title="Report an issue"
            line="Write to your agency instead of calling"
            onPress={() => {
              close();
              router.navigate('/report-issue');
            }}
          />
          <ListRow
            left={<Badge icon={BookOpen} tone="purple" />}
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

/** Each language's name in English, shown small under its own name. */
const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  en: 'English',
  es: 'Spanish',
};

/**
 * Pick one from a short list: a single card with a hairline between the rows and a round mark at
 * the end of each. The chosen row has a soft teal wash and a filled mark. Nothing here leads to
 * another screen, so there are no arrows.
 */
function Choices<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; name: string; line?: string; off?: boolean }[];
  value: T;
  onChange?: (next: T) => void;
}) {
  return (
    <View style={styles.choices} accessibilityRole="radiogroup">
      {options.map((o, i) => {
        const on = o.key === value;
        return (
          <Tap
            key={o.key}
            onPress={o.off || !onChange ? undefined : () => onChange(o.key)}
            disabled={o.off}
            accessibilityRole="radio"
            accessibilityState={{ selected: on, disabled: !!o.off }}
            accessibilityLabel={`${o.name}${o.line ? `, ${o.line}` : ''}`}
            style={[styles.choice, i > 0 && styles.choiceRule, on && styles.choiceOn, o.off && { opacity: 0.5 }]}>
            <View style={styles.choiceText}>
              <Text weight="semibold" size={13} color={colors.text} style={styles.choiceName}>
                {o.name}
              </Text>
              {o.line && o.line !== o.name ? (
                <Text size={type.label} color={colors.secondary}>
                  {o.line}
                </Text>
              ) : null}
            </View>
            <View style={[styles.radio, on && styles.radioOn]}>
              {on ? <Check size={14} color={colors.white} strokeWidth={3.2} /> : null}
            </View>
          </Tap>
        );
      })}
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
  switches: {
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  switchRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  stack: { marginTop: 12, marginBottom: 6 },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 13,
    boxShadow: shadow.lift,
  },
  ring: { padding: 3, borderRadius: 32, backgroundColor: colors.tealSoft },
  role: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    gap: 6,
    maxWidth: '100%',
    marginTop: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.header,
  },
  tiles: { marginTop: 6 },
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  help: {
    gap: 6,
    padding: 13,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: colors.header,
    borderWidth: 1,
    borderColor: 'rgba(94,224,181,0.22)',
    boxShadow: shadow.dark,
  },
  helpRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  helpCall: {
    flex: 1.5,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 24,
    backgroundColor: colors.mint,
  },
  helpMore: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  choices: {
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.06)',
  },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  choiceRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  choiceOn: { backgroundColor: colors.tealSoft },
  // Every name starts at the same edge, whichever way its own script runs.
  choiceText: { flex: 1, gap: 1, alignItems: 'flex-start' },
  choiceName: { writingDirection: 'ltr', textAlign: 'left' },
  radio: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  radioOn: { borderColor: colors.teal, backgroundColor: colors.teal },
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
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 27,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: 'rgba(220,38,38,0.28)',
  },
});
