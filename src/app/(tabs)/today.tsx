import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  GraduationCap,
  TriangleAlert,
  Car,
  CalendarX2,
  Check,
  ChevronRight,
  Circle,
  FilePen,
  HeartHandshake,
  House,
  Stethoscope,
  Syringe,
  Target,
  UserRoundCheck,
  MapPinOff,
  Play,
  Upload,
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
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Group, LinkChip, ListRow, MiniBars, SectionLabel, Sheet, TextBadge } from '@/components/List';
import { Lead } from '@/components/Panels';
import { CareArt } from '@/components/Art';
import { CardArt } from '@/components/OnboardingArt';
import { SyncPanel } from '@/components/Sync';
import { isVisitDone as isDone, isVisitProblem as isProblem, TimelineStep as Step } from '@/components/Timeline';
import { Button, GlassTile, GoChevrons, Screen, softWhite, Stats, Tap, Text } from '@/components/ui';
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
import { careName, type ServiceLine } from '@/data/services';
import { recordFor } from '@/data/clients';
import { dashboards } from '@/data/roles';
import { locationAllowed } from '@/location';
import { useRecordings } from '@/recordings';
import { isConfidential } from '@/data/confidential';
import { courseStatus } from '@/compliance';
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
    compliance,
    serviceBlock,
    chartingBlock,
    visits,
    credentials,
    courses,
    lessonsDone,
    trainingReminded,
    setTrainingReminded,
    documents,
    sendCertificate,
    submitDocument,
    selfDirected,
  } = useStore();
  const { myTodos, toggleTodo } = useRecordings();
  // Training that needs the caregiver: credentials that are out of date or running out and not
  // yet sent in, then assigned courses that are not finished. Shown once after signing in.
  const dueCreds = credentials.filter((c) => c.tone !== 'green' && !c.sent);
  const dueCourses = courses.filter((c) => courseStatus(c, lessonsDone[c.id] ?? 0, today).state !== 'valid');
  // What stops work besides a credential: required training or the nurse's quarterly visit.
  const stop = restricted ? undefined : (serviceBlock ?? chartingBlock);
  const supervisoryDue = compliance.find((i) => i.key === 'supervisory');
  const unsigned = documents.filter((d) => d.status === 'to_sign');
  // Only while Home is the screen in front: it must never pop up over another screen.
  const focused = useIsFocused();
  // Forms to sign and papers the agency asked for come up in the same reminder.
  const dueDocs = documents.filter((d) => d.status === 'to_sign' || d.status === 'requested');
  const dueCount = dueCreds.length + dueCourses.length + dueDocs.length + (supervisoryDue ? 1 : 0);
  const remind = focused && !trainingReminded && dueCount > 0;
  // What was uploaded from the reminder itself, so the caregiver sees it went.
  const [sentNow, setSentNow] = useState<string[]>([]);
  const [fileProblem, setFileProblem] = useState('');
  const pick = async (name: string, send: (file: string) => void) => {
    setFileProblem('');
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'] });
      if (picked.canceled) return;
      send(picked.assets[0]?.name ?? 'File');
      setSentNow((all) => [...all, name]);
    } catch {
      setFileProblem('Your files could not be opened on this device.');
    }
  };
  // The state asks for location on every visit, but the phone lets its owner say no. So this is
  // checked each time Home comes to the front, and a reminder is shown while it is off.
  const [locationOff, setLocationOff] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let here = true;
      locationAllowed().then((ok) => {
        if (here) setLocationOff(!ok);
      });
      return () => {
        here = false;
      };
    }, []),
  );
  const openTraining = (params: { cred?: string; course?: string; supervisory?: string }) => {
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
      {/* Forms waiting for a signature: the reminder stays here, and repeats, until they are signed. */}
      {unsigned.length ? (
        <Tap
          onPress={() => router.navigate('/documents')}
          accessibilityLabel={`${unsigned.length} ${unsigned.length === 1 ? 'form' : 'forms'} to sign. Open documents`}
          style={[styles.restricted, { backgroundColor: '#FFFBEB', borderColor: 'rgba(245,158,11,0.45)' }]}>
          <FilePen size={19} color="#B45309" strokeWidth={2.2} />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="bold" size={type.body} color="#B45309">
              {unsigned.length} {unsigned.length === 1 ? 'form' : 'forms'} to sign
            </Text>
            <Text size={type.helper} color={colors.body}>
              {unsigned[0].name}
              {unsigned.length > 1 ? ` and ${unsigned.length - 1} more` : ''}. You are reminded until{' '}
              {unsigned.length === 1 ? 'it is' : 'they are'} signed.
            </Text>
          </View>
          <ChevronRight size={18} color="#B45309" />
        </Tap>
      ) : null}
      {stop ? (
        <Tap
          onPress={() =>
            router.navigate({
              pathname: '/training',
              params: stop.go.course ? { course: stop.go.course } : stop.go.supervisory ? { supervisory: '1' } : {},
            })
          }
          accessibilityLabel={`${stop.blocks === 'services' ? 'Visits are on hold' : 'Care notes are on hold'}. ${stop.title}. Fix it`}
          style={styles.restricted}>
          <ShieldAlert size={20} color="#B91C1C" strokeWidth={2.2} />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="bold" size={type.body} color="#B91C1C">
              {stop.blocks === 'services' ? 'Visits are on hold' : 'Care notes are on hold'}
            </Text>
            <Text size={type.helper} color={colors.body}>
              {stop.title}. Tap to fix it.
            </Text>
          </View>
          <ChevronRight size={18} color="#B91C1C" />
        </Tap>
      ) : null}

      {locationOff && me.line !== 'IRSS' ? (
        <Tap
          onPress={() => router.navigate('/location')}
          accessibilityLabel="Location is off. Your state requires it for each visit. Turn it on"
          style={styles.locationOff}>
          <MapPinOff size={18} color="#B45309" strokeWidth={2.2} />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="semibold" size={type.body} color="#92400E">
              Location is off
            </Text>
            <Text size={type.helper} color={colors.body}>
              Your state requires it to record each visit. Tap to turn it on.
            </Text>
          </View>
          <ChevronRight size={18} color="#B45309" />
        </Tap>
      ) : null}

      {/* No schedule for a self-directed client: this card stands in for "up next", and stays under
          the visit while one is going on, without its start button. */}
      {selfDirected && focus ? (
        <SelfDirectedCard
          during
          visits={visits}
          hoursWeek={hoursWeek}
          onStart={() => router.navigate('/unscheduled')}
          onClient={(name) => router.navigate({ pathname: '/client/[name]', params: { name } })}
        />
      ) : null}
      {selfDirected && !focus ? (
        <SelfDirectedCard
          visits={visits}
          hoursWeek={hoursWeek}
          onStart={() => router.navigate('/unscheduled')}
          onClient={(name) => router.navigate({ pathname: '/client/[name]', params: { name } })}
        />
      ) : focus ? (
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

      {/* Home is built for the kind of caregiver signed in: this says which, and what comes first. */}
      <KindCard
        line={me.line}
        onGo={() => {
          const to = dashboards[me.line].action.to;
          const client = (focus ?? visits.find((v) => !v.daily) ?? visits[0])?.client;
          if (to === 'nurse') router.navigate({ pathname: '/chat/[id]', params: { id: 'supervisor' } });
          else if (to === 'start') router.navigate('/unscheduled');
          else if (to === 'plan' && client) router.navigate({ pathname: '/client/[name]', params: { name: client } });
          else if (focus) openVisit(focus.id);
          else router.navigate('/schedule');
        }}
      />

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
        title="To take care of"
        line={`${dueCount} ${dueCount === 1 ? 'item needs' : 'items need'} you · training and documents`}
        icon={GraduationCap}
        tone={dueCreds.some((c) => c.expired) ? 'red' : 'amber'}>
        <Lead
          icon={GraduationCap}
          tone={dueCreds.some((c) => c.expired) ? 'red' : 'amber'}
          title={dueCreds.some((c) => c.expired) ? 'Something is out of date' : 'Do these soon'}
          line="Tap one to open it. You find them again under Training and Documents."
        />
        {dueCreds.length ? <SectionLabel>Certificates</SectionLabel> : null}
        {dueCreds.length ? (
          <Group>
            {dueCreds.map((c) => (
              <ListRow
                key={c.id}
                left={<Badge icon={TriangleAlert} tone={c.tone} />}
                title={c.name}
                line={`${c.status} · ${c.detail}`}
                label={`${c.name}, ${c.status}. Open it`}
                // A certificate can be uploaded right here. An evaluation is done with the supervisor.
                right={
                  c.id === 'evaluation' ? undefined : (
                    <LinkChip label="Upload" onPress={() => pick(c.name, (file) => sendCertificate(c.id, file))} />
                  )
                }
                onPress={c.id === 'evaluation' ? () => openTraining({ cred: c.id }) : undefined}
              />
            ))}
          </Group>
        ) : null}
        {dueCourses.length ? <SectionLabel>Courses</SectionLabel> : null}
        {dueCourses.length ? (
          <Group>
            {dueCourses.map((c) => (
              <ListRow
                key={c.id}
                left={<Badge icon={BookOpen} tone="purple" />}
                title={c.title}
                line={courseStatus(c, lessonsDone[c.id] ?? 0, today).line}
                label={`${c.title}, pending. Open it`}
                onPress={() => openTraining({ course: c.id })}
              />
            ))}
          </Group>
        ) : null}
        {supervisoryDue ? <SectionLabel>Nurse visit</SectionLabel> : null}
        {supervisoryDue ? (
          <Group>
            <ListRow
              left={<Badge icon={Stethoscope} tone={supervisoryDue.level === 'block' ? 'red' : 'teal'} />}
              title={supervisoryDue.title}
              line={supervisoryDue.line}
              label={`${supervisoryDue.title}. Ask for a time`}
              onPress={() => openTraining({ supervisory: '1' })}
            />
          </Group>
        ) : null}
        {dueDocs.length ? <SectionLabel>Documents</SectionLabel> : null}
        {dueDocs.length ? (
          <Group>
            {dueDocs.map((d) => (
              <ListRow
                key={d.id}
                left={<Badge icon={d.status === 'requested' ? Upload : FilePen} tone="amber" />}
                title={d.name}
                line={`${d.status === 'requested' ? 'Your agency asked for this' : 'To read and sign'} · by ${formatShortDay(d.date)}`}
                label={`${d.name}. ${d.status === 'requested' ? 'Upload it' : 'Open it to sign'}`}
                right={
                  d.status === 'requested' ? (
                    <LinkChip label="Upload" onPress={() => pick(d.name, (file) => submitDocument(d.id, file))} />
                  ) : undefined
                }
                onPress={
                  d.status === 'requested'
                    ? undefined
                    : () => {
                        setTrainingReminded(true);
                        router.navigate('/documents');
                      }
                }
              />
            ))}
          </Group>
        ) : null}
        {sentNow.length ? (
          <Text size={type.helper} color={colors.tealDark}>
            Sent to your agency: {sentNow.join(', ')}. They check it and tell you when it is approved.
          </Text>
        ) : null}
        {fileProblem ? (
          <Text size={type.helper} color="#B91C1C">
            {fileProblem}
          </Text>
        ) : null}
        <Button label={sentNow.length ? 'Done' : 'Not now'} kind="soft" onPress={() => setTrainingReminded(true)} />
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
          {/* A confidential address is only shown on the visit itself, where looking at it is recorded. */}
          <Round
            icon={Navigation}
            label="Open in Maps"
            onPress={() => (isConfidential(v.client) ? onOpen() : openInMaps(v.address))}
          />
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

/**
 * Home for a caregiver whose client directs their own care. There is no schedule to show, so the
 * card says so, shows how many of the week's authorized hours are used, and starts a visit.
 */
function SelfDirectedCard({
  visits,
  hoursWeek,
  onStart,
  onClient,
  during,
}: {
  /** A visit is going on: only the week's hours are shown, not the start button. */
  during?: boolean;
  visits: Visit[];
  hoursWeek: number;
  onStart: () => void;
  onClient: (name: string) => void;
}) {
  const from = visits.find((v) => !v.daily);
  if (!from) return null;
  const first = from.client.split(' ')[0];
  // "28 hours a week" on the client's authorization.
  const allowed = parseInt(recordFor(from.client).authorization.hours, 10) || 0;
  const used = Math.round(hoursWeek * 10) / 10;
  const share = allowed ? Math.min(1, used / allowed) : 0;
  return (
    <View style={styles.now}>
      <View style={[styles.ring, styles.ringBig]} pointerEvents="none" />
      <View style={[styles.ring, styles.ringMid]} pointerEvents="none" />
      <Tap onPress={() => onClient(from.client)} accessibilityLabel={`Open ${from.client}’s record`} style={styles.who}>
        <Avatar name={from.client} size={44} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="semibold" size={10} color={colors.tealDark} style={styles.caps} numberOfLines={1}>
            Self-directed · no set schedule
          </Text>
          <Text weight="bold" size={16} color={colors.text} numberOfLines={1} style={styles.name}>
            {from.client}
          </Text>
          <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
            {from.service}
          </Text>
        </View>
        <ChevronRight size={18} color={colors.tealDark} />
      </Tap>
      <Text size={type.helper} color={colors.body} style={{ lineHeight: 17 }}>
        {first} directs their own care and tells you when to come. Start the visit when you arrive; you clock in and out
        the same way.
      </Text>
      {allowed ? (
        <View style={{ gap: 5 }}>
          <View style={styles.facts}>
            <Fact icon={Hourglass} text={`${used} of ${allowed} hours used this week`} />
          </View>
          <View style={styles.track}>
            <View style={[styles.trackFill, { width: `${Math.round(share * 100)}%` }]} />
          </View>
          <Text size={type.label} color={colors.secondary}>
            {Math.max(0, Math.round((allowed - used) * 10) / 10)} hours left on the authorization for this week.
          </Text>
        </View>
      ) : null}
      {during ? null : <Button label="Start a visit" icon={Play} onPress={onStart} />}
    </View>
  );
}

const kindIcon: Record<ServiceLine, LucideIcon> = {
  CFC: HeartHandshake,
  IHSS: UserRoundCheck,
  CNA: Stethoscope,
  HCBS: Target,
  PDN: Syringe,
  IRSS: House,
};

/**
 * Which kind of caregiver this Home is built for: a white floating card like the others, with the
 * role in a pastel badge, what the dashboard is built around as three ticked tiles, and the one
 * shortcut that fits the role as a soft strip along the bottom.
 */
function KindCard({ line, onGo }: { line: ServiceLine; onGo: () => void }) {
  const d = dashboards[line];
  const [title, sub] = d.kind.split(' · ');
  return (
    <View style={styles.kind}>
      <View style={[styles.ring, styles.ringMid]} pointerEvents="none" />
      <View style={[styles.ring, styles.ringSmall]} pointerEvents="none" />
      <View style={styles.kindHead}>
        <Badge icon={kindIcon[line]} tone="teal" />
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="semibold" size={10} color={colors.tealDark} style={styles.caps} numberOfLines={1}>
            Your dashboard
          </Text>
          <Text weight="bold" size={15} color={colors.text} numberOfLines={1} style={styles.name}>
            {title}
          </Text>
        </View>
        {sub ? (
          <View style={styles.kindTag}>
            <Text weight="semibold" size={type.label} color={colors.tealDark} numberOfLines={1}>
              {sub.charAt(0).toUpperCase() + sub.slice(1)}
            </Text>
          </View>
        ) : null}
      </View>
      <Text size={type.helper} color={colors.secondary} style={{ lineHeight: 17 }}>
        {d.line}
      </Text>
      <View style={styles.kindRow}>
        {d.focus.map((f) => (
          <View key={f} style={styles.kindTile}>
            <View style={styles.kindTick}>
              <Check size={10} color={colors.white} strokeWidth={3.4} />
            </View>
            <Text weight="medium" size={type.label} color={colors.text} style={styles.kindTileText}>
              {f}
            </Text>
          </View>
        ))}
      </View>
      <Tap
        onPress={onGo}
        accessibilityRole="link"
        accessibilityLabel={d.action.label}
        style={styles.kindGo}
        pressedStyle={{ backgroundColor: '#D5EFE7' }}>
        <Text weight="semibold" size={type.body} color={colors.tealDark} style={{ flex: 1 }}>
          {d.action.label}
        </Text>
        <GoChevrons color={colors.tealDark} size={15} />
      </Tap>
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
  kind: {
    gap: 10,
    padding: 13,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
    overflow: 'hidden',
  },
  kindHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kindTag: {
    height: 24,
    maxWidth: 150,
    paddingHorizontal: 9,
    borderRadius: 12,
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  kindRow: { flexDirection: 'row', gap: 6 },
  kindTile: {
    flex: 1,
    gap: 5,
    padding: 8,
    borderRadius: 14,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  kindTick: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindTileText: { lineHeight: 14 },
  kindGo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 42,
    paddingHorizontal: 13,
    borderRadius: 14,
    backgroundColor: '#DDF3EC',
  },
  locationOff: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 18,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: 'rgba(217,119,6,0.4)',
  },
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
