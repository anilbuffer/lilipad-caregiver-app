import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  EyeOff,
  Ban,
  Plus,
  Hourglass,
  Send,
  X,
  Check,
  MapPin,
  Sparkles,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, Switch as Toggle, View } from 'react-native';

import { CareArt } from '@/components/Art';
import { SyncTag } from '@/components/Sync';
import {
  Button,
  Card,
  FadeIn,
  GoChevrons,
  Message,
  prefersReducedMotion,
  Screen,
  softWhite,
  Tap,
  Text,
} from '@/components/ui';
import { VisitTicket } from '@/components/visit';
import {
  addDays,
  formatDay,
  formatMoney,
  formatRange,
  formatShortDay,
  sameDay,
  startOfWeek,
  type OpenVisit,
  type Visit,
} from '@/data/mock';
import { FLOAT, SectionLabel, Sheet, TextBadge } from '@/components/List';
import { openLabel, openRule, openRuleBlock } from '@/data/scheduleRules';
import { listAddress } from '@/data/confidential';
import { useStore } from '@/store';
import { colors, shadow, space, tones, type } from '@/theme';
import { conflictFor, conflictLine, limitProblem, weekHours, weeklyLimitOn } from '@/visitRules';

const native = Platform.OS !== 'web';

type Week = 'this' | 'next';
type View_ = 'calendar' | 'open';

/** How many open visits are shown before "See more". */
const FIRST_OPEN = 3;

