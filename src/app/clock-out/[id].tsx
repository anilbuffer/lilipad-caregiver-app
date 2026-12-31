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
  UserCheck,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { Badge, DoneMark, FLOAT, Group, ListRow, SectionLabel } from '@/components/List';
import { Button, Card, FadeIn, Message, prefersReducedMotion, Screen, softWhite, Tap, Text } from '@/components/ui';
import { asHours, Avatar, useNowMinutes } from '@/components/visit';
import { VisitConfirm } from '@/components/VisitConfirm';
import { MapArt, Row, Status } from '@/components/VisitFlow';
import { formatDay, formatTime, type Visit } from '@/data/mock';
import { askForLocation, locationAllowed } from '@/location';
import { useStore } from '@/store';
import { colors, space, type } from '@/theme';
import { agencyRules, callWindow, tasksLeft, visitTasks } from '@/visitRules';

const native = Platform.OS !== 'web';

/** "2:07 PM" as minutes from midnight, or null when the text is not a clock time. */
function clockMinutes(text?: string) {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(text ?? '');
  if (!m) return null;
  return (Number(m[1]) % 12) * 60 + Number(m[2]) + (m[3].toUpperCase() === 'PM' ? 720 : 0);
}

/**
 * Clocking out of a visit in two steps: the caregiver's own checks (location, note, tasks), then the
 * client confirms the visit and signs. Then a summary. The clock-out can be done once and cannot be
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
  const { today, me, clockOut } = useStore();
  const now = useNowMinutes();
  // A visit that is already clocked out shows its summary.
  const [done, setDone] = useState(!!v.clockOut);
  const [confirming, setConfirming] = useState(false);
  const stopConfirming = useCallback(() => setConfirming(false), []);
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

  const gate = callWindow('out', v, today, now);
  const startedAt = clockMinutes(v.clockIn) ?? v.start;
  const endedAt = clockMinutes(v.clockOut) ?? now;
  const worked = asHours(Math.max(1, endedAt - startedAt));
  const noted = !!v.note?.trim();

  if (!done) {
    const total = visitTasks(v).length;
    const left = tasksLeft(v);
    const marked = total - left;
    // The agency can ask for every care task to be marked before the visit is closed.
    const tasksOk = !agencyRules.tasksBeforeClockOut || left === 0;
    // Location off does not block clocking out: the caregiver is reminded instead.
    const ready = located !== null && gate.ok && tasksOk;

    if (confirming) {
      return (
        <VisitConfirm
          visit={v}
          caregiver={me.name}
          now={now}
          worked={worked}
          gate={gate}
          onBack={stopConfirming}
          onConfirm={(confirmation) => {
            clockOut(v.id, confirmation);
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
                : !tasksOk
                  ? `Mark ${left === 1 ? 'the last ADL or Service Task' : `the ${left} ADLs and Service Tasks left`} first. Your agency asks for this.`
                  : ready
                    ? `Next, ${v.client.split(' ')[0]} or their representative confirms the visit.`
                    : 'Clock out unlocks when location is on.'}
            </Text>
            <Button label="Continue" go disabled={!ready} onPress={() => setConfirming(true)} />
          </View>
        }>
        {/* Where the visit is and whether the phone's location is on, as one card. */}
        <View style={styles.where}>
          <MapArt address={v.address} on={located === true} />
          <Status
            ok={located === true}
            wait={located === null}
            title={located === null ? 'Checking location…' : located ? 'Location is on' : 'Location is off'}
            line={
              located === null
                ? 'This takes a moment.'
                : located
                  ? 'Demo: the distance to the client’s home is not checked yet.'
                  : 'Your state requires location for this service. You can still clock out; the visit is marked “no location”.'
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

        {/* The two things worth a look before leaving. Each row opens where it is filled in. */}
        <SectionLabel>Before you go</SectionLabel>
        <Group>
          <ListRow
            left={<Badge icon={NotebookPen} tone={noted ? 'green' : 'amber'} />}
            title="Visit note"
            line={noted ? 'Saved' : 'Not added yet. Tap to write it'}
            right={noted ? <DoneMark /> : null}
            onPress={() => router.navigate({ pathname: '/visit-notes/[id]', params: { id: v.id } })}
          />
          <ListRow
            left={<Badge icon={ClipboardCheck} tone={left === 0 ? 'green' : 'amber'} />}
            title="ADLs and Service Tasks"
            line={left === 0 ? `All ${total} marked` : `${marked} of ${total} marked. Tap to finish`}
            right={left === 0 ? <DoneMark /> : null}
            onPress={() => router.navigate({ pathname: '/visit/[id]', params: { id: v.id } })}
          />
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
                {v.address}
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
            label="ADLs and Service Tasks"
            value={adls ? `${adls} recorded` : 'None recorded'}
            done={adls > 0}
          />
          <View style={styles.rule} />
          {confirmed ? (
            <>
              <Row
                icon={UserCheck}
                label={confirmed.by === 'nobody' ? 'Not confirmed' : confirmed.signature ? 'Signed by' : 'Confirmed by'}
                value={confirmed.name ?? confirmed.reason ?? ''}
                stacked
                done={confirmed.by !== 'nobody'}
              />
              <View style={styles.rule} />
            </>
          ) : null}
          <Row icon={NotebookPen} label="Note" value={hasNote ? 'Saved' : 'Not added'} done={hasNote} />
          <View style={styles.rule} />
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
    borderRadius: 28,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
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
