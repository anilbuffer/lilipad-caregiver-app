import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Car,
  Check,
  CircleCheck,
  Activity,
  ClipboardCheck,
  FileWarning,
  PenLine,
  Pill,
  Target,
  Clock,
  Coffee,
  Gauge,
  ChevronDown,
  ChevronRight,
  Lock,
  MapPin,
  Navigation,
  Pause,
  NotebookPen,
  Phone,
  Play,
  Plus,
  Receipt,
  Square,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import {
  Button,
  Card,
  FadeIn,
  IconSquare,
  Message,
  prefersReducedMotion,
  Screen,
  softWhite,
  StatusTag,
  Tap,
  Text,
} from '@/components/ui';
import {
  asHours,
  asTimer,
  callNumber,
  LiveBadge,
  LiveDot,
  minutesSince,
  openInMaps,
  PillAction,
  useNowMinutes,
  useSeconds,
} from '@/components/visit';
import {
  breakTypes,
  formatDay,
  formatRange,
  formatTime,
  statusLabel,
  statusTone,
  type BreakType,
  type Visit,
} from '@/data/mock';
import { demoGoals, demoMeds, services, vitalFields, type ServiceInfo, type VitalKey } from '@/data/services';
import { askForLocation, locationAllowed } from '@/location';
import { useStore } from '@/store';
import { colors, fonts, headerGradient, noOutline, space, type, type Tone } from '@/theme';
import { agencyRules, callWindow } from '@/visitRules';

const native = Platform.OS !== 'web';

/**
 * Makes what is inside it bounce once each time `on` changes: a tick landing, a number going up,
 * a time being recorded. It does nothing the first time it is shown.
 */
function Pop({ on, style, children }: { on: unknown; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const [scale] = useState(() => new Animated.Value(1));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (prefersReducedMotion()) return;
    scale.setValue(0.6);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 190, useNativeDriver: native }).start();
  }, [on, scale]);

  return <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>;
}

/** A thin bar that glides to `share` (0 to 1). */
function Bar({ share, dark }: { share: number; dark?: boolean }) {
  const [fill] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      fill.setValue(share);
      return;
    }
    // The width is a layout change, so this one runs in JavaScript and is kept on its own view.
    Animated.spring(fill, { toValue: share, friction: 9, tension: 50, useNativeDriver: false }).start();
  }, [fill, share]);

  return (
    <View style={[styles.bar, dark && styles.barDark]}>
      <Animated.View
        style={[
          styles.barFill,
          dark && styles.barFillDark,
          { width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' }) },
        ]}
      />
    </View>
  );
}

/** A soft ring that breathes out from behind a button, to say "this is ready to tap". */
function Halo({ active, color, children }: { active: boolean; color: string; children: ReactNode }) {
  const [ring] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!active || prefersReducedMotion()) return;
    const pulse = Animated.loop(
      Animated.timing(ring, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: native }),
    );
    pulse.start();
    return () => {
      pulse.stop();
      ring.setValue(0);
    };
  }, [active, ring]);

  return (
    <View>
      {active ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.halo,
            { backgroundColor: color },
            {
              opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
              transform: [
                { scaleX: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) },
                { scaleY: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) },
              ],
            },
          ]}
        />
      ) : null}
      {children}
    </View>
  );
}

/** One slim line: how many of the four things this visit needs are done (clock in, ADLs, note, clock out). */
function Checklist({ visit: v }: { visit: Visit }) {
  // A daily log has no clock, so it counts its tasks, its note and whether it was handed in.
  const steps = v.daily
    ? [(v.adls?.length ?? 0) > 0, !!v.note?.trim(), v.status === 'logged']
    : [!!v.clockIn, (v.adls?.length ?? 0) > 0, !!v.note?.trim(), !!v.clockOut];
  const done = steps.filter(Boolean).length;

  return (
    <View style={styles.progress}>
      <View style={{ flex: 1 }}>
        <Bar share={done / steps.length} />
      </View>
      <Pop on={done}>
        <Text weight="bold" size={type.label} color={colors.tealDark}>
          {done} of {steps.length} done
        </Text>
      </Pop>
    </View>
  );
}

/** Turns its arrow upside down, smoothly, while `open`. */
function Turn({ open, children }: { open: boolean; children: ReactNode }) {
  const [turn] = useState(() => new Animated.Value(open ? 1 : 0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      turn.setValue(open ? 1 : 0);
      return;
    }
    Animated.spring(turn, { toValue: open ? 1 : 0, friction: 8, tension: 90, useNativeDriver: native }).start();
  }, [open, turn]);

  return (
    <Animated.View
      style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
      {children}
    </Animated.View>
  );
}