/** "Dec 21 – 27", or "Dec 28 – Jan 3" when the week crosses into a new month. */
function weekRange(monday: Date) {
  const sunday = addDays(monday, 6);
  return `${formatShortDay(monday)} – ${
    sunday.getMonth() === monday.getMonth() ? sunday.getDate() : formatShortDay(sunday)
  }`;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FULL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function Schedule() {
  const router = useRouter();
  const {
    today,
    thisWeek,
    nextWeek,
    openVisits,
    extraHours,
    setExtraHours,
    extraMatchCount,
    requested,
    assigned,
    hiddenOpenVisits,
    requestOpenVisit,
    declineOpenVisit,
    hideOpenVisit,
    showHiddenOpenVisits,
    visits: allVisits,
    restricted,
    serviceBlock,
    supervisory,
    me,
    selfDirected,
  } = useStore();
  // Why an open visit cannot be accepted: an out-of-date credential, or a visit at the same time.
  const blockFor = (o: OpenVisit) => {
    if (restricted) return `Your ${restricted.name} certificate is out of date. Renew it to accept visits.`;
    if (serviceBlock) return `${serviceBlock.title}. Fix it in Training to accept visits.`;
    const clash = conflictFor(o, allVisits);
    if (clash) return `It overlaps ${conflictLine(clash)}.`;
    // Visits already accepted but not confirmed yet count toward the limits too.
    const waitingOnAgency = openVisits.filter(
      (x) => x.id !== o.id && requested.includes(x.id) && !assigned.includes(x.id),
    );
    // Then the client's own rule: training the office requires before a caregiver is matched.
    return limitProblem(o, allVisits, today, waitingOnAgency) ?? openRuleBlock(o);
  };
  const [view, setView] = useState<View_>('calendar');
  const [week, setWeek] = useState<Week>('this');
  const [more, setMore] = useState(false);
  // The day shown, counted from Monday. It starts on today.
  const todayIndex = (today.getDay() + 6) % 7;
  const [picked, setPicked] = useState(todayIndex);

  const waiting = openVisits.filter((o) => !requested.includes(o.id));
  const shown = more ? openVisits : openVisits.slice(0, FIRST_OPEN);

  const visits = week === 'this' ? thisWeek : nextWeek;
  const monday = addDays(startOfWeek(today), week === 'this' ? 0 : 7);

  const pickedDay = addDays(monday, picked);
  const isToday = sameDay(pickedDay, today);
  const dayVisits = visits.filter((v) => sameDay(v.day, pickedDay));
  // When the day is free, the next day of this week that has a visit.
  const nextBusy = visits.find((v) => v.day > pickedDay && !sameDay(v.day, pickedDay));

  const showWeek = (next: Week) => {
    if (next === week) return;
    setWeek(next);
    // This week opens on today; next week opens on its first day with a visit.
    const first = nextWeek[0];
    setPicked(next === 'this' ? todayIndex : first ? (first.day.getDay() + 6) % 7 : 0);
  };

  const count = dayVisits.length;
  const dayName = FULL_DAYS[picked];
  const headline = isToday
    ? count
      ? `You have ${count} ${count === 1 ? 'visit' : 'visits'} today.`
      : 'You have no visits today.'
    : count
      ? `${count} ${count === 1 ? 'visit' : 'visits'} on ${dayName}.`
      : `No visits on ${dayName}.`;

  // The week at a glance, on the dark teal picture.
  const hero = (
    <>
      <Switch
        dark
        value={view}
        onChange={setView}
        options={[
          { key: 'calendar', label: 'Calendar', count: thisWeek.length + nextWeek.length, icon: CalendarDays },
          { key: 'open', label: 'Open visits', count: waiting.length, icon: Sparkles, alert: waiting.length > 0 },
        ]}
      />

      <FadeIn key={view} soft>
        {view === 'open' ? null : (
          <>
            <View style={styles.weekNav}>
              <Tap
                onPress={() => showWeek('this')}
                disabled={week === 'this'}
                accessibilityLabel="This week"
                hitSlop={6}
                style={[styles.weekArrow, week === 'this' && styles.weekArrowOff]}>
                <ChevronLeft size={18} color={colors.white} strokeWidth={2.4} />
              </Tap>
              <View style={styles.weekName}>
                <Text weight="semibold" size={type.helper} color={colors.white}>
                  {week === 'this' ? 'This week' : 'Next week'}
                </Text>
                <Text size={type.label} color={softWhite}>
                  {weekRange(monday)}
                </Text>
              </View>
              <Tap
                onPress={() => showWeek('next')}
                disabled={week === 'next'}
                accessibilityLabel="Next week"
                hitSlop={6}
                style={[styles.weekArrow, week === 'next' && styles.weekArrowOff]}>
                <ChevronRight size={18} color={colors.white} strokeWidth={2.4} />
              </Tap>
            </View>
            <DayStrip monday={monday} today={today} visits={visits} picked={picked} onPick={setPicked} />
          </>
        )}
      </FadeIn>
    </>
  );

  return (
    <Screen
      eyebrow={
        view === 'open'
          ? 'Visits that need a caregiver'
          : `${FULL_MONTHS[pickedDay.getMonth()]} ${pickedDay.getFullYear()}`
      }
      title={view === 'open' ? 'Open Visits' : 'My Schedule'}
      art={view === 'open' ? 'bloom' : 'schedule'}
      hero={hero}>
      {view === 'open' ? (
        <FadeIn key="open" soft style={styles.stack}>
          {/* What an open visit is and what happens after you offer, said once at the top. */}
          <View style={styles.how}>
            <Text weight="bold" size={13} color={colors.text}>
              Your agency needs a caregiver for these visits
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              They are not yours yet. Accept the ones that suit you.
            </Text>
            <View style={styles.steps}>
              <Step n="1" title="You accept" line="Tap “Accept”" />
              <View style={styles.stepLine} />
              <Step n="2" title="Agency confirms" line="Sometimes right away" />
              <View style={styles.stepLine} />
              <Step n="3" title="On your calendar" line="Then it is yours" />
            </View>
          </View>

          {/* Being matched with clients new to you is your choice, and you can change it at any time. */}
          <View style={styles.optIn}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text weight="bold" size={13} color={colors.text}>
                Extra hours with new clients
              </Text>
              <Text size={type.helper} color={colors.secondary}>
                {extraHours
                  ? 'On. You are offered visits with clients you have not worked with. You read each client’s protocols before you accept.'
                  : extraMatchCount
                    ? `Off. ${extraMatchCount} more ${extraMatchCount === 1 ? 'visit is' : 'visits are'} available if you turn this on. You only see clients you already know.`
                    : 'Off. You only see clients you already know.'}
              </Text>
            </View>
            <Toggle
              value={extraHours}
              onValueChange={setExtraHours}
              accessibilityLabel="Offer me extra hours with new clients"
              trackColor={{ false: colors.empty, true: colors.teal }}
              thumbColor={colors.white}
            />
          </View>
          <Text size={type.label} color={colors.secondary}>
            Your office decides which clients have open visits and which caregivers are offered them.
          </Text>

          {openVisits.length === 0 ? (
            <Message icon={Sparkles} tone="grey" title="No open visits" line="Nothing is waiting for you right now." />
          ) : null}

          {openVisits.length ? (
            <SectionLabel>
              {waiting.length
                ? `${waiting.length} ${waiting.length === 1 ? 'visit needs' : 'visits need'} a caregiver`
                : 'You have answered them all'}
            </SectionLabel>
          ) : null}

          {shown.map((o) => (
            <FadeIn key={o.id}>
              <OpenRow
                visit={o}
                block={blockFor(o)}
                renew={restricted || serviceBlock ? () => router.navigate('/training') : undefined}
                state={assigned.includes(o.id) ? 'assigned' : requested.includes(o.id) ? 'requested' : 'open'}
                onRequest={() => requestOpenVisit(o.id)}
                onDecline={() => declineOpenVisit(o.id)}
                onHide={() => hideOpenVisit(o.id)}
                onView={() => router.navigate({ pathname: '/visit/[id]', params: { id: o.id } })}
              />
            </FadeIn>
          ))}

          {!more && openVisits.length > FIRST_OPEN ? (
            <Tap onPress={() => setMore(true)} accessibilityLabel="See more open visits" style={styles.moreButton}>
              <Text weight="semibold" size={type.body} color={colors.tealDark}>
                See more ({openVisits.length - FIRST_OPEN})
              </Text>
              <ChevronDown size={17} color={colors.tealDark} />
            </Tap>
          ) : null}

          {hiddenOpenVisits > 0 ? (
            <Tap onPress={showHiddenOpenVisits} accessibilityLabel="Show hidden visits" style={styles.hiddenLink}>
              <EyeOff size={15} color={colors.secondary} />
              <Text weight="semibold" size={type.helper} color={colors.secondary}>
                {hiddenOpenVisits} hidden · show again
              </Text>
            </Tap>
          ) : null}
        </FadeIn>
      ) : (
        <FadeIn key={`calendar-${week}-${picked}`} soft style={styles.stack}>
          {/* A supervisory visit the caregiver asked for stays in view until the nurse answers. */}
          {supervisory.request ? (
            <Tap
              onPress={() => router.navigate({ pathname: '/training', params: { supervisory: '1' } })}
              accessibilityLabel={`Supervisory visit requested for ${supervisory.request.slot}. Waiting for the nurse`}
              style={styles.optIn}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="bold" size={13} color={colors.text}>
                  Supervisory visit requested
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {supervisory.request.slot} · waiting for {supervisory.nurse} to confirm
                </Text>
              </View>
              <ChevronRight size={18} color={colors.tealDark} />
            </Tap>
          ) : null}
          {/* The day in one sentence, like a person would say it. */}
          <View style={styles.dayTop}>
            <Text weight="bold" size={15} color={colors.text} style={styles.dayLine} accessibilityRole="header">
              {headline}
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              {isToday ? formatDay(pickedDay) : `${formatDay(pickedDay)}, ${pickedDay.getFullYear()}`}
            </Text>
          </View>

          {/* Hours on the schedule against the weekly limit, so nobody has to add them up. */}
          {me.line === 'IRSS' ? null : (
            <HoursMeter hours={weekHours(pickedDay, allVisits)} limit={weeklyLimitOn(pickedDay, today)} today={today} />
          )}

          {dayVisits.map((v, i) => (
            <VisitTicket
              key={v.id}
              visit={v}
              lead="time"
              order={i}
              aside={v.pendingSync ? <SyncTag pending /> : undefined}
              onOpen={() => router.navigate({ pathname: '/visit/[id]', params: { id: v.id } })}
            />
          ))}

          {isToday && me.line !== 'IRSS' ? (
            <Tap
              onPress={() => router.navigate('/unscheduled')}
              accessibilityLabel={selfDirected ? 'Start a visit now' : 'Start a visit that is not on the schedule'}
              style={styles.extra}>
              <LinearGradient
                colors={['#F3FBF8', '#D2F0E6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <View style={styles.extraIcon}>
                <Plus size={20} color={colors.white} strokeWidth={2.4} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="bold" size={type.cardTitle} color={colors.text}>
                  {selfDirected ? 'Start a visit now' : 'Visit not on the schedule?'}
                </Text>
                <Text size={type.helper} color={colors.body}>
                  {selfDirected ? 'Your client decides when you come' : 'Start it here. Your agency is told.'}
                </Text>
              </View>
              <GoChevrons color={colors.tealDark} size={17} />
            </Tap>
          ) : null}

          {count === 0 ? (
            <View style={styles.free}>
              <CareArt size={112} />
              <Text weight="semibold" size={type.body} color={colors.text}>
                A free day
              </Text>
              <Text size={type.helper} color={colors.secondary} style={styles.center}>
                Nothing is scheduled for {isToday ? 'today' : formatDay(pickedDay)}.
              </Text>
              {nextBusy ? (
                <Tap
                  onPress={() => setPicked((nextBusy.day.getDay() + 6) % 7)}
                  accessibilityLabel={`Next visit, ${formatDay(nextBusy.day)}`}
                  style={styles.nextLink}>
                  <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                    Next visit: {formatDay(nextBusy.day)}
                  </Text>
                  <ChevronRight size={16} color={colors.tealDark} />
                </Tap>
              ) : null}
            </View>
          ) : null}
        </FadeIn>
      )}
    </Screen>
  );
}

/** One open visit: when and where it is, why it suits this caregiver, and the three answers. */
function OpenRow({
  visit: o,
  block,
  renew,
  state,
  onRequest,
  onDecline,
  onHide,
  onView,
}: {
  visit: OpenVisit;
  /** Why this visit cannot be accepted, when it cannot. */
  block?: string;
  /** Opens the screen where an out-of-date credential is renewed, when that is what blocks it. */
  renew?: () => void;
  state: 'open' | 'requested' | 'assigned';
  onRequest: () => void;
  onDecline: () => void;
  onHide: () => void;
  onView: () => void;
}) {
  // The answer just tapped. It shows for a moment before it is sent, so the tap is seen to land.
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null);
  const answer = (which: 'accept' | 'decline') => {
    if (busy) return;
    setBusy(which);
    setTimeout(which === 'accept' ? onRequest : onDecline, 900);
  };
  const hours = (o.end - o.start) / 60;
  const blocked = state === 'open' && !!block;
  // The client's own rules: a new match shows masked until the office confirms, and its protocols
  // are read and accepted before the caregiver can take the visit.
  const rule = openRule(o.client);
  const label = openLabel(o, state === 'assigned');
  const isNew = !rule.known;
  const [protocols, setProtocols] = useState(false);
  const [read, setRead] = useState(false);
  return (
    <Card style={styles.open}>
      {state === 'open' && !busy ? (
        <Text weight="bold" size={12} color={blocked ? tones.red.fg : '#B45309'} style={styles.caps}>
          {blocked ? 'You cannot take this one' : 'Needs a caregiver'}
        </Text>
      ) : null}
      {/* When and who, with a quiet way to hide the visit from the list. */}
      <View style={styles.openTop}>
        <TextBadge top={String(o.day.getDate())} bottom={WEEKDAYS[(o.day.getDay() + 6) % 7]} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text weight="bold" size={13} color={colors.text} numberOfLines={1}>
            {label.name}
          </Text>
          <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
            {o.service}
            {isNew ? ' · extra hours match' : ''}
          </Text>
        </View>
        {state === 'open' && !busy ? (
          <Tap
            onPress={onHide}
            accessibilityLabel={`Hide the visit with ${label.name}`}
            hitSlop={8}
            style={styles.hide}
            pressedStyle={{ backgroundColor: colors.tealSoft }}>
            <EyeOff size={16} color={colors.secondary} strokeWidth={2.1} />
          </Tap>
        ) : null}
      </View>

      {/* The hours and the place, then why this one suits the caregiver. */}
      <View style={styles.openFacts}>
        <View style={styles.line}>
          <Clock size={15} color={colors.tealDark} strokeWidth={2.1} />
          <Text weight="semibold" size={type.helper} color={colors.text}>
            {formatRange(o)}
          </Text>
        </View>
        <View style={styles.line}>
          <MapPin size={15} color={colors.secondary} strokeWidth={2.1} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }} numberOfLines={2}>
            {label.masked ? label.address : listAddress(o.client, o.address)}
          </Text>
        </View>
      </View>
      {/* What it pays and how far it is, so the caregiver can decide at a glance. */}
      <View style={styles.pay}>
        <PayCell top={`${formatMoney(o.rate)}`} bottom="an hour" />
        <View style={styles.payRule} />
        <PayCell top={`${hours} ${hours === 1 ? 'hour' : 'hours'}`} bottom={`${formatMoney(o.rate * hours)} in all`} />
        <View style={styles.payRule} />
        <PayCell top={`${o.miles} mi`} bottom="from home" />
      </View>
      {blocked ? null : (
        <View style={styles.why}>
          <Sparkles size={12} color={colors.tealDark} />
          <Text weight="semibold" size={type.label} color={colors.tealDark}>
            {o.why}
          </Text>
        </View>
      )}

      {busy === 'decline' ? (
        <FadeIn style={[styles.result, styles.resultOff]}>
          <X size={16} color={colors.secondary} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            <Text weight="semibold" size={type.helper} color={colors.text}>
              Declined.
            </Text>{' '}
            Taking it off your list…
          </Text>
        </FadeIn>
      ) : busy === 'accept' && state === 'open' ? (
        <FadeIn style={styles.result}>
          <Send size={16} color={colors.tealDark} />
          <Text weight="semibold" size={type.helper} color={colors.tealDark} style={{ flex: 1 }}>
            Sending to your agency…
          </Text>
        </FadeIn>
      ) : blocked ? (
        <View style={styles.ask}>
          <View style={[styles.result, styles.resultBlock]}>
            <Ban size={16} color={tones.red.fg} />
            <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
              {block}
            </Text>
          </View>
          {renew ? (
            <Button label="Renew my certificate" kind="soft" style={{ minHeight: 44 }} onPress={renew} />
          ) : (
            <Button
              label="Take it off my list"
              kind="soft"
              style={{ minHeight: 44 }}
              onPress={() => answer('decline')}
            />
          )}
        </View>
      ) : state === 'open' ? (
        <View style={styles.ask}>
          <View style={styles.answers}>
            <Button label="Decline" kind="soft" style={styles.answerSide} onPress={() => answer('decline')} />
            <Button
              label="Accept"
              icon={Check}
              style={styles.answerMain}
              onPress={() => (isNew ? setProtocols(true) : answer('accept'))}
            />
          </View>
          <Text size={type.label} color={colors.secondary} style={styles.center}>
            {isNew
              ? label.masked
                ? 'New client: you read their protocols first. Name and address show once the office confirms.'
                : 'New client: you read their protocols before you accept.'
              : 'Accepting sends it to your agency to confirm.'}
          </Text>
          <Sheet
            open={protocols}
            onClose={() => setProtocols(false)}
            title="Before you accept"
            line={`${label.name} · protocols set by the office`}>
            <Text size={type.helper} color={colors.secondary}>
              You have not worked with this client. Read how their care is done. If anything is outside your training,
              decline and tell your office.
            </Text>
            {(rule.protocols.length ? rule.protocols : ['Follow the care plan. No special protocols are on file.']).map(
              (p) => (
                <View key={p} style={styles.line}>
                  <Check size={14} color={colors.teal} strokeWidth={3} />
                  <Text size={type.body} color={colors.text} style={{ flex: 1 }}>
                    {p}
                  </Text>
                </View>
              ),
            )}
            {rule.training ? (
              <Text size={type.helper} color={colors.tealDark}>
                Training required: “{rule.training.name}”. It is on your record.
              </Text>
            ) : null}
            <Tap
              onPress={() => setRead((r) => !r)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: read }}
              accessibilityLabel="I have read these protocols and will follow them"
              style={styles.line}>
              <View style={[styles.readBox, read && styles.readOn]}>
                {read ? <Check size={13} color={colors.white} strokeWidth={3.4} /> : null}
              </View>
              <Text weight="medium" size={type.body} color={colors.text} style={{ flex: 1 }}>
                I have read these protocols and will follow them.
              </Text>
            </Tap>
            <Button
              label="Accept this visit"
              icon={Check}
              disabled={!read}
              onPress={() => {
                setProtocols(false);
                answer('accept');
              }}
            />
          </Sheet>
        </View>
      ) : (
        // After accepting: where the visit is on its way to the calendar.
        <FadeIn style={styles.ask}>
          <View style={styles.track}>
            <Mark state="done" label="You accepted" />
            <View style={[styles.trackLine, styles.trackLineDone]} />
            <Mark
              state={state === 'assigned' ? 'done' : 'now'}
              label={state === 'assigned' ? 'Agency confirmed' : 'Agency confirming'}
            />
            <View style={[styles.trackLine, state === 'assigned' && styles.trackLineDone]} />
            <Mark state={state === 'assigned' ? 'done' : 'todo'} label="On your calendar" />
          </View>
          {state === 'assigned' ? (
            <Tap onPress={onView} accessibilityLabel={`View visit with ${label.name}`} style={styles.result}>
              <CalendarCheck size={16} color={colors.tealDark} />
              <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
                <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                  This visit is yours.
                </Text>{' '}
                Open it on your calendar.
              </Text>
              <ChevronRight size={17} color={colors.tealDark} />
            </Tap>
          ) : (
            <View style={[styles.result, styles.resultWait]}>
              <Hourglass size={16} color="#B45309" />
              <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
                <Text weight="semibold" size={type.helper} color={colors.text}>
                  Waiting for your agency.
                </Text>{' '}
                It is not on your calendar yet.
              </Text>
            </View>
          )}
        </FadeIn>
      )}
    </Card>
  );
}

