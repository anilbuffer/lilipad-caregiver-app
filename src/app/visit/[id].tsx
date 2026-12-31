import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Ban,
  HandHeart,
  CalendarX2,
  History,
  TriangleAlert,
  Siren,
  Car,
  Check,
  CircleCheck,
  Activity,
  ClipboardCheck,
  FileWarning,
  PenLine,
  Wallet,
  Pill,
  Target,
  Clock,
  Coffee,
  Gauge,
  Lock,
  MapPin,
  Navigation,
  Pause,
  NotebookPen,
  Phone,
  Play,
  Plus,
  Send,
  ShieldCheck,
  Smartphone,
  Square,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { SignatureImage } from '@/components/SignaturePad';
import {
  Button,
  FadeIn,
  GoChevrons,
  Message,
  prefersReducedMotion,
  Screen,
  softWhite,
  StatusTag,
  Tap,
  Text,
} from '@/components/ui';
import { Badge, Chevron, DoneMark, FLOAT, Group, LinkChip, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Lead, Panel, StepList, StepStrip, TimePill } from '@/components/Panels';
import { PlanBody } from '@/components/PlanBody';
import {
  asHours,
  asTimer,
  Avatar,
  callNumber,
  LiveBadge,
  LiveDot,
  minutesSince,
  useNowMinutes,
  useSeconds,
} from '@/components/visit';
import {
  breakTypes,
  callOffReasons,
  formatClock,
  formatDay,
  officePhone,
  pastNotes,
  type CallOff,
  formatRange,
  formatTime,
  sameDay,
  statusLabel,
  statusTone,
  type BreakType,
  type HelpLevel,
  type MedEntry,
  type IncidentSeverity,
  type TaskMark,
  type TaskStatus,
  type Visit,
} from '@/data/mock';
import { careName, services, vitalFields, type VitalKey } from '@/data/services';
import { goalsFor } from '@/data/carePlans';
import { askForLocation, locationAllowed } from '@/location';
import { AddressReveal, useAddressGate } from '@/components/AddressGate';
import { evvRecord, isConfidential, listAddress, type AddressOverride } from '@/data/confidential';
import { useStore } from '@/store';
import { colors, fonts, headerGradient, noOutline, space, tones, type, type Tone } from '@/theme';
import { agencyRules, callWindow, evvExceptions, taskMarks } from '@/visitRules';
import { doseAnswered, pendingItems, templateFor, type Pending, type VisitTemplate } from '@/visitTemplate';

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

/** One visit: clock in and out, and the record its template asks for (see visitTemplate). */
export default function VisitScreen() {
  const { id, open } = useLocalSearchParams<{ id: string; open?: string }>();
  const { visits } = useStore();
  const visit = visits.find((v) => v.id === id);

  if (!visit) {
    return (
      <Screen back eyebrow="Visit" title="Visit not found">
        <Message icon={X} tone="red" title="This visit could not be opened." line="Go back and pick it again." />
      </Screen>
    );
  }
  return <VisitBody visit={visit} startOpen={open} />;
}

function VisitBody({ visit: v, startOpen }: { visit: Visit; startOpen?: string }) {
  const { today, updateVisit, me, addressOverrides, chartingBlock } = useStore();
  // The address goes through the gate: masked for a confidential client until it is revealed.
  const place = useAddressGate(v.client, v.address);
  const now = useNowMinutes();
  const router = useRouter();
  const save = (change: Partial<Visit>) => updateVisit(v.id, change);
  const info = services[v.line];
  // What this visit shows and asks for: set by its service, the kind of visit and the client's plan.
  const t = templateFor(v);
  const pending = pendingItems(v);
  // Rows are marked "Required" while the record is being made: during the visit, or on an open daily log.
  const recording = v.daily ? v.status !== 'logged' : v.status === 'in_progress';
  const owes = (key: Pending['key']) => recording && pending.some((p) => p.key === key);
  // Which row of the list has its sheet open.
  const [open, setOpen] = useState<string | null>(startOpen ?? null);
  const fold = (key: string): Fold => ({
    open: open === key,
    onToggle: () => setOpen((now) => (now === key ? null : key)),
  });

  // The two sides of a visit: what to record today, and the person's care plan to read.
  const [tab, setTab] = useState<VisitTab>('details');

  const first = v.client.split(' ')[0];
  const headline =
    v.status === 'in_progress'
      ? `You are with ${first} now.`
      : v.status === 'scheduled'
        ? v.daily
          ? `Daily log for ${first}.`
          : `Visit with ${first} at ${formatTime(v.start)}.`
        : v.callOff
          ? v.callOff.by === 'client'
            ? `${first} cancelled this visit.`
            : 'You called off this visit.'
          : `Your visit with ${first}.`;
  const exceptions = evvExceptions(v);
  // A called-off visit has nothing to record: it shows why, and how to undo it.
  const record = tab === 'details' && !v.callOff;

  // Who the visit is with, in the middle of the header, then the two tabs.
  const hero = (
    <View style={styles.heroStack}>
      <View style={styles.who}>
        <View style={styles.whoRing}>
          <Avatar name={v.client} size={72} />
        </View>
        <Text
          weight="bold"
          size={16}
          color={colors.white}
          style={styles.whoName}
          accessibilityRole="header"
          numberOfLines={1}>
          {v.client}
        </Text>
      </View>
      <HeroTabs value={tab} onChange={setTab} />
    </View>
  );

  return (
    <Screen back art="bloom" hero={hero} footer={visitFooter(v, router, save, t, pending, chartingBlock?.title)}>
      {tab === 'plan' ? <PlanBody key="plan" summary name={v.client} lines={[v.line]} /> : null}

      {/* How the visit stands, in one sentence, like the Schedule tab says the day. */}
      {tab === 'details' ? (
        <View key="say" style={styles.say}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text weight="bold" size={14} color={colors.text} style={styles.sayLine}>
              {headline}
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              {formatDay(v.day)} · {v.daily ? 'All day' : formatRange(v)}
            </Text>
          </View>
          <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
        </View>
      ) : null}

      {/* Anything about this visit that did not go by the schedule, which the office also sees. */}
      {tab === 'details' && exceptions.length ? (
        <View key="evv" style={styles.pastFlag}>
          <TriangleAlert size={17} color={tones.amber.fg} strokeWidth={2.2} />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="semibold" size={type.helper} color={colors.text}>
              EVV exception: {exceptions.join(', ').toLowerCase()}
            </Text>
            <Text size={type.label} color={colors.secondary}>
              {v.unscheduled
                ? v.unscheduled.approval === 'pending'
                  ? `${v.unscheduled.reason}. Waiting for your agency’s approval since ${v.unscheduled.sentAt}.`
                  : `${v.unscheduled.reason}. Approved by your agency.`
                : 'Your office can see this and will follow up.'}
            </Text>
          </View>
        </View>
      ) : null}

      {/* The care to give, who pays for it, where it is and how to reach them. */}
      {tab === 'details' ? (
        <View key="facts" style={styles.facts}>
          <FactRow icon={HandHeart} label="Service" value={careName(v.service)} />
          <View style={styles.factRule} />
          <FactRow
            icon={Wallet}
            label="Program"
            value={
              v.waiver === info.short
                ? `${info.name} (${info.short})`
                : v.waiver
                  ? `${info.short} · ${v.waiver} waiver`
                  : info.short
            }
          />
          <View style={styles.factRule} />
          <FactRow icon={MapPin} label="Address" value={place.text}>
            <Tap
              onPress={place.directions}
              disabled={!place.allow.ok}
              accessibilityLabel="Open in Maps"
              hitSlop={6}
              style={styles.factButton}
              pressedStyle={{ backgroundColor: colors.tealSoft }}>
              <Navigation size={17} color={place.allow.ok ? colors.tealDark : colors.empty} strokeWidth={2.2} />
            </Tap>
          </FactRow>
          {place.confidential ? (
            <View style={styles.factGate}>
              <AddressReveal gate={place} />
            </View>
          ) : null}
          {v.phone ? (
            <>
              <View style={styles.factRule} />
              <FactRow icon={Phone} label="Phone" value={v.phone}>
                <Tap
                  onPress={() => callNumber(v.phone!)}
                  accessibilityLabel={`Call ${v.client}`}
                  hitSlop={6}
                  style={styles.factButton}
                  pressedStyle={{ backgroundColor: colors.tealSoft }}>
                  <Phone size={17} color={colors.tealDark} strokeWidth={2.2} />
                </Tap>
              </FactRow>
            </>
          ) : null}
        </View>
      ) : null}

      {tab !== 'details' ? null : v.callOff ? (
        <CalledOff visit={v} onUndo={() => save({ status: 'scheduled', callOff: undefined })} />
      ) : v.daily ? (
        <DailyCard visit={v} />
      ) : (
        <View>
          <ClockCard visit={v} today={today} now={now} />
        </View>
      )}

      {/* What earlier visits found, to read before starting. */}
      {tab === 'details' ? <SectionLabel>From earlier visits</SectionLabel> : null}
      {tab === 'details' ? (
        <View key="past" style={styles.group}>
          <PastNotesCard fold={fold('past')} visit={v} me={me.name} notes={!!t.notes} />
        </View>
      ) : null}

      {/* Everything else is one short list. Each row shows what is saved and opens a sheet to fill it in. */}
      {record ? (
        <SectionLabel>
          {recording && pending.length ? `Visit record · ${pending.length} required left` : 'Visit record'}
        </SectionLabel>
      ) : null}
      {record ? (
        <View key="record" style={styles.group}>
          {/* Skilled care records ADLs, unskilled care records Tasks: one list, set for this client. */}
          {t.groups.length ? (
            <CareCard
              key={`care-${v.id}`}
              template={t}
              fold={fold('tasks')}
              visit={v}
              onSave={save}
              required={owes('tasks')}
            />
          ) : null}
          {t.vitals ? (
            <VitalsCard
              key={`vitals-${v.id}`}
              fold={fold('vitals')}
              visit={v}
              onSave={save}
              required={owes('vitals')}
            />
          ) : null}
          {/* A reminder is only confirmed. A medication that is given is logged with its time. */}
          {t.meds ? (
            <MedsCard
              key={`meds-${v.id}`}
              template={t}
              fold={fold('meds')}
              visit={v}
              onSave={save}
              required={owes('meds')}
            />
          ) : null}
          {t.goals ? (
            <GoalsCard
              fold={fold('goals')}
              goals={goalsFor(v.client)}
              done={v.goals ?? []}
              required={owes('goals')}
              onChange={(goals) => save({ goals })}
            />
          ) : null}
          {/* Care notes, with dictation and the note coach, only where the service asks for them. */}
          {t.notes ? <NoteCard visit={v} due={t.notes} required={owes('note')} /> : null}
          {t.signOff && (v.confirmation || (v.clockIn && !v.clockOut)) ? (
            <ConfirmationCard fold={fold('sign')} visit={v} template={t} onSave={save} />
          ) : null}
          {/* What the state is sent for a client whose address is confidential: never the real location. */}
          {isConfidential(v.client) && !v.daily ? (
            <EvvCard fold={fold('evv')} visit={v} override={addressOverrides[v.client]} />
          ) : null}
          {/* Breaks and mileage are switched on per service by office staff. */}
          {t.breaks ? <BreakCard fold={fold('breaks')} visit={v} onSave={save} /> : null}
          {t.mileage ? (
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
          ) : null}
          {t.mileage && !v.daily ? (
            <TravelCard key={`travel-${v.id}-${v.travelMinutes ?? 0}`} fold={fold('travel')} visit={v} onSave={save} />
          ) : null}
        </View>
      ) : null}

      {/* Anything that went wrong has its own row, on every visit. */}
      {record ? <SectionLabel>Something happened?</SectionLabel> : null}
      {record ? (
        <View key="incident" style={styles.group}>
          {v.status === 'scheduled' && !v.daily && !v.clockIn ? (
            <CallOffCard key={`off-${v.id}`} fold={fold('off')} visit={v} now={now} today={today} onSave={save} />
          ) : null}
          <IncidentCard
            key={`incident-${v.id}`}
            fold={fold('incident')}
            visit={v}
            hint={info.report?.hint}
            onSave={save}
          />
        </View>
      ) : null}
    </Screen>
  );
}