/** Two or more choices in a track, with a dark pill that slides under the chosen one. */
function Segmented<T extends string>({
  options,
  value,
  onChange,
  locked,
}: {
  options: T[];
  value: T;
  onChange: (next: T) => void;
  /** The choice cannot be changed, for example while a timer is running. */
  locked?: boolean;
}) {
  const index = Math.max(0, options.indexOf(value));
  const [slide] = useState(() => new Animated.Value(index));
  const [width, setWidth] = useState(0);
  // The track has 4 px of padding on each side; the rest is shared equally.
  const each = width ? (width - 8) / options.length : 0;

  useEffect(() => {
    if (prefersReducedMotion()) {
      slide.setValue(index);
      return;
    }
    Animated.spring(slide, { toValue: index, friction: 8, tension: 90, useNativeDriver: native }).start();
  }, [slide, index]);

  return (
    <View
      style={[styles.kinds, locked && styles.kindsLocked]}
      accessibilityRole="radiogroup"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {each ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.kindPill,
            { width: each },
            {
              transform: [
                {
                  translateX: slide.interpolate({
                    inputRange: [0, Math.max(1, options.length - 1)],
                    outputRange: [0, each * Math.max(1, options.length - 1)],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
      {options.map((name) => {
        const on = name === value;
        return (
          <Tap
            key={name}
            onPress={locked ? undefined : () => onChange(name)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on, disabled: !!locked }}
            style={styles.kind}>
            <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.body}>
              {name}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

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
  const { today, updateVisit } = useStore();
  const now = useNowMinutes();
  const save = (change: Partial<Visit>) => updateVisit(v.id, change);
  const info = services[v.line];
  // Which row of the list is open. A running timer opens its own row so it is never hidden.
  const [open, setOpen] = useState<string | null>(
    v.breakStartedAt != null ? 'breaks' : v.travelStartedAt != null ? 'travel' : null,
  );
  const fold = (key: string): Fold => ({
    open: open === key,
    onToggle: () => setOpen((now) => (now === key ? null : key)),
  });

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
      <Checklist visit={v} />

      {/* Which service line this is, and which waiver or benefit pays for it. */}
      <View style={styles.lineRow}>
        <View style={styles.lineTag}>
          <Text weight="bold" size={type.label} color={colors.white}>
            {info.short}
          </Text>
        </View>
        <Text size={type.helper} color={colors.body} style={{ flex: 1 }} numberOfLines={1}>
          {info.name}
        </Text>
        {v.waiver ? (
          <View style={styles.waiverTag}>
            <Text weight="semibold" size={type.label} color={colors.tealDark}>
              {v.waiver === 'CFC' ? 'CFC benefit' : `${v.waiver} waiver`}
            </Text>
          </View>
        ) : null}
      </View>

      {v.daily ? (
        <DailyCard visit={v} onSubmit={() => save({ status: 'logged' })} />
      ) : (
        <ClockCard visit={v} today={today} now={now} />
      )}

      {/* Everything else is one short list. Each row shows what is saved and opens when tapped, one at a time. */}
      <Card style={styles.group}>
        <AdlCard
          key={`adl-${v.id}`}
          info={info}
          fold={fold('adls')}
          done={v.adls ?? []}
          onSave={(adls) => save({ adls })}
        />
        {info.vitals ? (
          <>
            <View style={styles.divider} />
            <VitalsCard key={`vitals-${v.id}`} fold={fold('vitals')} visit={v} onSave={save} />
          </>
        ) : null}
        {info.meds ? (
          <>
            <View style={styles.divider} />
            <PickCard
              fold={fold('meds')}
              icon={Pill}
              tone="blue"
              title="Medications"
              items={demoMeds}
              yes="Given"
              no="Not given"
              value={v.meds ?? {}}
              onChange={(meds) => save({ meds })}
            />
          </>
        ) : null}
        {info.goals ? (
          <>
            <View style={styles.divider} />
            <GoalsCard fold={fold('goals')} done={v.goals ?? []} onChange={(goals) => save({ goals })} />
          </>
        ) : null}
        {info.report ? (
          <>
            <View style={styles.divider} />
            <ReportCard key={`report-${v.id}`} fold={fold('report')} visit={v} report={info.report} onSave={save} />
          </>
        ) : null}
        {info.signOff ? (
          <>
            <View style={styles.divider} />
            <SignOffCard key={`sign-${v.id}`} fold={fold('sign')} visit={v} onSave={save} />
          </>
        ) : null}
        <View style={styles.divider} />
        <NoteCard visit={v} />
        {v.daily ? null : (
          <>
            <View style={styles.divider} />
            <BreakCard fold={fold('breaks')} visit={v} onSave={save} />
          </>
        )}
        <View style={styles.divider} />
        <AmountCard
          key={`miles-${v.id}`}
          fold={fold('miles')}
          icon={Gauge}
          tone="blue"
          title="Mileage"
          unit="miles"
          steps={[1, 5, 10]}
          value={v.miles}
          onSave={(miles) => save({ miles })}
        />
        <View style={styles.divider} />
        <AmountCard
          key={`cost-${v.id}`}
          fold={fold('cost')}
          icon={Receipt}
          tone="amber"
          title="Expenses"
          unit="$"
          unitFirst
          value={v.expenses}
          onSave={(expenses) => save({ expenses })}
        />
        {v.daily ? null : (
          <>
            <View style={styles.divider} />
            <TravelCard key={`travel-${v.id}-${v.travelMinutes ?? 0}`} fold={fold('travel')} visit={v} onSave={save} />
          </>
        )}
      </Card>
    </Screen>
  );
}

/** Whether a row of the list is open, and how to open or close it. */
type Fold = { open: boolean; onToggle: () => void };

/**
 * One row of the visit list: an icon, a title and what is saved so far. Tapping the row opens its
 * content underneath; tapping again closes it.
 */
function Section({
  icon,
  tone,
  title,
  summary,
  done,
  fold,
  link,
  children,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  /** What is saved so far, for example "3/9" or "12 miles". Without it the row says "Add". */
  summary?: string;
  /** Shows a small green tick on the icon once this part of the visit has something saved. */
  done?: boolean;
  fold: Fold;
  /** The row leads to another screen instead of opening in place, so its arrow points right. */
  link?: boolean;
  children: ReactNode;
}) {
  return (
    <View>
      <Tap
        onPress={fold.onToggle}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${summary ?? 'nothing added yet'}`}
        accessibilityState={link ? undefined : { expanded: fold.open }}
        style={styles.rowHead}>
        <View>
          <IconSquare icon={icon} tone={tone} />
          {done ? (
            <Pop on={done} style={styles.doneBadge}>
              <Check size={10} color={colors.white} strokeWidth={4} />
            </Pop>
          ) : null}
        </View>
        <Text weight="bold" size={type.body} color={colors.text} style={{ flex: 1 }}>
          {title}
        </Text>
        {summary ? (
          <Pop on={summary} style={styles.tally}>
            <Text weight="bold" size={type.label} color={colors.tealDark}>
              {summary}
            </Text>
          </Pop>
        ) : (
          <Text weight="semibold" size={type.helper} color={colors.secondary}>
            Add
          </Text>
        )}
        {link ? (
          <ChevronRight size={18} color={colors.secondary} />
        ) : (
          <Turn open={fold.open}>
            <ChevronDown size={18} color={colors.secondary} />
          </Turn>
        )}
      </Tap>
      {fold.open ? <FadeIn style={styles.rowBody}>{children}</FadeIn> : null}
    </View>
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
    // The button gives a small bounce as it turns into "Saved".
    <Pop on={done}>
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
    </Pop>
  );
}

/** One of the agency's rules on one line: a tick when it is met, a lock when it is not. */
function Rule({ ok, title, line }: { ok: boolean; title: string; line: string }) {
  return (
    <View style={styles.rule}>
      <Pop
        on={ok}
        style={[styles.ruleIcon, { backgroundColor: ok ? 'rgba(94,224,181,0.18)' : 'rgba(242,140,111,0.2)' }]}>
        {ok ? (
          <Check size={11} color={colors.mint} strokeWidth={3} />
        ) : (
          <Lock size={10} color={colors.coral} strokeWidth={2.5} />
        )}
      </Pop>
      <Text size={type.helper} color={softWhite} style={{ flex: 1 }}>
        <Text weight="semibold" size={type.helper} color={colors.white}>
          {title}
        </Text>
        {'  '}
        {line}
      </Text>
    </View>
  );
}

/**
 * Clocking in and out, as the dark card at the top of the visit. Each button works once and the
 * time it records cannot be changed. The agency's time window and location rule decide whether the
 * button can be used right now.
 */
function ClockCard({ visit: v, today, now }: { visit: Visit; today: Date; now: number }) {
  const router = useRouter();
  const { updateVisit } = useStore();
  // A break started from this card pauses the visit; the big line then shows the break's timer.
  const paused = v.breakStartedAt != null;
  const at = useSeconds(paused);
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

  // The big line: when the visit starts, how long it has been going, or that it is over.
  const share = phase === 'done' ? 1 : Math.min(1, Math.max(0, (now - v.start) / Math.max(1, v.end - v.start)));
  const big =
    phase === 'done'
      ? 'Finished'
      : phase === 'in'
        ? formatTime(v.start)
        : paused
          ? asTimer(v.breakStartedAt!, at)
          : now < v.start
            ? 'Clocked in'
            : asHours(now - v.start);
  const small =
    phase === 'done'
      ? `${v.clockIn} – ${v.clockOut}`
      : phase === 'in'
        ? 'Planned start'
        : paused
          ? `Visit paused · ${(v.breakType ?? 'Break').toLowerCase()}`
          : now < v.start
            ? `Visit starts at ${formatTime(v.start)}`
            : now < v.end
              ? `into the visit · ${asHours(v.end - now)} left`
              : `into the visit · ${asHours(now - v.end)} past the planned end`;

  return (
    <View style={styles.clock}>
      <LinearGradient {...headerGradient} style={StyleSheet.absoluteFill} />

      <View style={styles.head}>
        <Text weight="medium" size={type.helper} color={softWhite} style={{ flex: 1 }}>
          Clock in and out
        </Text>
        {v.status === 'in_progress' ? (
          <LiveBadge />
        ) : (
          <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
        )}
      </View>

      <View style={styles.clockBig}>
        <Pop on={phase} style={{ alignSelf: 'flex-start' }}>
          <Text weight="semibold" size={34} color={colors.white} style={styles.bigText}>
            {big}
          </Text>
        </Pop>
        <Text size={type.body} color={softWhite}>
          {small}
        </Text>
      </View>

      <Bar share={share} dark />

      {/* Planned times on the left, recorded times on the right of each half. */}
      <View style={styles.times}>
        <View style={styles.time}>
          <Text size={type.label} color={softWhite}>
            Clock in
          </Text>
          {/* The time lands with a bounce the moment it is recorded. */}
          <Pop on={v.clockIn} style={styles.timeValue}>
            <Text weight="semibold" size={17} color={v.clockIn ? colors.white : 'rgba(255,255,255,0.38)'}>
              {v.clockIn ?? '— —'}
            </Text>
          </Pop>
        </View>
        <View style={styles.timeRule} />
        <View style={styles.time}>
          <Text size={type.label} color={softWhite}>
            Clock out
          </Text>
          <Pop on={v.clockOut} style={styles.timeValue}>
            <Text weight="semibold" size={17} color={v.clockOut ? colors.white : 'rgba(255,255,255,0.38)'}>
              {v.clockOut ?? '— —'}
            </Text>
          </Pop>
        </View>
      </View>

      {phase === 'done' ? (
        <FadeIn style={styles.rule}>
          <View style={[styles.ruleIcon, { backgroundColor: 'rgba(94,224,181,0.18)' }]}>
            <Lock size={10} color={colors.mint} strokeWidth={2.5} />
          </View>
          <Text size={type.helper} color={softWhite} style={{ flex: 1 }}>
            Times are locked. If one is wrong, tell your agency.
          </Text>
        </FadeIn>
      ) : (
        <>
          <View style={styles.rules}>
            <Rule ok={!!gate?.ok} title={`${w}-minute window`} line={gate?.line ?? ''} />
            <Rule
              ok={located === true}
              title="Location"
              line={
                located === null
                  ? 'Checking…'
                  : located
                    ? 'On. Demo: distance to the home is not checked.'
                    : 'Off, so the app cannot check where you are.'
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
            // A slow ring breathes behind the button once it can be used.
            <Halo active={allowed} color={colors.white}>
              <Tap
                // Clocking in and out each open their own short screen. That screen checks the time window and
                // location, so this button is never locked: it always leads somewhere that explains.
                onPress={() =>
                  router.navigate({
                    pathname: phase === 'in' ? '/clock-in/[id]' : '/clock-out/[id]',
                    params: { id: v.id },
                  })
                }
                accessibilityLabel={phase === 'in' ? 'Clock in' : 'Clock out'}
                style={styles.clockButton}>
                <View style={[styles.clockButtonIcon, phase === 'out' && { backgroundColor: colors.danger }]}>
                  {phase === 'in' ? (
                    <Play size={12} color={colors.white} fill={colors.white} />
                  ) : (
                    <Square size={10} color={colors.white} fill={colors.white} />
                  )}
                </View>
                <Text weight="semibold" size={16} color={colors.header}>
                  {phase === 'in' ? 'Clock in' : 'Clock out'}
                </Text>
              </Tap>
            </Halo>
          )}
          {phase === 'out' && !missed ? (
            // Pausing starts a break; resuming stops it and adds it to the visit's breaks.
            <Tap
              onPress={() =>
                updateVisit(
                  v.id,
                  paused
                    ? {
                        breaks: [
                          ...(v.breaks ?? []),
                          { type: v.breakType ?? 'Rest break', minutes: minutesSince(v.breakStartedAt!) },
                        ],
                        breakStartedAt: undefined,
                        breakType: undefined,
                      }
                    : { breakStartedAt: Date.now(), breakType: 'Rest break' },
                )
              }
              accessibilityLabel={paused ? 'Resume visit' : 'Pause for a break'}
              style={[styles.pauseButton, paused && styles.pauseButtonOn]}>
              {paused ? (
                <Play size={14} color={colors.header} fill={colors.header} />
              ) : (
                <Pause size={15} color={colors.white} />
              )}
              <Text weight="semibold" size={15} color={paused ? colors.header : colors.white}>
                {paused ? 'Resume visit' : 'Pause for a break'}
              </Text>
            </Tap>
          ) : null}
          <Text size={type.label} color="rgba(255,255,255,0.6)" style={{ textAlign: 'center' }}>
            {missed
              ? 'The time window has passed. Send a correction to your agency instead.'
              : phase === 'in'
                ? 'Next: a short checklist, then you confirm.'
                : 'Next: check the details and confirm.'}
          </Text>
        </>
      )}
    </View>
  );
}

/** What was done during the visit, ticked off in the groups its service line uses. */
function AdlCard({
  info,
  done,
  onSave,
  fold,
}: {
  info: ServiceInfo;
  done: string[];
  onSave: (adls: string[]) => void;
  fold: Fold;
}) {
  const total = info.groups.reduce((sum, g) => sum + g.tasks.length, 0);
  const [picked, setPicked] = useState(done);
  const toggle = (name: string) =>
    setPicked((list) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]));

  return (
    <Section
      icon={ClipboardCheck}
      tone="green"
      title="Care tasks"
      fold={fold}
      done={done.length > 0}
      summary={picked.length ? `${picked.length}/${total}` : undefined}>
      {info.groups.map((group) => (
        <View key={group.title} style={styles.group2}>
          {info.groups.length > 1 ? (
            <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
              {group.title}
            </Text>
          ) : null}
          <View style={styles.adls}>
            {group.tasks.map((name) => {
              const on = picked.includes(name);
              return (
                <Tap
                  key={name}
                  onPress={() => toggle(name)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={[styles.adl, on && styles.adlOn]}>
                  <Pop on={on} style={[styles.tick, on && styles.tickOn]}>
                    {on ? <Check size={11} color={colors.white} strokeWidth={3.5} /> : null}
                  </Pop>
                  <Text
                    weight={on ? 'semibold' : 'regular'}
                    size={type.helper}
                    color={on ? colors.tealDark : colors.body}>
                    {name}
                  </Text>
                </Tap>
              );
            })}
          </View>
        </View>
      ))}
      <SaveButton label="Save care tasks" onSave={() => onSave(picked)} />
    </Section>
  );
}

/** Vital signs, each typed in its own small box. */
function VitalsCard({
  visit: v,
  onSave,
  fold,
}: {
  visit: Visit;
  onSave: (change: Partial<Visit>) => void;
  fold: Fold;
}) {
  const [values, setValues] = useState<Partial<Record<VitalKey, string>>>(v.vitals ?? {});
  const filled = vitalFields.filter((f) => values[f.key]?.trim()).length;
  const saved = vitalFields.filter((f) => v.vitals?.[f.key]?.trim()).length;

  return (
    <Section
      icon={Activity}
      tone="red"
      title="Vital signs"
      fold={fold}
      done={saved > 0}
      summary={filled ? `${filled}/${vitalFields.length}` : undefined}>
      <View style={styles.vitals}>
        {vitalFields.map((f) => (
          <View key={f.key} style={styles.vital}>
            <Text size={type.label} color={colors.secondary} numberOfLines={1}>
              {f.label} · {f.unit}
            </Text>
            <Box
              value={values[f.key] ?? ''}
              onChangeText={(t) => setValues((now) => ({ ...now, [f.key]: t.replace(/[^0-9./]/g, '').slice(0, 7) }))}
              placeholder={f.hint}
              keyboardType="numbers-and-punctuation"
              accessibilityLabel={f.label}
              style={styles.amountBox}
            />
          </View>
        ))}
      </View>
      <SaveButton label="Save vital signs" onSave={() => onSave({ vitals: values })} disabled={filled === 0} />
    </Section>
  );
}

/** A list where each line gets one of two answers, for example a medication: given, or not given. */
function PickCard({
  icon,
  tone,
  title,
  items,
  yes,
  no,
  value,
  onChange,
  fold,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  items: string[];
  yes: string;
  no: string;
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  fold: Fold;
}) {
  const answered = items.filter((name) => value[name]).length;
  return (
    <Section
      icon={icon}
      tone={tone}
      title={title}
      fold={fold}
      done={answered > 0}
      summary={answered ? `${answered}/${items.length}` : undefined}>
      {items.map((name) => (
        <View key={name} style={styles.pick}>
          <Text size={type.helper} color={colors.text} style={{ flex: 1 }}>
            {name}
          </Text>
          {[yes, no].map((answer) => {
            const on = value[name] === answer.toLowerCase();
            const bad = answer === no;
            return (
              <Tap
                key={answer}
                onPress={() => onChange({ ...value, [name]: answer.toLowerCase() })}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${name}: ${answer}`}
                style={[styles.pickChip, on && (bad ? styles.pickChipNo : styles.pickChipYes)]}>
                <Text weight="semibold" size={type.label} color={on ? colors.white : colors.body}>
                  {answer}
                </Text>
              </Tap>
            );
          })}
        </View>
      ))}
    </Section>
  );
}