/** The week's scheduled hours against the limit in force that week, as one bar. */
function HoursMeter({ hours, limit, today }: { hours: number; limit: { from: Date; hours: number }; today: Date }) {
  const over = hours > limit.hours;
  const near = !over && hours >= limit.hours - 4;
  const tone = over ? tones.red : near ? tones.amber : tones.green;
  return (
    <View style={styles.meter} accessibilityLabel={`${hours} of ${limit.hours} hours scheduled this week`}>
      <View style={styles.meterTop}>
        <Text weight="semibold" size={type.helper} color={colors.text} style={{ flex: 1 }}>
          Hours this week
        </Text>
        <Text weight="bold" size={type.helper} color={tone.fg}>
          {hours} of {limit.hours}
        </Text>
      </View>
      <View style={styles.meterTrack}>
        <View
          style={[
            styles.meterFill,
            { width: `${Math.min(100, (hours / limit.hours) * 100)}%`, backgroundColor: tone.edge },
          ]}
        />
      </View>
      <Text size={12} color={over ? tones.red.fg : colors.secondary}>
        {over
          ? 'Over your weekly limit. Your agency has been told and will change the schedule.'
          : limit.from > today
            ? `Your limit is ${limit.hours} hours a week from ${formatShortDay(limit.from)}.`
            : `Your agency’s limit is ${limit.hours} hours a week and 16 hours a day.`}
      </Text>
    </View>
  );
}

