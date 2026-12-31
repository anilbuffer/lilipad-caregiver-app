import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  ClipboardList,
  Clock,
  FileText,
  Home,
  Info,
  MapPin,
  MessageSquareText,
  Navigation,
  PackageCheck,
  Phone,
  Pill,
  Play,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, FadeIn, Message, Screen, Tap, Text } from '@/components/ui';
import { callNumber, LiveBadge } from '@/components/visit';
import { LinkChip, SectionLabel } from '@/components/List';
import { ClientCard, MapArt, Row, RowRule, Rows } from '@/components/VisitFlow';
import { formatDay, formatRange, officePhone, type Visit } from '@/data/mock';
import { askForLocation, locationAllowed } from '@/location';
import { listAddress } from '@/data/confidential';
import { useStore } from '@/store';
import { colors, space, tones, type } from '@/theme';
import { callWindow, demoDistanceFeet, distanceGate } from '@/visitRules';

/** What to look at before a visit starts. */
const CHECKS: { name: string; icon: LucideIcon }[] = [
  { name: 'Review care plan', icon: FileText },
  { name: 'Check medications', icon: Pill },
  { name: 'Confirm client supplies', icon: PackageCheck },
  { name: 'Check home safety', icon: Home },
  { name: 'Read the last visit note', icon: MessageSquareText },
];

type Stage = 'check' | 'start' | 'started';

/**
 * Starting a visit, one clean screen at a time: a short checklist, then the visit's details with
 * the Clock in button, then a confirmation. Clocking in can be done once and cannot be changed.
 */
export default function ClockInFlow() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits } = useStore();
  const visit = visits.find((v) => v.id === id);

  if (!visit) {
    return (
      <Screen back eyebrow="Start visit" title="Visit not found">
        <Message icon={X} tone="red" title="This visit could not be opened." line="Go back and pick it again." />
      </Screen>
    );
  }
  if (visit.callOff) {
    return (
      <Screen back eyebrow="Start visit" title="Visit called off">
        <Message
          icon={X}
          tone="amber"
          title="This visit was called off."
          line="You cannot clock in. Open the visit to undo the call off."
        />
      </Screen>
    );
  }
  return <Flow visit={visit} />;
}

