import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CalendarDays,
  Check,
  ClipboardCheck,
  Clock,
  Home,
  Hourglass,
  LogOut,
  MapPin,
  NotebookPen,
  Paperclip,
  Pill,
  Activity,
  Target,
  UserCheck,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { Badge, DoneMark, Group, ListRow, SectionLabel } from '@/components/List';
import { Button, Card, FadeIn, Message, prefersReducedMotion, Screen, softWhite, Tap, Text } from '@/components/ui';
import { asHours, Avatar, useNowMinutes } from '@/components/visit';
import { VisitConfirm } from '@/components/VisitConfirm';
import { MapArt, Row, Status } from '@/components/VisitFlow';
import { formatDay, formatTime, type Visit } from '@/data/mock';
import { askForLocation, locationAllowed, readPlace } from '@/location';
import { isConfidential, listAddress } from '@/data/confidential';
import { useStore } from '@/store';
import { colors, radius, shadow, space, type } from '@/theme';
import { agencyRules, callWindow } from '@/visitRules';
import { pendingItems, templateFor, type Pending } from '@/visitTemplate';

const native = Platform.OS !== 'web';

/** "2:07 PM" as minutes from midnight, or null when the text is not a clock time. */
function clockMinutes(text?: string) {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(text ?? '');
  if (!m) return null;
  return (Number(m[1]) % 12) * 60 + Number(m[2]) + (m[3].toUpperCase() === 'PM' ? 720 : 0);
}

/**
 * Clocking out of a visit in two steps. First the caregiver's own checks: everything the visit's
 * template requires must be recorded, and nothing continues while an item is pending. Then the
 * client confirms the visit and signs, in person or remotely. As the visit closes, the phone's
 * location is read and kept with the record. Then a summary. The clock-out can be done once and cannot be
 * changed. Opened with `then=logout` from the logout prompt, the summary offers to log out.
 */
export default function ClockOutFlow() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { visits } = useStore();
  const visit = visits.find((v) => v.id === id);

  if (!visit || !visit.clockIn) {
    return (
      <Screen back eyebrow="Clock out" title={visit ? 'Clock in first' : 'Visit not found'}>
        <Message
          icon={X}
          tone="red"
          title={visit ? 'This visit has not been started.' : 'This visit could not be opened.'}
          line={visit ? 'Open the visit and clock in before you clock out.' : 'Go back and pick it again.'}
        />
        <Button label="Back to Home" icon={Home} onPress={() => router.replace('/today')} />
      </Screen>
    );
  }
  return <Flow visit={visit} />;
}