/** One number about an open visit, with a few words under it. */
function PayCell({ top, bottom }: { top: string; bottom: string }) {
  return (
    <View style={styles.payCell}>
      <Text weight="bold" size={13} color={colors.text} numberOfLines={1}>
        {top}
      </Text>
      <Text size={12} color={colors.secondary} numberOfLines={1}>
        {bottom}
      </Text>
    </View>
  );
}

/** One point on an accepted visit's way to the calendar: done, happening now, or still to come. */
function Mark({ state, label }: { state: 'done' | 'now' | 'todo'; label: string }) {
  return (
    <View style={styles.step}>
      <View style={[styles.mark, state === 'done' && styles.markDone, state === 'now' && styles.markNow]}>
        {state === 'done' ? <Check size={13} color={colors.white} strokeWidth={3.2} /> : null}
        {state === 'now' ? <Hourglass size={12} color="#B45309" strokeWidth={2.6} /> : null}
      </View>
      <Text
        weight={state === 'todo' ? 'medium' : 'semibold'}
        size={12}
        color={state === 'todo' ? colors.secondary : colors.text}
        style={styles.center}>
        {label}
      </Text>
    </View>
  );
}

/** One step of how open visits work: a number, what happens, and a few words more. */
function Step({ n, title, line }: { n: string; title: string; line: string }) {
  return (
    <View style={styles.step}>
      <View style={styles.stepDot}>
        <Text weight="bold" size={12} color={colors.white}>
          {n}
        </Text>
      </View>
      <Text weight="semibold" size={type.label} color={colors.text} style={styles.center}>
        {title}
      </Text>
      <Text size={12} color={colors.secondary} style={styles.center}>
        {line}
      </Text>
    </View>
  );
}

