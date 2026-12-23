import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardCheck,
  Clock,
  Home,
  Hourglass,
  LogIn,
  MapPin,
  NotebookPen,
  Square,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, TextInput, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { Button, Card, FadeIn, Message, prefersReducedMotion, Screen, Tap, Text } from '@/components/ui';
import { asHours, Avatar, useNowMinutes } from '@/components/visit';
import { formatDay, formatTime, type Visit } from '@/data/mock';
import { askForLocation, locationAllowed } from '@/location';
import { useStore } from '@/store';
import { colors, fonts, noOutline, space, type } from '@/theme';
import { callWindow } from '@/visitRules';

const native = Platform.OS !== 'web';
const NOTE_LIMIT = 500;

type Step = 'notes' | 'place' | 'confirm' | 'done';
const ORDER: Step[] = ['notes', 'place', 'confirm'];

/** "2:07 PM" as minutes from midnight, or null when the text is not a clock time. */
function clockMinutes(text?: string) {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(text ?? '');
  if (!m) return null;
  return (Number(m[1]) % 12) * 60 + Number(m[2]) + (m[3].toUpperCase() === 'PM' ? 720 : 0);
}

/**
 * Finishing a visit, one step at a time: write the visit note, check the phone's location, confirm
 * the clock-out, then a summary. The clock-out itself can be done once and cannot be changed.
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
  const { today, updateVisit, saveNote, clockOut } = useStore();
  const now = useNowMinutes();
  // A visit that is already clocked out goes straight to its summary.
  const [step, setStep] = useState<Step>(v.clockOut ? 'done' : 'notes');
  const [note, setNote] = useState(v.note ?? '');
  const [located, setLocated] = useState<boolean | null>(null);
  const [checkedAt, setCheckedAt] = useState<number | null>(null);

  // The location is looked at when the second step opens.
  useEffect(() => {
    if (step !== 'place') return;
    let live = true;
    locationAllowed().then((ok) => {
      if (!live) return;
      setLocated(ok);
      setCheckedAt(now);
    });
    return () => {
      live = false;
    };
    // Only when the step opens: `now` moves every minute and must not restart the check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const gate = callWindow('out', v, today, now);
  const startedAt = clockMinutes(v.clockIn) ?? v.start;
  const endedAt = clockMinutes(v.clockOut) ?? now;
  const worked = asHours(Math.max(1, endedAt - startedAt));

  const client = (
    <Card style={styles.client}>
      <Avatar name={v.client} size={48} />
      <View style={{ flex: 1 }}>
        <Text weight="bold" size={type.cardTitle} color={colors.text} numberOfLines={1}>
          {v.client}
        </Text>
        <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
          {v.address}
        </Text>
      </View>
    </Card>
  );

  const bars = (
    <View style={styles.bars} accessibilityLabel={`Step ${ORDER.indexOf(step) + 1} of ${ORDER.length}`}>
      {ORDER.map((s, i) => (
        <View key={s} style={[styles.bar, i <= ORDER.indexOf(step) && styles.barOn]} />
      ))}
    </View>
  );

  // Back goes to the step before; from the first step it leaves the flow.
  const back = () => {
    const i = ORDER.indexOf(step);
    if (i > 0) setStep(ORDER[i - 1]);
    else if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/visit/[id]', params: { id: v.id } });
  };

  if (step === 'notes') {
    const text = note.trim();
    return (
      <Screen
        back
        onBack={back}
        eyebrow="Step 1 of 3"
        title="Visit notes"
        intro="Add notes about today’s visit."
        hero={bars}>
        <FadeIn key="notes" style={styles.stack}>
          {client}
          <Card style={styles.card}>
            <View style={styles.labelRow}>
              <NotebookPen size={16} color={colors.tealDark} />
              <Text weight="semibold" size={type.body} color={colors.text} style={{ flex: 1 }}>
                Notes
              </Text>
              <Text size={type.label} color={note.length >= NOTE_LIMIT ? colors.danger : colors.secondary}>
                {note.length}/{NOTE_LIMIT}
              </Text>
            </View>
            <NoteBox value={note} onChangeText={setNote} />
            <Text size={type.label} color={colors.secondary}>
              Write what you did and how the client was. Your agency can read this note.
            </Text>
          </Card>
          <Button
            label={text ? 'Save notes' : 'Continue without a note'}
            iconAfter={ArrowRight}
            kind={text ? 'main' : 'soft'}
            onPress={() => {
              updateVisit(v.id, { note });
              if (text) saveNote(v.id);
              setStep('place');
            }}
          />
        </FadeIn>
      </Screen>
    );
  }

  if (step === 'place') {
    const ready = located === true && gate.ok;
    return (
      <Screen
        back
        onBack={back}
        eyebrow="Step 2 of 3"
        title="Verify location"
        intro="We’re checking your phone’s location before you clock out."
        hero={bars}>
        <FadeIn key="place" style={styles.stack}>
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
                  : 'Turn on location so the app can check where you are.'
            }
          />

          <Card style={styles.rows}>
            <Row icon={MapPin} label="Client address" value={v.address} stacked />
            <View style={styles.rule} />
            <Row
              icon={Clock}
              label="Checked at"
              value={checkedAt == null ? '—' : `${formatDay(today)} · ${formatTime(checkedAt)}`}
              stacked
            />
            <View style={styles.rule} />
            <Row icon={Hourglass} label="Clock-out window" value={gate.line} stacked />
          </Card>

          {located === false ? (
            <Button
              label="Turn on location"
              icon={MapPin}
              onPress={async () => {
                setLocated((await askForLocation()).granted);
                setCheckedAt(now);
              }}
            />
          ) : (
            <Button
              label="Continue to clock out"
              iconAfter={ArrowRight}
              disabled={!ready}
              onPress={() => setStep('confirm')}
            />
          )}
          {located === true && !gate.ok ? (
            <Text size={type.helper} color={colors.secondary} style={styles.center}>
              You cannot clock out right now. {gate.line}
            </Text>
          ) : null}
        </FadeIn>
      </Screen>
    );
  }

  if (step === 'confirm') {
    return (
      <Screen
        back
        onBack={back}
        eyebrow="Step 3 of 3"
        title="Clock out"
        intro="Finish your visit and record your clock-out."
        hero={bars}>
        <FadeIn key="confirm" style={styles.stack}>
          {client}
          <Card style={styles.rows}>
            <Row icon={CalendarDays} label="Date" value={formatDay(v.day)} />
            <View style={styles.rule} />
            <Row icon={LogIn} label="Clock in" value={v.clockIn ?? '—'} />
            <View style={styles.rule} />
            <Row icon={Clock} label="Current time" value={formatTime(now)} />
            <View style={styles.rule} />
            <Row icon={Hourglass} label="Total time" value={worked} />
          </Card>

          <Status ok title="Ready to clock out?" line="You can do this once. The time cannot be changed afterwards." />

          <Button
            label="Clock out"
            icon={Square}
            kind="danger"
            disabled={!gate.ok}
            onPress={() => {
              clockOut(v.id);
              setStep('done');
            }}
          />
          {!gate.ok ? (
            <Text size={type.helper} color={colors.secondary} style={styles.center}>
              {gate.line}
            </Text>
          ) : null}
        </FadeIn>
      </Screen>
    );
  }

  const adls = v.adls?.length ?? 0;
  const hasNote = !!v.note?.trim();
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
          <Row icon={ClipboardCheck} label="ADLs" value={adls ? `${adls} recorded` : 'None recorded'} done={adls > 0} />
          <View style={styles.rule} />
          <Row icon={NotebookPen} label="Note" value={hasNote ? 'Saved' : 'Not added'} done={hasNote} />
        </Card>

        <Button label="Back to Home" icon={Home} onPress={() => router.replace('/today')} />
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

/** The big text box for the note, with the app's teal focus edge. */
function NoteBox({ value, onChangeText }: { value: string; onChangeText: (text: string) => void }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      multiline
      maxLength={NOTE_LIMIT}
      placeholder="Write your visit notes here…"
      placeholderTextColor={colors.empty}
      accessibilityLabel="Visit notes"
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[styles.note, focused && styles.noteFocus]}
    />
  );
}

