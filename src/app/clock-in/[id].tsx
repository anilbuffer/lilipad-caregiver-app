import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardList,
  Clock,
  FileText,
  Home,
  Info,
  MapPin,
  MessageSquareText,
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
import { ClientCard, MapArt, Row, RowRule, Rows, Status } from '@/components/VisitFlow';
import { formatDay, formatRange, type Visit } from '@/data/mock';
import { askForLocation, locationAllowed } from '@/location';
import { useStore } from '@/store';
import { colors, space, type } from '@/theme';
import { callWindow } from '@/visitRules';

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
  return <Flow visit={visit} />;
}

function Flow({ visit: v }: { visit: Visit }) {
  const router = useRouter();
  const { today, clockIn, updateVisit } = useStore();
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
          <ClientCard name={v.client} line={v.address} />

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
    const ready = gate.ok && located === true;
    return (
      <Screen
        back
        onBack={() => setStage('check')}
        eyebrow="Start visit"
        title="Clock in"
        intro="You’re almost ready to start your visit. Check the details below.">
        <FadeIn key="start" style={styles.stack}>
          <ClientCard name={v.client} line={v.address} right={call} />

          <Rows>
            <Row icon={CalendarDays} label="Date" value={formatDay(v.day)} />
            <RowRule />
            <Row icon={Clock} label="Time" value={formatRange(v)} />
            <RowRule />
            <Row icon={ClipboardList} label="Service" value={v.service} />
            <RowRule />
            <Row icon={MapPin} label="Address" value={v.address} stacked />
          </Rows>

          {located === false ? (
            <Status ok={false} title="Location is off" line="Turn on location so the app can check where you are." />
          ) : (
            <View style={styles.info}>
              <Info size={17} color={colors.tealDark} />
              <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
                Make sure you are at the client’s home before you clock in.
              </Text>
            </View>
          )}

          {located === false ? (
            <Button
              label="Turn on location"
              icon={MapPin}
              kind="soft"
              onPress={async () => setLocated((await askForLocation()).granted)}
            />
          ) : null}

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
            {!gate.ok
              ? gate.line
              : ready
                ? 'You can do this once. The time cannot be changed afterwards.'
                : 'Clock in unlocks when location is on.'}
          </Text>
        </FadeIn>
      </Screen>
    );
  }

  return (
    <Screen eyebrow="Clock-in recorded" title="Your visit has started" intro="You are now on this visit.">
      <FadeIn key="started" style={styles.stack}>
        <MapArt address={v.address} on />

        <Rows>
          <View style={styles.person}>
            <View style={{ flex: 1 }}>
              <Text weight="bold" size={type.cardTitle} color={colors.text} numberOfLines={1}>
                {v.client}
              </Text>
              <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
                {v.address}
              </Text>
            </View>
            <LiveBadge />
          </View>
          <RowRule />
          <Row icon={CalendarDays} label="Date" value={formatDay(v.day)} />
          <RowRule />
          <Row icon={Clock} label="Clocked in" value={v.clockIn ?? '—'} done />
          <RowRule />
          <Row icon={MapPin} label="Location" value="On. Demo: distance not checked." stacked />
        </Rows>

        <Button label="View visit" iconAfter={ArrowRight} onPress={openVisit} />
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 14,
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
    gap: 10,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
});
