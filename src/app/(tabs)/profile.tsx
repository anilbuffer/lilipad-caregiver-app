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
  CloudOff,
  CloudUpload,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Moon,
  ShieldCheck,
  Siren,
  Sun,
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
import { ChoiceRow, Lead, Points } from '@/components/Panels';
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
import { colors, headerGradient, radius, shadow, tones, type } from '@/theme';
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
  const { myTodos, recordings } = useRecordings();
  // Hours are rounded to the half hour; a daily log counts as four.
  const weekHours = Math.round(thisWeek.reduce((sum, v) => sum + (v.daily ? 4 : (v.end - v.start) / 60), 0) * 2) / 2;
  const toRenew = credentials.filter((c) => c.tone !== 'green').length;
  const toSign = documents.filter((d) => d.status === 'to_sign' || d.status === 'requested').length;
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
          accessibilityLabel={`${me.name}${restricted ? ', restricted' : ''}. My account`}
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
            {/* The role is on My account, behind this card. Only a restriction is worth a mark here. */}
            {restricted ? (
              <View style={[styles.role, { backgroundColor: tones.red.fg }]}>
                <Text weight="bold" size={type.label} color={colors.white}>
                  Restricted
                </Text>
              </View>
            ) : null}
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
      <SectionLabel>About me</SectionLabel>
      <Group>
        <ListRow
          left={<Badge icon={UserRound} tone="teal" />}
          title="Profile and employment"
          line="Contact details, services, password"
          onPress={() => router.navigate('/account')}
        />
        <ListRow
          left={<Badge icon={UserCog} tone="blue" />}
          title="My role and access"
          right={value(services[role].short)}
          onPress={() => router.navigate('/role')}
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
      </Group>

      <SectionLabel>My records</SectionLabel>
      <Group>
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
          left={<Badge icon={FileText} tone="amber" />}
          title="Documents"
          right={toSign ? <Count n={toSign} /> : value('All done')}
          onPress={() => router.navigate('/documents')}
        />
        <ListRow
          left={<Badge icon={Banknote} tone="green" />}
          title="Pay and earnings"
          right={value(`Pay day ${formatShortDay(pay[0].payDay)}`)}
          onPress={() => router.navigate('/payroll')}
        />
        <ListRow
          left={<Badge icon={Video} tone="red" />}
          title="Recordings"
          right={value(myTodos.length ? `${myTodos.length} to-do` : `${recordings.length} saved`)}
          onPress={() => router.navigate('/recordings')}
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

      <Sheet
        open={panel === 'appearance'}
        onClose={close}
        title="Appearance"
        line="How the app looks"
        icon={Palette}
        tone="purple">
        <Lead icon={Palette} tone="purple" title="Light for now" line="It stays easy to read in a bright room." />
        <Group>
          <ChoiceRow
            left={<Badge icon={Sun} tone="amber" />}
            title="Light"
            line="On"
            on
            label="Light, Easy to read in a bright room"
            onPress={close}
          />
          <ChoiceRow
            left={<Badge icon={Moon} tone="grey" />}
            title="Dark"
            line="Not available yet"
            on={false}
            off
            label="Dark, Not available yet"
            onPress={close}
          />
        </Group>
      </Sheet>

      <Sheet
        open={panel === 'language'}
        onClose={close}
        title="Language"
        line="Saved on this phone"
        icon={Globe}
        tone="blue">
        <Lead
          icon={Globe}
          tone="blue"
          title="Which language do you prefer?"
          line="The screens are in English only in this demo."
        />
        <View accessibilityRole="radiogroup">
          <Group>
            {languages.map((l) => (
              <ChoiceRow
                key={l.code}
                left={
                  <View style={styles.code}>
                    <Text weight="bold" size={type.helper} color={tones.blue.fg}>
                      {l.code.toUpperCase()}
                    </Text>
                  </View>
                }
                title={l.name}
                line={LANGUAGE_NAMES[l.code] === l.name ? undefined : LANGUAGE_NAMES[l.code]}
                on={l.code === language}
                label={`${l.name}, ${LANGUAGE_NAMES[l.code]}`}
                onPress={() => {
                  saveLanguage(l.code);
                  setLanguage(l.code);
                }}
              />
            ))}
          </Group>
        </View>
      </Sheet>

      <Sheet
        open={panel === 'privacy'}
        onClose={close}
        title="Privacy & Security"
        line={`Signed in as ${me.email}`}
        icon={Lock}
        tone="grey">
        <Lead
          icon={ShieldCheck}
          tone="green"
          title="Your details stay on this phone"
          line="Demo: no real account or server is connected."
        />
        <SectionLabel>What the app uses</SectionLabel>
        <Group>
          <ListRow
            left={<Badge icon={MapPin} tone="green" />}
            title="Location"
            line="Only to check clock in and clock out"
          />
          <ListRow
            left={<Badge icon={ImageIcon} tone="purple" />}
            title="Photos and files"
            line="Only the ones you choose to add"
          />
        </Group>
        <SectionLabel>Your sign-in</SectionLabel>
        <ListRow
          left={<Badge icon={KeyRound} tone="amber" />}
          title="Change password"
          line="Under Profile and employment"
          onPress={() => {
            close();
            router.navigate('/account');
          }}
        />
      </Sheet>

      <Sheet
        open={panel === 'sync'}
        onClose={close}
        title="Offline Sync"
        line="Work without a connection"
        icon={CloudUpload}
        tone="teal">
        <Lead
          icon={online ? CloudUpload : CloudOff}
          tone={online ? 'teal' : 'amber'}
          title={
            !online
              ? 'You are offline'
              : syncing
                ? 'Sending your changes'
                : pendingSync.length
                  ? 'Waiting to send'
                  : 'Everything is sent'
          }
          line={
            online
              ? 'If you lose the connection, keep working. Changes are saved here and sent later.'
              : 'Keep working. Your changes are saved here and sent when you are back online.'
          }
        />
        <View style={styles.numbers}>
          <Tally n={syncing ? 0 : pendingSync.length} label="Waiting" />
          <Tally n={syncing ? pendingSync.length : 0} label="Sending" />
          <Tally n={drafts.length} label="Open visits" />
        </View>
        <Note>Demo: no server is connected yet, so nothing leaves this phone.</Note>
      </Sheet>

      <Sheet
        open={panel === 'location'}
        onClose={close}
        title="Location Services"
        line="For clocking in and out"
        icon={MapPin}
        tone="green">
        <Lead
          icon={MapPin}
          tone={located === false ? 'red' : 'green'}
          title={located === null ? 'Checking…' : located ? 'Location is on' : 'Location is off'}
          line="Your state requires the place of each visit to be recorded (electronic visit verification)."
        />
        {located === false ? (
          <Button
            label="Turn on location"
            icon={MapPin}
            onPress={async () => setLocated((await askForLocation()).granted)}
          />
        ) : null}
        <SectionLabel>How it is used</SectionLabel>
        <Points
          icon={Check}
          items={[
            'Read only when you clock in and clock out',
            'You are not followed at any other time',
            'If it is off, the app reminds you. It does not block you',
          ]}
        />
        <Note>Demo: the distance to the home is not checked yet.</Note>
      </Sheet>

      <Sheet
        open={panel === 'notify'}
        onClose={close}
        title="Notification settings"
        line="Choose what you are told about"
        icon={Bell}
        tone="amber">
        <Lead
          icon={Bell}
          tone="amber"
          title="Critical alerts are always on"
          line="A cancelled visit always reaches you. Pick push or text for those under Communication."
        />
        <View style={styles.switches}>
          {notifyTopics.map((t, i) => (
            <View key={t.key} style={[styles.switchRow, i > 0 && styles.switchRule]}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text weight="medium" size={type.cardTitle} color={colors.text}>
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
        <Note>Demo: no notification is really sent yet.</Note>
      </Sheet>

      {/* No logging out during a visit: the client confirms and signs at clock-out first. A caregiver who
          has to leave early calls the office. */}
      <Sheet
        open={panel === 'logout'}
        onClose={close}
        title={mustClose.length ? 'Clock out before you log out' : 'Log out?'}
        line={`Signed in as ${me.email}`}
        icon={mustClose.length ? Clock : LogOut}
        tone={mustClose.length ? 'amber' : 'red'}>
        <Lead
          icon={mustClose.length ? Clock : LogOut}
          tone={mustClose.length || drafts.length ? 'amber' : 'grey'}
          title={
            mustClose.length
              ? 'The client signs before you leave'
              : drafts.length
                ? 'A visit was not clocked out'
                : pendingSync.length
                  ? 'Some changes are not sent yet'
                  : 'See you next time'
          }
          line={
            mustClose.length
              ? `${closeLine} If you must leave early, call the office.`
              : drafts.length
                ? 'The time to clock out has passed. You can log out, but call the office to have the visit closed.'
                : pendingSync.length
                  ? 'They stay on this phone and are there when you sign in again.'
                  : 'To sign in again you need your email, password and a new code.'
          }
        />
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

      <Sheet
        open={panel === 'help'}
        onClose={close}
        title="Help & Support"
        line="We are here to help"
        icon={CircleHelp}
        tone="teal">
        <Lead icon={Siren} tone="red" title="In an emergency, call 911 first" line="Then tell your agency." />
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
        <Note>The numbers here are made up for the demo.</Note>
      </Sheet>
    </Screen>
  );
}

/** Each language's name in English, shown small under its own name. */
const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  en: 'English',
  es: 'Spanish',
};

/** One count on a white tile: how many, and of what. */
function Tally({ n, label }: { n: number; label: string }) {
  return (
    <View style={styles.number}>
      <Text weight="bold" size={20} color={n ? colors.text : colors.empty}>
        {n}
      </Text>
      <Text size={type.helper} color={colors.secondary}>
        {label}
      </Text>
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
    <Text size={type.helper} color={colors.secondary} style={{ lineHeight: 18, textAlign: 'center' }}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  switches: {
    paddingHorizontal: 15,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingVertical: 9 },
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
  code: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DFEAFE',
  },
  numbers: { flexDirection: 'row', gap: 10 },
  number: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
    paddingVertical: 13,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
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
