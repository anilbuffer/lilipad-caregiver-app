import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Car,
  Clock,
  Navigation,
  NotebookPen,
  Phone,
  Sparkles,
  Square,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Badge, Chevron, Group, LinkChip, ListRow, MiniBars, SectionLabel, TextBadge } from '@/components/List';
import { CareArt } from '@/components/Art';
import { SyncPanel } from '@/components/Sync';
import { isVisitDone as isDone, isVisitProblem as isProblem, TimelineStep as Step } from '@/components/Timeline';
import { Button, GlassTile, Screen, Tap, Text } from '@/components/ui';
import {
  asHours,
  asTimer,
  Avatar,
  callNumber,
  LiveDot,
  minutesSince,
  openInMaps,
  useNowMinutes,
  useSeconds,
} from '@/components/visit';
import {
  addDays,
  formatDay,
  formatRange,
  formatShortDay,
  formatTime,
  greeting,
  sameDay,
  startOfWeek,
  statusLabel,
  type Visit,
} from '@/data/mock';
import { useStore } from '@/store';
import { colors, radius, shadow, type } from '@/theme';

/**
 * Home, kept to what a caregiver needs at a glance: how today stands, the visit happening now (or
 * the next one) with its main button, how the week is going, anything still owed, and today's
 * visits in order. Everything else lives on the Schedule tab.
 */
export default function Today() {
  const router = useRouter();
  const { today, me, todayVisits, thisWeek, nextVisit, notesToWrite, timesToFix, upcoming, openVisits, updateVisit } =
    useStore();
  const now = useNowMinutes();

  const openVisit = (id: string) => router.navigate({ pathname: '/visit/[id]', params: { id } });
  const count = todayVisits.length;
  const done = todayVisits.filter(isDone).length;
  const live = todayVisits.find((v) => v.status === 'in_progress');
  // The visit to put in front: the one in progress, else the next one today, else the next day's.
  const focus = live ?? todayVisits.find((v) => v.status === 'scheduled') ?? nextVisit;
  const next = upcoming.filter((v) => v.id !== focus?.id).slice(0, 2);
  const logsOnly = count > 0 && todayVisits.every((v) => v.daily);
  const owed = notesToWrite.length + timesToFix.length;

  // One kind sentence under the greeting, about the person rather than the task.
  const first = (name: string) => name.split(' ')[0];
  const upNext = todayVisits.find((v) => v.status === 'scheduled');
  const warm = live
    ? live.daily
      ? `${first(live.client)}’s daily log is open.`
      : `You are with ${first(live.client)} right now.`
    : upNext
      ? upNext.daily
        ? `${first(upNext.client)}’s daily log is ready for you.`
        : `${first(upNext.client)} is expecting you at ${formatTime(upNext.start)}.`
      : count
        ? 'All done for today. Thank you for the care you gave.'
        : 'No visits today. Enjoy the rest.';

  // How today stands, as three small tiles on the dark header.
  const hero = (
    <View style={styles.tiles}>
      <GlassTile
        label="Done"
        value={`${done}/${count}`}
        line={logsOnly ? 'Daily log' : count === 1 ? 'Visit today' : 'Visits today'}
      />
      <GlassTile
        label="Notes"
        value={String(notesToWrite.length)}
        line="To write"
        color={notesToWrite.length ? '#FFD9A0' : colors.mint}
        onPress={() => router.navigate('/notes')}
      />
      <GlassTile
        label="Clock"
        value={String(timesToFix.length)}
        line="To fix"
        color={timesToFix.length ? '#FFB199' : colors.mint}
        onPress={() => router.navigate('/time-corrections')}
      />
    </View>
  );

  return (
    <Screen eyebrow={formatDay(today)} title={`${greeting(new Date())}, ${me.firstName}`} intro={warm} hero={hero}>
      {/* Says nothing while online and synced. */}
      <SyncPanel />

      {focus ? (
        <NowCard
          visit={focus}
          today={today}
          now={now}
          onOpen={() => openVisit(focus.id)}
          onChange={(change) => updateVisit(focus.id, change)}
        />
      ) : (
        <View style={[styles.now, styles.rest]}>
          <CareArt size={120} />
          <Text weight="bold" size={18} color={colors.text}>
            Nothing scheduled
          </Text>
          <Text size={type.body} color={colors.secondary} style={{ textAlign: 'center' }}>
            New visits from your agency will show up here.
          </Text>
        </View>
      )}

      <WeekCard visits={thisWeek} today={today} onOpen={() => router.navigate('/schedule')} />

      {owed ? (
        <>
          <SectionLabel>To do</SectionLabel>
          <Group>
            {notesToWrite.length ? (
              <ListRow
                left={<Badge icon={NotebookPen} tone="amber" />}
                title={`${notesToWrite.length} care ${notesToWrite.length === 1 ? 'note' : 'notes'} to write`}
                line={`Oldest is from ${formatDay(notesToWrite[0].day)}`}
                onPress={() => router.navigate('/notes')}
              />
            ) : null}
            {timesToFix.length ? (
              <ListRow
                left={<Badge icon={Clock} tone="red" />}
                title={`${timesToFix.length} clock ${timesToFix.length === 1 ? 'time' : 'times'} to fix`}
                line={`${statusLabel[timesToFix[0].status]} · ${formatDay(timesToFix[0].day)}`}
                onPress={() => router.navigate('/time-corrections')}
              />
            ) : null}
          </Group>
        </>
      ) : null}

      {count ? (
        <>
          <SectionLabel>{logsOnly ? 'Today' : 'Today’s visits'}</SectionLabel>
          {/* Today in order, as a timeline: the time, a mark on the rail, and the visit. */}
          <View>
            {todayVisits.map((v, i) => (
              <Step key={v.id} visit={v} last={i === count - 1} onOpen={() => openVisit(v.id)} />
            ))}
          </View>
        </>
      ) : null}

      {next.length ? (
        <>
          <SectionLabel right={<LinkChip label="Full schedule" onPress={() => router.navigate('/schedule')} />}>
            Coming up
          </SectionLabel>
          <Group>
            {next.map((v) => (
              <ListRow
                key={v.id}
                left={
                  <TextBadge top={formatShortDay(v.day).split(' ')[1]} bottom={formatShortDay(v.day).split(' ')[0]} />
                }
                title={v.client}
                line={`${formatRange(v)} · ${v.service}`}
                onPress={() => openVisit(v.id)}
              />
            ))}
          </Group>
        </>
      ) : null}

      {openVisits.length ? (
        <Group>
          <ListRow
            left={<Badge icon={Sparkles} tone="teal" />}
            title={`${openVisits.length} open ${openVisits.length === 1 ? 'visit' : 'visits'} to pick up`}
            line="See them on the Schedule tab"
            right={
              <MiniBars
                values={[1, 2, 3, 4, 5].map((n) => openVisits.filter((o) => sameDay(o.day, addDays(today, n))).length)}
              />
            }
            onPress={() => router.navigate('/schedule')}
          />
        </Group>
      ) : null}
    </Screen>
  );
}

