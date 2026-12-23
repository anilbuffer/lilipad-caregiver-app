import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Car,
  Check,
  CircleCheck,
  ClipboardCheck,
  Clock,
  Coffee,
  Gauge,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  NotebookPen,
  Phone,
  Play,
  Receipt,
  Sparkles,
  Square,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Button, Card, IconSquare, Message, Screen, StatusTag, Tap, Text } from '@/components/ui';
import {
  asHours,
  asTimer,
  callNumber,
  LiveBadge,
  minutesSince,
  openInMaps,
  PillAction,
  ShiftProgress,
  useNowMinutes,
  useSeconds,
} from '@/components/visit';
import {
  adlList,
  breakTypes,
  formatDay,
  formatRange,
  statusLabel,
  statusTone,
  type BreakType,
  type Visit,
} from '@/data/mock';
import { askForLocation, locationAllowed } from '@/location';
import { useStore } from '@/store';
import { colors, fonts, noOutline, space, tones, type, type Tone } from '@/theme';
import { agencyRules, callWindow } from '@/visitRules';

/** One visit: clock in and out, then record ADLs, a note, breaks, mileage, expenses and travel time. */
export default function VisitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits } = useStore();
  const visit = visits.find((v) => v.id === id);

  if (!visit) {
    return (
      <Screen back eyebrow="Visit" title="Visit not found">
        <Message icon={X} tone="red" title="This visit could not be opened." line="Go back and pick it again." />
      </Screen>
    );
  }
  return <VisitBody visit={visit} />;
}

function VisitBody({ visit: v }: { visit: Visit }) {
  const { today, updateVisit, saveNote } = useStore();
  const now = useNowMinutes();
  const save = (change: Partial<Visit>) => updateVisit(v.id, change);

  const hero = (
    <View style={styles.place}>
      <View style={styles.placeTop}>
        <MapPin size={18} color={colors.mint} />
        <Text weight="semibold" size={type.body} color={colors.white} style={{ flex: 1 }}>
          {v.address}
        </Text>
      </View>
      <View style={styles.placeActions}>
        <PillAction kind="glass" icon={Navigation} label="Open in Maps" onPress={() => openInMaps(v.address)} />
        {v.phone ? <PillAction kind="glass" icon={Phone} label="Call" onPress={() => callNumber(v.phone!)} /> : null}
      </View>
    </View>
  );

  return (
    <Screen back eyebrow={formatDay(v.day)} title={v.client} intro={`${formatRange(v)} · ${v.service}`} hero={hero}>
      <ClockCard visit={v} today={today} now={now} />

      <AdlCard key={`adl-${v.id}`} done={v.adls ?? []} onSave={(adls) => save({ adls })} />

      <NoteCard
        key={`note-${v.id}`}
        visit={v}
        onSave={(note) => {
          save({ note });
          if (note.trim()) saveNote(v.id);
        }}
      />

      <BreakCard visit={v} onSave={save} />

      <AmountCard
        key={`miles-${v.id}`}
        icon={Gauge}
        tone="blue"
        title="Mileage"
        line="Miles you drove during this visit."
        unit="miles"
        value={v.miles}
        onSave={(miles) => save({ miles })}
      />

      <AmountCard
        key={`cost-${v.id}`}
        icon={Receipt}
        tone="amber"
        title="Expenses"
        line="Total you spent for this visit."
        unit="$"
        unitFirst
        value={v.expenses}
        onSave={(expenses) => save({ expenses })}
      />

      <TravelCard key={`travel-${v.id}-${v.travelMinutes ?? 0}`} visit={v} onSave={save} />
    </Screen>
  );
}

/** A card with an icon, a title and a line, then its content. */
function Section({
  icon,
  tone,
  title,
  line,
  right,
  children,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  line?: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <IconSquare icon={icon} tone={tone} />
        <View style={{ flex: 1 }}>
          <Text weight="bold" size={type.cardTitle} color={colors.text}>
            {title}
          </Text>
          {line ? (
            <Text size={type.helper} color={colors.secondary}>
              {line}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
      {children}
    </Card>
  );
}

/** A text box with the same teal focus edge as the rest of the app. */
function Box({ style, ...rest }: TextInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.empty}
      {...rest}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[styles.box, focused && styles.boxFocus, style]}
    />
  );
}

/** A Save button that says "Saved" for a moment after it is tapped. */
function SaveButton({ onSave, label = 'Save', disabled }: { onSave: () => void; label?: string; disabled?: boolean }) {
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), 1800);
    return () => clearTimeout(timer);
  }, [done]);

  return (
    <Button
      label={done ? 'Saved' : label}
      icon={done ? Check : undefined}
      kind={done ? 'soft' : 'main'}
      disabled={disabled}
      onPress={() => {
        onSave();
        setDone(true);
      }}
    />
  );
}

