import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  GraduationCap,
  HandHeart,
  TriangleAlert,
  Car,
  CalendarX2,
  Check,
  ChevronRight,
  Circle,
  LogIn,
  LogOut,
  Clock,
  Hourglass,
  ShieldAlert,
  Navigation,
  NotebookPen,
  Phone,
  Sparkles,
  Square,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Badge, Group, LinkChip, ListRow, MiniBars, SectionLabel, Sheet, TextBadge } from '@/components/List';
import { CareArt } from '@/components/Art';
import { CardArt } from '@/components/OnboardingArt';
import { SyncPanel } from '@/components/Sync';
import { isVisitDone as isDone, isVisitProblem as isProblem, TimelineStep as Step } from '@/components/Timeline';
import { Button, GlassTile, Screen, softWhite, Stats, Tap, Text } from '@/components/ui';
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
import { careName } from '@/data/services';
import { useRecordings } from '@/recordings';
import { useStore } from '@/store';
import { docsMissing, hoursWorked } from '@/visitRules';
import { colors, headerGradient, shadow, type } from '@/theme';

/**
 * Home, kept to what a caregiver needs at a glance: how today stands, the visit happening now (or
 * the next one) with its main button, how the week is going, anything still owed, and today's
 * visits in order. Everything else lives on the Schedule tab.
 */
