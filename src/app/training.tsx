import * as DocumentPicker from 'expo-document-picker';
import {
  BadgeCheck,
  BookOpen,
  CalendarClock,
  Check,
  FileCheck,
  GraduationCap,
  Lock,
  Phone,
  Play,
  Stethoscope,
  TriangleAlert,
  Upload,
} from 'lucide-react-native';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Badge, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { ChoiceRow, Lead, Panel, StepList } from '@/components/Panels';
import { GlassTabs } from '@/components/Tabs';
import { Button, FadeIn, Glass, Screen, softWhite, StatusTag, Tap, Text, useCountUp } from '@/components/ui';
import { Avatar, callNumber } from '@/components/visit';
import { courseStatus, type ComplianceItem, type CourseStatus } from '@/compliance';
import { MonthPicker } from '@/components/MonthPicker';
import { addDays, formatRange, formatShortDay, inService, officePhone, sameDay, type Credential } from '@/data/mock';
import { lmsMigration, trainingMaterials, type Course, type Material } from '@/data/work';
import { useStore } from '@/store';
import { colors, tones, type } from '@/theme';

type Tab = 'todo' | 'courses' | 'certs';

const gold = '#FFD9A0';
const RING = 84;
const STROKE = 9;
const R = (RING - STROKE) / 2;
const AROUND = 2 * Math.PI * R;