/** One of the agency's rules, with a tick when it is met and a cross when it is not. */
function Rule({ ok, title, line }: { ok: boolean; title: string; line: string }) {
  const c = ok ? tones.green : tones.amber;
  return (
    <View style={styles.rule}>
      <View style={[styles.ruleIcon, { backgroundColor: c.bg }]}>
        {ok ? <Check size={15} color={c.fg} strokeWidth={3} /> : <Lock size={14} color={c.fg} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text weight="semibold" size={type.body} color={colors.text}>
          {title}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {line}
        </Text>
      </View>
    </View>
  );
}

/**
 * Clocking in and out. Each button works once and the time it records cannot be changed. The
 * agency's time window and location rule decide whether the button can be used right now.
 */
function ClockCard({ visit: v, today, now }: { visit: Visit; today: Date; now: number }) {
  const router = useRouter();
  const { clockIn, clockOut } = useStore();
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

  const phase = !v.clockIn ? 'in' : !v.clockOut ? 'out' : 'done';
  const gate = phase === 'done' ? null : callWindow(phase, v, today, now);
  const missed = v.status === 'missing_clock_out' || v.status === 'no_clock_in';
  const allowed = !!gate?.ok && located === true;
  const w = agencyRules.windowMinutes;

  return (
    <Section
      icon={Clock}
      tone="teal"
      title="Clock in and out"
      line={phase === 'done' ? 'Both times are recorded.' : 'Each button can be tapped only once.'}
      right={
        v.status === 'in_progress' ? (
          <LiveBadge />
        ) : (
          <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
        )
      }>
      <View style={styles.times}>
        <View style={styles.time}>
          <View style={styles.timeLabel}>
            <LogIn size={14} color={colors.secondary} />
            <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
              Clock in
            </Text>
          </View>
          <Text weight="bold" size={20} color={v.clockIn ? colors.text : colors.empty}>
            {v.clockIn ?? '—'}
          </Text>
        </View>
        <View style={styles.timeRule} />
        <View style={styles.time}>
          <View style={styles.timeLabel}>
            <LogOut size={14} color={colors.secondary} />
            <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
              Clock out
            </Text>
          </View>
          <Text weight="bold" size={20} color={v.clockOut ? colors.text : colors.empty}>
            {v.clockOut ?? '—'}
          </Text>
        </View>
      </View>

      {v.status === 'in_progress' ? <ShiftProgress visit={v} now={now} /> : null}

      {phase === 'done' ? (
        <View style={styles.locked}>
          <Lock size={16} color={colors.tealDark} />
          <Text size={type.helper} color={colors.tealDark} style={{ flex: 1 }}>
            Recorded times cannot be changed here. If one is wrong, tell your agency.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.rules}>
            <Rule ok={!!gate?.ok} title={`Time window (${w} minutes before and after)`} line={gate?.line ?? ''} />
            <Rule
              ok={located === true}
              title="At the client’s home"
              line={
                located === null
                  ? 'Checking your phone’s location…'
                  : located
                    ? 'Location is on. Demo: the distance to the home is not checked.'
                    : 'Location is off, so the app cannot check where you are.'
              }
            />
          </View>

          {located === false ? (
            <Button
              label="Turn on location"
              kind="soft"
              icon={MapPin}
              onPress={async () => setLocated((await askForLocation()).granted)}
            />
          ) : null}

          {missed ? (
            <Button
              label="Fix this clock time"
              icon={Clock}
              kind="soft"
              onPress={() => router.navigate('/time-corrections')}
            />
          ) : (
            <Button
              label={phase === 'in' ? 'Clock in' : 'Clock out'}
              kind={phase === 'in' ? 'main' : 'danger'}
              icon={phase === 'in' ? Play : Square}
              disabled={!allowed}
              onPress={() => (phase === 'in' ? clockIn(v.id) : clockOut(v.id))}
            />
          )}
          <Text size={type.helper} color={colors.secondary} style={{ textAlign: 'center' }}>
            {missed
              ? 'The time window has passed. Send a correction to your agency instead.'
              : allowed
                ? 'You can tap this once. The time cannot be changed afterwards.'
                : 'The button unlocks when both rules above are met.'}
          </Text>
        </>
      )}
    </Section>
  );
}