export default function Today() {
  const router = useRouter();
  const {
    today,
    me,
    todayVisits,
    thisWeek,
    nextVisit,
    notesToWrite,
    timesToFix,
    upcoming,
    openVisits,
    updateVisit,
    restricted,
    visits,
    credentials,
    courses,
    lessonsDone,
    trainingReminded,
    setTrainingReminded,
  } = useStore();
  const { myTodos, toggleTodo } = useRecordings();
  // Training that needs the caregiver: credentials that are out of date or running out and not
  // yet sent in, then assigned courses that are not finished. Shown once after signing in.
  const dueCreds = credentials.filter((c) => c.tone !== 'green' && !c.sent);
  const dueCourses = courses.filter((c) => (lessonsDone[c.id] ?? 0) < c.lessons.length);
  const remind = !trainingReminded && dueCreds.length + dueCourses.length > 0;
  const openTraining = (params: { cred?: string; course?: string }) => {
    setTrainingReminded(true);
    router.navigate({ pathname: '/training', params });
  };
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
  // Visits whose records are not finished: a note, care tasks or a clock time is missing.
  const toFinish = visits.filter((v) => docsMissing(v).length).length;
  const hoursToday = hoursWorked(todayVisits, now, today);
  const hoursWeek = hoursWorked(thisWeek, now, today);
  // The next visit that has not started, today or later, for the quick actions.
  const comingUp =
    todayVisits.find((v) => v.status === 'scheduled' && !v.daily) ?? (nextVisit?.daily ? undefined : nextVisit);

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
    <Stats style={styles.tiles}>
      <GlassTile
        label="Done"
        icon={Check}
        value={`${done}/${count}`}
        line={logsOnly ? 'Daily log' : count === 1 ? 'Visit today' : 'Visits today'}
      />
      <GlassTile
        label="To finish"
        icon={NotebookPen}
        value={String(toFinish)}
        line="Records"
        color={toFinish ? '#FFD9A0' : colors.mint}
        onPress={() => router.navigate('/visits')}
      />
      <GlassTile label="Hours" icon={Hourglass} value={String(hoursToday)} line={`${hoursWeek}h week`} />
    </Stats>
  );

  return (
    <Screen
      eyebrow={formatDay(today)}
      title={`${greeting(new Date())}, ${me.firstName}`}
      intro={warm}
      art="home"
      hero={hero}>
      {/* Says nothing while online and synced. */}
      <SyncPanel />

      {/* An out-of-date credential stops all work, so it comes before everything else. */}
      {restricted ? (
        <Tap
          onPress={() => router.navigate({ pathname: '/training', params: { cred: restricted.id } })}
          accessibilityLabel={`Restricted. Your ${restricted.name} certificate is out of date. Renew it`}
          style={styles.restricted}>
          <ShieldAlert size={20} color="#B91C1C" strokeWidth={2.2} />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="bold" size={type.body} color="#B91C1C">
              {restricted.sent ? 'Certificate in review' : 'You are restricted'}
            </Text>
            <Text size={type.helper} color={colors.body}>
              {restricted.sent
                ? `Your agency is checking your new ${restricted.name} certificate.`
                : `Your ${restricted.name} certificate is out of date. Tap to renew it.`}
            </Text>
          </View>
          <ChevronRight size={18} color="#B91C1C" />
        </Tap>
      ) : null}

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
          <Text weight="bold" size={14} color={colors.text}>
            Nothing scheduled
          </Text>
          <Text size={type.body} color={colors.secondary} style={{ textAlign: 'center' }}>
            New visits from your agency will show up here.
          </Text>
        </View>
      )}

      {/* The three things a caregiver does most, one tap each. */}
      {live || comingUp ? (
        <>
          <SectionLabel>Quick actions</SectionLabel>
          <View style={styles.quick}>
            <Quick
              icon={LogIn}
              label="Clock in"
              line={comingUp ? first(comingUp.client) : 'No visit'}
              off={!comingUp}
              onPress={() => comingUp && router.navigate({ pathname: '/clock-in/[id]', params: { id: comingUp.id } })}
            />
            <Quick
              icon={LogOut}
              label="Clock out"
              line={live && !live.daily ? first(live.client) : 'Not on a visit'}
              off={!live || live.daily}
              onPress={() => live && router.navigate({ pathname: '/clock-out/[id]', params: { id: live.id } })}
            />
            <Quick
              icon={CalendarX2}
              label="Call off"
              line={comingUp ? first(comingUp.client) : 'No visit'}
              warn
              off={!comingUp}
              onPress={() =>
                comingUp && router.navigate({ pathname: '/visit/[id]', params: { id: comingUp.id, open: 'off' } })
              }
            />
          </View>
        </>
      ) : null}

      <WeekCard visits={thisWeek} today={today} now={now} onOpen={() => router.navigate('/schedule')} />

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

      {/* To-dos a teammate gave me from a recording. Tapping one marks it done. */}
      {myTodos.length ? (
        <>
          <SectionLabel right={<LinkChip label="Recordings" onPress={() => router.navigate('/recordings')} />}>
            My to-dos
          </SectionLabel>
          <Group>
            {myTodos.map((t) => (
              <ListRow
                key={t.id}
                left={<Circle size={22} color={colors.empty} />}
                title={t.task}
                line={`Due ${t.due} · from ${t.from}`}
                label={`${t.task}. Mark as done`}
                onPress={() => toggleTodo(t.id)}
              />
            ))}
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
                line={`${formatRange(v)} · ${careName(v.service)}`}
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
      {/* After signing in: the training that needs doing. Each row opens that one item. */}
      <Sheet
        open={remind}
        onClose={() => setTrainingReminded(true)}
        title="Training to take care of"
        line={`${dueCreds.length + dueCourses.length} ${dueCreds.length + dueCourses.length === 1 ? 'item needs' : 'items need'} you`}
        icon={GraduationCap}
        tone={dueCreds.some((c) => c.expired) ? 'red' : 'amber'}>
        {dueCreds.length ? (
          <Group>
            {dueCreds.map((c) => (
              <ListRow
                key={c.id}
                left={<Badge icon={TriangleAlert} tone={c.tone} />}
                title={c.name}
                line={`${c.status} · ${c.detail}`}
                label={`${c.name}, ${c.status}. Open it`}
                onPress={() => openTraining({ cred: c.id })}
              />
            ))}
          </Group>
        ) : null}
        {dueCourses.length ? (
          <Group>
            {dueCourses.map((c) => (
              <ListRow
                key={c.id}
                left={<Badge icon={BookOpen} tone="purple" />}
                title={c.title}
                line={`${lessonsDone[c.id] ?? 0} of ${c.lessons.length} lessons · due ${formatShortDay(c.due)}`}
                label={`${c.title}, pending. Open it`}
                onPress={() => openTraining({ course: c.id })}
              />
            ))}
          </Group>
        ) : null}
        <Button label="Not now" kind="soft" onPress={() => setTrainingReminded(true)} />
      </Sheet>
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

  // How the visit stands, in two or three words.
  const status = v.daily
    ? 'Daily log'
    : live
      ? left > 0
        ? `${asHours(left)} left`
        : `${asHours(-left)} over`
      : isToday
        ? until > 0
          ? `Starts in ${asHours(until)}`
          : 'Ready to start'
        : formatDay(v.day);

  const go = (pathname: '/clock-in/[id]' | '/clock-out/[id]') => router.navigate({ pathname, params: { id: v.id } });
  const canStart = isToday && !v.clockIn && !v.daily;

  return (
    <View>
      <View style={[styles.now, live && styles.nowLive]}>
        {/* Soft rings in the top right corner, behind everything. */}
        <View style={[styles.ring, styles.ringBig]} pointerEvents="none" />
        <View style={[styles.ring, styles.ringMid]} pointerEvents="none" />
        <View style={[styles.ring, styles.ringSmall]} pointerEvents="none" />

        {/* Who it is. Tapping here opens the visit; Maps and Call sit beside it. */}
        <View style={styles.head}>
          <Tap onPress={onOpen} accessibilityLabel={`Open visit with ${v.client}`} style={styles.who}>
            <Avatar name={v.client} size={44} />
            <View style={{ flex: 1, gap: 1 }}>
              <View style={styles.overline}>
                {live ? <LiveDot color={colors.teal} /> : null}
                <Text weight="semibold" size={10} color={colors.tealDark} style={styles.caps} numberOfLines={1}>
                  {live ? 'Happening now' : 'Up next'}
                </Text>
              </View>
              <Text
                weight="bold"
                size={16}
                color={colors.text}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
                style={styles.name}>
                {v.client}
              </Text>
            </View>
          </Tap>
          <Round icon={Navigation} label="Open in Maps" onPress={() => openInMaps(v.address)} />
          {v.phone ? <Round icon={Phone} label={`Call ${v.client}`} onPress={() => callNumber(v.phone!)} /> : null}
        </View>

        {/* When, and how it stands. */}
        <View style={styles.facts}>
          <Fact icon={Clock} text={v.daily ? 'All day' : formatRange(v)} />
          <Fact icon={Hourglass} text={status} strong={live} />
          {canStart ? (
            <Tap
              onPress={() =>
                onChange(
                  traveling
                    ? { travelStartedAt: undefined, travelMinutes: minutesSince(v.travelStartedAt!) }
                    : { travelStartedAt: Date.now() },
                )
              }
              accessibilityLabel={traveling ? 'Stop travel time' : 'Start travel time for this visit'}
              hitSlop={8}
              style={[styles.travel, traveling && { backgroundColor: colors.header }]}>
              {traveling ? (
                <Square size={12} color={colors.white} strokeWidth={2.4} />
              ) : (
                <Car size={14} color={colors.tealDark} strokeWidth={2.2} />
              )}
              <Text weight="semibold" size={type.label} color={traveling ? colors.white : colors.tealDark}>
                {traveling ? asTimer(v.travelStartedAt!, at) : 'Travel'}
              </Text>
            </Tap>
          ) : null}
        </View>

        {/* The care to give, without the program code in front ("CFC – Personal Care"). */}
        <Fact icon={HandHeart} text={careName(v.service)} />

        {live ? (
          <View style={styles.track}>
            <View style={[styles.trackFill, { width: `${Math.round(share * 100)}%` }]} />
          </View>
        ) : null}

        {/* Two buttons of the same height: the quiet one, then the main one. */}
        <View style={styles.actions}>
          {live || canStart ? <Button label="Details" kind="soft" style={styles.side} onPress={onOpen} /> : null}
          {live ? (
            <Button label="Clock out" icon={Square} style={styles.main} onPress={() => go('/clock-out/[id]')} />
          ) : canStart ? (
            <Button
              label="Start visit"
              iconAfter={ArrowRight}
              style={styles.main}
              onPress={() => go('/clock-in/[id]')}
            />
          ) : (
            <Button
              label={v.daily ? 'Open daily log' : 'View visit'}
              iconAfter={ArrowRight}
              style={styles.main}
              onPress={onOpen}
            />
          )}
        </View>
      </View>
    </View>
  );
}

/** A small round icon button at the top of the card. */
function Round({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={6}
      style={styles.round}
      pressedStyle={{ backgroundColor: '#D5EFE7' }}>
      <Icon size={17} color={colors.tealDark} strokeWidth={2.2} />
    </Tap>
  );
}

/** One short fact with its icon, such as the hours of the visit. */
function Fact({ icon: Icon, text, strong }: { icon: LucideIcon; text: string; strong?: boolean }) {
  return (
    <View style={styles.fact}>
      <Icon size={14} color={strong ? colors.tealDark : colors.secondary} strokeWidth={2.1} />
      <Text
        weight={strong ? 'semibold' : 'medium'}
        size={strong ? type.helper : type.body}
        color={strong ? colors.tealDark : colors.text}>
        {text}
      </Text>
    </View>
  );
}

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * The week as seven bars, Monday to Sunday. A bar is as tall as the day's planned hours. It is
 * teal once the day's visits are finished, amber when a clock time needs fixing, and pale for
 * days still to come.
 */
function WeekCard({ visits, today, now, onOpen }: { visits: Visit[]; today: Date; now: number; onOpen: () => void }) {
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
  // Hours, rounded to the half hour: what is finished, and what the whole week holds.
  const hoursOf = (list: Visit[]) =>
    Math.round(list.reduce((sum, v) => sum + (v.daily ? 4 : (v.end - v.start) / 60), 0) * 2) / 2;
  const doneHours = hoursWorked(visits, now, today);
  const allHours = hoursOf(visits);
  const sunday = addDays(monday, 6);
  const range = `${formatShortDay(monday)} – ${
    sunday.getMonth() === monday.getMonth() ? sunday.getDate() : formatShortDay(sunday)
  }`;

  return (
    <Tap
      onPress={onOpen}
      accessibilityLabel={`This week, ${range}: ${finished} of ${due.length} visits finished so far, ${doneHours} of ${allHours} hours. Open schedule`}
      style={styles.week}>
      <LinearGradient {...headerGradient} style={styles.weekFill} pointerEvents="none" />
      {/* Light from the corner, the lotus, and two soft waves along the bottom. */}
      <View style={[styles.weekFill, { opacity: 0.55 }]} pointerEvents="none">
        <CardArt />
      </View>

      {/* What this card is, the dates it covers, and a cue that it opens the schedule. */}
      <View style={styles.weekHead}>
        <Text weight="bold" size={12} color={colors.mint} style={styles.caps}>
          This week
        </Text>
        <Text weight="medium" size={type.label} color={softWhite} style={{ flex: 1 }}>
          {range}
        </Text>
        <View style={styles.weekGo}>
          <ArrowUpRight size={14} color={colors.white} strokeWidth={2.3} />
        </View>
      </View>

      <View style={styles.weekBody}>
        {/* The headline number, then the two facts behind it. */}
        <View style={{ flex: 1 }}>
          <View style={styles.weekFigure}>
            <Text weight="bold" size={22} color={colors.white} style={styles.weekNumber}>
              {percent}
            </Text>
            <Text weight="semibold" size={13} color={colors.mint}>
              %
            </Text>
          </View>
          <Text weight="semibold" size={type.helper} color={colors.white} numberOfLines={1}>
            {finished} of {due.length} visits done
          </Text>
          <Text weight="medium" size={type.label} color={softWhite} numberOfLines={1}>
            {doneHours}h of {allHours}h worked
          </Text>
        </View>

        {/* Seven days. Today stands in a pale capsule of its own. */}
        <View style={styles.bars}>
          {days.map((d, i) => (
            <View key={i} style={[styles.barCol, d.isToday && styles.barColToday]}>
              <View style={styles.barSlot}>
                <View
                  style={[
                    styles.bar,
                    { height: d.state === 'none' ? 5 : Math.max(10, Math.round((d.hours / most) * 46)) },
                    d.state === 'done' && { backgroundColor: colors.mint },
                    d.state === 'problem' && { backgroundColor: '#FFC56E' },
                    d.state === 'todo' && d.isToday && { backgroundColor: colors.white },
                  ]}
                />
              </View>
              <Text weight={d.isToday ? 'bold' : 'medium'} size={10.5} color={d.isToday ? colors.white : softWhite}>
                {d.letter}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Tap>
  );
}

/** One quick action: an icon, what it does, and who it is for. Greyed when there is nothing to act on. */
function Quick({
  icon: Icon,
  label,
  line,
  warn,
  off,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  line: string;
  warn?: boolean;
  off?: boolean;
  onPress: () => void;
}) {
  const tint = off ? colors.empty : warn ? '#B45309' : colors.tealDark;
  return (
    <Tap
      onPress={onPress}
      disabled={off}
      accessibilityLabel={`${label}: ${line}`}
      accessibilityState={{ disabled: !!off }}
      style={[styles.quickItem, off && { opacity: 0.6 }]}
      pressedStyle={{ backgroundColor: colors.tealSoft }}>
      <View style={[styles.quickIcon, { backgroundColor: off ? colors.fill : warn ? '#FFFBEB' : colors.tealSoft }]}>
        <Icon size={15} color={tint} strokeWidth={2.2} />
      </View>
      <View style={{ flex: 1 }}>
        <Text weight="semibold" size={type.helper} color={off ? colors.secondary : colors.text} numberOfLines={1}>
          {label}
        </Text>
        <Text size={type.label} color={colors.secondary} numberOfLines={1}>
          {line}
        </Text>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  quick: { flexDirection: 'row', gap: 6 },
  quickItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 46,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: '0 8px 22px rgba(11,59,60,0.07)',
  },
  quickIcon: {
    width: 24,
    height: 24,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caps: { textTransform: 'uppercase', letterSpacing: 0.9 },
  tiles: { marginTop: 14 },
  restricted: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 20,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.45)',
  },

  now: {
    backgroundColor: colors.white,
    borderRadius: 26,
    padding: 13,
    gap: 11,
    borderWidth: 1.5,
    borderColor: 'rgba(11,59,60,0.06)',
    boxShadow: shadow.lift,
    overflow: 'hidden',
  },
  nowLive: { borderColor: 'rgba(14,163,131,0.55)' },
  ring: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.1)',
    backgroundColor: 'rgba(14,163,131,0.045)',
  },
  ringBig: { top: -110, right: -110, width: 280, height: 280, borderRadius: 140 },
  ringMid: { top: -80, right: -80, width: 200, height: 200, borderRadius: 100 },
  ringSmall: { top: -50, right: -50, width: 124, height: 124, borderRadius: 62 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  overline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { letterSpacing: -0.3, lineHeight: 20 },
  round: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
    boxShadow: '0 4px 10px -4px rgba(11,59,60,0.18)',
  },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  travel: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
  },
  rest: { alignItems: 'center', gap: 6, paddingVertical: 26 },
  track: { height: 5, borderRadius: 3, backgroundColor: colors.tealSoft, overflow: 'hidden' },
  trackFill: { height: 5, borderRadius: 3, backgroundColor: colors.teal },
  actions: { flexDirection: 'row', gap: 8 },
  side: { flex: 1, minHeight: 44 },
  main: { flex: 1.25, minHeight: 44 },

  week: {
    gap: 8,
    backgroundColor: colors.header,
    borderRadius: 26,
    paddingHorizontal: 15,
    paddingTop: 12,
    paddingBottom: 13,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(94,224,181,0.22)',
    boxShadow: shadow.dark,
  },
  weekFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  weekHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  weekGo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  weekBody: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  weekFigure: { flexDirection: 'row', alignItems: 'baseline', gap: 2, marginBottom: 2 },
  weekNumber: { letterSpacing: -1.4, lineHeight: 34, fontVariant: ['tabular-nums'] },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  barCol: { alignItems: 'center', gap: 5, paddingHorizontal: 4, paddingTop: 6, paddingBottom: 5, borderRadius: 11 },
  barColToday: { backgroundColor: 'rgba(255,255,255,0.12)' },
  barSlot: { height: 46, justifyContent: 'flex-end' },
  bar: { width: 9, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.18)' },
});
