import { useLocalSearchParams } from 'expo-router';
import { Check, CircleCheck, Clock, Mail, Send, TriangleAlert, Undo2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Badge, SectionLabel } from '@/components/List';
import { Button, Label, Message, Screen, StatusTag, Tap, Text } from '@/components/ui';
import {
  asWindow,
  caseManager,
  incidentReviewers,
  incidentStatusLabel,
  incidentStatusTone,
  reviewChecks,
  seriousness,
  type IncidentReport,
} from '@/data/incident';
import { formatClock, formatDay } from '@/data/mock';
import { useStore } from '@/store';
import { colors, fonts, noOutline, tones, type } from '@/theme';

/**
 * One incident report after it was sent: where it stands, how long is left to notify the case
 * manager, its history, and the email once it has gone out.
 *
 * The report is never sent on by itself. Someone in the office reads it, ticks what they checked,
 * and either approves it (which submits it and emails the case manager) or sends it back.
 * Demo: that office step is shown on this screen so the flow can be walked through on one phone.
 */
export default function IncidentReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { incidents } = useStore();
  const report = incidents.find((r) => r.id === id);
  if (!report) {
    return (
      <Screen back eyebrow="Incident report" title="Report not found">
        <Message icon={X} tone="red" title="This report could not be opened." line="Go back and pick it again." />
      </Screen>
    );
  }
  return <Body report={report} />;
}