function AdlCard({ done, onSave }: { done: string[]; onSave: (adls: string[]) => void }) {
  const [picked, setPicked] = useState(done);
  const toggle = (name: string) =>
    setPicked((list) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]));

  return (
    <Section
      icon={ClipboardCheck}
      tone="green"
      title="ADLs"
      line="Tick every activity you completed, then save."
      right={
        <View style={styles.tally}>
          <Text weight="bold" size={type.label} color={colors.tealDark}>
            {picked.length}/{adlList.length}
          </Text>
        </View>
      }>
      <View style={styles.adls}>
        {adlList.map((name) => {
          const on = picked.includes(name);
          return (
            <Tap
              key={name}
              onPress={() => toggle(name)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[styles.adl, on && styles.adlOn]}>
              <View style={[styles.tick, on && styles.tickOn]}>
                {on ? <Check size={13} color={colors.white} strokeWidth={3.5} /> : null}
              </View>
              <Text weight={on ? 'semibold' : 'regular'} size={type.body} color={on ? colors.tealDark : colors.body}>
                {name}
              </Text>
            </Tap>
          );
        })}
      </View>
      <SaveButton label="Save ADLs" onSave={() => onSave(picked)} />
    </Section>
  );
}

function NoteCard({ visit: v, onSave }: { visit: Visit; onSave: (note: string) => void }) {
  const router = useRouter();
  const [text, setText] = useState(v.note ?? '');

  return (
    <Section icon={NotebookPen} tone="purple" title="Notes" line="What happened during the visit.">
      <Box
        value={text}
        onChangeText={setText}
        multiline
        placeholder="For example: helped with bathing and breakfast…"
        accessibilityLabel="Visit note"
        style={styles.note}
      />
      <SaveButton label="Save note" onSave={() => onSave(text)} />
      <PillAction
        icon={Sparkles}
        label="Write it with the AI coach instead"
        onPress={() => router.navigate({ pathname: '/notes', params: { visit: v.id } })}
        style={{ alignSelf: 'stretch' }}
      />
    </Section>
  );
}

/** Whole minutes from typed text, or 0 when it is not a number. */
const whole = (text: string) => Math.max(0, Math.floor(Number(text) || 0));