/** One fact on a line: an icon, what it is, and its value. `stacked` puts the value under the label. */
function Row({
  icon: Icon,
  label,
  value,
  stacked,
  done,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  stacked?: boolean;
  /** Shows a small green tick at the end of the line. */
  done?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Icon size={16} color={colors.tealDark} />
      </View>
      {stacked ? (
        <View style={{ flex: 1 }}>
          <Text size={type.label} color={colors.secondary}>
            {label}
          </Text>
          <Text weight="semibold" size={type.body} color={colors.text}>
            {value}
          </Text>
        </View>
      ) : (
        <>
          <Text size={type.body} color={colors.secondary} style={{ flex: 1 }}>
            {label}
          </Text>
          <Text weight="semibold" size={type.body} color={colors.text}>
            {value}
          </Text>
        </>
      )}
      {done ? (
        <View style={styles.rowDone}>
          <Check size={11} color={colors.white} strokeWidth={4} />
        </View>
      ) : null}
    </View>
  );
}

/** A soft panel with a round mark: a tick when all is well, a pin when something is needed. */
function Status({ ok, wait, title, line }: { ok: boolean; wait?: boolean; title: string; line: string }) {
  const good = ok || wait;
  return (
    <View style={[styles.status, !good && styles.statusOff]}>
      <Bounce on={ok} style={[styles.statusMark, { backgroundColor: good ? colors.teal : colors.coral }]}>
        {ok ? <Check size={18} color={colors.white} strokeWidth={3} /> : <MapPin size={17} color={colors.white} />}
      </Bounce>
      <View style={{ flex: 1 }}>
        <Text weight="bold" size={type.cardTitle} color={colors.text}>
          {title}
        </Text>
        <Text size={type.helper} color={colors.body}>
          {line}
        </Text>
      </View>
    </View>
  );
}

