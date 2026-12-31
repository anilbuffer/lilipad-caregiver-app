import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Ban,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  EyeOff,
  Hourglass,
  MapPin,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserPlus,
  X,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { Badge, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { DayTile, Empty, Lead, Panel, Points, StepStrip, SwitchRow } from '@/components/Panels';
import { TickLine } from '@/components/Recording';
import { DayTimeline } from '@/components/Timeline';
import { GlassTabs } from '@/components/Tabs';
import { Button, FadeIn, GoChevrons, prefersReducedMotion, Screen, softWhite, Tap, Text } from '@/components/ui';
import { asHours } from '@/components/visit';
import { listAddress } from '@/data/confidential';
import {
  addDays,
  formatDay,
  formatMoney,
  formatRange,
  formatShortDay,
  formatTime,
  sameDay,
  startOfWeek,
  type OpenVisit,
  type Visit,
} from '@/data/mock';
import { openLabel, openRule, openRuleBlock } from '@/data/scheduleRules';
import { useStore } from '@/store';
import { careName } from '@/data/services';
import { colors, radius, shadow, space, tones, type } from '@/theme';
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
  // Home links straight to the open visits. Each tap there sends a new value, so it works every time.
  const { open: asked } = useLocalSearchParams<{ open?: string }>();
  const [answered, setAnswered] = useState<string>();
  if (asked && asked !== answered) {
    setAnswered(asked);
    setView('open');
  }
  const [week, setWeek] = useState<Week>('this');
  const [more, setMore] = useState(false);
  // The day shown, counted from Monday. It starts on today.
  const todayIndex = (today.getDay() + 6) % 7;
  const [picked, setPicked] = useState(todayIndex);

  // The ones that can be taken come first; the rest are listed apart, with the reason.
  const isBlocked = (o: OpenVisit) => !requested.includes(o.id) && !!blockFor(o);
  const canTake = openVisits.filter((o) => !isBlocked(o));
  const cannotTake = openVisits.filter(isBlocked);
  const free = canTake.filter((o) => !requested.includes(o.id)).length;
  const shown = more ? canTake : canTake.slice(0, FIRST_OPEN);
  const openRow = (o: OpenVisit) => (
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
  );

  const visits = week === 'this' ? thisWeek : nextWeek;
  const monday = addDays(startOfWeek(today), week === 'this' ? 0 : 7);

  const pickedDay = addDays(monday, picked);
  const isToday = sameDay(pickedDay, today);
  const dayVisits = visits.filter((v) => sameDay(v.day, pickedDay));
  // When the day is free, the next day of this week that has a visit.
  const nextBusy = visits.find((v) => v.day > pickedDay && !sameDay(v.day, pickedDay));
  const later = visits.filter((v) => v.day > pickedDay && !sameDay(v.day, pickedDay));
  const openVisit = (v: Visit) => router.navigate({ pathname: '/visit/[id]', params: { id: v.id } });

  const showWeek = (next: Week) => {
    if (next === week) return;
    setWeek(next);
    // This week opens on today; next week opens on its first day with a visit.
    const first = nextWeek[0];
    setPicked(next === 'this' ? todayIndex : first ? (first.day.getDay() + 6) % 7 : 0);
  };

  const count = dayVisits.length;
  const dayName = FULL_DAYS[picked];
  const noun = dayVisits.every((v) => v.daily) ? 'daily log' : 'visit';
  const headline = count
    ? `${count} ${noun}${count === 1 ? '' : 's'} ${isToday ? 'today' : `on ${dayName}`}`
    : isToday
      ? 'No visits today'
      : `No visits on ${dayName}`;
  const timed = dayVisits.filter((v) => !v.daily);
  const dayLine = [
    formatDay(pickedDay),
    timed.length ? asHours(timed.reduce((sum, v) => sum + v.end - v.start, 0)) : '',
    timed.length ? `from ${formatTime(timed[0].start)}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  // The week at a glance, on the dark teal picture.
  const hero = (
    <>
      <GlassTabs<View_>
        value={view}
        onChange={setView}
        tabs={[
          { key: 'calendar', label: 'Calendar' },
          { key: 'open', label: 'Open visits', count: free },
        ]}
      />

      <FadeIn key={view} soft>
        {view === 'open' ? null : (
          <View style={styles.week}>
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
                <Text weight="bold" size={type.cardTitle} color={colors.white}>
                  {week === 'this' ? 'This week' : 'Next week'}
                </Text>
                <Text size={type.helper} color={softWhite}>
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
          </View>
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
      title={view === 'open' ? 'Open visits' : 'My schedule'}
      art={view === 'open' ? 'bloom' : 'schedule'}
      hero={hero}>
      {view === 'open' ? (
        <FadeIn key="open" soft style={styles.stack}>
          {canTake.length ? (
            <Lead
              icon={free ? Sparkles : Check}
              tone={free ? 'teal' : 'green'}
              title={free ? `${free} ${free === 1 ? 'visit' : 'visits'} you can take` : 'You have answered them all'}
              line={
                free
                  ? 'Accept the ones that suit you. A visit is yours once your agency confirms it.'
                  : 'You get an alert when your agency confirms.'
              }
            />
          ) : cannotTake.length ? (
            <Lead
              icon={CalendarCheck}
              tone="blue"
              title="Nothing fits right now"
              line="You get an alert when a new visit fits your schedule."
            />
          ) : (
            <Empty title="No open visits" line="You get an alert when a new visit fits your schedule." />
          )}

          {shown.map(openRow)}

          {!more && canTake.length > FIRST_OPEN ? (
            <Tap onPress={() => setMore(true)} accessibilityLabel="See more open visits" style={styles.moreButton}>
              <Text weight="semibold" size={type.body} color={colors.tealDark}>
                See {canTake.length - FIRST_OPEN} more
              </Text>
              <ChevronDown size={17} color={colors.tealDark} />
            </Tap>
          ) : null}

          {/* Being matched with clients new to you is your choice, and you can change it at any time. */}
          <SectionLabel>Want more hours?</SectionLabel>
          <Group>
            <SwitchRow
              left={<Badge icon={UserPlus} tone="purple" />}
              title="Visits with new clients"
              line={
                extraHours
                  ? 'On. You read each client’s protocols first.'
                  : extraMatchCount
                    ? `${extraMatchCount} more ${extraMatchCount === 1 ? 'visit' : 'visits'} if you turn this on`
                    : 'Off. You only see clients you know.'
              }
              on={extraHours}
              onChange={setExtraHours}
            />
          </Group>

          {cannotTake.length ? <SectionLabel>You cannot take these</SectionLabel> : null}
          {cannotTake.map(openRow)}

          <SectionLabel>How it works</SectionLabel>
          <StepStrip
            steps={[
              { icon: Check, label: 'You accept' },
              { icon: ShieldCheck, label: 'Agency confirms' },
              { icon: CalendarCheck, label: 'On your calendar' },
            ]}
          />
          <Text size={type.label} color={colors.secondary} style={styles.center}>
            Your office decides which visits are open and who is offered them.
          </Text>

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
            <ListRow
              left={<Badge icon={Stethoscope} tone="blue" />}
              title="Supervisory visit requested"
              line={`${supervisory.request.slot}\nWaiting for ${supervisory.nurse}`}
              label={`Supervisory visit requested for ${supervisory.request.slot}. Waiting for the nurse`}
              onPress={() => router.navigate({ pathname: '/training', params: { supervisory: '1' } })}
            />
          ) : null}
          {/* The day in a few words, and the week's hours against the limit, so nobody has to add them up. */}
          <Panel>
            <View style={styles.dayTop}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="bold" size={17} color={colors.header} style={styles.dayLine} accessibilityRole="header">
                  {headline}
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {dayLine}
                </Text>
              </View>
              {isToday ? null : (
                <Tap
                  onPress={() => {
                    setWeek('this');
                    setPicked(todayIndex);
                  }}
                  accessibilityLabel="Go to today"
                  hitSlop={8}
                  style={styles.todayLink}>
                  <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                    Today
                  </Text>
                </Tap>
              )}
            </View>
            {me.line === 'IRSS' ? null : (
              <HoursMeter
                hours={weekHours(pickedDay, allVisits)}
                limit={weeklyLimitOn(pickedDay, today)}
                today={today}
              />
            )}
          </Panel>

          {/* The day from top to bottom, with the free time between two visits. */}
          {count ? <DayTimeline visits={dayVisits} onOpen={openVisit} /> : null}

          {count === 0 ? (
            <View>
              <Empty
                title="A free day"
                line={
                  nextBusy ? `Your next visit is ${formatDay(nextBusy.day)}.` : 'Nothing else is planned this week.'
                }
              />
              {nextBusy ? (
                <Button
                  label={`See ${formatDay(nextBusy.day)}`}
                  kind="soft"
                  onPress={() => setPicked((nextBusy.day.getDay() + 6) % 7)}
                />
              ) : null}
            </View>
          ) : null}

          {isToday && me.line !== 'IRSS' ? (
            <Tap
              onPress={() => router.navigate('/unscheduled')}
              accessibilityLabel={selfDirected ? 'Start a visit now' : 'Start a visit that is not on the schedule'}
              style={styles.extra}>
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

          {/* What comes next, without tapping through the days. */}
          {later.length ? (
            <>
              <SectionLabel>{week === 'this' ? 'Later this week' : 'Later that week'}</SectionLabel>
              <Group>
                {later.slice(0, 4).map((v) => (
                  <ListRow
                    key={v.id}
                    left={<DayTile day={WEEKDAYS[(v.day.getDay() + 6) % 7]} date={v.day.getDate()} />}
                    title={v.client}
                    line={v.daily ? 'Daily log' : formatRange(v)}
                    label={`${v.client}, ${formatDay(v.day)}, ${formatRange(v)}`}
                    onPress={() => openVisit(v)}
                  />
                ))}
              </Group>
            </>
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
    <Panel>
      {/* When, who and what it pays: the three things that decide it. */}
      <View style={styles.openTop}>
        <DayTile day={WEEKDAYS[(o.day.getDay() + 6) % 7]} date={o.day.getDate()} tone={blocked ? 'grey' : 'teal'} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text weight="semibold" size={type.cardTitle} color={colors.text} numberOfLines={1}>
            {label.name}
          </Text>
          <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
            {careName(o.service)}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 1 }}>
          <Text weight="bold" size={17} color={blocked ? colors.secondary : colors.tealDark} style={styles.pay}>
            {formatMoney(o.rate * hours)}
          </Text>
          <Text size={type.label} color={colors.secondary}>
            {formatMoney(o.rate)} an hour
          </Text>
        </View>
      </View>

      <View style={styles.facts}>
        <View style={styles.line}>
          <Clock size={15} color={colors.tealDark} strokeWidth={2.1} />
          <Text weight="medium" size={type.body} color={colors.text}>
            {formatRange(o)}
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            {hours} {hours === 1 ? 'hour' : 'hours'}
          </Text>
        </View>
        <View style={styles.line}>
          <MapPin size={15} color={colors.tealDark} strokeWidth={2.1} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }} numberOfLines={4}>
            {o.miles} miles from home · {label.masked ? label.address : listAddress(o.client, o.address)}
          </Text>
        </View>
        {blocked ? null : (
          <View style={styles.line}>
            <Sparkles size={15} color={colors.tealDark} strokeWidth={2.1} />
            <Text weight="medium" size={type.helper} color={colors.tealDark} style={{ flex: 1 }}>
              {isNew ? `New client · ${o.why}` : o.why}
            </Text>
          </View>
        )}
      </View>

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
            <Button label="Take it off my list" kind="outline" onPress={() => answer('decline')} />
          )}
        </View>
      ) : state === 'open' ? (
        <View style={styles.ask}>
          <View style={styles.answers}>
            <Button label="Decline" kind="outline" style={styles.answerSide} onPress={() => answer('decline')} />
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
          <Tap
            onPress={onHide}
            accessibilityLabel={`Hide the visit with ${label.name}`}
            style={styles.hide}
            pressedStyle={{ backgroundColor: colors.tealSoft }}>
            <EyeOff size={14} color={colors.secondary} strokeWidth={2.1} />
            <Text weight="semibold" size={type.helper} color={colors.secondary}>
              Hide for now
            </Text>
          </Tap>
          <Sheet
            open={protocols}
            onClose={() => setProtocols(false)}
            title="Before you accept"
            line={`${label.name} · set by the office`}
            icon={ShieldCheck}
            tone="purple">
            <Lead
              icon={UserPlus}
              tone="purple"
              title="A client who is new to you"
              line="Read how their care is done. If anything is outside your training, decline and tell your office."
            />
            <SectionLabel>Their protocols</SectionLabel>
            <Points
              icon={Check}
              tone="purple"
              numbered
              items={
                rule.protocols.length ? rule.protocols : ['Follow the care plan. No special protocols are on file.']
              }
            />
            {rule.training ? (
              <Text weight="medium" size={type.helper} color={colors.tealDark}>
                Training required: “{rule.training.name}”. It is on your record.
              </Text>
            ) : null}
            <TickLine checked={read} onPress={() => setRead((r) => !r)}>
              I have read these protocols and will follow them.
            </TickLine>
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
    </Panel>
  );
}

/** The week's scheduled hours against the limit in force that week, as one bar. */
function HoursMeter({ hours, limit, today }: { hours: number; limit: { from: Date; hours: number }; today: Date }) {
  const over = hours > limit.hours;
  const near = !over && hours >= limit.hours - 4;
  const tone = over ? tones.red : near ? tones.amber : tones.green;
  return (
    <View style={styles.meter} accessible accessibilityLabel={`${hours} of ${limit.hours} hours scheduled this week`}>
      <View style={styles.meterTop}>
        <Text weight="medium" size={type.helper} color={colors.body} style={{ flex: 1 }}>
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
      <Text size={type.label} color={over ? tones.red.fg : colors.secondary}>
        {over
          ? 'Over your weekly limit. Your agency has been told and will change the schedule.'
          : limit.from > today
            ? `Your limit is ${limit.hours} hours a week from ${formatShortDay(limit.from)}.`
            : `Your agency’s limit is ${limit.hours} hours a week and 16 hours a day.`}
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
  const GAP = 2;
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
        // One dot for each visit, up to three.
        const busy = Math.min(3, visits.filter((v) => sameDay(v.day, day)).length);
        return (
          <Tap
            key={name}
            onPress={() => onPick(i)}
            accessibilityLabel={`${name} ${day.getDate()}${isToday ? ', today' : ''}${busy ? ', has visits' : ''}`}
            accessibilityState={{ selected: on }}
            style={[styles.stripDay, isToday && !on && styles.stripToday]}>
            <Text weight="semibold" size={type.label} color={on ? colors.tealDark : isToday ? colors.mint : softWhite}>
              {name}
            </Text>
            <Text weight="bold" size={16} color={on ? colors.header : colors.white}>
              {day.getDate()}
            </Text>
            <View style={styles.dots}>
              {Array.from({ length: busy }, (_, n) => (
                <View key={n} style={[styles.stripDot, { backgroundColor: on ? colors.teal : colors.mint }]} />
              ))}
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // A group of cards with the page's usual space between them.
  stack: { gap: space.gap },
  center: { textAlign: 'center' },

  // The week on the dark header: its name and arrows over the seven days, as one sheet of glass.
  week: {
    marginTop: 12,
    padding: 6,
    borderRadius: 24,
    backgroundColor: 'rgba(8,44,46,0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  weekNav: { flexDirection: 'row', alignItems: 'center' },
  weekArrow: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  weekArrowOff: { opacity: 0.3 },
  weekName: { flex: 1, alignItems: 'center' },
  strip: { flexDirection: 'row', gap: 2, marginTop: 2 },
  stripDay: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingTop: 8,
    paddingBottom: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  stripToday: { borderColor: 'rgba(94,224,181,0.6)' },
  stripPill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 18,
    backgroundColor: colors.white,
    boxShadow: shadow.dark,
  },
  dots: { flexDirection: 'row', gap: 3, height: 5 },
  stripDot: { width: 5, height: 5, borderRadius: 3 },

  dayTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dayLine: { letterSpacing: -0.4 },
  todayLink: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 16,
    backgroundColor: colors.tealSoft,
  },
  meter: { gap: 7 },
  meterTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meterTrack: { height: 7, borderRadius: 4, backgroundColor: '#EDF1EF', overflow: 'hidden' },
  meterFill: { height: 7, borderRadius: 4 },

  extra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 68,
    paddingLeft: 13,
    paddingRight: 16,
    paddingVertical: 12,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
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

  openTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  pay: { letterSpacing: -0.4, fontVariant: ['tabular-nums'] },
  facts: { gap: 8, padding: 12, borderRadius: 16, backgroundColor: colors.tealRow },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ask: { gap: 9 },
  answers: { flexDirection: 'row', gap: 8 },
  answerSide: { flex: 1, minHeight: 46 },
  answerMain: { flex: 1.5, minHeight: 46 },
  hide: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 6,
    marginVertical: -8,
    paddingHorizontal: 14,
    borderRadius: 22,
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
  },
  resultWait: { backgroundColor: '#FEF6E7' },
  resultBlock: { backgroundColor: tones.red.bg },
  resultOff: { backgroundColor: '#F1F4F2' },
  step: { flex: 1, alignItems: 'center', gap: 2 },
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
    minHeight: 46,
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