/**
 * The seven days of the week. Tapping a day shows that day's visits, and a white pill glides to it.
 * Today has a mint edge, and a dot marks each day with a visit.
 */
function DayStrip({
  monday,
  today,
  visits,
  picked,
  onPick,
}: {
  monday: Date;
  today: Date;
  visits: Visit[];
  picked: number | null;
  onPick: (index: number) => void;
}) {
  const [slide] = useState(() => new Animated.Value(picked ?? 0));
  const [show] = useState(() => new Animated.Value(picked == null ? 0 : 1));
  const [width, setWidth] = useState(0);
  const GAP = 6;
  const each = width ? (width - GAP * 6) / 7 : 0;

  useEffect(() => {
    const still = prefersReducedMotion();
    if (picked != null) {
      if (still) slide.setValue(picked);
      else Animated.spring(slide, { toValue: picked, friction: 9, tension: 80, useNativeDriver: native }).start();
    }
    if (still) show.setValue(picked == null ? 0 : 1);
    else Animated.timing(show, { toValue: picked == null ? 0 : 1, duration: 180, useNativeDriver: native }).start();
  }, [picked, slide, show]);

  return (
    <View style={styles.strip} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {each ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.stripPill,
            { width: each },
            {
              opacity: show,
              transform: [
                { translateX: slide.interpolate({ inputRange: [0, 6], outputRange: [0, (each + GAP) * 6] }) },
              ],
            },
          ]}
        />
      ) : null}
      {WEEKDAYS.map((name, i) => {
        const day = addDays(monday, i);
        const isToday = sameDay(day, today);
        const on = picked === i;
        const busy = visits.some((v) => sameDay(v.day, day));
        return (
          <Tap
            key={name}
            onPress={() => onPick(i)}
            accessibilityLabel={`${name} ${day.getDate()}${isToday ? ', today' : ''}${busy ? ', has visits' : ''}`}
            accessibilityState={{ selected: on }}
            style={[styles.stripDay, isToday && styles.stripToday, on && styles.stripOn]}>
            <Text
              weight="semibold"
              size={12}
              color={on ? colors.tealDark : isToday ? colors.mint : softWhite}
              style={styles.caps}>
              {name}
            </Text>
            <Text weight="bold" size={13} color={on ? colors.header : colors.white}>
              {day.getDate()}
            </Text>
            <View style={[styles.stripDot, busy && { backgroundColor: on ? colors.teal : colors.mint }]} />
          </Tap>
        );
      })}
    </View>
  );
}