function Body({ report: r }: { report: IncidentReport }) {
  const { reviewIncident, resubmitIncident } = useStore();
  const [now, setNow] = useState(() => Date.now());
  const [reviewer, setReviewer] = useState(incidentReviewers[0]);
  const [ticked, setTicked] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [more, setMore] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const level = seriousness.find((s) => s.key === r.serious);
  const waiting = r.status === 'office_review' || r.status === 'returned';
  const left = r.notifyBy ? r.notifyBy - now : 0;
  const late = !!r.notifyBy && left <= 0;
  const soon = !!r.notifyBy && left > 0 && left < 4 * 3600000;
  const deadline = r.notifyBy ? `${formatDay(new Date(r.notifyBy))} · ${formatClock(new Date(r.notifyBy))}` : '';
  const allChecked = reviewChecks.every((c) => ticked.includes(c));

  return (
    <Screen back art="bloom" eyebrow={r.id} title={`${r.kind} · ${r.client.split(' ')[0]}`} intro={r.when}>
      {/* Where it stands, and the clock on the case manager notice. */}
      <View style={styles.card}>
        <View style={styles.line}>
          <Text weight="bold" size={type.cardTitle} color={colors.text} style={{ flex: 1 }}>
            {r.status === 'office_review'
              ? 'Waiting for office review'
              : r.status === 'returned'
                ? 'The office needs more from you'
                : r.status === 'sent'
                  ? 'Submitted to the case manager'
                  : 'Reviewed and filed'}
          </Text>
          <StatusTag label={incidentStatusLabel[r.status]} tone={incidentStatusTone[r.status]} />
        </View>
        {r.notifyBy ? (
          <View
            style={[styles.window, (late || soon) && waiting && { backgroundColor: tones[late ? 'red' : 'amber'].bg }]}>
            <Clock
              size={16}
              color={waiting && late ? tones.red.fg : waiting && soon ? tones.amber.fg : colors.tealDark}
            />
            <Text size={type.helper} color={colors.text} style={{ flex: 1 }}>
              {r.status === 'sent'
                ? `Case manager notified ${r.email?.sentAt}. The deadline was ${deadline}.`
                : late
                  ? `The 24-hour notice window ended ${asWindow(left)} ago (${deadline}). The office has been alerted.`
                  : `Case manager must be notified by ${deadline}: ${asWindow(left)} left. Counted from when you found out, ${r.discovered}.`}
            </Text>
          </View>
        ) : (
          <Text size={type.helper} color={colors.secondary}>
            No case manager on file for this client, so no outside notice applies.
          </Text>
        )}
        <Text size={type.label} color={colors.secondary}>
          Nothing is sent automatically. A person in the office approves every report.
        </Text>
      </View>

      {/* Sent back: the caregiver adds what was asked for and sends it again. */}
      {r.status === 'returned' ? (
        <>
          <Message
            icon={Undo2}
            tone="amber"
            title={`${r.review?.by.split(' · ')[0]} asked for more`}
            line={r.review?.note ?? ''}
          />
          <View>
            <Label>What you are adding</Label>
            <TextInput
              value={more}
              onChangeText={setMore}
              multiline
              placeholder="Answer what the office asked"
              placeholderTextColor={colors.empty}
              accessibilityLabel="What you are adding to the report"
              style={[styles.box, styles.tall]}
            />
          </View>
          <Button
            label="Send again to the office"
            icon={Send}
            disabled={more.trim().length < 5}
            onPress={() => {
              resubmitIncident(r.id, more.trim());
              setMore('');
              setTicked([]);
              setNote('');
            }}
          />
        </>
      ) : null}

      {/* The email, once it has gone out. */}
      {r.email ? (
        <>
          <SectionLabel>Notification email</SectionLabel>
          <View style={styles.card}>
            <View style={styles.line}>
              <Badge icon={Mail} tone="green" />
              <View style={{ flex: 1, gap: 1 }}>
                <Text weight="semibold" size={type.body} color={colors.text}>
                  To {caseManager.name}
                </Text>
                <Text size={type.label} color={colors.secondary}>
                  {r.email.to} · {r.email.sentAt}
                </Text>
              </View>
            </View>
            <Text weight="semibold" size={type.helper} color={colors.text}>
              {r.email.subject}
            </Text>
            <Text size={type.helper} color={colors.body}>
              {r.email.body}
            </Text>
          </View>
        </>
      ) : null}

      <SectionLabel>The report</SectionLabel>
      <View style={styles.card}>
        <Fact label="What kind" value={`${r.kind} · ${level?.label}`} />
        <Fact label="When and where" value={r.where ? `${r.when} · ${r.where}` : r.when} />
        <Fact label="Found out" value={r.discovered} />
        <Fact label="What happened" value={r.what} />
        {r.injury ? <Fact label="Injury" value={r.injury} /> : null}
        {r.did ? <Fact label="Done right away" value={r.did} /> : null}
        {r.told.length ? <Fact label="Also told" value={r.told.join(', ')} /> : null}
        {r.next ? <Fact label="Next action" value={[r.next, r.doer, r.due].filter(Boolean).join(' · ')} /> : null}
        {r.addendum ? <Fact label="Added later" value={r.addendum} /> : null}
        <Fact label="Reported by" value={`${r.by} · ${r.role}`} />
      </View>

      <SectionLabel>History</SectionLabel>
      <View style={styles.card}>
        {r.history.map((h, i) => (
          <View key={`${h.at}-${i}`} style={styles.line}>
            <View style={styles.dot} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text weight="semibold" size={type.helper} color={colors.text}>
                {h.action}
              </Text>
              <Text size={type.label} color={colors.secondary}>
                {h.who} · {h.at}
                {h.note ? ` · ${h.note}` : ''}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* The office's part, played here for the demo. */}
      {r.status === 'office_review' ? (
        <>
          <SectionLabel>Office review · demo</SectionLabel>
          <View style={[styles.card, styles.office]}>
            <Text size={type.helper} color={colors.secondary}>
              This step belongs to the office console. It is here so you can play the reviewer.
            </Text>
            <Label>Reviewing as</Label>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {incidentReviewers.map((p) => {
                const on = p === reviewer;
                return (
                  <Tap
                    key={p}
                    onPress={() => setReviewer(p)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`Review as ${p}`}
                    style={[styles.chip, on && styles.on]}>
                    <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.text}>
                      {p.split(' · ')[1]}
                    </Text>
                  </Tap>
                );
              })}
            </View>
            {reviewChecks.map((c) => {
              const on = ticked.includes(c);
              return (
                <Tap
                  key={c}
                  onPress={() => setTicked((list) => (on ? list.filter((x) => x !== c) : [...list, c]))}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={c}
                  style={styles.check}>
                  <View style={[styles.tick, on && styles.on]}>
                    {on ? <Check size={13} color={colors.white} strokeWidth={3.4} /> : null}
                  </View>
                  <Text size={type.helper} color={colors.text} style={{ flex: 1 }}>
                    {c}
                  </Text>
                </Tap>
              );
            })}
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Note to the caregiver (needed to send it back)"
              placeholderTextColor={colors.empty}
              accessibilityLabel="Reviewer’s note"
              style={styles.box}
            />
            <Text size={type.label} color={colors.secondary}>
              {allChecked
                ? r.toCaseManager
                  ? `Approving submits the report and emails ${caseManager.name}.`
                  : 'Approving files the report. Nothing is sent outside.'
                : 'Tick all three checks to approve.'}
            </Text>
            <Button
              label={r.toCaseManager ? 'Approve and submit' : 'Approve and file'}
              icon={CircleCheck}
              disabled={!allChecked}
              onPress={() => reviewIncident(r.id, 'approve', reviewer, note.trim() || undefined)}
            />
            <Button
              label="Send back to caregiver"
              icon={Undo2}
              kind="soft"
              disabled={note.trim().length < 5}
              onPress={() => reviewIncident(r.id, 'return', reviewer, note.trim())}
            />
          </View>
        </>
      ) : null}

      {late && waiting ? (
        <View style={styles.line}>
          <TriangleAlert size={15} color={tones.red.fg} />
          <Text size={type.label} color={tones.red.fg} style={{ flex: 1 }}>
            Late notice is recorded with the report, with the reason, when the office submits it.
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}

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

const styles = StyleSheet.create({
  card: {
    gap: 10,
    padding: 13,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  office: { borderStyle: 'dashed', borderColor: colors.teal },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  window: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.teal },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  tick: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  on: { backgroundColor: colors.teal, borderColor: colors.teal },
  box: {
    minHeight: 48,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    ...noOutline,
  },
  tall: { minHeight: 90, paddingTop: 12, textAlignVertical: 'top' },
});