/** The card for the visit in front: who, when, how it is going, and what to do next. */
function NowCard({
  visit: v,
  today,
  now,
  onOpen,
  onChange,
}: {
  visit: Visit;
  today: Date;
  now: number;
  onOpen: () => void;
  onChange: (change: Partial<Visit>) => void;
}) {
  const router = useRouter();
  const live = v.status === 'in_progress';
  const isToday = sameDay(v.day, today);
  const traveling = v.travelStartedAt != null;
  const at = useSeconds(traveling);
  const until = v.start - now;
  const left = v.end - now;
  const share = live ? Math.min(1, Math.max(0, (now - v.start) / Math.max(1, v.end - v.start))) : 0;

  const status = v.daily
    ? 'No clock in or out for a daily log'
    : live
      ? left > 0
        ? `${asHours(left)} left · clocked in ${v.clockIn}`
        : `${asHours(-left)} past the planned end`
      : isToday
        ? until > 0
          ? `Starts in ${asHours(until)}`
          : 'Ready to start'
        : formatDay(v.day);

  const go = (pathname: '/clock-in/[id]' | '/clock-out/[id]') => router.navigate({ pathname, params: { id: v.id } });
  const canStart = isToday && !v.clockIn && !v.daily;

  return (
    <View style={[styles.now, live && styles.nowLive]}>
      <Tap onPress={onOpen} accessibilityLabel={`Open visit with ${v.client}`} style={styles.nowTop}>
        <View style={styles.nowHead}>
          <View style={[styles.pill, live && { backgroundColor: colors.teal }]}>
            {live ? <LiveDot color={colors.white} /> : null}
            <Text weight="bold" size={type.label} color={live ? colors.white : colors.tealDark}>
              {live ? 'Happening now' : `Up next · ${v.daily ? 'All day' : formatTime(v.start)}`}
            </Text>
          </View>
          <Chevron />
        </View>
        <View style={styles.who}>
          <Avatar name={v.client} size={52} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text weight="bold" size={21} color={colors.text} numberOfLines={1} style={styles.name}>
              {v.client}
            </Text>
            <Text size={type.helper} color={colors.secondary} numberOfLines={2}>
              {formatRange(v)} · {v.service}
            </Text>
          </View>
        </View>
        {live ? (
          <View style={styles.track}>
            <View style={[styles.trackFill, { width: `${Math.round(share * 100)}%` }]} />
          </View>
        ) : null}
        <Text
          weight="semibold"
          size={type.helper}
          color={live ? colors.tealDark : colors.body}
          style={{ marginTop: 8 }}>
          {status}
        </Text>
      </Tap>

      {/* The main thing to do next, and the visit's details beside it. */}
      <View style={styles.actions}>
        {live ? (
          <Button label="Clock out" icon={Square} style={styles.main} onPress={() => go('/clock-out/[id]')} />
        ) : canStart ? (
          <Button label="Start visit" iconAfter={ArrowRight} style={styles.main} onPress={() => go('/clock-in/[id]')} />
        ) : (
          <Button
            label={v.daily ? 'Open daily log' : 'View visit'}
            iconAfter={ArrowRight}
            style={styles.main}
            onPress={onOpen}
          />
        )}
        {live || canStart ? <Button label="Details" kind="outline" style={{ flex: 1 }} onPress={onOpen} /> : null}
      </View>

      {/* The quiet extras, side by side. */}
      <View style={styles.quick}>
        <Quick icon={Navigation} label="Maps" onPress={() => openInMaps(v.address)} />
        {v.phone ? <Quick icon={Phone} label="Call" onPress={() => callNumber(v.phone!)} /> : null}
        {canStart ? (
          <Quick
            icon={traveling ? Square : Car}
            on={traveling}
            label={traveling ? asTimer(v.travelStartedAt!, at) : 'Travel'}
            hint={traveling ? 'Stop travel time' : 'Start travel time for this visit'}
            onPress={() =>
              onChange(
                traveling
                  ? { travelStartedAt: undefined, travelMinutes: minutesSince(v.travelStartedAt!) }
                  : { travelStartedAt: Date.now() },
              )
            }
          />
        ) : null}
      </View>
    </View>
  );
}