export default function Training() {
  const { credentials, restricted, expiredDemo, setExpiredDemo, sendCertificate } = useStore();
  const { courses, lessonsDone, finishLesson, trainingHours, today } = useStore();
  const { compliance, serviceBlock, chartingBlock, supervisory, requestSupervisory } = useStore();
  const { complianceDemo, setComplianceDemo, visits } = useStore();
  const [askDay, setAskDay] = useState<Date | null>(null);
  // A link from an alert or the reminder on Home names one credential or one course to open.
  const params = useLocalSearchParams<{ cred?: string; course?: string; supervisory?: string }>();
  const [course, setCourse] = useState<Course | null>(() => courses.find((c) => c.id === params.course) ?? null);
  const [renewId, setRenewId] = useState<string | null>(params.cred ?? null);
  const [asking, setAsking] = useState(!!params.supervisory);
  const [slot, setSlot] = useState('');
  const key = `${params.cred}|${params.course}|${params.supervisory}`;
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    if (params.supervisory) setAsking(true);
    if (params.course) setCourse(courses.find((c) => c.id === params.course) ?? null);
    if (params.cred) setRenewId(params.cred);
  }
  const renew = credentials.find((c) => c.id === renewId) ?? null;
  const [material, setMaterial] = useState<Material | null>(null);
  const standing = (c: Course) => courseStatus(c, lessonsDone[c.id] ?? 0, today);
  const coursesDone = courses.filter((c) => ['valid', 'expiring'].includes(standing(c).state)).length;
  // Credentials have their own cards below, so the list here is training and the supervisory visit.
  // The visit has a card of its own as well, so only the courses are listed.
  const attention = compliance.filter((i) => i.key.startsWith('course-'));
  const supItem = compliance.find((i) => i.key === 'supervisory');
  const stop = restricted ? undefined : (serviceBlock ?? chartingBlock);
  const fix = (i: ComplianceItem) => {
    if (i.go.course) setCourse(courses.find((c) => c.id === i.go.course) ?? null);
    else if (i.go.cred) setRenewId(i.go.cred);
    else if (i.go.supervisory) setAsking(true);
  };
  // Times the nurse can come: she joins a visit, so the choices are the caregiver's coming days.
  // The nurse joins a visit, so a day can be picked when the caregiver works on it. Someone with no
  // set visits picks any weekday. Up to 60 days ahead.
  const mine = visits.filter((v) => v.day > today && !v.callOff && v.status === 'scheduled');
  const canAsk = (d: Date) =>
    d > today &&
    d <= addDays(today, 60) &&
    (mine.length ? mine.some((v) => sameDay(v.day, d)) : d.getDay() !== 0 && d.getDay() !== 6);
  const onDay = askDay ? mine.filter((v) => sameDay(v.day, askDay)) : [];
  const slots = !askDay
    ? []
    : onDay.length
      ? onDay.map(
          (v) =>
            `${formatShortDay(askDay)} · ${v.daily ? 'during the day' : formatRange(v)} with ${v.client.split(' ')[0]}`,
        )
      : ['morning', 'afternoon'].map((p) => `${formatShortDay(askDay)} · ${p}`);
  const supLate = supervisory.due < today;
  // Expired first, then overdue, expiring and still to do; finished courses last.
  const rank = { expired: 0, overdue: 1, expiring: 2, due: 3, valid: 4 };
  const ordered = [...courses].sort((a, b) => rank[standing(a).state] - rank[standing(b).state]);
  const [tab, setTab] = useState<Tab>('todo');
  const [problem, setProblem] = useState('');
  // Picks the new certificate from the phone's files and sends it to the agency.
  const upload = async (c: Credential) => {
    setProblem('');
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'] });
      if (!picked.canceled) sendCertificate(c.id, picked.assets[0]?.name ?? 'Certificate');
    } catch {
      setProblem('Your files could not be opened on this device.');
    }
  };
  const left = inService.required - trainingHours;
  const share = Math.min(1, trainingHours / inService.required);
  // The ring fills up to the real share when the screen opens.
  const filled = useCountUp(share, 1000);
  const due = credentials.filter((c) => c.tone !== 'green');
  const toDo = attention.length + due.length + (supItem ? 1 : 0);
  const ok = credentials.filter((c) => c.tone === 'green');

  // One credential that needs something, with the one thing to do about it.
  const dueCard = (c: Credential) => (
    <Panel key={c.id}>
      <Tap
        onPress={() => setRenewId(c.id)}
        accessibilityLabel={`${c.name}, ${c.status}. Open details`}
        style={styles.dueTop}>
        <Badge icon={c.sent ? FileCheck : TriangleAlert} tone={c.tone} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="semibold" size={type.cardTitle} color={colors.text} numberOfLines={2}>
            {c.name}
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            {c.detail}
          </Text>
        </View>
        <StatusTag label={c.status} tone={c.tone} />
      </Tap>
      {c.sent ? (
        <View style={styles.sent}>
          <FileCheck size={15} color={tones.blue.fg} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }} numberOfLines={2}>
            <Text weight="semibold" size={type.helper} color={colors.text}>
              {c.sent}
            </Text>{' '}
            sent. Your agency is checking it.
          </Text>
        </View>
      ) : null}
      {c.sent || c.id === 'evaluation' ? (
        <Button label="Call the office" kind="soft" icon={Phone} onPress={() => callNumber(officePhone)} />
      ) : (
        <Button label="Upload new certificate" icon={Upload} onPress={() => upload(c)} />
      )}
    </Panel>
  );

  // In-service hours as a ring, and the three parts of the record, on the dark teal picture.
  const hero = (
    <>
      <Glass style={styles.hours}>
        <View
          style={styles.ring}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: inService.required, now: trainingHours }}>
          <Svg width={RING} height={RING}>
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              r={R}
              stroke="rgba(255,255,255,0.16)"
              strokeWidth={STROKE}
              fill="none"
            />
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              r={R}
              stroke={colors.mint}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${AROUND * filled} ${AROUND}`}
              transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
              fill="none"
            />
          </Svg>
          <View style={styles.ringText}>
            <Text weight="bold" size={17} color={colors.white} style={styles.number}>
              {Math.round(filled * 100)}%
            </Text>
          </View>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text weight="semibold" size={12} color={softWhite} style={styles.caps}>
            In-service hours
          </Text>
          <Text weight="bold" size={19} color={colors.white} style={styles.number}>
            {trainingHours} of {inService.required} h
          </Text>
          <Text weight="semibold" size={type.helper} color={left ? gold : colors.mint}>
            {left ? `${left} more ${left === 1 ? 'hour' : 'hours'} to finish this year` : 'Finished for this year'}
          </Text>
        </View>
      </Glass>

      <GlassTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'todo', label: 'To do', count: toDo },
          { key: 'courses', label: 'Courses', count: courses.length },
          { key: 'certs', label: 'Certificates', count: credentials.length },
        ]}
      />
    </>
  );

  return (
    <Screen back eyebrow="My record" title="Training & credentials" art="bloom" hero={hero}>
      {problem ? (
        <Text weight="semibold" size={type.helper} color={tones.red.fg}>
          {problem}
        </Text>
      ) : null}

      <FadeIn key={tab} soft style={styles.stack}>
        {tab === 'todo' ? (
          <>
            {/* How the record stands, in one sentence. */}
            <Lead
              icon={restricted || stop ? Lock : toDo ? TriangleAlert : BadgeCheck}
              tone={restricted || stop ? 'red' : toDo ? 'amber' : 'green'}
              title={
                restricted || serviceBlock
                  ? 'You cannot take visits right now'
                  : chartingBlock
                    ? 'You cannot submit care notes right now'
                    : toDo
                      ? `${toDo} ${toDo === 1 ? 'thing needs' : 'things need'} you`
                      : 'Everything is up to date'
              }
              line={
                restricted
                  ? restricted.sent
                    ? `Your new ${restricted.name} certificate is with your agency. You can work again once it is approved.`
                    : `Your ${restricted.name} certificate is out of date. Upload the new one to clock in and accept open visits again.`
                  : stop
                    ? `${stop.title}. Fix it below to work as usual again.`
                    : toDo
                      ? 'You can still work. Do these soon so it stays that way.'
                      : 'Nothing is due right now.'
              }
            />

            {due.length ? <SectionLabel>Certificates to renew</SectionLabel> : null}
            {due.map(dueCard)}

            {attention.length ? <SectionLabel>Courses to take</SectionLabel> : null}
            {attention.length ? (
              <Group>
                {attention.map((i) => (
                  <ListRow
                    key={i.key}
                    left={
                      <Badge
                        icon={i.level === 'block' ? Lock : BookOpen}
                        tone={i.level === 'block' ? 'red' : 'amber'}
                      />
                    }
                    title={i.title}
                    line={i.line}
                    right={
                      i.level === 'warn' ? undefined : (
                        <StatusTag label={i.blocks === 'services' ? 'Stops visits' : 'Stops notes'} tone="red" />
                      )
                    }
                    label={`${i.title}. ${i.level === 'block' ? 'This stops work' : 'Warning'}. Open it`}
                    onPress={() => fix(i)}
                  />
                ))}
              </Group>
            ) : null}

            {/* The nurse's visit, owed once a quarter. The caregiver asks for a time; the nurse confirms. */}
            <SectionLabel>Quarterly supervisory visit</SectionLabel>
            <Panel>
              <View style={styles.dueTop}>
                <Avatar name={supervisory.nurse} size={42} />
                <View style={{ flex: 1, gap: 1 }}>
                  <Text weight="semibold" size={type.cardTitle} color={colors.text}>
                    {supervisory.nurse}
                  </Text>
                  <Text size={type.helper} color={colors.secondary}>
                    Joins one of your visits · about 30 min
                  </Text>
                </View>
                <StatusTag
                  label={
                    supItem?.level === 'block'
                      ? 'Stops visits'
                      : supervisory.request
                        ? 'Requested'
                        : supLate
                          ? 'Overdue'
                          : supItem
                            ? 'Due soon'
                            : 'On time'
                  }
                  tone={
                    supItem?.level === 'block' || (supLate && !supervisory.request)
                      ? 'red'
                      : supervisory.request
                        ? 'blue'
                        : supItem
                          ? 'amber'
                          : 'green'
                  }
                />
              </View>
              <View style={styles.dates}>
                <View style={styles.date}>
                  <Text size={type.label} color={colors.secondary}>
                    Last visit
                  </Text>
                  <Text weight="semibold" size={type.body} color={colors.text}>
                    {formatShortDay(supervisory.last)}
                  </Text>
                </View>
                <View style={styles.dateRule} />
                <View style={styles.date}>
                  <Text size={type.label} color={colors.secondary}>
                    {supLate ? 'Was due' : 'Next due'}
                  </Text>
                  <Text weight="semibold" size={type.body} color={supLate ? tones.red.fg : colors.text}>
                    {formatShortDay(supervisory.due)}
                  </Text>
                </View>
              </View>
              {supLate && supItem ? (
                <Text size={type.helper} color={colors.body}>
                  {supItem.line}
                </Text>
              ) : null}
              {supervisory.request ? (
                <View style={styles.sent}>
                  <CalendarClock size={15} color={tones.blue.fg} />
                  <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
                    You asked for{' '}
                    <Text weight="semibold" size={type.helper} color={colors.text}>
                      {supervisory.request.slot}
                    </Text>
                    . Waiting for {supervisory.nurse} to confirm.
                  </Text>
                </View>
              ) : null}
              <Button
                label={supervisory.request ? 'Change time' : 'Ask for a time'}
                kind={supervisory.request || !supLate ? 'soft' : 'main'}
                icon={CalendarClock}
                onPress={() => setAsking(true)}
              />
            </Panel>

            <SectionLabel>In-service training</SectionLabel>
            <ListRow
              left={<Badge icon={Phone} tone="teal" />}
              title={left ? `${left} more ${left === 1 ? 'hour' : 'hours'} this year` : 'Finished for this year'}
              line="Ask the office about the next class"
              label="Call the office about in-service training"
              onPress={() => callNumber(officePhone)}
            />

            <View style={styles.demos}>
              {restricted?.sent ? null : (
                <Tap
                  onPress={() => setExpiredDemo(!expiredDemo)}
                  accessibilityLabel={
                    expiredDemo ? 'Demo: put the CPR certificate back' : 'Demo: show an expired certificate'
                  }
                  style={styles.demo}>
                  <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                    {expiredDemo ? 'Demo: put the CPR certificate back' : 'Demo: show an expired certificate'}
                  </Text>
                </Tap>
              )}
              <Tap
                onPress={() => setComplianceDemo({ ...complianceDemo, course: !complianceDemo.course })}
                accessibilityLabel={
                  complianceDemo.course ? 'Demo: put the course back on time' : 'Demo: show an overdue course'
                }
                style={styles.demo}>
                <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                  {complianceDemo.course ? 'Demo: put the course back on time' : 'Demo: show an overdue course'}
                </Text>
              </Tap>
              <Tap
                onPress={() =>
                  setComplianceDemo({
                    ...complianceDemo,
                    supervisory:
                      complianceDemo.supervisory === 'soon'
                        ? 'late'
                        : complianceDemo.supervisory === 'late'
                          ? 'stopped'
                          : 'soon',
                  })
                }
                accessibilityLabel={supDemo[complianceDemo.supervisory]}
                style={styles.demo}>
                <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                  {supDemo[complianceDemo.supervisory]}
                </Text>
              </Tap>
            </View>
          </>
        ) : null}

        {tab === 'courses' ? (
          <>
            <Panel>
              <View style={styles.dueTop}>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text weight="bold" size={15} color={colors.text}>
                    {coursesDone} of {courses.length} done
                  </Text>
                  <Text size={type.helper} color={colors.secondary}>
                    {coursesDone === courses.length
                      ? 'All your courses are finished'
                      : 'Finishing one adds in-service hours'}
                  </Text>
                </View>
                <Badge icon={GraduationCap} tone="purple" />
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${(coursesDone / Math.max(1, courses.length)) * 100}%` }]} />
              </View>
            </Panel>

            {/* Each one opens its lessons. What needs taking comes before what is finished. */}
            {[
              { name: 'To take', list: ordered.filter((c) => standing(c).state !== 'valid') },
              { name: 'Finished', list: ordered.filter((c) => standing(c).state === 'valid') },
            ].map(({ name, list }) =>
              list.length ? (
                <View key={name} style={styles.stack}>
                  <SectionLabel>{name}</SectionLabel>
                  <Group>
                    {list.map((c) => {
                      const st = standing(c);
                      const done = lessonsDone[c.id] ?? 0;
                      const total = c.lessons.length;
                      const tag = {
                        valid: { label: 'Done', tone: 'green' as const },
                        expiring: { label: 'Expiring', tone: 'amber' as const },
                        expired: { label: 'Expired', tone: 'red' as const },
                        overdue: { label: 'Overdue', tone: 'red' as const },
                        due: done
                          ? { label: `${done}/${total}`, tone: 'blue' as const }
                          : { label: 'New', tone: 'grey' as const },
                      }[st.state];
                      return (
                        <ListRow
                          key={c.id}
                          left={
                            <Badge
                              icon={st.state === 'valid' ? BadgeCheck : BookOpen}
                              tone={st.state === 'valid' ? 'green' : 'purple'}
                            />
                          }
                          title={c.title}
                          line={`${st.line}${c.required ? '' : ' · optional'}`}
                          right={<StatusTag label={tag.label} tone={tag.tone} />}
                          label={`${c.title}, ${tag.label}. ${st.line}`}
                          onPress={() => setCourse(c)}
                        />
                      );
                    })}
                  </Group>
                </View>
              ) : null,
            )}
            {/* Said once, so nobody wonders where the courses they knew have gone. */}
            <Text size={type.helper} color={colors.secondary} style={styles.under}>
              Your courses moved from {lmsMigration.from} to LiliPad OS on {lmsMigration.moved}. Progress and finish
              dates came with them.
            </Text>

            {/* Things to read or watch at any time, apart from the assigned courses. */}
            <SectionLabel>Read or watch any time</SectionLabel>
            <Group>
              {trainingMaterials.map((m) => (
                <ListRow
                  key={m.id}
                  left={<Badge icon={m.kind === 'Video' ? Play : BookOpen} tone="blue" />}
                  title={m.title}
                  line={`${m.kind} · ${m.length}`}
                  onPress={() => setMaterial(m)}
                />
              ))}
            </Group>
          </>
        ) : null}

        {tab === 'certs' ? (
          <>
            {due.length ? <SectionLabel>Needs renewing</SectionLabel> : null}
            {due.map(dueCard)}
            {ok.length ? <SectionLabel>Up to date</SectionLabel> : null}
            {ok.length ? (
              <Group>
                {ok.map((c) => (
                  <ListRow
                    key={c.id}
                    left={<Badge icon={BadgeCheck} tone="green" />}
                    title={c.name}
                    line={c.detail}
                    right={<StatusTag label={c.status} tone={c.tone} />}
                    label={`${c.name}, ${c.status}. Open details`}
                    onPress={() => setRenewId(c.id)}
                  />
                ))}
              </Group>
            ) : null}
          </>
        ) : null}
      </FadeIn>

      <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
        Demo: the credentials, dates and office number are made up. A certificate you upload stays on this phone and
        counts as approved after a few seconds.
      </Text>

      <Sheet
        open={asking}
        onClose={() => setAsking(false)}
        title="Ask for a supervisory visit"
        line={`With ${supervisory.nurse} · ${supLate ? 'was due' : 'due'} ${formatShortDay(supervisory.due)}`}
        icon={Stethoscope}
        tone="teal">
        <Lead
          icon={CalendarClock}
          title={mine.length ? 'Pick a day you are working' : 'Pick a day'}
          line="This is a request. Your nurse confirms it or offers another time."
        />
        <MonthPicker
          today={today}
          value={askDay}
          onPick={(d) => {
            setAskDay(d);
            setSlot('');
          }}
          can={canAsk}
          marked={(d) => mine.some((v) => sameDay(v.day, d))}
        />
        {askDay ? null : (
          <Text size={type.helper} color={colors.secondary} style={{ textAlign: 'center' }}>
            {mine.length ? 'Days with a dot are days you have a visit.' : 'Pick any weekday in the next 60 days.'}
          </Text>
        )}
        {slots.length ? (
          <>
            <SectionLabel>{onDay.length ? 'Which visit?' : 'What time of day?'}</SectionLabel>
            <View accessibilityRole="radiogroup">
              <Group>
                {slots.map((s) => (
                  <ChoiceRow
                    key={s}
                    left={<Badge icon={CalendarClock} tone={slot === s ? 'teal' : 'grey'} />}
                    title={s.slice(s.indexOf(' · ') + 3)}
                    line={askDay ? formatShortDay(askDay) : undefined}
                    on={slot === s}
                    label={s}
                    onPress={() => setSlot(s)}
                  />
                ))}
              </Group>
            </View>
          </>
        ) : null}
        <Button
          label="Send request"
          icon={CalendarClock}
          disabled={!slot}
          onPress={() => {
            requestSupervisory(slot, askDay ?? undefined);
            setAsking(false);
          }}
        />
        <Button label="Call the office instead" kind="soft" icon={Phone} onPress={() => callNumber(officePhone)} />
      </Sheet>

      <Sheet
        open={!!material}
        onClose={() => setMaterial(null)}
        title={material?.title ?? ''}
        line={material ? `${material.kind} · ${material.length}` : undefined}
        icon={BookOpen}
        tone="blue">
        <Lead
          icon={material?.kind === 'Video' ? Play : BookOpen}
          tone="blue"
          title="What it covers"
          line={material?.about}
        />
        <Text size={type.label} color={colors.secondary} style={{ textAlign: 'center' }}>
          Demo: the file itself is not stored in this prototype, so it cannot be opened yet.
        </Text>
      </Sheet>

      {/* One credential: where it stands and the one thing to do about it. */}
      <Sheet
        open={!!renew}
        onClose={() => setRenewId(null)}
        title={renew?.name ?? ''}
        line={renew?.detail}
        icon={renew?.tone === 'green' ? BadgeCheck : TriangleAlert}
        tone={renew?.tone}>
        {renew ? (
          <>
            <Lead
              icon={renew.sent ? FileCheck : renew.tone === 'green' ? BadgeCheck : TriangleAlert}
              tone={renew.tone}
              title={renew.status}
              line={
                renew.sent
                  ? `You sent “${renew.sent}”. Your agency is checking it and will tell you when it is approved.`
                  : renew.tone === 'green'
                    ? 'You will get an alert 30 days before it runs out.'
                    : renew.id === 'evaluation'
                      ? 'Your supervisor does this with you. Call the office to set a day.'
                      : renew.expired
                        ? 'You cannot clock in or take open visits until the new one is approved.'
                        : 'Renew it before it runs out so you can keep working.'
              }
            />
            {renew.sent || renew.tone === 'green' || renew.id === 'evaluation' ? null : (
              <>
                <SectionLabel>How to renew</SectionLabel>
                <StepList
                  steps={[
                    { title: 'Take the class', line: 'The office can tell you where the next one is' },
                    { title: 'Upload the certificate', line: 'A photo or a PDF from your phone' },
                    { title: 'Your agency checks it', line: 'You are told when it is approved' },
                  ]}
                />
              </>
            )}
            {renew.sent || renew.tone === 'green' ? null : renew.id === 'evaluation' ? (
              <Button label="Call the office" icon={Phone} onPress={() => callNumber(officePhone)} />
            ) : (
              <Button
                label="Upload the new certificate"
                icon={Upload}
                onPress={() => {
                  const c = renew;
                  setRenewId(null);
                  upload(c);
                }}
              />
            )}
            {renew.tone === 'green' ? null : (
              <Button
                label="Ask the office about it"
                kind="soft"
                icon={Phone}
                onPress={() => callNumber(officePhone)}
              />
            )}
          </>
        ) : null}
      </Sheet>
      <Lessons
        course={course}
        status={course ? standing(course) : undefined}
        done={course ? (lessonsDone[course.id] ?? 0) : 0}
        onClose={() => setCourse(null)}
        onNext={() => course && finishLesson(course.id)}
      />
    </Screen>
  );
}