function Flow({ visit: v }: { visit: Visit }) {
  const router = useRouter();
  const { then } = useLocalSearchParams<{ then?: string }>();
  const { today, me, clockOut, addressOverrides, logAddress } = useStore();
  const now = useNowMinutes();
  // A visit that is already clocked out shows its summary.
  const [done, setDone] = useState(!!v.clockOut);
  const [confirming, setConfirming] = useState(false);
  const stopConfirming = useCallback(() => setConfirming(false), []);
  const [located, setLocated] = useState<boolean | null>(null);
  // True while the phone's position is being read for the record.
  const [closing, setClosing] = useState(false);
  const t = templateFor(v);

  useEffect(() => {
    let live = true;
    locationAllowed().then((ok) => {
      if (live) setLocated(ok);
    });
    return () => {
      live = false;
    };
  }, []);

  const gate = callWindow('out', v, today, now);
  const startedAt = clockMinutes(v.clockIn) ?? v.start;
  const endedAt = clockMinutes(v.clockOut) ?? now;
  const worked = asHours(Math.max(1, endedAt - startedAt));
  const noted = !!v.note?.trim();

  if (!done) {
    // Everything this visit's template requires. Clock-out stays shut while any of it is pending.
    const pending = pendingItems(v);
    const waits = (key: Pending['key']) => pending.find((p) => p.key === key);
    const parts: { key: Pending['key']; title: string; icon: typeof Pill; ok: string }[] = [
      ...(t.groups.length
        ? [{ key: 'tasks' as const, title: t.listTitle, icon: ClipboardCheck, ok: 'All marked' }]
        : []),
      ...(t.vitals ? [{ key: 'vitals' as const, title: 'Vital signs', icon: Activity, ok: 'Recorded' }] : []),
      ...(t.meds && t.doses.some((d) => d.due)
        ? [
            t.meds === 'remind'
              ? { key: 'meds' as const, title: 'Medication reminders', icon: Pill, ok: 'Confirmed' }
              : { key: 'meds' as const, title: 'Medications', icon: Pill, ok: 'Logged with times' },
          ]
        : []),
      ...(t.goals ? [{ key: 'goals' as const, title: 'Plan goals', icon: Target, ok: 'Recorded' }] : []),
      ...(t.notes === 'clock_out'
        ? [{ key: 'note' as const, title: 'Care note', icon: NotebookPen, ok: 'Written' }]
        : []),
    ];
    const open = (key: Pending['key']) =>
      key === 'note'
        ? router.navigate({ pathname: '/visit-notes/[id]', params: { id: v.id } })
        : router.navigate({ pathname: '/visit/[id]', params: { id: v.id, open: key } });
    // Location off does not block clocking out: the caregiver is reminded, and the visit is flagged.
    const ready = located !== null && gate.ok && pending.length === 0;

    if (confirming) {
      return (
        <VisitConfirm
          visit={v}
          caregiver={me.name}
          now={now}
          worked={worked}
          gate={gate}
          remote={t.remote}
          busy={closing}
          onBack={stopConfirming}
          onConfirm={async (confirmation) => {
            if (closing) return;
            setClosing(true);
            // The position is read at the moment of clocking out, and kept with the visit.
            const place = await readPlace();
            clockOut(
              v.id,
              confirmation,
              place.ok
                ? {
                    place: {
                      latitude: place.latitude,
                      longitude: place.longitude,
                      accuracy: place.accuracy,
                      at: formatTime(now),
                    },
                  }
                : { noPlace: place.why },
            );
            // A confidential client's state record goes out with the substitute address, or not at all.
            if (isConfidential(v.client)) {
              const on = addressOverrides[v.client]?.on;
              logAddress({
                who: 'LiliPad OS',
                role: 'System',
                client: v.client,
                action: on ? 'evv_sent' : 'evv_held',
                detail: on
                  ? 'Real address and coordinates replaced before sending.'
                  : 'Substitute address is not switched on.',
              });
            }
            setClosing(false);
            setDone(true);
          }}
        />
      );
    }

    // The time worked, large, on the header: the one number this screen is about.
    const hero = (
      <View style={styles.total}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text weight="bold" size={12} color={colors.mint} style={styles.caps}>
            Total time
          </Text>
          <Text weight="bold" size={22} color={colors.white} style={styles.totalValue}>
            {worked}
          </Text>
          <Text weight="medium" size={type.helper} color={softWhite}>
            {v.clockIn ?? '—'} → {formatTime(now)}
          </Text>
        </View>
        <View style={styles.totalWho}>
          <View style={styles.ring}>
            <Avatar name={v.client} size={52} />
          </View>
          <Text weight="semibold" size={type.label} color={colors.white} numberOfLines={1}>
            {v.client.split(' ')[0]}
          </Text>
        </View>
      </View>
    );

    return (
      <Screen
        back
        art="bloom"
        eyebrow={formatDay(v.day)}
        title="Clock out"
        hero={hero}
        footer={
          <View style={styles.foot}>
            <Text size={type.label} color={colors.secondary} style={styles.center}>
              {!gate.ok
                ? gate.line
                : pending.length
                  ? `${pending.length} required ${pending.length === 1 ? 'item is' : 'items are'} still pending. Finish ${pending.length === 1 ? 'it' : 'them'} to clock out.`
                  : ready
                    ? `Next, ${v.client.split(' ')[0]} or their representative confirms the visit.`
                    : 'Clock out unlocks when location is on.'}
            </Text>
            <Button label="Continue" go disabled={!ready} onPress={() => setConfirming(true)} />
          </View>
        }>
        {/* Where the visit is and whether the phone's location is on, as one card. */}
        <View style={styles.where}>
          <MapArt address={listAddress(v.client, v.address)} on={located === true} />
          <Status
            ok={located === true}
            wait={located === null}
            title={located === null ? 'Checking location…' : located ? 'Location is on' : 'Location is off'}
            line={
              located === null
                ? 'This takes a moment.'
                : located
                  ? 'Your position is captured and saved with the visit when you clock out.'
                  : 'Your state requires location for this service. You can still clock out; the visit is flagged “no location at clock-out” for your office.'
            }
          />
          {located === false ? (
            <Button
              label="Turn on location"
              icon={MapPin}
              kind="soft"
              onPress={async () => setLocated((await askForLocation()).granted)}
            />
          ) : null}
        </View>

        {/* What this service requires before the visit can be closed. Each row opens where it is filled in. */}
        <SectionLabel>
          {pending.length ? `Required before clock-out · ${pending.length} pending` : 'Required before clock-out'}
        </SectionLabel>
        <Group>
          {parts.map((p) => {
            const wait = waits(p.key);
            return (
              <ListRow
                key={p.key}
                left={<Badge icon={p.icon} tone={wait ? 'amber' : 'green'} />}
                title={p.title}
                line={wait ? `${wait.line}. Tap to finish` : p.ok}
                right={wait ? null : <DoneMark />}
                onPress={() => open(p.key)}
              />
            );
          })}
          {/* A note that may follow later does not hold up clock-out, but it is still owed. */}
          {t.notes === 'late' ? (
            <ListRow
              left={<Badge icon={NotebookPen} tone={noted ? 'green' : 'grey'} />}
              title="Care note"
              line={noted ? 'Written' : `Can follow within ${agencyRules.lateChartingDays} days. Tap to write it now`}
              right={noted ? <DoneMark /> : null}
              onPress={() => open('note')}
            />
          ) : null}
        </Group>
      </Screen>
    );
  }

  const adls = v.adls?.length ?? 0;
  const hasNote = !!v.note?.trim();
  const confirmed = v.confirmation;
  return (
    <Screen title="Visit completed" intro="Your visit has been recorded." hero={<Medal />}>
      <FadeIn key="done" style={styles.stack}>
        <Card style={styles.rows}>
          <View style={styles.doneClient}>
            <Avatar name={v.client} size={48} />
            <View style={{ flex: 1 }}>
              <Text weight="bold" size={type.cardTitle} color={colors.text} numberOfLines={1}>
                {v.client}
              </Text>
              <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
                {listAddress(v.client, v.address)}
              </Text>
            </View>
          </View>
          <View style={styles.rule} />
          <Row icon={CalendarDays} label="Date" value={formatDay(v.day)} />
          <View style={styles.rule} />
          <Row icon={Clock} label="Clocked" value={`${v.clockIn} – ${v.clockOut}`} />
          <View style={styles.rule} />
          <Row icon={Hourglass} label="Total time" value={worked} />
          <View style={styles.rule} />
          <Row
            icon={ClipboardCheck}
            label={t.listTitle}
            value={adls ? `${adls} recorded` : 'None recorded'}
            done={adls > 0}
          />
          <View style={styles.rule} />
          {confirmed ? (
            <>
              <Row
                icon={UserCheck}
                label={
                  confirmed.by === 'nobody'
                    ? 'Not confirmed'
                    : confirmed.remote && confirmed.remote.status !== 'signed'
                      ? 'Sign-off sent to'
                      : confirmed.signature
                        ? 'Signed by'
                        : 'Confirmed by'
                }
                value={confirmed.name ?? confirmed.reason ?? ''}
                stacked
                done={confirmed.by !== 'nobody' && (!confirmed.remote || confirmed.remote.status === 'signed')}
              />
              <View style={styles.rule} />
            </>
          ) : null}
          <Row
            icon={MapPin}
            label="Location at clock-out"
            value={
              v.clockOutPlace && isConfidential(v.client)
                ? 'Captured · protected, never sent to the state'
                : v.clockOutPlace
                  ? `Captured · ${v.clockOutPlace.latitude.toFixed(4)}, ${v.clockOutPlace.longitude.toFixed(4)}${v.clockOutPlace.accuracy != null ? ` · within ${Math.round(v.clockOutPlace.accuracy)} m` : ''}`
                  : `Not captured${v.clockOutNoPlace ? `: ${v.clockOutNoPlace.toLowerCase()}` : ''}`
            }
            stacked
            done={!!v.clockOutPlace}
          />
          <View style={styles.rule} />
          {t.notes ? (
            <>
              <Row icon={NotebookPen} label="Care note" value={hasNote ? 'Saved' : 'Not added'} done={hasNote} />
              <View style={styles.rule} />
            </>
          ) : null}
          <Row
            icon={Paperclip}
            label="Photos and files"
            value={v.attachments?.length ? `${v.attachments.length} added` : 'None'}
            done={!!v.attachments?.length}
          />
        </Card>

        {then === 'logout' ? <Button label="Log out" icon={LogOut} onPress={() => router.replace('/login')} /> : null}
        <Button
          label="Back to Home"
          icon={Home}
          kind={then === 'logout' ? 'soft' : 'main'}
          onPress={() => router.replace('/today')}
        />
        <Tap
          onPress={() => router.replace({ pathname: '/visit/[id]', params: { id: v.id } })}
          accessibilityRole="link"
          style={styles.link}>
          <Text weight="semibold" size={type.body} color={colors.tealDark} style={styles.underline}>
            View visit details
          </Text>
        </Tap>
      </FadeIn>
    </Screen>
  );
}