function Flow({ visit: v }: { visit: Visit }) {
  const router = useRouter();
  const { today, clockIn, updateVisit, restricted, serviceBlock } = useStore();
  // An out-of-date credential, expired required training or a long-overdue supervisory visit.
  const held = restricted
    ? `Your ${restricted.name} certificate is out of date.`
    : serviceBlock
      ? `${serviceBlock.title}.`
      : '';
  // Demo only: how far the phone is from the home. "Check again" brings it to the door.
  const [feet, setFeet] = useState(() => demoDistanceFeet(v));
  const [checking, setChecking] = useState(false);
  const checkAgain = () => {
    if (checking) return;
    setChecking(true);
    setTimeout(() => {
      setFeet(120);
      setChecking(false);
    }, 1100);
  };
  // A visit that is already clocked in shows its confirmation.
  const [stage, setStage] = useState<Stage>(v.clockIn ? 'started' : 'check');
  const [ticked, setTicked] = useState<string[]>(v.preChecks ?? []);
  const [located, setLocated] = useState<boolean | null>(null);
  const [now, setNow] = useState(() => new Date().getHours() * 60 + new Date().getMinutes());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date().getHours() * 60 + new Date().getMinutes()), 20000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let live = true;
    locationAllowed().then((ok) => {
      if (live) setLocated(ok);
    });
    return () => {
      live = false;
    };
  }, []);

  const openVisit = () => router.replace({ pathname: '/visit/[id]', params: { id: v.id } });
  const call = v.phone ? (
    <Tap onPress={() => callNumber(v.phone!)} accessibilityLabel={`Call ${v.client}`} style={styles.call}>
      <Phone size={17} color={colors.tealDark} />
    </Tap>
  ) : null;

  if (stage === 'check') {
    const toggle = (name: string) =>
      setTicked((list) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]));
    return (
      <Screen
        back
        eyebrow={`${formatDay(v.day)} · ${formatRange(v)}`}
        title="Pre-visit checklist"
        intro="Go through the checklist before you start your visit.">
        <FadeIn key="check" style={styles.stack}>
          <ClientCard name={v.client} line={listAddress(v.client, v.address)} />

          <View style={styles.checks}>
            {CHECKS.map(({ name, icon: Icon }) => {
              const on = ticked.includes(name);
              return (
                <Tap
                  key={name}
                  onPress={() => toggle(name)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={name}
                  style={[styles.check, on && styles.checkOn]}>
                  <View style={styles.checkIcon}>
                    <Icon size={17} color={colors.tealDark} />
                  </View>
                  <Text
                    weight={on ? 'semibold' : 'regular'}
                    size={type.body}
                    color={on ? colors.tealDark : colors.text}
                    style={{ flex: 1 }}>
                    {name}
                  </Text>
                  <View style={[styles.box, on && styles.boxOn]}>
                    {on ? <Check size={13} color={colors.white} strokeWidth={3.5} /> : null}
                  </View>
                </Tap>
              );
            })}
          </View>

          <Button
            label="Continue"
            iconAfter={ArrowRight}
            onPress={() => {
              updateVisit(v.id, { preChecks: ticked });
              setStage('start');
            }}
          />
          <Text size={type.helper} color={colors.secondary} style={styles.center}>
            {ticked.length} of {CHECKS.length} checked
          </Text>
        </FadeIn>
      </Screen>
    );
  }

  if (stage === 'start') {
    const gate = callWindow('in', v, today, now);
    const near = distanceGate(feet);
    // Location is required by the state, but a phone lets its owner refuse it, so being off does
    // not block the clock in: the caregiver is reminded, and the visit goes in without a location.
    const ready = gate.ok && located !== null && (located === false || near.ok) && !held;
    // The first thing in the way, said in one sentence under the button.
    const reason = !gate.ok
      ? gate.line
      : located === null
        ? 'Checking location…'
        : located && !near.ok
          ? 'You are too far from the client’s home.'
          : held;
    return (
      <Screen
        back
        onBack={() => setStage('check')}
        eyebrow="Start visit"
        title="Clock in"
        intro="You’re almost ready to start your visit. Check the details below.">
        <FadeIn key="start" style={styles.stack}>
          <ClientCard name={v.client} line={listAddress(v.client, v.address)} right={call} />

          <Rows>
            <Row icon={CalendarDays} label="Date" value={formatDay(v.day)} />
            <RowRule />
            <Row icon={Clock} label="Time" value={formatRange(v)} />
            <RowRule />
            <Row icon={ClipboardList} label="Service" value={v.service} />
            <RowRule />
            <Row icon={MapPin} label="Address" value={listAddress(v.client, v.address)} stacked />
          </Rows>

          {/* Everything that must be true to clock in, each with its own reason and one thing to do. */}
          <SectionLabel>Before you can clock in</SectionLabel>
          <View style={styles.gates}>
            <GateRow icon={Clock} state={gate.ok ? 'ok' : 'no'} title="Time" line={gate.line} />
            <RowRule />
            <GateRow
              icon={MapPin}
              state={located === null ? 'wait' : located ? 'ok' : 'no'}
              title="Location"
              line={
                located === null
                  ? 'Checking…'
                  : located
                    ? 'Location is on.'
                    : 'Location is off. Your state requires it for this service. Please turn it on.'
              }
              action={located === false ? 'Turn on' : undefined}
              onAction={async () => setLocated((await askForLocation()).granted)}
            />
            <RowRule />
            <GateRow
              icon={Navigation}
              state={located !== true || checking ? 'wait' : near.ok ? 'ok' : 'no'}
              title="Distance"
              line={
                checking
                  ? 'Checking where you are…'
                  : located !== true
                    ? `Not checked while location is off. This visit will be marked “no location” for review.`
                    : near.line
              }
              action={located === true && !near.ok && !checking ? 'Check again' : undefined}
              onAction={checkAgain}
            />
            <RowRule />
            <GateRow
              icon={BadgeCheck}
              state={held ? 'no' : 'ok'}
              title="Credentials and training"
              line={held || 'All up to date.'}
              action={held ? (restricted ? 'Renew' : 'Fix') : undefined}
              onAction={() => router.navigate('/training')}
            />
          </View>

          <Button
            label="Clock in"
            icon={Play}
            disabled={!ready}
            onPress={() => {
              clockIn(v.id);
              setStage('started');
            }}
          />
          <Text size={type.helper} color={colors.secondary} style={styles.center}>
            {ready
              ? located === false
                ? 'Reminder: location is off. You can still clock in, and the visit is marked “no location”.'
                : 'You can do this once. The time cannot be changed afterwards.'
              : reason}
          </Text>
          {ready ? null : (
            <View style={styles.info}>
              <Info size={17} color={colors.tealDark} />
              <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
                Still stuck at the client’s home? Your agency can help.
              </Text>
              <LinkChip label="Call" onPress={() => callNumber(officePhone)} />
            </View>
          )}
          <Text size={type.label} color={colors.empty} style={styles.center}>
            Demo: the distance is made up. The phone’s real position is not read yet.
          </Text>
        </FadeIn>
      </Screen>
    );
  }

  return (
    <Screen eyebrow="Clock-in recorded" title="Your visit has started" intro="You are now on this visit.">
      <FadeIn key="started" style={styles.stack}>
        <MapArt address={listAddress(v.client, v.address)} on />

        <Rows>
          <View style={styles.person}>
            <View style={{ flex: 1 }}>
              <Text weight="bold" size={type.cardTitle} color={colors.text} numberOfLines={1}>
                {v.client}
              </Text>
              <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
                {listAddress(v.client, v.address)}
              </Text>
            </View>
            <LiveBadge />
          </View>
          <RowRule />
          <Row icon={CalendarDays} label="Date" value={formatDay(v.day)} />
          <RowRule />
          <Row icon={Clock} label="Clocked in" value={v.clockIn ?? '—'} done />
          <RowRule />
          <Row icon={MapPin} label="Location" value={`${distanceGate(feet).line} Demo: made up.`} stacked />
        </Rows>

        <Button label="View visit" iconAfter={ArrowRight} onPress={openVisit} />
      </FadeIn>
    </Screen>
  );
}