const supDemo = {
  soon: 'Demo: make the supervisory visit late',
  late: 'Demo: make the supervisory visit far too late',
  stopped: 'Demo: put the supervisory visit back on time',
};

/** One course, as its lessons in order. The next lesson is the only one that can be done. */
function Lessons({
  course,
  status,
  done,
  onClose,
  onNext,
}: {
  course: Course | null;
  status?: CourseStatus;
  done: number;
  onClose: () => void;
  onNext: () => void;
}) {
  const total = course?.lessons.length ?? 0;
  const finished = done >= total;
  return (
    <Sheet
      open={!!course}
      onClose={onClose}
      title={course?.title ?? ''}
      line={course ? `${course.minutes} min · ${done} of ${total} lessons done` : undefined}
      icon={BookOpen}
      tone="purple">
      {course && status ? (
        <Lead
          icon={finished ? BadgeCheck : GraduationCap}
          tone={finished ? 'green' : status.state === 'expired' || status.state === 'overdue' ? 'red' : 'purple'}
          title={
            finished
              ? 'Course finished'
              : status.state === 'expired'
                ? 'This course has expired'
                : status.state === 'overdue'
                  ? 'This course is overdue'
                  : done
                    ? `${total - done} ${total - done === 1 ? 'lesson' : 'lessons'} to go`
                    : status.completed
                      ? 'You have finished this one'
                      : `${total} short lessons`
          }
          line={
            finished
              ? `${course.hours} ${course.hours === 1 ? 'hour' : 'hours'} added to your in-service training.`
              : status.completed
                ? `${status.line}. ${status.state === 'valid' ? 'You can take it again at any time.' : 'Take it again to renew it.'}`
                : status.line
          }>
          <View style={[styles.track, styles.trackLead]}>
            <View style={[styles.fill, { width: `${total ? (Math.min(done, total) / total) * 100 : 0}%` }]} />
          </View>
        </Lead>
      ) : null}
      {course ? <SectionLabel>Lessons</SectionLabel> : null}
      {course ? (
        <Group>
          {course.lessons.map((name, i) => {
            const state = i < done ? 'done' : i === done ? 'next' : 'later';
            return (
              <View key={name} style={[styles.lesson, state === 'next' && styles.lessonNext]}>
                <View
                  style={[
                    styles.lessonMark,
                    state === 'done' && styles.lessonDone,
                    state === 'next' && styles.lessonNow,
                  ]}>
                  {state === 'done' ? (
                    <Check size={14} color={colors.white} strokeWidth={3.2} />
                  ) : (
                    <Text weight="bold" size={type.helper} color={state === 'next' ? colors.white : colors.secondary}>
                      {i + 1}
                    </Text>
                  )}
                </View>
                <Text
                  weight={state === 'next' ? 'semibold' : 'medium'}
                  size={type.cardTitle}
                  color={state === 'later' ? colors.secondary : colors.text}
                  style={{ flex: 1 }}>
                  {name}
                </Text>
                {state === 'later' ? null : (
                  <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                    {state === 'done' ? 'Done' : 'Next'}
                  </Text>
                )}
              </View>
            );
          })}
        </Group>
      ) : null}
      {course && !finished ? (
        <Button label={done ? `Finish lesson ${done + 1}` : 'Start the first lesson'} icon={Play} onPress={onNext} />
      ) : null}
      {course && finished ? <Button label="Close" kind="soft" onPress={onClose} /> : null}
      <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
        Demo: the lessons have no content yet. Tapping the button marks a lesson done.
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(11,59,60,0.08)', overflow: 'hidden' },
  trackLead: { marginTop: 8 },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.teal },
  lesson: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minHeight: 54,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  lessonNext: { backgroundColor: colors.tealRow },
  lessonMark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E9EEF3',
  },
  lessonDone: { backgroundColor: colors.teal },
  lessonNow: { backgroundColor: colors.header },
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },
  number: { fontVariant: ['tabular-nums'] },
  hours: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 13, marginTop: 14 },
  ring: { width: RING, height: RING },
  ringText: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stack: { gap: 12 },
  under: { paddingHorizontal: 4 },
  dates: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.tealRow,
  },
  date: { flex: 1, alignItems: 'center', gap: 1 },
  dateRule: { width: 1, height: 26, backgroundColor: 'rgba(11,59,60,0.1)' },
  demos: { alignItems: 'center' },
  dueTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 14,
    backgroundColor: tones.blue.bg,
  },
  demo: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
});
