import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  TriangleAlert,
  Car,
  CalendarX2,
  Check,
  ChevronRight,
  ListTodo,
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

import { Badge, Chevron, GoPill, Group, LinkChip, ListRow, SectionLabel, Sheet, TextBadge } from '@/components/List';
import { Lead } from '@/components/Panels';
import { CareArt } from '@/components/Art';
import { CardArt } from '@/components/OnboardingArt';
import { SyncPanel } from '@/components/Sync';
import { isVisitDone as isDone, isVisitProblem as isProblem } from '@/components/Timeline';
import { Button, GlassTile, Screen, softWhite, Stats, StatusTag, Tap, Text } from '@/components/ui';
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
  statusTone,
  type Visit,
} from '@/data/mock';
import { type ServiceLine } from '@/data/services';
import { recordFor } from '@/data/clients';
import { dashboards } from '@/data/roles';
import { locationAllowed } from '@/location';
import { useRecordings } from '@/recordings';
import { isConfidential } from '@/data/confidential';
import { courseStatus } from '@/compliance';
import { useStore } from '@/store';
import { docsMissing, hoursWorked } from '@/visitRules';
import { colors, headerGradient, radius, shadow, type, type Tone } from '@/theme';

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
    online,
    pendingSync,
  } = useStore();
  // With nothing waiting to be sent, the sync line is small print at the end of the screen.
  const synced = online && !pendingSync.length;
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
  const askLocation = locationOff && me.line !== 'IRSS';
  const owed =
    notesToWrite.length + timesToFix.length + myTodos.length + (unsigned.length ? 1 : 0) + (askLocation ? 1 : 0);
  // The visit in the card above is not listed a second time.
  // Home answers, in order: who am I with, where do I go next, what can I do, what do I owe, what is coming.
  const others = selfDirected && !focus ? todayVisits : todayVisits.filter((v) => v.id !== focus?.id);
  const ahead = others.filter((v) => !isDone(v) && !isProblem(v));
  const earlier = others.filter((v) => isDone(v) || isProblem(v));
  const visitRow = (v: Visit, line: string) => (
    <ListRow
      key={v.id}
      left={<Avatar name={v.client} size={34} />}
      title={v.client}
      line={line}
      right={
        v.status === 'scheduled' ? undefined : <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
      }
      label={`${v.client}, ${line}, ${statusLabel[v.status]}`}
      onPress={() => openVisit(v.id)}
    />
  );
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
      {/* Offline, or with changes still to send, this comes first. */}
      {synced ? null : <SyncPanel />}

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

      {/* No schedule for a self-directed client: this card stands in for "up next", and stays under
          the visit while one is going on, without its start button. */}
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

      {selfDirected && focus ? (
        <SelfDirectedCard
          during
          visits={visits}
          hoursWeek={hoursWeek}
          onStart={() => router.navigate('/unscheduled')}
          onClient={(name) => router.navigate({ pathname: '/client/[name]', params: { name } })}
        />
      ) : null}

      {/* Where to go after this one, straight under the visit it follows. */}
      {ahead.length ? (
        <Group>
          {ahead.map((v, i) =>
            visitRow(
              v,
              v.daily ? 'Daily log for today' : `${live && i === 0 ? 'Next' : 'Later today'} · ${formatRange(v)}`,
            ),
          )}
        </Group>
      ) : null}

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

      {/* Everything that is waiting for the caregiver, in one list, the most pressing first. */}
      {owed ? (
        <>
          <SectionLabel>{`To do · ${owed}`}</SectionLabel>
          <Group>
            {askLocation ? (
              <Mini
                icon={MapPinOff}
                tone="red"
                title="Turn on location"
                value="Required"
                label="Location is off. Your state requires it for each visit. Turn it on"
                onPress={() => router.navigate('/location')}
              />
            ) : null}
            {timesToFix.length ? (
              <Mini
                icon={Clock}
                tone="red"
                title={`Fix ${timesToFix.length} clock ${timesToFix.length === 1 ? 'time' : 'times'}`}
                value={formatDay(timesToFix[0].day)}
                label={`${timesToFix.length} clock ${timesToFix.length === 1 ? 'time' : 'times'} to fix. ${statusLabel[timesToFix[0].status]}, ${formatDay(timesToFix[0].day)}`}
                onPress={() => router.navigate('/time-corrections')}
              />
            ) : null}
            {notesToWrite.length ? (
              <Mini
                icon={NotebookPen}
                tone="purple"
                title={`Write ${notesToWrite.length} care ${notesToWrite.length === 1 ? 'note' : 'notes'}`}
                value={formatDay(notesToWrite[0].day)}
                label={`${notesToWrite.length} care ${notesToWrite.length === 1 ? 'note' : 'notes'} to write. Oldest is from ${formatDay(notesToWrite[0].day)}`}
                onPress={() => router.navigate('/notes')}
              />
            ) : null}
            {/* Forms waiting for a signature stay here until they are signed. */}
            {unsigned.length ? (
              <Mini
                icon={FilePen}
                tone="amber"
                title={`Sign ${unsigned.length} ${unsigned.length === 1 ? 'form' : 'forms'}`}
                value={`By ${formatShortDay(unsigned[0].date)}`}
                label={`${unsigned.length} ${unsigned.length === 1 ? 'form' : 'forms'} to sign. Open documents`}
                onPress={() => router.navigate('/documents')}
              />
            ) : null}
            {/* To-dos a teammate gave me from a recording. Tapping one marks it done. */}
            {myTodos.map((t) => (
              <Mini
                key={t.id}
                icon={ListTodo}
                tone="teal"
                title={t.task}
                value={t.due}
                tick
                label={`${t.task}. Due ${t.due}, from ${t.from}. Mark as done`}
                onPress={() => toggleTodo(t.id)}
              />
            ))}
          </Group>
        </>
      ) : null}

      {next.length || openVisits.length ? (
        <>
          <SectionLabel right={<LinkChip label="Full schedule" onPress={() => router.navigate('/schedule')} />}>
            Coming up
          </SectionLabel>
          <Group>
            {next.map((v) => (
              <ListRow
                key={v.id}
                left={<TextBadge top={String(v.day.getDate())} bottom={formatDay(v.day).split(',')[0]} />}
                title={v.client}
                line={v.daily ? 'Daily log' : formatRange(v)}
                label={`${v.client}, ${formatDay(v.day)}, ${formatRange(v)}`}
                onPress={() => openVisit(v.id)}
              />
            ))}
            {openVisits.length ? (
              <Mini
                icon={Sparkles}
                tone="purple"
                title={`${openVisits.length} open ${openVisits.length === 1 ? 'visit' : 'visits'} to look at`}
                onPress={() => router.navigate({ pathname: '/schedule', params: { open: String(Date.now()) } })}
              />
            ) : null}
          </Group>
        </>
      ) : null}

      <WeekCard visits={thisWeek} today={today} now={now} onOpen={() => router.navigate('/schedule')} />

      {earlier.length ? (
        <>
          <SectionLabel>Earlier today</SectionLabel>
          <Group>{earlier.map((v) => visitRow(v, formatRange(v)))}</Group>
        </>
      ) : null}

      {synced ? <SyncPanel /> : null}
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
    ? live
      ? 'Log is open'
      : isToday
        ? 'Ready to fill in'
        : formatDay(v.day)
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

  // The visit going on now is the dark card, as on the Schedule tab; the next one is white.
  const ink = live
    ? { strong: colors.white, soft: softWhite, mark: colors.mint }
    : { strong: colors.header, soft: colors.secondary, mark: colors.tealDark };

  return (
    <View style={[styles.now, live && styles.nowLive]}>
      {live ? <LinearGradient {...headerGradient} style={StyleSheet.absoluteFill} pointerEvents="none" /> : null}
      {live ? (
        <View style={[StyleSheet.absoluteFill, { opacity: 0.5 }]} pointerEvents="none">
          <CardArt />
        </View>
      ) : null}

      {/* Who it is. Tapping here opens the visit; Maps and Call sit beside it. */}
      <View style={styles.head}>
        <Tap onPress={onOpen} accessibilityLabel={`Open visit with ${v.client}`} style={styles.who}>
          <Avatar name={v.client} size={40} />
          <View style={{ flex: 1, gap: 1 }}>
            <Text
              weight="bold"
              size={16}
              color={ink.strong}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
              style={styles.name}>
              {v.client}
            </Text>
            {/* How it stands and when, in one line. The service is on the visit itself. */}
            <View style={styles.overline}>
              {live ? <LiveDot color={live && left <= 0 && !v.daily ? '#FFC56E' : colors.mint} /> : null}
              <Text size={type.helper} color={ink.soft} numberOfLines={1} style={{ flex: 1 }}>
                <Text weight="bold" size={type.helper} color={live && left <= 0 && !v.daily ? '#FFC56E' : ink.mark}>
                  {status}
                </Text>
                {v.daily ? '' : ` · ${live ? `until ${formatTime(v.end)}` : formatTime(v.start)}`}
              </Text>
            </View>
          </View>
        </Tap>
        {/* A confidential address is only shown on the visit itself, where looking at it is recorded. */}
        <Round
          dark={live}
          icon={Navigation}
          label="Open in Maps"
          onPress={() => (isConfidential(v.client) ? onOpen() : openInMaps(v.address))}
        />
        {v.phone ? (
          <Round dark={live} icon={Phone} label={`Call ${v.client}`} onPress={() => callNumber(v.phone!)} />
        ) : null}
      </View>

      {live && !v.daily ? (
        <View style={[styles.track, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
          <View style={[styles.trackFill, { width: `${Math.round(share * 100)}%`, backgroundColor: colors.mint }]} />
        </View>
      ) : null}

      {/* Two buttons of the same height: the quiet one, then the main one. */}
      {live ? (
        <View style={styles.actions}>
          <Tap
            onPress={onOpen}
            accessibilityLabel={v.daily ? 'Open daily log' : 'Details'}
            style={[styles.onDark, styles.side]}
            pressedStyle={{ backgroundColor: 'rgba(255,255,255,0.24)' }}>
            <Text weight="bold" size={type.cardTitle} color={colors.white}>
              {v.daily ? 'Open daily log' : 'Details'}
            </Text>
          </Tap>
          {v.daily ? null : (
            <Tap
              onPress={() => go('/clock-out/[id]')}
              accessibilityLabel="Clock out"
              style={[styles.onDark, styles.main, { backgroundColor: colors.mint, borderColor: colors.mint }]}
              pressedStyle={{ backgroundColor: '#8BEBCB' }}>
              <LogOut size={17} color={colors.header} strokeWidth={2.3} />
              <Text weight="bold" size={type.cardTitle} color={colors.header}>
                Clock out
              </Text>
            </Tap>
          )}
        </View>
      ) : (
        <View style={styles.actions}>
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
              style={[styles.travel, styles.side, traveling && { backgroundColor: colors.tealSoft }]}
              pressedStyle={{ backgroundColor: '#D5EFE7' }}>
              {traveling ? (
                <Square size={14} color={colors.tealDark} strokeWidth={2.4} />
              ) : (
                <Car size={17} color={colors.tealDark} strokeWidth={2.2} />
              )}
              <Text weight="bold" size={type.cardTitle} color={colors.tealDark}>
                {traveling ? asTimer(v.travelStartedAt!, at) : 'Travel'}
              </Text>
            </Tap>
          ) : null}
          <Button
            label={canStart ? 'Start visit' : v.daily ? 'Open daily log' : 'View visit'}
            iconAfter={ArrowRight}
            style={styles.main}
            onPress={canStart ? () => go('/clock-in/[id]') : onOpen}
          />
        </View>
      )}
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
  // While a visit is going on, only the week's hours matter: one row.
  if (during)
    return allowed ? (
      <ListRow
        left={<Badge icon={Hourglass} tone="teal" />}
        title={`${used} of ${allowed} hours used this week`}
        line={`${Math.max(0, Math.round((allowed - used) * 10) / 10)} hours left for ${first}`}
        label={`${used} of ${allowed} authorized hours used this week. Open ${from.client}’s record`}
        onPress={() => onClient(from.client)}
      />
    ) : null;
  return (
    <View style={styles.now}>
      <View style={[styles.ring, styles.ringBig]} pointerEvents="none" />
      <View style={[styles.ring, styles.ringMid]} pointerEvents="none" />
      <Tap onPress={() => onClient(from.client)} accessibilityLabel={`Open ${from.client}’s record`} style={styles.who}>
        <Avatar name={from.client} size={44} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="semibold" size={type.label} color={colors.tealDark} style={styles.caps} numberOfLines={1}>
            Self-directed · no set schedule
          </Text>
          <Text weight="bold" size={16} color={colors.text} numberOfLines={1} style={styles.name}>
            {from.client}
          </Text>
        </View>
        <ChevronRight size={18} color={colors.tealDark} />
      </Tap>
      <Text size={type.body} color={colors.body} style={{ lineHeight: 19 }}>
        {first} directs their own care and tells you when to come. Start the visit when you arrive.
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
      <Button label="Start a visit" icon={Play} onPress={onStart} />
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

/** The one word on the role card's button, for each place it leads to. */
const GO_WORD = { visit: 'Open', nurse: 'Message', plan: 'See plan', start: 'Start' } as const;

/**
 * Which kind of caregiver this Home is built for, in one row: the role, what the work is built
 * around, and the one shortcut that fits the role.
 */
function KindCard({ line, onGo }: { line: ServiceLine; onGo: () => void }) {
  const d = dashboards[line];
  return (
    <Tap
      onPress={onGo}
      accessibilityLabel={`${d.kind.replace(' · ', ', ')}. ${d.focus.join(', ')}. ${d.action.label}`}
      style={styles.kind}
      pressedStyle={{ backgroundColor: colors.tealRow }}>
      <Badge icon={kindIcon[line]} tone="teal" />
      <View style={{ flex: 1, gap: 1 }}>
        <Text weight="semibold" size={type.cardTitle} color={colors.text} numberOfLines={1}>
          {d.kind.split(' · ')[0]}
        </Text>
        <Text size={type.label} color={colors.secondary} numberOfLines={1}>
          {d.focus.join(' · ')}
        </Text>
      </View>
      <GoPill label={GO_WORD[d.action.to]} />
    </Tap>
  );
}

/** A one-line row in a Group: what to do, and when or why on the right. `tick` ends in a ring to mark it done. */
function Mini({
  icon,
  tone,
  title,
  value,
  tick,
  label,
  onPress,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  value?: string;
  tick?: boolean;
  label?: string;
  onPress: () => void;
}) {
  return (
    <Tap
      onPress={onPress}
      hitSlop={0}
      accessibilityLabel={label ?? title}
      style={styles.mini}
      pressedStyle={{ backgroundColor: colors.tealRow }}>
      <Badge icon={icon} tone={tone} />
      <Text weight="medium" size={type.cardTitle} color={colors.text} style={{ flex: 1 }} numberOfLines={tick ? 2 : 1}>
        {title}
      </Text>
      {value ? (
        <Text size={type.helper} color={tone === 'red' ? '#B91C1C' : colors.secondary}>
          {value}
        </Text>
      ) : null}
      {tick ? <View style={styles.miniRing} /> : <Chevron />}
    </Tap>
  );
}

/** A small round icon button at the top of the card. */
function Round({
  icon: Icon,
  label,
  dark,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  dark?: boolean;
  onPress: () => void;
}) {
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={6}
      style={[styles.round, dark && styles.roundDark]}
      pressedStyle={{ backgroundColor: dark ? 'rgba(255,255,255,0.28)' : '#D5EFE7' }}>
      <Icon size={17} color={dark ? colors.white : colors.tealDark} strokeWidth={2.2} />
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

      <View style={styles.weekBody}>
        {/* What this card is, the headline number, then the facts behind it. */}
        <View style={{ flex: 1, gap: 2 }}>
          <Text weight="semibold" size={type.label} color={softWhite} numberOfLines={1}>
            <Text weight="bold" size={type.label} color={colors.mint}>
              This week
            </Text>
            {'  '}
            {range}
          </Text>
          <Text weight="bold" size={type.cardTitle} color={colors.white} numberOfLines={1}>
            {finished} of {due.length} visits done · {percent}%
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
                    { height: d.state === 'none' ? 5 : Math.max(8, Math.round((d.hours / most) * 28)) },
                    d.state === 'done' && { backgroundColor: colors.mint },
                    d.state === 'problem' && { backgroundColor: '#FFC56E' },
                    d.state === 'todo' && d.isToday && { backgroundColor: colors.white },
                  ]}
                />
              </View>
              <Text
                weight={d.isToday ? 'bold' : 'medium'}
                size={type.label}
                color={d.isToday ? colors.white : softWhite}>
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
        <Icon size={16} color={tint} strokeWidth={2.1} />
      </View>
      <View style={styles.quickText}>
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
  quick: { flexDirection: 'row', gap: 8 },
  quickItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 50,
    paddingLeft: 7,
    paddingRight: 3,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  quickIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  quickText: { flex: 1 },
  caps: { textTransform: 'uppercase', letterSpacing: 0.9 },
  tiles: { marginTop: 14 },
  kind: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 54,
    paddingLeft: 13,
    paddingRight: 10,
    paddingVertical: 8,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  mini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 13,
    paddingVertical: 6,
    backgroundColor: colors.white,
  },
  miniRing: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#C3CFCD' },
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
    borderRadius: 24,
    padding: 13,
    gap: 11,
    borderWidth: 1.5,
    borderColor: 'rgba(11,59,60,0.06)',
    boxShadow: shadow.lift,
    overflow: 'hidden',
  },
  nowLive: { borderColor: 'transparent', boxShadow: '0 18px 34px -14px rgba(11,59,60,0.6)' },
  onDark: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
  },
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
  roundDark: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderColor: 'rgba(255,255,255,0.24)',
    boxShadow: 'none',
  },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  travel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.3)',
  },
  rest: { alignItems: 'center', gap: 6, paddingVertical: 26 },
  track: { height: 4, borderRadius: 3, backgroundColor: colors.tealSoft, overflow: 'hidden' },
  trackFill: { height: 4, borderRadius: 3, backgroundColor: colors.teal },
  actions: { flexDirection: 'row', gap: 8 },
  side: { flex: 1, minHeight: 44 },
  main: { flex: 1.4, minHeight: 44 },

  week: {
    gap: 8,
    backgroundColor: colors.header,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(94,224,181,0.22)',
    boxShadow: shadow.dark,
  },
  weekFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  weekBody: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  barCol: { alignItems: 'center', gap: 3, paddingHorizontal: 4, paddingTop: 5, paddingBottom: 3, borderRadius: 11 },
  barColToday: { backgroundColor: 'rgba(255,255,255,0.12)' },
  barSlot: { height: 28, justifyContent: 'flex-end' },
  bar: { width: 9, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.18)' },
});