/** Bounces what is inside it once, each time `on` changes. */
function Bounce({ on, style, children }: { on: unknown; style?: object; children: ReactNode }) {
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (prefersReducedMotion()) return;
    scale.setValue(0.6);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 180, useNativeDriver: native }).start();
  }, [on, scale]);
  return <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>;
}

/**
 * A drawn picture of streets with the client's home in the middle. It is not a live map: it only
 * shows where the visit is, with a ring that pulses while the phone's location is on.
 */
function MapArt({ address, on }: { address: string; on: boolean }) {
  const [ring] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!on || prefersReducedMotion()) return;
    const pulse = Animated.loop(
      Animated.timing(ring, { toValue: 1, duration: 2000, easing: Easing.out(Easing.quad), useNativeDriver: native }),
    );
    pulse.start();
    return () => {
      pulse.stop();
      ring.setValue(0);
    };
  }, [on, ring]);

  return (
    <View style={styles.map} accessibilityLabel={`Picture of the area around ${address}`}>
      <Svg width="100%" height="100%" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">
        <Rect width="320" height="180" fill="#E8F1ED" />
        {/* Streets */}
        <Path d="M-10 52 L330 20" stroke="#FFFFFF" strokeWidth="14" />
        <Path d="M-10 140 L330 112" stroke="#FFFFFF" strokeWidth="18" />
        <Path d="M70 -10 L104 190" stroke="#FFFFFF" strokeWidth="14" />
        <Path d="M214 -10 L250 190" stroke="#FFFFFF" strokeWidth="12" />
        <Path d="M150 -10 L40 190" stroke="#FFFFFF" strokeWidth="8" />
        {/* Blocks */}
        <Rect x="118" y="52" width="74" height="40" rx="8" fill="#DCE9E3" />
        <Rect x="262" y="44" width="50" height="46" rx="8" fill="#DCE9E3" />
        <Rect x="6" y="70" width="52" height="44" rx="8" fill="#DCE9E3" />
        <Rect x="128" y="142" width="80" height="30" rx="8" fill="#DCE9E3" />
      </Svg>
      <View pointerEvents="none" style={styles.mapCentre}>
        <View style={styles.mapZone} />
        {on ? (
          <Animated.View
            style={[
              styles.mapZone,
              styles.mapPulse,
              {
                opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
                transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.5] }) }],
              },
            ]}
          />
        ) : null}
        <View style={styles.mapPin}>
          <MapPin size={18} color={colors.white} />
        </View>
      </View>
      <View pointerEvents="none" style={styles.mapLabel}>
        <Text weight="semibold" size={type.label} color={colors.text} numberOfLines={2}>
          {address}
        </Text>
      </View>
    </View>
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
  center: { textAlign: 'center' },
  bars: { flexDirection: 'row', gap: 6, marginTop: 16 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)' },
  barOn: { backgroundColor: colors.mint },

  client: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  doneClient: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  card: { padding: space.card, gap: 10 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  note: {
    ...noOutline,
    minHeight: 150,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 23,
    color: colors.text,
    backgroundColor: colors.fill,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 14,
  },
  noteFocus: { borderColor: colors.teal, backgroundColor: colors.white, boxShadow: '0 0 0 4px rgba(14,163,131,0.14)' },

  rows: { paddingHorizontal: space.card, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 8 },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  rowDone: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.teal,
  },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },

  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
  statusOff: { backgroundColor: '#FDF1EC', borderColor: 'rgba(242,140,111,0.4)' },
  statusMark: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },

  map: {
    height: 180,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#E8F1ED',
    borderWidth: 1,
    borderColor: colors.border,
  },
  mapCentre: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapZone: {
    position: 'absolute',
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: 'rgba(14,163,131,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.4)',
  },
  mapPulse: { backgroundColor: 'rgba(14,163,131,0.2)', borderWidth: 0 },
  mapPin: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.teal,
    borderWidth: 3,
    borderColor: colors.white,
    boxShadow: '0 6px 14px rgba(11,59,60,0.3)',
  },
  mapLabel: {
    position: 'absolute',
    top: 12,
    right: 12,
    maxWidth: 170,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: colors.white,
    boxShadow: '0 4px 12px rgba(11,59,60,0.14)',
  },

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
  link: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  underline: { textDecorationLine: 'underline' },
});