/** A small quiet action under the main buttons. */
function Quick({
  icon: Icon,
  label,
  hint,
  on,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  hint?: string;
  on?: boolean;
  onPress: () => void;
}) {
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={hint ?? label}
      style={[styles.quickItem, on && { backgroundColor: colors.header }]}>
      <Icon size={15} color={on ? colors.white : colors.tealDark} strokeWidth={2.2} />
      <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.tealDark} numberOfLines={1}>
        {label}
      </Text>
    </Tap>
  );
}

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * The week as seven bars, Monday to Sunday. A bar is as tall as the day's planned hours. It is
 * teal once the day's visits are finished, amber when a clock time needs fixing, and pale for
 * days still to come.
 */
function WeekCard({ visits, today, onOpen }: { visits: Visit[]; today: Date; onOpen: () => void }) {
  const monday = startOfWeek(today);
  const days = LETTERS.map((letter, i) => {
    const day = addDays(monday, i);
    const list = visits.filter((v) => sameDay(v.day, day));
    const hours = list.reduce((sum, v) => sum + (v.daily ? 4 : (v.end - v.start) / 60), 0);
    return {
      letter,
      hours,
      isToday: sameDay(day, today),
      state: !list.length
        ? ('none' as const)
        : list.some(isProblem)
          ? ('problem' as const)
          : list.every(isDone)
            ? ('done' as const)
            : ('todo' as const),
    };
  });
  const most = Math.max(1, ...days.map((d) => d.hours));
  const due = visits.filter((v) => v.day <= today);
  const finished = due.filter(isDone).length;
  const percent = due.length ? Math.round((finished / due.length) * 100) : 0;

  return (
    <Tap
      onPress={onOpen}
      accessibilityLabel={`This week: ${finished} of ${due.length} visits finished so far. Open schedule`}
      style={styles.week}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
          This week
        </Text>
        <Text weight="bold" size={30} color={colors.text} style={{ letterSpacing: -1 }}>
          {percent}%
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {finished} of {due.length} finished so far
        </Text>
      </View>
      <View style={styles.bars}>
        {days.map((d, i) => (
          <View key={i} style={styles.barCol}>
            <View style={styles.barSlot}>
              <View
                style={[
                  styles.bar,
                  { height: d.state === 'none' ? 6 : Math.max(12, Math.round((d.hours / most) * 56)) },
                  d.state === 'done' && { backgroundColor: colors.teal },
                  d.state === 'problem' && { backgroundColor: '#F0A64A' },
                  d.state === 'todo' && d.isToday && { backgroundColor: colors.mint },
                ]}
              />
            </View>
            <Text weight={d.isToday ? 'bold' : 'medium'} size={11} color={d.isToday ? colors.text : colors.empty}>
              {d.letter}
            </Text>
          </View>
        ))}
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase', letterSpacing: 0.9 },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 18 },

  now: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 18,
    gap: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
    boxShadow: shadow.lift,
  },
  nowLive: { borderColor: colors.teal },
  nowTop: { gap: 3 },
  nowHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  pill: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
  },
  name: { letterSpacing: -0.5 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rest: { alignItems: 'center', gap: 6, paddingVertical: 26 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.tealSoft, marginTop: 12, overflow: 'hidden' },
  trackFill: { height: 6, borderRadius: 3, backgroundColor: colors.teal },
  actions: { flexDirection: 'row', gap: 10 },
  main: { flex: 1.5 },
  quick: { flexDirection: 'row', gap: 8 },
  quickItem: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    backgroundColor: colors.tealRow,
    paddingHorizontal: 8,
  },

  week: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 16,
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: 18,
    boxShadow: shadow.card,
  },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  barCol: { alignItems: 'center', gap: 6 },
  barSlot: { height: 56, justifyContent: 'flex-end' },
  bar: { width: 14, borderRadius: 7, backgroundColor: '#E5EBEA' },
});