function BreakCard({ visit: v, onSave }: { visit: Visit; onSave: (change: Partial<Visit>) => void }) {
  const [kind, setKind] = useState<BreakType>(v.breakType ?? breakTypes[0]);
  const [manual, setManual] = useState('');
  const running = v.breakStartedAt != null;
  const at = useSeconds(running);
  const breaks = v.breaks ?? [];
  const total = breaks.reduce((sum, b) => sum + b.minutes, 0);

  const add = (minutes: number) => onSave({ breaks: [...breaks, { type: kind, minutes }] });

  return (
    <Section
      icon={Coffee}
      tone="amber"
      title="Breaks"
      line="Use the timer, or type the minutes."
      right={
        total ? (
          <View style={styles.tally}>
            <Text weight="bold" size={type.label} color={colors.tealDark}>
              {asHours(total)}
            </Text>
          </View>
        ) : null
      }>
      {/* Which kind of break. Locked while the timer runs, so the break keeps the kind it started with. */}
      <View style={styles.kinds}>
        {breakTypes.map((name) => {
          const on = (running ? v.breakType : kind) === name;
          return (
            <Tap
              key={name}
              onPress={running ? undefined : () => setKind(name)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={[styles.kind, on && styles.kindOn]}>
              <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.body}>
                {name}
              </Text>
            </Tap>
          );
        })}
      </View>

      {running ? (
        <View style={styles.timer}>
          <Text weight="bold" size={29} color={colors.text} style={styles.timerText}>
            {asTimer(v.breakStartedAt!, at)}
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            {v.breakType} in progress
          </Text>
        </View>
      ) : null}

      {running ? (
        <Button
          label="Stop break"
          kind="danger"
          icon={Square}
          onPress={() =>
            onSave({
              breaks: [...breaks, { type: v.breakType ?? kind, minutes: minutesSince(v.breakStartedAt!) }],
              breakStartedAt: undefined,
              breakType: undefined,
            })
          }
        />
      ) : (
        <>
          <Button
            label="Start break timer"
            icon={Play}
            onPress={() => onSave({ breakStartedAt: Date.now(), breakType: kind })}
          />
          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text weight="semibold" size={type.label} color={colors.secondary} style={styles.caps}>
              or type it
            </Text>
            <View style={styles.orLine} />
          </View>
          <View style={styles.row}>
            <Box
              value={manual}
              onChangeText={(t) => setManual(t.replace(/[^0-9]/g, '').slice(0, 3))}
              placeholder="Minutes"
              keyboardType="number-pad"
              accessibilityLabel="Break minutes"
              style={{ flex: 1 }}
            />
            <Button
              label="Add break"
              kind="soft"
              disabled={whole(manual) === 0}
              onPress={() => {
                add(whole(manual));
                setManual('');
              }}
              style={{ flex: 1 }}
            />
          </View>
        </>
      )}

      {breaks.length ? (
        <View style={styles.list}>
          {breaks.map((b, i) => (
            <View key={i} style={styles.listRow}>
              <CircleCheck size={16} color={colors.teal} />
              <Text size={type.body} color={colors.body} style={{ flex: 1 }}>
                {b.type}
              </Text>
              <Text weight="semibold" size={type.body} color={colors.text}>
                {asHours(b.minutes)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Section>
  );
}

/** One number to enter and save: miles, or dollars. */
function AmountCard({
  icon,
  tone,
  title,
  line,
  unit,
  unitFirst,
  value,
  onSave,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  line: string;
  unit: string;
  unitFirst?: boolean;
  value?: number;
  onSave: (value: number) => void;
}) {
  const [text, setText] = useState(value != null ? String(value) : '');
  // Digits with at most one decimal point.
  const clean = (t: string) => t.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
  const number = Number(text);
  const unitText = (
    <Text weight="semibold" size={type.body} color={colors.secondary}>
      {unit}
    </Text>
  );

  return (
    <Section icon={icon} tone={tone} title={title} line={line}>
      <View style={styles.row}>
        <View style={styles.amount}>
          {unitFirst ? unitText : null}
          <Box
            value={text}
            onChangeText={(t) => setText(clean(t))}
            placeholder="0"
            keyboardType="decimal-pad"
            accessibilityLabel={title}
            style={styles.amountBox}
          />
          {unitFirst ? null : unitText}
        </View>
        <View style={{ flex: 1 }}>
          <SaveButton onSave={() => onSave(number)} disabled={text === '' || Number.isNaN(number)} />
        </View>
      </View>
    </Section>
  );
}

function TravelCard({ visit: v, onSave }: { visit: Visit; onSave: (change: Partial<Visit>) => void }) {
  const saved = v.travelMinutes ?? 0;
  const [hours, setHours] = useState(saved ? String(Math.floor(saved / 60)) : '');
  const [minutes, setMinutes] = useState(saved ? String(saved % 60) : '');
  const running = v.travelStartedAt != null;
  const at = useSeconds(running);
  const digits = (t: string, max: number) => t.replace(/[^0-9]/g, '').slice(0, max);
  const total = whole(hours) * 60 + whole(minutes);

  return (
    <Section icon={Car} tone="blue" title="Travel time" line="Time spent getting here from your last visit.">
      {running ? (
        <>
          <View style={styles.timer}>
            <Text weight="bold" size={29} color={colors.text} style={styles.timerText}>
              {asTimer(v.travelStartedAt!, at)}
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              Travel timer running
            </Text>
          </View>
          <Button
            label="Stop travel time"
            kind="danger"
            icon={Square}
            onPress={() => onSave({ travelStartedAt: undefined, travelMinutes: minutesSince(v.travelStartedAt!) })}
          />
        </>
      ) : (
        <>
          <View style={styles.row}>
            <View style={styles.amount}>
              <Box
                value={hours}
                onChangeText={(t) => setHours(digits(t, 2))}
                placeholder="0"
                keyboardType="number-pad"
                accessibilityLabel="Travel hours"
                style={styles.amountBox}
              />
              <Text weight="semibold" size={type.body} color={colors.secondary}>
                h
              </Text>
            </View>
            <View style={styles.amount}>
              <Box
                value={minutes}
                onChangeText={(t) => setMinutes(digits(t, 2))}
                placeholder="0"
                keyboardType="number-pad"
                accessibilityLabel="Travel minutes"
                style={styles.amountBox}
              />
              <Text weight="semibold" size={type.body} color={colors.secondary}>
                min
              </Text>
            </View>
          </View>
          <SaveButton label="Save travel time" onSave={() => onSave({ travelMinutes: total })} />
        </>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },
  place: {
    marginTop: 18,
    padding: 16,
    gap: 14,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  placeTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  placeActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

  card: { padding: space.card, gap: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tally: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },

  times: {
    flexDirection: 'row',
    borderRadius: 18,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  time: { flex: 1, padding: 14, gap: 4 },
  timeLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeRule: { width: 1, backgroundColor: colors.border },
  rules: { gap: 12 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ruleIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  locked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
  },

  adls: { gap: 8 },
  adl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  adlOn: { backgroundColor: colors.tealSoft, borderColor: 'rgba(14,163,131,0.4)' },
  tick: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.empty,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickOn: { backgroundColor: colors.teal, borderColor: colors.teal },

  box: {
    ...noOutline,
    minHeight: 52,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.fill,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  boxFocus: { borderColor: colors.teal, backgroundColor: colors.white, boxShadow: '0 0 0 4px rgba(14,163,131,0.14)' },
  note: { minHeight: 110, textAlignVertical: 'top' },

  kinds: { flexDirection: 'row', gap: 8 },
  kind: {
    flex: 1,
    minHeight: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kindOn: { backgroundColor: colors.header, borderColor: colors.header },
  timer: { alignItems: 'center', paddingVertical: 6 },
  timerText: { fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  amount: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  amountBox: { flex: 1, minWidth: 0, fontFamily: fonts.semibold, fontSize: 18 },
  list: { gap: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