/** Goals from the person's service plan: tick the ones worked on today. */
function GoalsCard({ done, onChange, fold }: { done: string[]; onChange: (goals: string[]) => void; fold: Fold }) {
  return (
    <Section
      icon={Target}
      tone="purple"
      title="Plan goals"
      fold={fold}
      done={done.length > 0}
      summary={done.length ? `${done.length}/${demoGoals.length}` : undefined}>
      <Text size={type.label} color={colors.secondary}>
        Tick the goals you worked on during this visit.
      </Text>
      {demoGoals.map((goal) => {
        const on = done.includes(goal);
        return (
          <Tap
            key={goal}
            onPress={() => onChange(on ? done.filter((g) => g !== goal) : [...done, goal])}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            style={[styles.goal, on && styles.adlOn]}>
            <Pop on={on} style={[styles.tick, on && styles.tickOn]}>
              {on ? <Check size={11} color={colors.white} strokeWidth={3.5} /> : null}
            </Pop>
            <Text
              weight={on ? 'semibold' : 'regular'}
              size={type.helper}
              color={on ? colors.tealDark : colors.body}
              style={{ flex: 1 }}>
              {goal}
            </Text>
          </Tap>
        );
      })}
    </Section>
  );
}

/** A change-in-condition or incident report: written here and sent once. */
function ReportCard({
  visit: v,
  report,
  onSave,
  fold,
}: {
  visit: Visit;
  report: { title: string; hint: string };
  onSave: (change: Partial<Visit>) => void;
  fold: Fold;
}) {
  const [text, setText] = useState(v.report ?? '');
  return (
    <Section
      icon={FileWarning}
      tone="red"
      title={report.title}
      fold={fold}
      done={!!v.reportSent}
      summary={v.reportSent ? 'Sent' : undefined}>
      <Text size={type.label} color={colors.secondary}>
        {report.hint} Only fill this in if something happened.
      </Text>
      <Box
        value={text}
        onChangeText={setText}
        multiline
        editable={!v.reportSent}
        placeholder="What happened…"
        accessibilityLabel={report.title}
        style={styles.note}
      />
      {v.reportSent ? (
        <Text weight="semibold" size={type.helper} color={colors.tealDark}>
          Sent. Demo: no server is connected, so nobody has received it.
        </Text>
      ) : (
        <Button
          label="Send report"
          kind="danger"
          disabled={!text.trim()}
          onPress={() => onSave({ report: text, reportSent: true })}
        />
      )}
    </Section>
  );
}