/** The big tick on the last screen, with short rays that grow out around it. */
function Medal() {
  const [pop] = useState(() => new Animated.Value(prefersReducedMotion() ? 1 : 0));

  useEffect(() => {
    if (prefersReducedMotion()) return;
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, delay: 150, useNativeDriver: native }).start();
  }, [pop]);

  return (
    <View style={styles.medalBox}>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <Animated.View
          key={i}
          style={[
            styles.ray,
            {
              opacity: pop,
              transform: [
                { rotate: `${i * 45}deg` },
                { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [-30, -58] }) },
              ],
            },
          ]}
        />
      ))}
      <Animated.View style={[styles.medal, { transform: [{ scale: pop }] }]}>
        <Check size={38} color={colors.header} strokeWidth={3.5} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.gap },
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 12,
    padding: 13,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  totalValue: { letterSpacing: -1, lineHeight: 36, fontVariant: ['tabular-nums'] },
  totalWho: { alignItems: 'center', gap: 5, maxWidth: 84 },
  ring: { padding: 3, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.22)' },
  where: {
    padding: 8,
    gap: 8,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  foot: { gap: 8 },
  center: { textAlign: 'center' },

  doneClient: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },

  rows: { paddingHorizontal: space.card, paddingVertical: 4 },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },

  medalBox: { height: 150, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
  medal: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mint,
    boxShadow: '0 10px 26px rgba(94,224,181,0.35)',
  },
  ray: { position: 'absolute', width: 3, height: 12, borderRadius: 2, backgroundColor: 'rgba(94,224,181,0.7)' },
  link: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  underline: { textDecorationLine: 'underline' },
});