/**
 * A switch with a pill that glides under the chosen side. `dark` is the glass one on the teal
 * header; without it the switch is the light one used on the page.
 */
function Switch<T extends string>({
  options,
  value,
  onChange,
  dark,
}: {
  /** `alert` makes the count stand out while its side is not the chosen one, for things waiting for an answer. */
  options: { key: T; label: string; count: number; icon?: LucideIcon; alert?: boolean; sub?: string }[];
  value: T;
  onChange: (next: T) => void;
  dark?: boolean;
}) {
  const index = Math.max(
    0,
    options.findIndex((o) => o.key === value),
  );
  const [slide] = useState(() => new Animated.Value(index));
  const [width, setWidth] = useState(0);
  // The track has 4 px of padding on each side; the rest is shared equally.
  const each = width ? (width - 8) / options.length : 0;

  useEffect(() => {
    if (prefersReducedMotion()) {
      slide.setValue(index);
      return;
    }
    Animated.spring(slide, { toValue: index, friction: 9, tension: 70, useNativeDriver: native }).start();
  }, [slide, index]);

  return (
    <View
      style={[styles.tabs, !dark && styles.tabsLight]}
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {each ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.tabPill,
            !dark && styles.tabPillLight,
            { width: each },
            { transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, each] }) }] },
          ]}
        />
      ) : null}
      {options.map((o) => {
        const active = o.key === value;
        const text = dark ? (active ? colors.header : colors.white) : active ? colors.header : colors.secondary;
        const Icon = o.icon;
        // The count: quiet on the chosen side, mint on the other side when something is waiting.
        const loud = !!o.alert && !active;
        const badge = loud
          ? { bg: colors.mint, fg: colors.header }
          : dark
            ? active
              ? { bg: colors.header, fg: colors.white }
              : { bg: 'rgba(255,255,255,0.16)', fg: colors.white }
            : active
              ? { bg: colors.teal, fg: colors.white }
              : { bg: colors.border, fg: colors.body };
        return (
          <Tap
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityLabel={`${o.label}, ${o.count}`}
            accessibilityState={{ selected: active }}
            style={[styles.tab, !dark && styles.tabLight]}>
            {Icon ? <Icon size={17} color={dark && active ? colors.teal : text} strokeWidth={2.2} /> : null}
            {o.sub ? (
              // Two lines: the name, and the dates it covers underneath.
              <View>
                <Text weight="semibold" size={type.helper} color={text}>
                  {o.label}
                </Text>
                <Text size={12} color={active ? colors.tealDark : colors.secondary}>
                  {o.sub}
                </Text>
              </View>
            ) : (
              <Text weight={dark && active ? 'bold' : 'semibold'} size={dark ? type.body : type.helper} color={text}>
                {o.label}
              </Text>
            )}
            <View style={[styles.count, { backgroundColor: badge.bg }]}>
              <Text weight="bold" size={12} color={badge.fg}>
                {o.count}
              </Text>
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  optIn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  readBox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  readOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  // A two-part switch on the dark picture: a raised frosted track, like the tiles on the other
  // headers, with a white pill for the chosen side. It lifts off the picture instead of lying flat.
  tabs: {
    flexDirection: 'row',
    padding: 4,
    marginTop: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    boxShadow: '0 12px 28px rgba(4,27,28,0.3), inset 0 1px 0 rgba(255,255,255,0.22)',
  },
  tab: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 999,
  },
  tabPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 999,
    backgroundColor: colors.white,
    boxShadow: '0 6px 14px rgba(4,27,28,0.28), 0 1px 2px rgba(4,27,28,0.2), inset 0 -2px 0 rgba(14,163,131,0.14)',
  },
  // The light switch on the page: a soft grey track with a white pill, quieter than the one in the header.
  tabsLight: { marginTop: 0, borderRadius: 20, backgroundColor: 'rgba(11,59,60,0.06)', borderColor: 'transparent' },
  tabLight: { minHeight: 46, borderRadius: 16, gap: 8 },
  tabPillLight: {
    borderRadius: 16,
    backgroundColor: colors.white,
    boxShadow: shadow.card,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
  // A group of cards with the page's usual space between them.
  stack: { gap: space.gap },
  count: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caps: { textTransform: 'uppercase', letterSpacing: 0.8 },

  strip: { flexDirection: 'row', gap: 6, marginTop: 10 },
  stripDay: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  stripToday: { borderColor: colors.mint, backgroundColor: 'rgba(94,224,181,0.14)' },
  // The chosen day shows the white pill behind it, so its own background and edge step aside.
  stripOn: { backgroundColor: 'transparent', borderColor: 'transparent' },
  stripPill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 16,
    backgroundColor: colors.white,
    boxShadow: shadow.dark,
  },
  stripDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'transparent' },

  weekNav: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 11 },
  weekArrow: {
    width: 44,
    height: 44,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  weekArrowOff: { opacity: 0.35 },
  weekName: { flex: 1, alignItems: 'center' },

  dayTop: { gap: 2, marginTop: 2, marginBottom: 2 },
  dayLine: { letterSpacing: -0.4, lineHeight: 21 },
  center: { textAlign: 'center' },
  visit: {
    padding: 13,
    gap: 10,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  visitTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  visitRule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  visitFoot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  free: { alignItems: 'center', gap: 4, paddingVertical: 15 },
  nextLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    marginTop: 10,
    paddingLeft: 13,
    paddingRight: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(14,163,131,0.4)',
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },

  how: {
    gap: 4,
    padding: 13,
    borderRadius: 24,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
  steps: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 10 },
  step: { flex: 1, alignItems: 'center', gap: 2 },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    marginBottom: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.header,
  },
  stepLine: {
    width: 18,
    height: 2,
    borderRadius: 1,
    marginTop: 10,
    marginHorizontal: -9,
    backgroundColor: 'rgba(14,163,131,0.4)',
  },
  ask: { gap: 8, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  open: { padding: 13, gap: 10, borderRadius: 24 },
  openTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  openFacts: { gap: 7 },
  hide: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  why: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
  },
  answers: { flexDirection: 'row', gap: 8 },
  answerSide: { flex: 1, minHeight: 44 },
  answerMain: { flex: 1.25, minHeight: 44 },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
  },
  resultWait: { backgroundColor: '#FEF6E7' },
  resultBlock: { backgroundColor: tones.red.bg },
  meter: {
    gap: 8,
    padding: 13,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
  },
  meterTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meterTrack: { height: 7, borderRadius: 4, backgroundColor: colors.fill, overflow: 'hidden' },
  meterFill: { height: 7, borderRadius: 4 },
  extra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 68,
    paddingLeft: 13,
    paddingRight: 16,
    paddingVertical: 12,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.18)',
  },
  extraIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.header,
    boxShadow: '0 6px 14px rgba(11,59,60,0.24)',
  },
  pay: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.page,
  },
  payCell: { flex: 1, alignItems: 'center', gap: 1, paddingHorizontal: 4 },
  payRule: { width: StyleSheet.hairlineWidth, height: 26, backgroundColor: colors.border },
  resultOff: { backgroundColor: colors.fill },
  track: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 2 },
  trackLine: {
    width: 22,
    height: 2,
    borderRadius: 1,
    marginTop: 11,
    marginHorizontal: -11,
    backgroundColor: colors.border,
  },
  trackLineDone: { backgroundColor: colors.teal },
  mark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginBottom: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
  },
  markDone: { backgroundColor: colors.teal, borderColor: colors.teal },
  markNow: { backgroundColor: '#FEF6E7', borderColor: '#F0A64A' },
  moreButton: {
    minHeight: 44,
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.3)',
  },
  hiddenLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44 },
});