/** One thing that must be true to clock in: met, not met, or not known yet. */
function GateRow({
  icon: Icon,
  state,
  title,
  line,
  action,
  onAction,
}: {
  icon: LucideIcon;
  state: 'ok' | 'no' | 'wait';
  title: string;
  line: string;
  action?: string;
  onAction?: () => void;
}) {
  const tone = state === 'ok' ? tones.green : state === 'no' ? tones.red : tones.grey;
  return (
    <View
      style={styles.gate}
      accessibilityLabel={`${title}: ${state === 'ok' ? 'ready' : state === 'no' ? 'not ready' : 'checking'}. ${line}`}>
      <View style={[styles.gateIcon, { backgroundColor: tone.bg }]}>
        <Icon size={17} color={tone.fg} strokeWidth={2.2} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text weight="bold" size={type.body} color={colors.text}>
          {title}
        </Text>
        <Text size={type.helper} color={state === 'no' ? tones.red.fg : colors.secondary}>
          {line}
        </Text>
        {action && onAction ? (
          <View style={styles.gateAction}>
            <LinkChip label={action} onPress={onAction} />
          </View>
        ) : null}
      </View>
      <View style={[styles.gateMark, { backgroundColor: state === 'ok' ? colors.teal : tone.bg }]}>
        {state === 'ok' ? (
          <Check size={13} color={colors.white} strokeWidth={3.4} />
        ) : state === 'no' ? (
          <X size={13} color={tones.red.fg} strokeWidth={3.2} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gates: {
    paddingHorizontal: 12,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gate: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  gateIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  gateAction: { alignSelf: 'flex-start', marginTop: 6 },
  gateMark: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stack: { gap: space.gap },
  center: { textAlign: 'center' },
  call: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  checks: { gap: 8 },
  check: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  checkOn: { backgroundColor: colors.tealSoft, borderColor: 'rgba(14,163,131,0.4)' },
  checkIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.empty,
  },
  boxOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 13,
    borderRadius: 18,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
});