type VisitTab = 'details' | 'plan';
const VISIT_TABS: { key: VisitTab; label: string }[] = [
  { key: 'details', label: 'Visit details' },
  { key: 'plan', label: 'Care plan' },
];

/** The two tabs on the header: a white pill glides under the chosen one. */
function HeroTabs({ value, onChange }: { value: VisitTab; onChange: (next: VisitTab) => void }) {
  const index = value === 'plan' ? 1 : 0;
  const [slide] = useState(() => new Animated.Value(index));
  const [width, setWidth] = useState(0);
  // The track has 4 px of padding on each side; the rest is shared equally.
  const each = width ? (width - 8) / 2 : 0;

  useEffect(() => {
    if (prefersReducedMotion()) {
      slide.setValue(index);
      return;
    }
    Animated.spring(slide, { toValue: index, friction: 9, tension: 70, useNativeDriver: native }).start();
  }, [slide, index]);

  return (
    <View style={styles.heroTabs} accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {each ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.heroTabPill,
            { width: each },
            { transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, each] }) }] },
          ]}
        />
      ) : null}
      {VISIT_TABS.map((t) => {
        const on = t.key === value;
        return (
          <Tap
            key={t.key}
            onPress={() => onChange(t.key)}
            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: on }}
            style={styles.heroTab}>
            <Text weight="semibold" size={type.body} color={on ? colors.header : 'rgba(255,255,255,0.86)'}>
              {t.label}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

/** One plain row of the visit: a small label, the value under it, and one thing to do on the right. */
function FactRow({
  icon: Icon,
  label,
  value,
  children,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  children?: ReactNode;
}) {
  return (
    <View style={styles.fact}>
      <View style={styles.factIcon}>
        <Icon size={17} color={colors.tealDark} strokeWidth={2.2} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text size={type.label} color={colors.secondary}>
          {label}
        </Text>
        <Text weight="semibold" size={type.body} color={colors.text} numberOfLines={2}>
          {value}
        </Text>
      </View>
      {children}
    </View>
  );
}

/** Whether a row's sheet is open, and how to open or close it. */
type Fold = { open: boolean; onToggle: () => void };

const CALL_OFF_SIDES: { key: CallOff['by']; title: string; line: string }[] = [
  { key: 'caregiver', title: 'I cannot make it', line: 'Sick, an emergency, car trouble' },
  { key: 'client', title: 'The client cancelled', line: 'Not home, in hospital, said no' },
];

/**
 * Calling off a visit that has not started. It can come from either side: the caregiver cannot
 * make it, or the client does not want or cannot have the visit. Either way the agency is told.
 */
function CallOffCard({
  visit: v,
  now,
  today,
  onSave,
  fold,
}: {
  visit: Visit;
  now: number;
  today: Date;
  onSave: (change: Partial<Visit>) => void;
  fold: Fold;
}) {
  const [by, setBy] = useState<CallOff['by'] | null>(null);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const first = v.client.split(' ')[0];
  // Short notice: the office needs a call too, so it can find cover in time.
  const soon = sameDay(v.day, today) && v.start - now < 120;
  const needsNote = reason === 'Other' && !note.trim();
  const ready = !!by && !!reason && !needsNote;

  return (
    <Section
      icon={CalendarX2}
      tone="amber"
      title="Call off this visit"
      fold={fold}
      empty="You or the client cannot do it">
      <Lead
        icon={CalendarX2}
        tone="amber"
        title="Only when the visit cannot happen"
        line="Your agency is told straight away."
      />

      <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
        Who is calling off?
      </Text>
      <View style={styles.offSides} accessibilityRole="radiogroup">
        {CALL_OFF_SIDES.map((s) => {
          const on = by === s.key;
          return (
            <Tap
              key={s.key}
              onPress={() => {
                setBy(s.key);
                setReason('');
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={s.title}
              style={[styles.offSide, on && styles.offSideOn]}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text weight="bold" size={type.body} color={on ? colors.white : colors.text}>
                  {s.title}
                </Text>
                <Text size={type.helper} color={on ? 'rgba(255,255,255,0.8)' : colors.secondary}>
                  {s.line}
                </Text>
              </View>
              <View style={[styles.offDot, on && styles.offDotOn]}>
                {on ? <Check size={13} color={colors.header} strokeWidth={3.4} /> : null}
              </View>
            </Tap>
          );
        })}
      </View>

      {by ? (
        <>
          <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
            Why?
          </Text>
          <View style={styles.adls} accessibilityRole="radiogroup">
            {callOffReasons[by].map((r) => {
              const on = r === reason;
              return (
                <Tap
                  key={r}
                  onPress={() => setReason(r)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`Reason: ${r}`}
                  style={[styles.incType, on && styles.incTypeOn]}>
                  <Text weight={on ? 'bold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
                    {r}
                  </Text>
                </Tap>
              );
            })}
          </View>
          <Box
            value={note}
            onChangeText={setNote}
            placeholder={reason === 'Other' ? 'Say what happened' : 'Add a note (optional)'}
            accessibilityLabel="Note about the call off"
          />
        </>
      ) : null}

      {soon || (by === 'client' && reason === 'In hospital') ? (
        <View style={styles.pastFlag}>
          <TriangleAlert size={17} color={tones.amber.fg} strokeWidth={2.2} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            {soon
              ? 'This visit starts in under 2 hours. Call the office as well, so they can find cover.'
              : `Call the office as well, so they know ${first} is in hospital.`}
          </Text>
          <LinkChip label="Call" onPress={() => callNumber(officePhone)} />
        </View>
      ) : null}

      <Button
        label="Call off visit"
        kind="danger"
        icon={CalendarX2}
        disabled={!ready}
        onPress={() => {
          if (!by) return;
          fold.onToggle();
          onSave({
            status: by === 'client' ? 'client_cancelled' : 'called_off',
            callOff: { by, reason, note: note.trim() || undefined, sentAt: formatClock(new Date()) },
          });
        }}
      />
      <Text size={type.helper} color={colors.secondary} style={{ textAlign: 'center' }}>
        {ready
          ? 'You can undo this from the visit if things change.'
          : needsNote
            ? 'Say what happened to send.'
            : 'Choose who is calling off and why.'}
      </Text>
    </Section>
  );
}

/** A visit that was called off: who by, why and when, with a way to undo it. */
function CalledOff({ visit: v, onUndo }: { visit: Visit; onUndo: () => void }) {
  const off = v.callOff!;
  const first = v.client.split(' ')[0];
  return (
    <View style={styles.incSent}>
      <View style={styles.pastTop}>
        <Badge icon={CalendarX2} tone={off.by === 'client' ? 'grey' : 'amber'} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="bold" size={type.cardTitle} color={colors.text}>
            {off.by === 'client' ? 'Cancelled by the client' : 'Called off by you'}
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            Sent to your agency at {off.sentAt}
          </Text>
        </View>
      </View>
      <Fact label="Reason" value={off.reason} />
      {off.note ? <Fact label="Note" value={off.note} /> : null}
      <Text size={type.helper} color={colors.body}>
        {off.by === 'client'
          ? 'You do not need to go. Your agency will tell you if anything changes.'
          : 'Your agency will look for someone to cover. Call the office if it is urgent.'}
      </Text>
      <View style={styles.offFoot}>
        <LinkChip label="Call the office" onPress={() => callNumber(officePhone)} />
        <LinkChip label={off.by === 'client' ? `${first} wants the visit` : 'I can make it'} onPress={onUndo} />
      </View>
      <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
        Demo: no agency is connected, so nobody has been told.
      </Text>
    </View>
  );
}

/**
 * The last care notes for this person, newest first. Anything the last caregivers flagged is shown
 * on the visit itself, so it is seen without opening the list.
 */
/**
 * What earlier visits found. The handover flag is shown on every service; the care notes themselves
 * only where the service keeps care notes.
 */
function PastNotesCard({
  visit: v,
  me,
  fold,
  notes: withNotes,
}: {
  visit: Visit;
  me: string;
  fold: Fold;
  notes: boolean;
}) {
  const notes = pastNotes(v, me);
  const flagged = notes.find((n) => n.flag);
  return (
    <>
      {flagged ? (
        <View style={styles.pastFlag}>
          <TriangleAlert size={17} color={tones.amber.fg} strokeWidth={2.2} />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="semibold" size={type.helper} color={colors.text}>
              {flagged.flag}
            </Text>
            <Text size={type.label} color={colors.secondary}>
              {flagged.by === me ? 'You' : flagged.by} · {formatDay(flagged.day)}
            </Text>
          </View>
        </View>
      ) : null}
      {!withNotes ? null : (
        <Section
          icon={History}
          tone="purple"
          title="Past care notes"
          fold={fold}
          empty={`${notes.length} notes · last on ${formatDay(notes[0].day)}`}>
          <Lead
            icon={History}
            tone="purple"
            title={`How ${v.client.split(' ')[0]} has been`}
            line="Read these before you start."
          />
          {notes.map((n) => (
            <View key={n.id} style={styles.past}>
              <View style={styles.pastTop}>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text weight="bold" size={type.body} color={colors.text}>
                    {formatDay(n.day)}
                  </Text>
                  <Text size={type.label} color={colors.secondary}>
                    {n.hours} · {n.by === me ? 'You' : n.by}
                  </Text>
                </View>
              </View>
              {n.flag ? (
                <View style={styles.pastHeads}>
                  <TriangleAlert size={14} color={tones.amber.fg} />
                  <Text weight="semibold" size={type.helper} color={tones.amber.fg} style={{ flex: 1 }}>
                    {n.flag}
                  </Text>
                </View>
              ) : null}
              <Text size={type.body} color={colors.body} style={{ lineHeight: 19 }}>
                {n.text}
              </Text>
            </View>
          ))}
          <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
            Demo: these notes are made up. Past notes cannot be changed here.
          </Text>
        </Section>
      )}
    </>
  );
}

/**
 * One row of the visit list: an icon, a title and what is saved so far. Tapping the row slides a
 * sheet up from the bottom with the row's content, so the list itself never grows.
 */
function Section({
  icon: Icon,
  tone,
  title,
  summary,
  done,
  fold,
  link,
  empty,
  required,
  children,
}: {
  /** Must be finished before the visit can be closed. Shown until the row is done. */
  required?: boolean;
  /** What the row says while nothing is saved. */
  empty?: string;
  icon: LucideIcon;
  /** The pastel of the row's badge. */
  tone?: Tone;
  title: string;
  /** What is saved so far, for example "3/9" or "12 miles". Without it the row says "Add". */
  summary?: string;
  /** Turns the icon teal once this part of the visit has something saved. */
  done?: boolean;
  fold: Fold;
  /** The row leads to another screen instead of opening a sheet. */
  link?: boolean;
  children: ReactNode;
}) {
  return (
    <View>
      <Tap
        onPress={fold.onToggle}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${summary ?? 'nothing added yet'}`}
        style={styles.rowHead}
        pressedStyle={{ backgroundColor: colors.tealRow }}>
        <Badge icon={Icon} tone={tone ?? 'teal'} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text weight="semibold" size={13} color={colors.text} numberOfLines={1}>
            {title}
          </Text>
          <Pop on={summary}>
            <Text
              weight={summary ? 'semibold' : 'regular'}
              size={type.helper}
              color={summary ? colors.tealDark : colors.secondary}
              numberOfLines={1}>
              {summary ?? empty ?? (link ? 'Tap to open' : 'Nothing added yet')}
            </Text>
          </Pop>
        </View>
        {required && !done ? (
          <View style={styles.must}>
            <Text weight="bold" size={10} color={tones.amber.fg} style={styles.caps}>
              Required
            </Text>
          </View>
        ) : null}
        {done ? <DoneMark /> : <Chevron />}
      </Tap>
      {link ? null : (
        <Sheet
          open={fold.open}
          onClose={fold.onToggle}
          title={title}
          icon={Icon}
          tone={tone ?? 'teal'}
          line={summary ? `Saved so far: ${summary}` : (empty ?? 'Nothing added yet')}>
          {children}
        </Sheet>
      )}
    </View>
  );
}

/** The one main action for the visit, shown in the bar at the bottom of the screen. */
function visitFooter(
  v: Visit,
  router: ReturnType<typeof useRouter>,
  save: (change: Partial<Visit>) => void,
  t: VisitTemplate,
  pending: Pending[],
  hold?: string,
): ReactNode {
  if (v.daily) {
    if (v.status === 'logged') return null;
    // The log is handed in once, so everything it requires has to be there first.
    // Overdue required training holds charting: the log can be filled in, but not handed in.
    if (hold && !pending.length) {
      return (
        <Dock
          icon={ClipboardCheck}
          warn
          label="Charting is on hold"
          value={hold}
          action="Open training"
          onPress={() => router.navigate('/training')}
        />
      );
    }
    return (
      <Dock
        icon={ClipboardCheck}
        warn={pending.length > 0}
        label={pending.length ? `${pending.length} required left` : 'Daily log'}
        value={pending.length ? pending[0].title : 'Ready to submit'}
        action="Submit log"
        disabled={pending.length > 0}
        onPress={() => save({ status: 'logged' })}
      />
    );
  }
  if (v.callOff || (v.clockIn && v.clockOut)) return null;
  if (v.status === 'missing_clock_out' || v.status === 'no_clock_in') {
    return (
      <Dock
        icon={FileWarning}
        warn
        label="Needs a fix"
        value="Clock time"
        action="Fix time"
        onPress={() => router.navigate('/time-corrections')}
      />
    );
  }
  // Clocking in and out each open their own short screen, which checks the time window and location.
  if (!v.clockIn) {
    return (
      <Dock
        icon={Clock}
        label="Starts at"
        value={formatTime(v.start)}
        action="Clock in"
        onPress={() => router.navigate({ pathname: '/clock-in/[id]', params: { id: v.id } })}
      />
    );
  }
  const paused = v.breakStartedAt != null;
  return (
    // Pausing starts a break; resuming stops it and adds it to the visit's breaks.
    <Dock
      icon={paused ? Play : t.breaks ? Pause : Clock}
      iconLabel={paused ? 'Resume the visit' : 'Pause for a break'}
      onIcon={
        // A break can only be started where office staff switched breaks on for the service.
        !paused && !t.breaks
          ? undefined
          : () =>
              save(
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
      live={!paused}
      warn={paused}
      label={paused ? 'On break' : 'Since'}
      value={paused ? 'Paused' : v.clockIn}
      action="Clock out"
      onPress={() => router.navigate({ pathname: '/clock-out/[id]', params: { id: v.id } })}
    />
  );
}

/**
 * The visit's floating bar, in the same dark glass as the tab bar: on the left where the visit
 * stands (with a round button when there is something to pause), on the right the one next step
 * as a mint pill with the moving arrows.
 */
function Dock({
  icon: Icon,
  iconLabel,
  onIcon,
  label,
  value,
  live,
  warn,
  action,
  disabled,
  onPress,
}: {
  icon: LucideIcon;
  /** What the round button does, when it is a button. */
  iconLabel?: string;
  onIcon?: () => void;
  label: string;
  value: string;
  /** Shows the pulsing dot beside the label. */
  live?: boolean;
  /** Amber, for a break or a problem. */
  warn?: boolean;
  action: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const tint = warn ? '#FFD08A' : colors.mint;
  const round = (
    <View style={[styles.dockRound, warn && styles.dockRoundWarn]}>
      <Icon size={19} color={tint} strokeWidth={2.3} />
    </View>
  );
  return (
    <View style={styles.dock}>
      <LinearGradient {...headerGradient} style={styles.dockFill} pointerEvents="none" />
      {onIcon ? (
        <Tap onPress={onIcon} accessibilityLabel={iconLabel} hitSlop={6} style={styles.dockTap}>
          {round}
        </Tap>
      ) : (
        round
      )}
      <View style={styles.dockText}>
        <View style={styles.dockLabel}>
          {live ? <LiveDot color={colors.mint} /> : null}
          <Text weight="semibold" size={12} color={tint} style={styles.caps} numberOfLines={1}>
            {label}
          </Text>
        </View>
        <Text weight="bold" size={13} color={colors.white} numberOfLines={1}>
          {value}
        </Text>
      </View>
      <Tap
        onPress={disabled ? undefined : onPress}
        disabled={disabled}
        accessibilityLabel={action}
        accessibilityState={{ disabled: !!disabled }}
        style={[styles.dockGo, disabled && styles.dockGoOff]}
        pressedStyle={{ backgroundColor: '#8BEACB' }}>
        <Text weight="bold" size={type.body} color={colors.header} numberOfLines={1}>
          {action}
        </Text>
        <GoChevrons color={colors.header} still={disabled} size={15} />
      </Tap>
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
      <View style={styles.clockGlow} pointerEvents="none" />

      <View style={styles.head}>
        <Text weight="bold" size={12} color={colors.mint} style={[styles.overline, { flex: 1 }]}>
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
          <Text weight="bold" size={22} color={colors.white} style={styles.bigText}>
            {big}
          </Text>
        </Pop>
        <Text weight="medium" size={type.helper} color={softWhite}>
          {small}
        </Text>
      </View>

      <Bar share={share} dark />

      {/* Planned times on the left, recorded times on the right of each half. */}
      {phase === 'in' ? null : (
        <View style={styles.times}>
          <View style={styles.time}>
            <Text size={type.label} color={softWhite}>
              Clock in
            </Text>
            {/* The time lands with a bounce the moment it is recorded. */}
            <Pop on={v.clockIn} style={styles.timeValue}>
              <Text weight="semibold" size={13} color={v.clockIn ? colors.white : 'rgba(255,255,255,0.38)'}>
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
              <Text weight="semibold" size={13} color={v.clockOut ? colors.white : 'rgba(255,255,255,0.38)'}>
                {v.clockOut ?? '— —'}
              </Text>
            </Pop>
          </View>
        </View>
      )}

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
          {/* A rule is only mentioned when it is in the way. */}
          {(gate && !gate.ok) || located === false ? (
            <View style={styles.rules}>
              {gate && !gate.ok ? <Rule ok={false} title={`${w}-minute window`} line={gate.line} /> : null}
              {located === false ? (
                <Rule ok={false} title="Location" line="Off, so the app cannot check where you are." />
              ) : null}
            </View>
          ) : null}
          {located === false ? (
            <Button
              label="Turn on location"
              kind="soft"
              icon={MapPin}
              onPress={async () => setLocated((await askForLocation()).granted)}
            />
          ) : null}
        </>
      )}
    </View>
  );
}

/**
 * The care list of the visit. Skilled care calls it ADLs and unskilled care calls it Tasks; what is
 * on it comes from the service, the kind of visit and this client's own plan.
 */
function CareCard({
  template: t,
  visit: v,
  onSave,
  fold,
  required,
}: {
  template: VisitTemplate;
  visit: Visit;
  onSave: (change: Partial<Visit>) => void;
  fold: Fold;
  required?: boolean;
}) {
  const groups = t.groups;
  const names = groups.flatMap((g) => g.tasks);
  const must = names.filter((n) => !t.optional.includes(n));
  const total = names.length;
  const skilled = t.care === 'skilled';
  const [marks, setMarks] = useState<Record<string, TaskMark>>(() => taskMarks(v));
  const savedMarks = taskMarks(v);
  const saved = names.filter((n) => savedMarks[n]).length;
  const marked = names.filter((n) => marks[n]).length;
  const first = v.client.split(' ')[0];
  // A refusal has to say why, so the office knows what happened.
  const needsReason = names.some((n) => marks[n]?.status === 'refused' && !marks[n]?.reason?.trim());

  const change = (name: string, next: TaskMark | null) =>
    setMarks((all) => {
      const copy = { ...all };
      if (next) copy[name] = next;
      else delete copy[name];
      return copy;
    });

  return (
    <Section
      icon={skilled ? HandHeart : ClipboardCheck}
      tone={skilled ? 'green' : 'teal'}
      title={t.listTitle}
      empty={skilled ? `Skilled care set for ${first}` : `Tasks set for ${first}`}
      fold={fold}
      required={required}
      done={must.every((n) => savedMarks[n])}
      summary={saved ? `${saved} of ${total} marked` : undefined}>
      <Lead
        icon={skilled ? HandHeart : ClipboardCheck}
        tone={skilled ? 'green' : 'teal'}
        title={`${t.listTitle} in ${first}’s plan`}
        line={`Mark each one: done, refused, or not needed today.${
          agencyRules.tasksBeforeClockOut
            ? ` All but the optional ones are needed before you ${v.daily ? 'submit the log' : 'clock out'}.`
            : ''
        }`}
      />

      {/* How far along the list is. */}
      <View style={styles.tkRoom}>
        <View style={styles.tkTrack}>
          <View style={[styles.tkFill, { width: `${total ? (marked / total) * 100 : 0}%` }]} />
        </View>
        <Text weight="semibold" size={type.label} color={marked === total ? colors.tealDark : colors.secondary}>
          {marked}/{total}
        </Text>
      </View>
      {marked < total ? (
        <LinkChip
          label={marked ? `Mark the other ${total - marked} done` : 'Mark all done'}
          onPress={() =>
            setMarks((all) => {
              const copy = { ...all };
              for (const n of names) if (!copy[n]) copy[n] = { status: 'done' };
              return copy;
            })
          }
        />
      ) : null}

      {groups.map((group) => (
        <View key={group.title} style={styles.group2}>
          {groups.length > 1 ? (
            <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
              {group.title}
            </Text>
          ) : null}
          {group.tasks.map((name) => (
            <TaskRow
              key={name}
              name={name}
              optional={t.optional.includes(name)}
              mark={marks[name]}
              onChange={(next) => change(name, next)}
            />
          ))}
        </View>
      ))}

      {needsReason ? (
        <Text weight="semibold" size={type.helper} color={tones.amber.fg}>
          Say why for each refused one before you save.
        </Text>
      ) : null}
      <SaveButton
        label={`Save ${t.listTitle}`}
        disabled={needsReason}
        onSave={() => {
          // Marks for anything outside this list are kept as they are.
          const all: Record<string, TaskMark> = Object.fromEntries(
            Object.entries(savedMarks).filter(([n]) => !names.includes(n)),
          );
          for (const n of names) if (marks[n]) all[n] = marks[n];
          onSave({ tasks: all, adls: Object.keys(all).filter((n) => all[n].status === 'done') });
        }}
      />
    </Section>
  );
}

const TASK_STATUSES: { key: TaskStatus; label: string; tone: Tone; icon: LucideIcon }[] = [
  { key: 'done', label: 'Done', tone: 'teal', icon: Check },
  { key: 'refused', label: 'Refused', tone: 'amber', icon: X },
  { key: 'not_needed', label: 'Not needed', tone: 'grey', icon: Ban },
];
const HELP_LEVELS: { key: HelpLevel; label: string }[] = [
  { key: 'independent', label: 'On their own' },
  { key: 'some', label: 'Some help' },
  { key: 'full', label: 'Full help' },
];

/**
 * One care task: its name, then how it went. Done asks how much help was needed; refused asks why.
 * Tapping the chosen answer again clears it.
 */
function TaskRow({
  name,
  optional,
  mark,
  onChange,
}: {
  name: string;
  /** May be left unmarked: it does not hold up clock-out. */
  optional?: boolean;
  mark?: TaskMark;
  onChange: (next: TaskMark | null) => void;
}) {
  return (
    <View
      style={[styles.tk, mark && { borderColor: tones[TASK_STATUSES.find((s) => s.key === mark.status)!.tone].edge }]}>
      <Text weight="semibold" size={13} color={colors.text}>
        {name}
        {optional ? (
          <Text size={type.label} color={colors.secondary}>
            {'  '}Optional
          </Text>
        ) : null}
      </Text>
      <View style={styles.tkChips} accessibilityRole="radiogroup">
        {TASK_STATUSES.map((s) => {
          const on = mark?.status === s.key;
          return (
            <Tap
              key={s.key}
              onPress={() => onChange(on ? null : { status: s.key })}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${name}: ${s.label}`}
              style={[styles.tkChip, on && { backgroundColor: tones[s.tone].bg, borderColor: tones[s.tone].edge }]}>
              {on && s.key !== 'not_needed' ? <s.icon size={14} color={tones[s.tone].fg} strokeWidth={3} /> : null}
              <Text
                weight={on ? 'bold' : 'medium'}
                size={type.helper}
                color={on ? tones[s.tone].fg : colors.body}
                numberOfLines={1}>
                {s.label}
              </Text>
            </Tap>
          );
        })}
      </View>

      {mark?.status === 'done' ? (
        <FadeIn soft style={styles.tkMore}>
          <Text size={type.label} color={colors.secondary}>
            How much help was needed? (optional)
          </Text>
          <View style={styles.tkChips} accessibilityRole="radiogroup">
            {HELP_LEVELS.map((h) => {
              const on = mark.help === h.key;
              return (
                <Tap
                  key={h.key}
                  onPress={() => onChange({ ...mark, help: on ? undefined : h.key })}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${name}: ${h.label}`}
                  style={[styles.tkChip, styles.tkHelp, on && styles.tkHelpOn]}>
                  <Text weight={on ? 'bold' : 'medium'} size={type.label} color={on ? colors.white : colors.body}>
                    {h.label}
                  </Text>
                </Tap>
              );
            })}
          </View>
        </FadeIn>
      ) : null}

      {mark?.status === 'refused' ? (
        <FadeIn soft style={styles.tkMore}>
          <Box
            value={mark.reason ?? ''}
            onChangeText={(reason) => onChange({ ...mark, reason })}
            placeholder="Why? For example: not hungry"
            accessibilityLabel={`Why ${name} was refused`}
          />
        </FadeIn>
      ) : null}
    </View>
  );
}

/** Vital signs, each typed in its own small box. */
function VitalsCard({
  visit: v,
  onSave,
  fold,
  required,
}: {
  required?: boolean;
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
      required={required}
      done={saved === vitalFields.length}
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

/** "8:05 AM": what a time of giving has to look like. */
const CLOCK_TIME = /^(1[0-2]|0?[1-9]):[0-5]\d\s?(AM|PM)$/i;

/**
 * Medications, in the one of two forms the service allows.
 *
 * Reminding: the caregiver only confirms each reminder they gave, with one tap. Nothing else is
 * asked, because they do not give the medication.
 *
 * Giving (host home providers and nurses): each medication is logged by name with the time it was
 * given, or with the reason it was not. One taken only when needed can be logged the same way.
 */
function MedsCard({
  template: t,
  visit: v,
  onSave,
  fold,
  required,
}: {
  template: VisitTemplate;
  visit: Visit;
  onSave: (change: Partial<Visit>) => void;
  fold: Fold;
  required?: boolean;
}) {
  const now = useNowMinutes();
  const router = useRouter();
  const remind = t.meds === 'remind';
  const due = t.doses.filter((d) => d.due);
  const later = t.doses.filter((d) => !d.due && d.time);
  const asNeeded = t.doses.filter((d) => !d.time);
  const answered = due.filter((d) => doseAnswered(v, t, d)).length;
  const extra = asNeeded.filter((d) => v.medLog?.[d.key]).length;
  const [log, setLog] = useState<Record<string, MedEntry>>(v.medLog ?? {});
  const first = v.client.split(' ')[0];

  const set = (key: string, next: MedEntry | null) =>
    setLog((all) => {
      const copy = { ...all };
      if (next) copy[key] = next;
      else delete copy[key];
      return copy;
    });
  // An entry is finished when a given one has a proper time and a not-given one has its reason.
  const unfinished = Object.values(log).some((e) =>
    e.status === 'given' ? !CLOCK_TIME.test(e.at?.trim() ?? '') : !e.reason?.trim(),
  );

  const laterList = later.length ? (
    <>
      <SectionLabel>Not during this visit</SectionLabel>
      <Group>
        {later.map((d) => (
          <ListRow
            key={d.key}
            left={<Badge icon={Pill} tone="grey" />}
            title={d.name}
            line={d.how}
            right={<TimePill time={d.time!} />}
          />
        ))}
      </Group>
    </>
  ) : null;

  // The hours of the visit, so it is clear why a dose is or is not asked for.
  const nothingDue = due.length ? null : (
    <Panel>
      <View style={styles.calm}>
        <DoneMark />
        <View style={{ flex: 1, gap: 2 }}>
          <Text weight="semibold" size={type.cardTitle} color={colors.text}>
            Nothing due on this visit
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            No dose falls within an hour of {formatRange(v)}.
          </Text>
        </View>
      </View>
    </Panel>
  );

  if (remind) {
    const confirmed = v.meds ?? {};
    return (
      <Section
        icon={Pill}
        tone="blue"
        title="Medication reminders"
        fold={fold}
        required={required}
        done={due.length > 0 && answered === due.length}
        empty={due.length ? 'Confirm each reminder you gave' : 'None due during this visit'}
        summary={answered ? `${answered} of ${due.length} confirmed` : undefined}>
        <Lead
          icon={Pill}
          tone="blue"
          title={`You remind, ${first} takes it`}
          line="Confirm each reminder you gave. That is all."
        />
        {nothingDue}
        {due.length ? <SectionLabel>During this visit</SectionLabel> : null}
        {due.map((d) => {
          const on = !!confirmed[d.key];
          return (
            <Tap
              key={d.key}
              onPress={() => {
                const next = { ...confirmed };
                if (on) delete next[d.key];
                else next[d.key] = 'reminded';
                onSave({ meds: next });
              }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`Reminder given: ${d.name}, ${d.time}`}
              style={[styles.dose, on && styles.adlOn]}>
              <Pop on={on} style={[styles.doseTick, on && styles.tickOn]}>
                {on ? <Check size={15} color={colors.white} strokeWidth={3.2} /> : null}
              </Pop>
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="semibold" size={type.cardTitle} color={colors.text}>
                  {d.name}
                </Text>
                <Text size={type.helper} color={on ? colors.tealDark : colors.secondary}>
                  {on ? 'Reminder confirmed' : 'Tap once you have reminded'}
                </Text>
              </View>
              <TimePill time={d.time!} tone={on ? 'teal' : 'blue'} />
            </Tap>
          );
        })}
        {laterList}
        <SectionLabel>Something not right?</SectionLabel>
        <ListRow
          left={<Badge icon={FileWarning} tone="red" />}
          title="A dose was not taken"
          line="Tell your office with an incident report"
          onPress={() => {
            fold.onToggle();
            router.navigate({ pathname: '/incident', params: { visit: v.id } });
          }}
        />
      </Section>
    );
  }

  const entryRow = (d: (typeof due)[number]) => {
    const e = log[d.key];
    // Two doses of one medication differ only by their time, so the time is part of every label.
    const what = d.time ? `${d.name}, ${d.time}` : d.name;
    const badTime = e?.status === 'given' && !CLOCK_TIME.test(e.at?.trim() ?? '');
    return (
      <View key={d.key} style={[styles.tk, e && { borderColor: tones[e.status === 'given' ? 'teal' : 'amber'].edge }]}>
        <View style={{ gap: 1 }}>
          <Text weight="semibold" size={13} color={colors.text}>
            {d.name}
          </Text>
          <Text size={type.label} color={colors.secondary}>
            {d.how} · {d.time ? `due ${d.time}` : 'only when needed'}
          </Text>
        </View>
        <View style={styles.tkChips} accessibilityRole="radiogroup">
          {(d.time ? (['given', 'not_given'] as const) : (['given'] as const)).map((status) => {
            const on = e?.status === status;
            const label = status === 'given' ? 'Given' : 'Not given';
            return (
              <Tap
                key={status}
                onPress={() =>
                  set(d.key, on ? null : status === 'given' ? { status, at: formatTime(now) } : { status })
                }
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${what}: ${label}`}
                style={[styles.tkChip, on && (status === 'given' ? styles.pickChipYes : styles.pickChipNo)]}>
                <Text weight={on ? 'bold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
                  {label}
                </Text>
              </Tap>
            );
          })}
        </View>
        {e?.status === 'given' ? (
          <FadeIn soft style={styles.tkMore}>
            <Text size={type.label} color={badTime ? tones.amber.fg : colors.secondary}>
              Time given{badTime ? ': write it like 8:05 AM' : ''}
            </Text>
            <View style={styles.pick}>
              <Box
                value={e.at ?? ''}
                onChangeText={(at) => set(d.key, { ...e, at: at.slice(0, 8) })}
                placeholder="8:05 AM"
                autoCapitalize="characters"
                accessibilityLabel={`Time given: ${what}`}
                style={{ flex: 1 }}
              />
              <Tap
                onPress={() => set(d.key, { ...e, at: formatTime(now) })}
                accessibilityLabel={`Set time given to now: ${what}`}
                style={styles.pickChip}>
                <Text weight="semibold" size={type.label} color={colors.tealDark}>
                  Now
                </Text>
              </Tap>
            </View>
          </FadeIn>
        ) : null}
        {e?.status === 'not_given' ? (
          <FadeIn soft style={styles.tkMore}>
            <Box
              value={e.reason ?? ''}
              onChangeText={(reason) => set(d.key, { ...e, reason })}
              placeholder="Why? For example: refused, asleep"
              accessibilityLabel={`Why not given: ${what}`}
            />
          </FadeIn>
        ) : null}
      </View>
    );
  };

  return (
    <Section
      icon={Pill}
      tone="blue"
      title="Medications"
      fold={fold}
      required={required}
      done={due.length > 0 && answered === due.length}
      empty={due.length ? 'Log each one with the time given' : 'None due during this visit'}
      summary={
        answered || extra ? `${answered} of ${due.length} logged${extra ? ` · ${extra} as needed` : ''}` : undefined
      }>
      <Lead
        icon={Pill}
        tone="blue"
        title="You give these"
        line="Log each one with the time you gave it. If one was not given, say why: your nurse is told."
      />
      {nothingDue}
      {due.map(entryRow)}
      {asNeeded.length ? (
        <View style={styles.group2}>
          <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
            Only when needed
          </Text>
          {asNeeded.map(entryRow)}
        </View>
      ) : null}
      {laterList}
      {unfinished ? (
        <Text weight="semibold" size={type.helper} color={tones.amber.fg}>
          Each one needs its time, or the reason it was not given.
        </Text>
      ) : null}
      <SaveButton label="Save medication log" disabled={unfinished} onSave={() => onSave({ medLog: log })} />
    </Section>
  );
}

/** Goals from the person's service plan: tick the ones worked on today. */
function GoalsCard({
  goals,
  done,
  onChange,
  fold,
  required,
}: {
  required?: boolean;
  /** The goals in this person’s service plan. */
  goals: string[];
  done: string[];
  onChange: (goals: string[]) => void;
  fold: Fold;
}) {
  return (
    <Section
      icon={Target}
      tone="purple"
      title="Plan goals"
      fold={fold}
      required={required}
      done={done.length > 0}
      summary={done.length ? `${done.length}/${goals.length}` : undefined}>
      <Lead
        icon={Target}
        tone="purple"
        title="What did you work on?"
        line="Tick the goals you worked on during this visit."
      />
      {goals.map((goal) => {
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

/** A change-in-condition or incident report: started here, written on its own screen. */
const SEVERITIES: { key: IncidentSeverity; label: string; tone: Tone; line: string }[] = [
  { key: 'low', label: 'Low', tone: 'grey', line: 'Nobody was hurt. The office reviews it within the day.' },
  {
    key: 'serious',
    label: 'Serious',
    tone: 'amber',
    line: 'An injury, a medication error or suspected abuse. Your supervisor is alerted now.',
  },
  {
    key: 'emergency',
    label: 'Emergency',
    tone: 'red',
    line: 'Someone is in danger. Call 911 first, then send this. The on-call supervisor is alerted at once.',
  },
];

/**
 * Report an incident: anything unexpected that harmed, or could have harmed, someone. Safety comes
 * first, so calling 911 is at the top. Once sent the report is locked, like the rest of the record.
 */
function IncidentCard({
  visit: v,
  hint,
  fold,
}: {
  visit: Visit;
  /** What this service line most often reports, as an example. */
  hint?: string;
  onSave: (change: Partial<Visit>) => void;
  fold: Fold;
}) {
  const router = useRouter();
  const sent = v.incident;
  const level = SEVERITIES.find((s) => s.key === sent?.severity);

  return (
    <Section
      icon={FileWarning}
      tone="red"
      title="Report an incident"
      fold={fold}
      done={!!sent}
      empty="A fall, an injury, a medication mistake…"
      summary={sent ? `${sent.type} · sent ${sent.sentAt}` : undefined}>
      {/* Safety first, before any writing. */}
      <View style={styles.incDanger}>
        <LinearGradient
          colors={['#FFF6F5', '#FBD9D9']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={styles.incSiren}>
          <Siren size={20} color={tones.red.fg} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text weight="bold" size={type.cardTitle} color={colors.text}>
            Is someone in danger?
          </Text>
          <Text size={type.helper} color={colors.body}>
            Call 911 first. Report after.
          </Text>
        </View>
        <Tap
          onPress={() => callNumber('911')}
          accessibilityLabel="Call 911"
          style={styles.incCall}
          pressedStyle={{ backgroundColor: colors.dangerPressed }}>
          <Phone size={15} color={colors.white} strokeWidth={2.6} />
          <Text weight="bold" size={type.helper} color={colors.white}>
            911
          </Text>
        </Tap>
      </View>

      {/* Who, when and where are filled in from the visit. */}
      <SectionLabel>Filled in for you</SectionLabel>
      <Group>
        <ListRow
          left={<Avatar name={v.client} size={34} />}
          title={v.client}
          line={`${formatDay(v.day)}${sent ? ` · ${sent.sentAt}` : ''}`}
          right={<DoneMark />}
        />
        <ListRow
          left={<Badge icon={MapPin} tone="teal" />}
          title={listAddress(v.client, v.address)}
          line="Where the visit is"
          right={<DoneMark />}
        />
      </Group>

      {sent ? (
        <>
          <Panel>
            <Fact label="Type" value={sent.type} />
            <Fact label="How serious" value={level?.label ?? ''} />
            <Fact label="What happened" value={sent.what} />
            <Fact label="What you did" value={sent.did} />
            {sent.told ? <Fact label="Who you told" value={sent.told} /> : null}
            {sent.photo ? <Fact label="Photo" value="1 added" /> : null}
          </Panel>
          <Text weight="semibold" size={type.helper} color={colors.tealDark}>
            Sent at {sent.sentAt}. It is locked and cannot be changed.
          </Text>
          <Text size={type.label} color={colors.secondary}>
            Demo: no server is connected, so nobody has received it. Tell your supervisor by phone.
          </Text>
        </>
      ) : (
        <>
          <SectionLabel>Four short steps</SectionLabel>
          <StepStrip
            steps={[
              { icon: FileWarning, label: 'What happened' },
              { icon: Clock, label: 'When and where' },
              { icon: PenLine, label: 'The details' },
              { icon: Send, label: 'Who is told' },
            ]}
          />
          {hint ? (
            <Text size={type.label} color={colors.secondary}>
              {hint}
            </Text>
          ) : null}
          <Button
            label="Start the report"
            go
            onPress={() => {
              // The sheet goes first: left open, it would sit on top of the report on a phone.
              fold.onToggle();
              router.navigate({ pathname: '/incident', params: { visit: v.id } });
            }}
          />
        </>
      )}
    </Section>
  );
}

/** One line of a sent report: a small label and what was written. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 1 }}>
      <Text size={type.label} color={colors.secondary}>
        {label}
      </Text>
      <Text weight="medium" size={type.body} color={colors.text}>
        {value}
      </Text>
    </View>
  );
}

/**
 * Who confirmed the visit at clock-out. It is given there, once, and only shown here. A remote
 * sign-off stays open after clock-out: it shows who was asked, lets the caregiver remind them, and
 * turns to "Signed" once the responsible party has signed on their own phone.
 */
function ConfirmationCard({
  visit: v,
  fold,
  template: t,
  onSave,
}: {
  visit: Visit;
  fold: Fold;
  template: VisitTemplate;
  onSave: (change: Partial<Visit>) => void;
}) {
  const router = useRouter();
  const c = v.confirmation;
  const nobody = c?.by === 'nobody';
  const remote = c?.remote;
  const [nudged, setNudged] = useState(false);
  const firstName = c?.name?.split(' ')[0] ?? '';
  return (
    <Section
      icon={remote ? Smartphone : PenLine}
      tone={nobody || remote?.status === 'disputed' ? 'amber' : remote?.status === 'requested' ? 'blue' : 'teal'}
      title="Visit sign-off"
      fold={fold}
      done={!!c && !nobody && (!remote || remote.status === 'signed')}
      empty={
        t.remote ? 'In person at clock-out, or sent to ' + t.remote.name.split(' ')[0] : 'Asked for when you clock out'
      }
      summary={
        !c
          ? undefined
          : nobody
            ? 'Not confirmed'
            : remote
              ? remote.status === 'signed'
                ? `Signed remotely by ${firstName}`
                : remote.status === 'disputed'
                  ? `${firstName} did not agree`
                  : `Waiting for ${firstName}`
              : c.signature
                ? 'Signed'
                : 'Confirmed'
      }>
      {c ? (
        <>
          <Panel>
            {nobody ? (
              <Fact label="Why nobody confirmed" value={c.reason ?? ''} />
            ) : remote ? (
              <>
                <Fact label={`Responsible party · ${remote.relation}`} value={c.name ?? ''} />
                <Fact
                  label="Request sent"
                  value={`${remote.sentAt} · to their LiliPad OS app and by text to ${remote.phone}${remote.reminders ? ` · ${remote.reminders} ${remote.reminders === 1 ? 'reminder' : 'reminders'}` : ''}`}
                />
                <Fact
                  label="Status"
                  value={
                    remote.status === 'signed'
                      ? `Signed at ${c.at}`
                      : remote.status === 'disputed'
                        ? 'Did not agree. Your office follows up.'
                        : 'Waiting for their signature'
                  }
                />
                {remote.note ? <Fact label="What they wrote" value={remote.note} /> : null}
              </>
            ) : (
              <Fact label={c.by === 'client' ? 'Client' : 'Representative'} value={c.name ?? ''} />
            )}
            {remote ? null : <Fact label="Time" value={c.at} />}
            {c.signature ? <SignatureImage value={c.signature} /> : null}
          </Panel>
          {remote?.status === 'requested' ? (
            <>
              <Button
                label={nudged ? 'Reminder sent' : 'Send a reminder'}
                icon={nudged ? Check : Send}
                kind="soft"
                disabled={nudged}
                onPress={() => {
                  setNudged(true);
                  onSave({ confirmation: { ...c, remote: { ...remote, reminders: (remote.reminders ?? 0) + 1 } } });
                }}
              />
              <LinkChip
                label={`Demo: open what ${firstName} sees`}
                onPress={() => {
                  fold.onToggle();
                  router.navigate({ pathname: '/sign-off/[id]', params: { id: v.id } });
                }}
              />
            </>
          ) : null}
        </>
      ) : (
        <>
          <Lead icon={PenLine} title="Nothing to do yet" line="The signature is asked for when you clock out." />
          <SectionLabel>How it works</SectionLabel>
          <StepList
            steps={[
              { title: 'You clock out', line: 'The app opens the sign-off for you' },
              { title: 'They check the visit', line: 'The times and the care you gave' },
              { title: 'They sign', line: t.remote ? 'On your phone, or on their own' : 'On your phone' },
            ]}
          />
          <SectionLabel>Who can sign</SectionLabel>
          <Group>
            <ListRow
              left={<Avatar name={v.client} size={34} />}
              title={v.client}
              line="Or a representative who is there with you"
              right={<StatusTag label="In person" tone="teal" />}
            />
            {t.remote ? (
              <ListRow
                left={<Badge icon={Smartphone} tone="blue" />}
                title={t.remote.name}
                line={`${t.remote.relation} · if nobody is there to sign`}
                right={<StatusTag label="By phone" tone="blue" />}
              />
            ) : null}
          </Group>
        </>
      )}
    </Section>
  );
}

/**
 * The visit as the state EVV system receives it, for a client with a confidential address. The
 * real address and the phone's GPS readings are swapped for the designated substitute before
 * anything is sent; without the office's override nothing is sent at all.
 */
function EvvCard({ visit: v, fold, override }: { visit: Visit; fold: Fold; override?: AddressOverride }) {
  const result = evvRecord(v, override, formatDay(v.day));
  const held = result.state === 'held';
  const sent = !held && !!v.clockOut;
  return (
    <Section
      icon={ShieldCheck}
      tone={held ? 'amber' : 'teal'}
      title="State record (EVV)"
      fold={fold}
      done={sent}
      empty={held ? 'On hold: nothing is sent' : 'Goes out with the substitute address'}
      summary={sent ? 'Sent with the substitute address' : undefined}>
      <Lead
        icon={ShieldCheck}
        tone={held ? 'amber' : 'teal'}
        title={`${v.client.split(' ')[0]}’s address stays private`}
        line="The state gets the substitute address and its coordinates, never the real ones. The real address and your location readings stay inside LiliPad OS."
      />
      {result.state === 'held' ? (
        <Panel>
          <Fact label="Why it is on hold" value={result.why} />
        </Panel>
      ) : (
        <Panel>
          <Fact label="Address sent" value={result.record.address} />
          <Fact
            label="Coordinates sent"
            value={`${result.record.latitude?.toFixed(4)}, ${result.record.longitude?.toFixed(4)} · substitute, not your phone’s`}
          />
          <Fact
            label="Times sent"
            value={`${result.record.clockIn ?? '—'} – ${result.record.clockOut ?? 'not clocked out yet'}`}
          />
          <Fact label="Left out" value="Real address, entry instructions, GPS readings, notes" />
          <Fact label="Last check before sending" value="Passed: no real location in the record" />
          {override ? <Fact label="Substitute switched on by" value={`${override.by} · ${override.at}`} /> : null}
        </Panel>
      )}
    </Section>
  );
}

/** The top card for a daily log: there is no clock, only the day and a button to hand the log in. */
function DailyCard({ visit: v }: { visit: Visit }) {
  const sent = v.status === 'logged';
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
        <Text weight="semibold" size={20} color={colors.white} style={styles.bigText}>
          {formatDay(v.day)}
        </Text>
        <Text size={type.body} color={softWhite}>
          {sent
            ? 'Handed in. It can no longer be changed here.'
            : 'No clock in or out. Record the day below, then submit.'}
        </Text>
      </View>
    </View>
  );
}

/**
 * The care note row, drawn only where the service asks for a note. It does not open in place:
 * tapping it goes to the note screen, with dictation and the note coach.
 */
function NoteCard({ visit: v, due, required }: { visit: Visit; due: 'clock_out' | 'late'; required?: boolean }) {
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
      title="Care note"
      link
      required={required}
      empty={
        due === 'late'
          ? `Dictate or type. Due within ${agencyRules.lateChartingDays} days`
          : v.daily
            ? 'Dictate or type. Needed before you submit'
            : 'Dictate or type. Needed before you clock out'
      }
      fold={{ open: false, onToggle: () => router.navigate({ pathname: '/visit-notes/[id]', params: { id: v.id } }) }}
      done={words > 0}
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
          <Text weight="bold" size={19} color={colors.text} style={styles.timerText}>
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
                pressedStyle={{ backgroundColor: colors.headerActive }}>
                <Plus size={18} color={whole(manual) === 0 ? colors.secondary : colors.white} strokeWidth={2.5} />
                <Text weight="semibold" size={13} color={whole(manual) === 0 ? colors.secondary : colors.white}>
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
            <Text weight="bold" size={19} color={colors.text} style={styles.timerText}>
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
  dock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 52,
    padding: 8,
    borderRadius: 34,
    overflow: 'hidden',
    backgroundColor: colors.header,
    borderWidth: 1,
    borderColor: 'rgba(94,224,181,0.24)',
    boxShadow: '0 14px 30px -8px rgba(11,59,60,0.5), 0 4px 10px rgba(11,59,60,0.18)',
  },
  dockFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  dockTap: { borderRadius: 26 },
  dockRound: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  dockRoundWarn: { backgroundColor: 'rgba(255,208,138,0.14)', borderColor: 'rgba(255,208,138,0.4)' },
  dockText: { flex: 1, gap: 1 },
  dockLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dockGo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    height: 48,
    paddingLeft: 16,
    paddingRight: 12,
    borderRadius: 26,
    backgroundColor: colors.mint,
    boxShadow: '0 6px 14px rgba(94,224,181,0.28)',
  },
  dockGoOff: { opacity: 0.45 },
  rowIcon: { width: 28, alignItems: 'center' },
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },
  // The person sits level with the back arrow, in the middle of the header.
  heroStack: { marginTop: -34, gap: 12 },
  who: { alignItems: 'center' },
  whoRing: { padding: 3, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.22)', marginBottom: 10 },
  whoName: { letterSpacing: -0.4, maxWidth: '100%' },
  heroTabs: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  heroTab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
  heroTabPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 999,
    backgroundColor: colors.white,
    boxShadow: '0 6px 16px rgba(0,0,0,0.22)',
  },
  // When, where and the phone number: one white card with hairlines between the rows.
  facts: {
    paddingHorizontal: 12,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  say: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
  sayLine: { letterSpacing: -0.4, lineHeight: 21 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingVertical: 8 },
  factIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  factRule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 50 },
  factButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },

  card: { padding: space.card, gap: 10 },
  group2: { gap: 8 },
  // One care task: a white card whose edge takes the colour of its answer.
  tk: {
    padding: 10,
    gap: 8,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: 'rgba(11,59,60,0.08)',
  },
  tkChips: { flexDirection: 'row', gap: 6 },
  tkChip: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 4,
    borderRadius: 14,
    backgroundColor: colors.fill,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  tkHelp: { minHeight: 40, backgroundColor: colors.white },
  tkHelpOn: { backgroundColor: colors.header, borderColor: colors.header },
  tkMore: { gap: 6 },
  tkRoom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tkTrack: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.border },
  tkFill: { height: 6, borderRadius: 3, backgroundColor: colors.teal },

  incDanger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: tones.red.bg,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.18)',
  },
  incSiren: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  incCall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 13,
    borderRadius: 22,
    backgroundColor: colors.danger,
    boxShadow: '0 6px 14px rgba(220,38,38,0.28)',
  },
  calm: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  // One reminder to confirm: the whole card is the button.
  dose: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.08)',
    boxShadow: FLOAT,
  },
  doseTick: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#B9C6C4',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  incSent: {
    gap: 10,
    padding: 13,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  incType: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  incTypeOn: { backgroundColor: colors.header, borderColor: colors.header },
  incPhoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(14,163,131,0.4)',
  },
  vitals: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  vital: { width: '47%', flexGrow: 1, gap: 4 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  factGate: { paddingTop: 8 },
  must: {
    height: 20,
    paddingHorizontal: 7,
    borderRadius: 10,
    justifyContent: 'center',
    backgroundColor: tones.amber.bg,
  },
  pickChip: {
    minHeight: 36,
    paddingHorizontal: 10,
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
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 },
  group: { gap: 8 },
  offSides: { gap: 8 },
  offSide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  offSideOn: { backgroundColor: colors.header, borderColor: colors.header },
  offDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.empty,
  },
  offDotOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  offFoot: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  pastFlag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 13,
    borderRadius: 20,
    backgroundColor: tones.amber.bg,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.35)',
  },
  past: {
    gap: 8,
    padding: 13,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pastTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pastHeads: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: tones.amber.bg,
  },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minHeight: 74,
    paddingLeft: 12,
    paddingRight: 13,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: colors.white,
    boxShadow: FLOAT,
  },
  // The opened part of a row sits in a soft tray, so it reads as belonging to that row.
  rowBody: {
    gap: 10,
    padding: 10,
    marginBottom: 11,
    borderRadius: 18,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tally: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },

  clock: {
    padding: 13,
    gap: 11,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: colors.header,
    boxShadow: '0 10px 22px rgba(11,59,60,0.22)',
  },
  clockBig: { gap: 2 },
  bigText: { fontVariant: ['tabular-nums'], letterSpacing: -1.3, lineHeight: 36 },
  overline: { textTransform: 'uppercase', letterSpacing: 0.9 },
  // A round patch of mint light in the top right corner of the dark card.
  clockGlow: {
    position: 'absolute',
    top: -90,
    right: -60,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(94,224,181,0.1)',
  },
  times: {
    flexDirection: 'row',
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  time: { flex: 1, paddingHorizontal: 12, paddingVertical: 10, gap: 2 },
  timeRule: { width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.18)' },
  rules: { gap: 8 },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  ruleIcon: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  clockButton: {
    minHeight: 44,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.white,
    boxShadow: '0 8px 20px rgba(0,0,0,0.22)',
  },
  pauseButton: {
    minHeight: 44,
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
    minHeight: 44,
    paddingLeft: 10,
    paddingRight: 13,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.08)',
    boxShadow: '0 4px 10px -6px rgba(11,59,60,0.16)',
  },
  adlOn: { backgroundColor: '#DDF3EC', borderColor: 'rgba(14,163,131,0.5)', boxShadow: 'none' },
  tick: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#B9C6C4',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickOn: { backgroundColor: colors.teal, borderColor: colors.teal },

  box: {
    ...noOutline,
    minHeight: 44,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
    paddingHorizontal: 10,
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
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timerText: { fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addButton: {
    height: 48,
    paddingLeft: 13,
    paddingRight: 16,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.header,
    boxShadow: '0 8px 16px rgba(11,59,60,0.22)',
  },
  addButtonOff: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, boxShadow: 'none' },
  amount: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  amountBox: { flex: 1, minWidth: 0, fontFamily: fonts.semibold, fontSize: 18 },
  list: { gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