/** The client or their authorized representative confirms the visit by typing their name. */
function SignOffCard({
  visit: v,
  onSave,
  fold,
}: {
  visit: Visit;
  onSave: (change: Partial<Visit>) => void;
  fold: Fold;
}) {
  const [name, setName] = useState(v.signedBy ?? '');
  return (
    <Section
      icon={PenLine}
      tone="teal"
      title="Sign-off"
      fold={fold}
      done={!!v.signedBy}
      summary={v.signedBy ? 'Signed' : undefined}>
      <Text size={type.label} color={colors.secondary}>
        The client, or their authorized representative, types their name to confirm this visit took place.
      </Text>
      <Box
        value={name}
        onChangeText={setName}
        placeholder="Full name"
        accessibilityLabel="Name of the person signing"
      />
      <SaveButton label="Confirm sign-off" onSave={() => onSave({ signedBy: name.trim() })} disabled={!name.trim()} />
    </Section>
  );
}

/** The top card for a daily log: there is no clock, only the day and a button to hand the log in. */
function DailyCard({ visit: v, onSubmit }: { visit: Visit; onSubmit: () => void }) {
  const sent = v.status === 'logged';
  const tasks = v.adls?.length ?? 0;
  return (
    <View style={styles.clock}>
      <LinearGradient {...headerGradient} style={StyleSheet.absoluteFill} />
      <View style={styles.head}>
        <Text weight="medium" size={type.helper} color={softWhite} style={{ flex: 1 }}>
          Daily log
        </Text>
        <StatusTag label={sent ? 'Log submitted' : 'Not submitted'} tone={sent ? 'green' : 'grey'} />
      </View>
      <View style={styles.clockBig}>
        <Text weight="semibold" size={30} color={colors.white} style={styles.bigText}>
          {formatDay(v.day)}
        </Text>
        <Text size={type.body} color={softWhite}>
          {sent
            ? 'Handed in. It can no longer be changed here.'
            : 'No clock in or out. Record the day below, then submit.'}
        </Text>
      </View>
      {sent ? null : (
        <>
          <Tap
            onPress={onSubmit}
            disabled={tasks === 0}
            accessibilityLabel="Submit daily log"
            accessibilityState={{ disabled: tasks === 0 }}
            style={[styles.clockButton, tasks === 0 && { opacity: 0.45 }]}>
            <View style={styles.clockButtonIcon}>
              <Check size={13} color={colors.white} strokeWidth={3.5} />
            </View>
            <Text weight="semibold" size={16} color={colors.header}>
              Submit daily log
            </Text>
          </Tap>
          <Text size={type.label} color="rgba(255,255,255,0.6)" style={{ textAlign: 'center' }}>
            {tasks === 0 ? 'Tick at least one daily support first.' : 'You can submit once for this day.'}
          </Text>
        </>
      )}
    </View>
  );
}

