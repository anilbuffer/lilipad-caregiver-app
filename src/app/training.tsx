import * as DocumentPicker from 'expo-document-picker';
import {
  BadgeCheck,
  CalendarClock,
  FileBadge,
  FileCheck,
  Phone,
  ShieldAlert,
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
import { formatShortDay, inService, officePhone, type Credential } from '@/data/mock';
import { trainingMaterials, type Course, type Material } from '@/data/work';
import { useStore } from '@/store';
import { colors, tones, type } from '@/theme';

const gold = '#FFD9A0';
const RING = 104;
const STROKE = 10;
const R = (RING - STROKE) / 2;
const AROUND = 2 * Math.PI * R;

export default function Training() {
  const { credentials, restricted, expiredDemo, setExpiredDemo, sendCertificate } = useStore();
  const { courses, lessonsDone, finishLesson, trainingHours } = useStore();
  // A link from an alert or the reminder on Home names one credential or one course to open.
  const params = useLocalSearchParams<{ cred?: string; course?: string }>();
  const [course, setCourse] = useState<Course | null>(() => courses.find((c) => c.id === params.course) ?? null);
  const [renewId, setRenewId] = useState<string | null>(params.cred ?? null);
  const [seen, setSeen] = useState(`${params.cred}|${params.course}`);
  if (seen !== `${params.cred}|${params.course}`) {
    setSeen(`${params.cred}|${params.course}`);
    if (params.course) setCourse(courses.find((c) => c.id === params.course) ?? null);
    if (params.cred) setRenewId(params.cred);
  }
  const renew = credentials.find((c) => c.id === renewId) ?? null;
  const [material, setMaterial] = useState<Material | null>(null);
  const coursesDone = courses.filter((c) => (lessonsDone[c.id] ?? 0) >= c.lessons.length).length;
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
          {restricted
            ? 'You cannot take visits right now.'
            : toRenew
              ? `${toRenew} ${toRenew === 1 ? 'credential needs' : 'credentials need'} renewing.`
              : 'Everything is up to date.'}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {restricted
            ? restricted.sent
              ? `Your new ${restricted.name} certificate is with your agency. You can work again once it is approved.`
              : `Your ${restricted.name} certificate is out of date. Upload the new one to work again.`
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
      {courses.map((c) => {
        const done = lessonsDone[c.id] ?? 0;
        const total = c.lessons.length;
        const finished = done >= total;
        return (
          <Tap
            key={c.id}
            onPress={() => setCourse(c)}
            accessibilityLabel={`${c.title}, ${done} of ${total} lessons done`}
            style={styles.course}>
            <View style={styles.dueTop}>
              <Badge icon={finished ? BadgeCheck : BookOpen} tone={finished ? 'green' : 'purple'} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="bold" size={13} color={colors.text} numberOfLines={2}>
                  {c.title}
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {finished
                    ? `Finished · ${c.hours} in-service hour`
                    : `${c.minutes} min · due ${formatShortDay(c.due)}`}
                </Text>
              </View>
              <StatusTag
                label={finished ? 'Done' : done ? `${done}/${total}` : 'New'}
                tone={finished ? 'green' : done ? 'blue' : 'grey'}
              />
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
    </Screen>
  );
}

/** One course, as its lessons in order. The next lesson is the only one that can be done. */
function Lessons({
  course,
  done,
  onClose,
  onNext,
}: {
  course: Course | null;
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
      line={course ? `${done} of ${total} lessons done` : undefined}
      icon={BookOpen}
      tone="purple">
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
  demo: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
});
