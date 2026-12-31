import * as DocumentPicker from 'expo-document-picker';
import {
  BadgeCheck,
  CalendarClock,
  FileBadge,
  FileCheck,
  Phone,
  ShieldAlert,
  ArrowRightLeft,
  Lock,
  Stethoscope,
  TriangleAlert,
  Upload,
  BookOpen,
  Check,
  Play,
} from 'lucide-react-native';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Badge, FLOAT, Group, LinkChip, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Button, Glass, GlassTile, Screen, softWhite, Stats, StatusTag, Tap, Text, useCountUp } from '@/components/ui';
import { callNumber } from '@/components/visit';
import { courseStatus, type ComplianceItem, type CourseStatus } from '@/compliance';
import { MonthPicker } from '@/components/MonthPicker';
import { addDays, formatRange, formatShortDay, inService, officePhone, sameDay, type Credential } from '@/data/mock';
import { lmsMigration, trainingMaterials, type Course, type Material } from '@/data/work';
import { useStore } from '@/store';
import { colors, tones, type } from '@/theme';

const gold = '#FFD9A0';
const RING = 104;
const STROKE = 10;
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
  const attention = compliance.filter((i) => !i.key.startsWith('cred-'));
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
  const valid = credentials.filter((c) => c.tone === 'green').length;
  const toRenew = credentials.length - valid;
  const due = credentials.filter((c) => c.tone !== 'green');
  const ok = credentials.filter((c) => c.tone === 'green');

  // In-service hours as a ring, and the credentials counted, on the dark teal picture.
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

      <Stats style={styles.tiles}>
        <GlassTile label="On file" value={String(credentials.length)} line="Credentials" icon={FileBadge} />
        <GlassTile label="Valid" value={String(valid)} line="Up to date" icon={BadgeCheck} />
        <GlassTile
          label="To renew"
          value={String(toRenew)}
          line={toRenew ? 'Renew soon' : 'Nothing due'}
          icon={TriangleAlert}
          color={toRenew ? gold : colors.mint}
        />
      </Stats>
    </>
  );

  return (
    <Screen back eyebrow="My record" title="Training & credentials" art="bloom" hero={hero}>
      {/* How the record stands, in one sentence. */}
      <View style={styles.say}>
        <Text weight="bold" size={15} color={colors.text} style={styles.sayLine}>
          {restricted || serviceBlock
            ? 'You cannot take visits right now.'
            : chartingBlock
              ? 'You cannot submit care notes right now.'
              : toRenew
                ? `${toRenew} ${toRenew === 1 ? 'credential needs' : 'credentials need'} renewing.`
                : 'Everything is up to date.'}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {restricted
            ? restricted.sent
              ? `Your new ${restricted.name} certificate is with your agency. You can work again once it is approved.`
              : `Your ${restricted.name} certificate is out of date. Upload the new one to work again.`
            : stop
              ? `${stop.title}. Fix it below to work as usual again.`
              : toRenew
                ? 'Renew these first so you can keep taking visits.'
                : 'Nothing is due right now.'}
        </Text>
      </View>

      {restricted ? (
        <View style={styles.block}>
          <ShieldAlert size={20} color={tones.red.fg} strokeWidth={2.2} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text weight="bold" size={type.body} color={tones.red.fg}>
              Restricted
            </Text>
            <Text size={type.helper} color={colors.body}>
              Until this is fixed you cannot clock in or accept open visits.
            </Text>
          </View>
        </View>
      ) : null}
      {problem ? (
        <Text weight="semibold" size={type.helper} color={tones.red.fg}>
          {problem}
        </Text>
      ) : null}

      {/* Training and the supervisory visit: what stops work first, then what is coming up. */}
      {attention.length ? <SectionLabel>Needs your attention</SectionLabel> : null}
      {attention.map((i) => {
        const tone = i.level === 'block' ? 'red' : 'amber';
        return (
          <Tap
            key={i.key}
            onPress={() => fix(i)}
            accessibilityLabel={`${i.title}. ${i.level === 'block' ? 'This stops work' : 'Warning'}. Open it`}
            style={[styles.need, { borderColor: tones[tone].edge, backgroundColor: tones[tone].bg }]}>
            {i.level === 'block' ? (
              <Lock size={18} color={tones.red.fg} strokeWidth={2.3} />
            ) : (
              <TriangleAlert size={18} color={tones.amber.fg} strokeWidth={2.3} />
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <Text weight="bold" size={type.body} color={tones[tone].fg}>
                {i.title}
              </Text>
              <Text size={type.helper} color={colors.body}>
                {i.line}
              </Text>
            </View>
            <StatusTag
              label={i.level === 'warn' ? 'Warning' : i.blocks === 'services' ? 'Stops visits' : 'Stops notes'}
              tone={tone}
            />
          </Tap>
        );
      })}

      {/* The nurse's visit, owed once a quarter. The caregiver asks for a time; the nurse confirms. */}
      <SectionLabel>Quarterly supervisory visit</SectionLabel>
      <View style={styles.course}>
        <View style={styles.dueTop}>
          <Badge icon={Stethoscope} tone={supLate ? 'red' : 'teal'} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text weight="bold" size={13} color={colors.text}>
              With {supervisory.nurse}
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              Last {formatShortDay(supervisory.last)} · {supLate ? 'was due' : 'next due'}{' '}
              {formatShortDay(supervisory.due)}
            </Text>
          </View>
          <StatusTag
            label={supervisory.request ? 'Requested' : supLate ? 'Overdue' : 'Due soon'}
            tone={supervisory.request ? 'blue' : supLate ? 'red' : 'amber'}
          />
        </View>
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
        <View style={styles.dueFoot}>
          <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
            She joins one of your visits. It takes about 30 minutes.
          </Text>
          <LinkChip label={supervisory.request ? 'Change time' : 'Ask for a time'} onPress={() => setAsking(true)} />
        </View>
      </View>
      <Sheet
        open={asking}
        onClose={() => setAsking(false)}
        title="Ask for a supervisory visit"
        line={`With ${supervisory.nurse} · ${supLate ? 'was due' : 'due'} ${formatShortDay(supervisory.due)}`}
        icon={Stethoscope}
        tone="teal">
        <Text size={type.body} color={colors.body} style={{ lineHeight: 19 }}>
          Pick a day you are working, then the visit she should join. This is a request: your nurse confirms it or
          offers another time.
        </Text>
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
        {slots.map((s) => {
          const on = slot === s;
          return (
            <Tap
              key={s}
              onPress={() => setSlot(s)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={s}
              style={[styles.lesson, on && styles.lessonNext]}>
              <View style={[styles.lessonMark, on && styles.lessonDone]}>
                {on ? <Check size={13} color={colors.white} strokeWidth={3.4} /> : null}
              </View>
              <Text weight={on ? 'bold' : 'medium'} size={type.body} color={colors.text} style={{ flex: 1 }}>
                {s}
              </Text>
            </Tap>
          );
        })}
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

      {/* What is due comes first, each with its date and one thing to do. */}
      {due.map((c) => (
        <View key={c.id} style={[styles.due, { borderColor: tones[c.tone].bg }]}>
          <Tap
            onPress={() => setRenewId(c.id)}
            accessibilityLabel={`${c.name}, ${c.status}. Open details`}
            style={styles.dueTop}>
            <Badge icon={c.sent ? FileCheck : TriangleAlert} tone={c.tone} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text weight="bold" size={13} color={colors.text} numberOfLines={2}>
                {c.name}
              </Text>
              <View style={styles.line}>
                <CalendarClock size={14} color={colors.secondary} />
                <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
                  {c.detail}
                </Text>
              </View>
            </View>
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
          <View style={styles.dueFoot}>
            <StatusTag label={c.status} tone={c.tone} />
            <View style={{ flex: 1 }} />
            {c.sent ? (
              <LinkChip label="Call the office" onPress={() => callNumber(officePhone)} />
            ) : c.id === 'evaluation' ? (
              <LinkChip label="Call the office" onPress={() => callNumber(officePhone)} />
            ) : (
              <Tap
                onPress={() => upload(c)}
                accessibilityLabel={`Upload new certificate for ${c.name}`}
                style={styles.upload}
                pressedStyle={{ opacity: 0.85 }}>
                <Upload size={15} color={colors.white} strokeWidth={2.4} />
                <Text weight="bold" size={type.helper} color={colors.white}>
                  Upload new
                </Text>
              </Tap>
            )}
          </View>
        </View>
      ))}

      {/* Courses the agency assigned. Each one opens its lessons; finishing it adds in-service hours. */}
      <SectionLabel
        right={
          <Text weight="semibold" size={type.label} color={colors.secondary}>
            {coursesDone} of {courses.length} done
          </Text>
        }>
        Training assignments
      </SectionLabel>
      {/* Said once, so nobody wonders where the courses they knew have gone. */}
      <View style={styles.moved}>
        <ArrowRightLeft size={16} color={colors.tealDark} strokeWidth={2.2} />
        <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
          Your courses moved from {lmsMigration.from} to LiliPad OS on {lmsMigration.moved}. Progress and finish dates
          came with them.
        </Text>
      </View>
      {ordered.map((c) => {
        const st = standing(c);
        const total = c.lessons.length;
        // A course finished in the earlier system has no lessons ticked here: it shows as whole.
        const done = st.completed
          ? Math.max(lessonsDone[c.id] ?? 0, st.state === 'expired' ? 0 : total)
          : (lessonsDone[c.id] ?? 0);
        const finished = st.state === 'valid' || st.state === 'expiring';
        const tag =
          st.state === 'valid'
            ? { label: 'Done', tone: 'green' as const }
            : st.state === 'expiring'
              ? { label: 'Expiring', tone: 'amber' as const }
              : st.state === 'expired'
                ? { label: 'Expired', tone: 'red' as const }
                : st.state === 'overdue'
                  ? { label: 'Overdue', tone: 'red' as const }
                  : done
                    ? { label: `${done}/${total}`, tone: 'blue' as const }
                    : { label: 'New', tone: 'grey' as const };
        return (
          <Tap
            key={c.id}
            onPress={() => setCourse(c)}
            accessibilityLabel={`${c.title}, ${tag.label}. ${st.line}`}
            style={styles.course}>
            <View style={styles.dueTop}>
              <Badge icon={finished ? BadgeCheck : BookOpen} tone={finished ? 'green' : 'purple'} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="bold" size={13} color={colors.text} numberOfLines={2}>
                  {c.title}
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {st.line}
                </Text>
                <Text size={type.label} color={colors.empty}>
                  {finished ? `${c.minutes} min · ` : ''}
                  {c.required ? 'Required' : 'Optional'}
                  {c.migrated ? ` · from ${lmsMigration.from}` : ''}
                </Text>
              </View>
              <StatusTag label={tag.label} tone={tag.tone} />
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${(done / total) * 100}%` }]} />
            </View>
          </Tap>
        );
      })}

      {/* Things to read or watch at any time, apart from the assigned courses. */}
      <SectionLabel>Training materials</SectionLabel>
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
      <Sheet
        open={!!material}
        onClose={() => setMaterial(null)}
        title={material?.title ?? ''}
        line={material ? `${material.kind} · ${material.length}` : undefined}
        icon={BookOpen}
        tone="blue">
        <Text size={type.body} color={colors.body} style={{ lineHeight: 19 }}>
          {material?.about}
        </Text>
        <View style={styles.sent}>
          <BookOpen size={15} color={tones.blue.fg} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            Demo: the file itself is not stored in this prototype, so it cannot be opened yet.
          </Text>
        </View>
      </Sheet>

      {ok.length ? <SectionLabel>Certifications up to date</SectionLabel> : null}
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

      <SectionLabel>In-service training</SectionLabel>
      <ListRow
        left={<Badge icon={Phone} tone="teal" />}
        title={left ? `${left} more ${left === 1 ? 'hour' : 'hours'} this year` : 'Finished for this year'}
        line="Ask the office about the next class"
        label="Call the office about in-service training"
        onPress={() => callNumber(officePhone)}
      />

      <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
        Demo: the credentials, dates and office number are made up. A certificate you upload stays on this phone and
        counts as approved after a few seconds.
      </Text>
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
            <View style={styles.dueFoot}>
              <StatusTag label={renew.status} tone={renew.tone} />
            </View>
            <Text size={type.body} color={colors.body} style={{ lineHeight: 19 }}>
              {renew.sent
                ? `You sent “${renew.sent}”. Your agency is checking it and will tell you when it is approved.`
                : renew.tone === 'green'
                  ? 'This is up to date. You will get an alert 30 days before it runs out.'
                  : renew.id === 'evaluation'
                    ? 'Your supervisor does this with you. Call the office to set a day.'
                    : renew.expired
                      ? 'This is out of date, so you cannot clock in or take open visits. Upload the new certificate and your agency will check it.'
                      : 'This runs out soon. Take the class, then upload the new certificate here so you can keep working.'}
            </Text>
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
      {restricted?.sent ? null : (
        <Tap
          onPress={() => setExpiredDemo(!expiredDemo)}
          accessibilityLabel={expiredDemo ? 'Demo: put the CPR certificate back' : 'Demo: show an expired certificate'}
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
        <View style={styles.sent}>
          <CalendarClock size={15} color={tones.blue.fg} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            {status.completed && !finished
              ? `${status.line}. ${status.state === 'valid' ? 'You can take it again at any time.' : 'Take it again to renew it.'}`
              : status.line}
          </Text>
        </View>
      ) : null}
      {course?.lessons.map((name, i) => {
        const state = i < done ? 'done' : i === done ? 'next' : 'later';
        return (
          <View key={name} style={[styles.lesson, state === 'next' && styles.lessonNext]}>
            <View style={[styles.lessonMark, state === 'done' && styles.lessonDone]}>
              {state === 'done' ? (
                <Check size={13} color={colors.white} strokeWidth={3.4} />
              ) : (
                <Text weight="bold" size={12} color={state === 'next' ? colors.tealDark : colors.secondary}>
                  {i + 1}
                </Text>
              )}
            </View>
            <Text
              weight={state === 'next' ? 'bold' : 'medium'}
              size={type.body}
              color={state === 'later' ? colors.secondary : colors.text}
              style={{ flex: 1 }}>
              {name}
            </Text>
            {state === 'done' ? (
              <Text weight="semibold" size={type.label} color={colors.tealDark}>
                Done
              </Text>
            ) : null}
          </View>
        );
      })}
      {course && !finished ? (
        <Button label={done ? `Finish lesson ${done + 1}` : 'Start the first lesson'} icon={Play} onPress={onNext} />
      ) : null}
      {course && finished ? (
        <View style={styles.sent}>
          <BadgeCheck size={17} color={colors.tealDark} />
          <Text weight="semibold" size={type.helper} color={colors.tealDark} style={{ flex: 1 }}>
            Course finished. {course.hours} hour added to your in-service training.
          </Text>
        </View>
      ) : null}
      <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
        Demo: the lessons have no content yet. Tapping the button marks a lesson done.
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  course: {
    padding: 13,
    gap: 10,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.fill, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.teal },
  lesson: {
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
  lessonNext: { borderColor: colors.teal, borderWidth: 1.5 },
  lessonMark: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill,
  },
  lessonDone: { backgroundColor: colors.teal },
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },
  number: { fontVariant: ['tabular-nums'] },
  hours: { flexDirection: 'row', alignItems: 'center', gap: 18, padding: 13, marginTop: 16 },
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
  tiles: { marginTop: 10 },

  say: { gap: 2, marginTop: 2 },
  sayLine: { letterSpacing: -0.4, lineHeight: 21 },
  due: { padding: 13, gap: 10, borderRadius: 24, backgroundColor: colors.white, borderWidth: 1.5, boxShadow: FLOAT },
  dueTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dueFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  block: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 20,
    backgroundColor: tones.red.bg,
    borderWidth: 1,
    borderColor: tones.red.edge,
  },
  sent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 14,
    backgroundColor: tones.blue.bg,
  },
  upload: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 19,
    backgroundColor: colors.header,
  },
  need: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderRadius: 20, borderWidth: 1 },
  moved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 14,
    backgroundColor: tones.teal.bg,
  },
  demo: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
});