/** The Notes row. It does not open in place: tapping it goes to the Visit notes screen. */
function NoteCard({ visit: v }: { visit: Visit }) {
  const router = useRouter();
  const words = v.note?.trim() ? v.note.trim().split(/\s+/).length : 0;
  const files = v.attachments?.length ?? 0;
  const summary = [
    words ? `${words} ${words === 1 ? 'word' : 'words'}` : '',
    files ? `${files} ${files === 1 ? 'file' : 'files'}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Section
      icon={NotebookPen}
      tone="purple"
      title="Notes"
      link
      fold={{ open: false, onToggle: () => router.navigate({ pathname: '/visit-notes/[id]', params: { id: v.id } }) }}
      done={words > 0 || files > 0}
      summary={summary || undefined}>
      {null}
    </Section>
  );
}

/** Whole minutes from typed text, or 0 when it is not a number. */
const whole = (text: string) => Math.max(0, Math.floor(Number(text) || 0));

function BreakCard({ visit: v, onSave, fold }: { visit: Visit; onSave: (change: Partial<Visit>) => void; fold: Fold }) {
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
      fold={fold}
      done={breaks.length > 0}
      summary={running ? 'Timer on' : total ? asHours(total) : undefined}>
      {/* Which kind of break. Locked while the timer runs, so the break keeps the kind it started with. */}
      <Segmented
        options={breakTypes}
        value={running ? (v.breakType ?? kind) : kind}
        onChange={setKind}
        locked={running}
      />

      {running ? (
        <FadeIn style={styles.timer}>
          <Text weight="bold" size={24} color={colors.text} style={styles.timerText}>
            {asTimer(v.breakStartedAt!, at)}
          </Text>
          <View style={styles.timerLine}>
            <LiveDot color={colors.coral} />
            <Text size={type.helper} color={colors.secondary}>
              {v.breakType} in progress
            </Text>
          </View>
        </FadeIn>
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
          {/* Typing the minutes instead: the number, its unit, and a round button that wakes up once there is a number. */}
          <View style={styles.row}>
            <View style={styles.amount}>
              <Box
                value={manual}
                onChangeText={(t) => setManual(t.replace(/[^0-9]/g, '').slice(0, 3))}
                placeholder="Or type minutes"
                keyboardType="number-pad"
                accessibilityLabel="Break minutes"
                style={styles.amountBox}
              />
              <Text weight="semibold" size={type.body} color={colors.secondary}>
                min
              </Text>
            </View>
            <Pop on={whole(manual) > 0}>
              <Tap
                onPress={() => {
                  add(whole(manual));
                  setManual('');
                }}
                disabled={whole(manual) === 0}
                accessibilityLabel="Add break"
                accessibilityState={{ disabled: whole(manual) === 0 }}
                style={[styles.addButton, whole(manual) === 0 && styles.addButtonOff]}
                pressedStyle={{ backgroundColor: colors.tealDark }}>
                <Plus size={18} color={whole(manual) === 0 ? colors.secondary : colors.white} strokeWidth={2.5} />
                <Text weight="semibold" size={15} color={whole(manual) === 0 ? colors.secondary : colors.white}>
                  Add
                </Text>
              </Tap>
            </Pop>
          </View>
        </>
      )}

      {breaks.length ? (
        <View style={styles.list}>
          {breaks.map((b, i) => (
            // Each break slides in as it is added.
            <FadeIn key={i} style={styles.listRow}>
              <CircleCheck size={16} color={colors.teal} />
              <Text size={type.body} color={colors.body} style={{ flex: 1 }}>
                {b.type}
              </Text>
              <Text weight="semibold" size={type.body} color={colors.text}>
                {asHours(b.minutes)}
              </Text>
            </FadeIn>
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
  unit,
  unitFirst,
  steps,
  value,
  onSave,
  fold,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  unit: string;
  unitFirst?: boolean;
  /** Quick buttons that add this much to the number, for example +1, +5, +10 miles. */
  steps?: number[];
  value?: number;
  onSave: (value: number) => void;
  fold: Fold;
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
    <Section
      icon={icon}
      tone={tone}
      title={title}
      fold={fold}
      done={value != null}
      summary={value != null ? (unitFirst ? `${unit}${value}` : `${value} ${unit}`) : undefined}>
      {steps ? (
        <View style={styles.quick}>
          {steps.map((n) => (
            <Tap
              key={n}
              onPress={() => setText(String(Math.round(((Number(text) || 0) + n) * 10) / 10))}
              accessibilityLabel={`Add ${n} ${unit}`}
              style={styles.quickChip}
              pressedStyle={{ backgroundColor: colors.tealSoft }}>
              <Text weight="bold" size={type.helper} color={colors.tealDark}>
                +{n}
              </Text>
            </Tap>
          ))}
        </View>
      ) : null}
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

function TravelCard({
  visit: v,
  onSave,
  fold,
}: {
  visit: Visit;
  onSave: (change: Partial<Visit>) => void;
  fold: Fold;
}) {
  const saved = v.travelMinutes ?? 0;
  const [hours, setHours] = useState(saved ? String(Math.floor(saved / 60)) : '');
  const [minutes, setMinutes] = useState(saved ? String(saved % 60) : '');
  const running = v.travelStartedAt != null;
  const at = useSeconds(running);
  const digits = (t: string, max: number) => t.replace(/[^0-9]/g, '').slice(0, max);
  const total = whole(hours) * 60 + whole(minutes);

  return (
    <Section
      icon={Car}
      tone="blue"
      title="Travel time"
      fold={fold}
      done={saved > 0}
      summary={running ? 'Timer on' : saved > 0 ? asHours(saved) : undefined}>
      {running ? (
        <>
          <FadeIn style={styles.timer}>
            <Text weight="bold" size={24} color={colors.text} style={styles.timerText}>
              {asTimer(v.travelStartedAt!, at)}
            </Text>
            <View style={styles.timerLine}>
              <LiveDot />
              <Text size={type.helper} color={colors.secondary}>
                Travel timer running
              </Text>
            </View>
          </FadeIn>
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
            <View style={{ flex: 1 }}>
              <SaveButton onSave={() => onSave({ travelMinutes: total })} />
            </View>
          </View>
        </>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },
  place: {
    marginTop: 12,
    padding: 12,
    gap: 10,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  placeTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  placeActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

  card: { padding: space.card, gap: 12 },
  lineRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 },
  lineTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.header },
  waiverTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },
  group2: { gap: 8 },
  vitals: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  vital: { width: '47%', flexGrow: 1, gap: 4 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pickChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickChipYes: { backgroundColor: colors.teal, borderColor: colors.teal },
  pickChipNo: { backgroundColor: colors.danger, borderColor: colors.danger },
  goal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 },
  group: { paddingHorizontal: space.card, paddingVertical: 4 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  // The opened part of a row sits in a soft tray, so it reads as belonging to that row.
  rowBody: {
    gap: 12,
    padding: 12,
    marginBottom: 14,
    borderRadius: 18,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tally: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },

  clock: {
    padding: 20,
    gap: 16,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: colors.header,
    boxShadow: '0 16px 32px rgba(11,59,60,0.24)',
  },
  clockBig: { gap: 2 },
  bigText: { fontVariant: ['tabular-nums'], letterSpacing: -0.8, lineHeight: 40 },
  times: {
    flexDirection: 'row',
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  time: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, gap: 2 },
  timeRule: { width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.18)' },
  rules: { gap: 10 },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  ruleIcon: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  clockButton: {
    minHeight: 52,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.white,
    boxShadow: '0 8px 20px rgba(0,0,0,0.22)',
  },
  pauseButton: {
    minHeight: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  pauseButtonOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  clockButtonIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.teal,
  },

  adls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  adl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 42,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: 21,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  adlOn: { backgroundColor: colors.tealSoft, borderColor: 'rgba(14,163,131,0.4)' },
  tick: {
    width: 20,
    height: 20,
    borderRadius: 7,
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
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  boxFocus: { borderColor: colors.teal, backgroundColor: colors.white, boxShadow: '0 0 0 4px rgba(14,163,131,0.14)' },
  note: { minHeight: 84, textAlignVertical: 'top' },

  kinds: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 999,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kindsLocked: { opacity: 0.7 },
  kindPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 999,
    backgroundColor: colors.header,
    boxShadow: '0 4px 10px rgba(11,59,60,0.25)',
  },
  kind: { flex: 1, minHeight: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  timerLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  quick: { flexDirection: 'row', gap: 8 },
  quickChip: {
    minWidth: 54,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.3)',
  },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: colors.teal },
  barDark: { height: 4, backgroundColor: 'rgba(255,255,255,0.16)' },
  barFillDark: { backgroundColor: colors.mint },
  halo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 999 },
  doneBadge: {
    position: 'absolute',
    right: -5,
    bottom: -5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.teal,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeValue: { alignSelf: 'flex-start' },
  timer: {
    alignItems: 'center',
    gap: 2,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timerText: { fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  addButton: {
    height: 52,
    paddingLeft: 16,
    paddingRight: 20,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.teal,
    boxShadow: '0 8px 16px rgba(14,163,131,0.28)',
  },
  addButtonOff: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, boxShadow: 'none' },
  amount: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  amountBox: { flex: 1, minWidth: 0, fontFamily: fonts.semibold, fontSize: 18 },
  list: { gap: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
