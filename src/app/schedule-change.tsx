import { CalendarSync, Check, FileSearch, Send, ShieldCheck, Stethoscope } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Badge, FLOAT, SectionLabel } from '@/components/List';
import { Button, Screen, StatusTag, Tap, Text } from '@/components/ui';
import { changeKinds } from '@/data/chat';
import { formatDay, formatRange } from '@/data/mock';
import { changeApprovers, parCheck } from '@/data/scheduleRules';
import { useStore } from '@/store';
import { colors, fonts, noOutline, type } from '@/theme';

/**
 * Asking for a visit to be moved or given to someone else. The caregiver only asks: the agency's
 * Caregiver Administrator decides, and the schedule stays as it is until then.
 */
export default function ScheduleChange() {
  const { visits, today, changeRequests, askChange } = useStore();
  const upcoming = visits.filter((v) => v.day >= today && v.status === 'scheduled' && !v.daily).slice(0, 6);
  const [visitId, setVisitId] = useState<string | null>(null);
  const [kind, setKind] = useState('');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  const picked = upcoming.find((v) => v.id === visitId);
  const asked = (id: string) => changeRequests.some((c) => c.visitId === id);
  const ready = !!picked && !!kind;
  // Who decides, and whether the change touches the authorization. Shown before anything is sent.
  const approvers = picked ? changeApprovers(picked) : [];
  const nurse = approvers.includes('Supervising nurse');
  const par = picked && kind ? parCheck(kind, picked) : null;

  return (
    <Screen
      back
      eyebrow="Communication"
      title="Request a schedule change"
      intro="Ask for a visit to be moved, shortened or covered by someone else."
      art="bloom">
      <View style={styles.rule}>
        <ShieldCheck size={18} color={colors.tealDark} />
        <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
          Your Caregiver Administrator makes the final decision. Keep the visit as scheduled until they approve.
        </Text>
      </View>

      <SectionLabel>Which visit?</SectionLabel>
      {upcoming.length === 0 ? (
        <Text size={type.helper} color={colors.secondary}>
          You have no upcoming visits to change.
        </Text>
      ) : null}
      <View style={styles.list} accessibilityRole="radiogroup">
        {upcoming.map((v) => {
          const on = v.id === visitId;
          return (
            <Tap
              key={v.id}
              onPress={() => {
                setVisitId(v.id);
                setSent(false);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`Visit: ${v.client}, ${formatDay(v.day)}`}
              style={[styles.visit, on && styles.visitOn]}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text weight="bold" size={type.body} color={colors.text} numberOfLines={1}>
                  {v.client}
                </Text>
                <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
                  {formatDay(v.day)} · {formatRange(v)}
                </Text>
              </View>
              {asked(v.id) ? <StatusTag label="Asked" tone="amber" /> : null}
              <View style={[styles.dot, on && styles.dotOn]}>
                {on ? <Check size={13} color={colors.white} strokeWidth={3.4} /> : null}
              </View>
            </Tap>
          );
        })}
      </View>

      <SectionLabel>What do you need?</SectionLabel>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {changeKinds.map((k) => {
          const on = k === kind;
          return (
            <Tap
              key={k}
              onPress={() => setKind(k)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`Change: ${k}`}
              style={[styles.chip, on && styles.chipOn]}>
              <Text weight={on ? 'bold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
                {k}
              </Text>
            </Tap>
          );
        })}
      </View>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="When would work instead, or why (optional)"
        placeholderTextColor={colors.empty}
        accessibilityLabel="Note for your agency"
        style={styles.box}
      />

      {picked && nurse ? (
        <View style={styles.rule}>
          <Stethoscope size={18} color={colors.tealDark} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            This is a skilled shift. The supervising nurse approves the change first, then your Caregiver Administrator.
          </Text>
        </View>
      ) : null}
      {par ? (
        <View style={[styles.rule, par.need !== 'no' && styles.ruleWarn]}>
          <FileSearch size={18} color={par.need === 'no' ? colors.tealDark : '#B45309'} />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="semibold" size={type.helper} color={colors.text}>
              {par.need === 'no'
                ? 'PAR check: no new authorization needed'
                : par.need === 'likely'
                  ? 'PAR check: a new authorization is likely needed'
                  : 'PAR check: the office has to look'}
            </Text>
            <Text size={type.helper} color={colors.body}>
              {par.line}
            </Text>
          </View>
        </View>
      ) : null}

      <Button
        label={sent ? 'Sent' : 'Send request'}
        icon={sent ? Check : Send}
        kind={sent ? 'soft' : 'main'}
        disabled={!ready && !sent}
        onPress={() => {
          if (sent || !picked) return;
          askChange({
            visitId: picked.id,
            visitLine: `${picked.client} · ${formatDay(picked.day)} · ${formatRange(picked)}`,
            kind,
            note: note.trim() || undefined,
            approvers,
            par: par ?? { need: 'no', line: '' },
          });
          setVisitId(null);
          setKind('');
          setNote('');
          setSent(true);
        }}
      />
      <Text size={type.helper} color={sent ? colors.tealDark : colors.secondary} style={styles.center}>
        {sent ? 'Sent. Nothing changes until your agency answers.' : 'Pick the visit and what you need.'}
      </Text>

      {changeRequests.length ? <SectionLabel>My requests</SectionLabel> : null}
      {changeRequests.map((c) => (
        <View key={c.id} style={styles.sent}>
          <View style={styles.sentTop}>
            <Badge icon={CalendarSync} tone="blue" />
            <View style={{ flex: 1, gap: 1 }}>
              <Text weight="bold" size={type.body} color={colors.text}>
                {c.kind}
              </Text>
              <Text size={type.label} color={colors.secondary}>
                {c.visitLine}
              </Text>
            </View>
            <StatusTag label={c.approvers[0] === 'Supervising nurse' ? 'Waiting for nurse' : 'Waiting'} tone="amber" />
          </View>
          <Text size={type.label} color={colors.secondary}>
            Approval: {c.approvers.join(', then ')}
            {c.par.need !== 'no' ? ' · PAR check flagged for the office' : ''}
          </Text>
          {c.note ? (
            <Text size={type.helper} color={colors.body}>
              “{c.note}”
            </Text>
          ) : null}
        </View>
      ))}

      <Text size={type.label} color={colors.empty} style={styles.center}>
        The exact rules for shift changes are still being set. Demo: no agency is connected, so a request stays on
        “Waiting”.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ruleWarn: { backgroundColor: '#FFF4DE' },
  center: { textAlign: 'center' },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 13,
    borderRadius: 18,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
  list: { gap: 8 },
  visit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: 'rgba(11,59,60,0.06)',
  },
  visitOn: { borderColor: colors.teal },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.empty,
  },
  dotOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.header, borderColor: colors.header },
  box: {
    ...noOutline,
    minHeight: 44,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  sent: {
    padding: 13,
    gap: 8,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  sentTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
