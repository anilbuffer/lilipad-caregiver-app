import {
  CalendarDays,
  CalendarSync,
  Check,
  Clock,
  FileSearch,
  Send,
  ShieldCheck,
  TimerOff,
  TimerReset,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Group, SectionLabel } from '@/components/List';
import { ChoiceRow, DayTile, Empty, Lead, NoteBox, Panel, StepList } from '@/components/Panels';
import { Button, Screen, StatusTag, Text } from '@/components/ui';
import { changeKinds } from '@/data/chat';
import { formatDay, formatRange } from '@/data/mock';
import { changeApprovers, parCheck } from '@/data/scheduleRules';
import { useStore } from '@/store';
import { colors, type, type Tone } from '@/theme';

const LOOK: Record<string, { icon: LucideIcon; tone: Tone }> = {
  'A different time': { icon: Clock, tone: 'teal' },
  'A different day': { icon: CalendarDays, tone: 'blue' },
  'Someone else should take it': { icon: Users, tone: 'purple' },
  'Fewer hours': { icon: TimerOff, tone: 'amber' },
  'More hours': { icon: TimerReset, tone: 'green' },
};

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
  const par = picked && kind ? parCheck(kind, picked) : null;

  const send = () => {
    if (!picked) return;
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
  };

  const footer = upcoming.length ? (
    <>
      <Text size={type.helper} color={colors.secondary} style={styles.center}>
        {ready
          ? 'Nothing changes until your agency answers.'
          : picked
            ? 'Now pick what you need.'
            : 'Pick the visit and what you need.'}
      </Text>
      <Button label="Send request" icon={Send} disabled={!ready} onPress={send} />
    </>
  ) : undefined;

  return (
    <Screen
      back
      eyebrow="Communication"
      title="Request a schedule change"
      intro="Ask for a visit to be moved, shortened or covered."
      art="bloom"
      footer={footer}>
      {sent ? (
        <Lead
          icon={Check}
          tone="green"
          title="Your request is sent"
          line="Nothing changes until your agency answers. You can follow it below."
        />
      ) : (
        <Lead
          icon={ShieldCheck}
          title="Your agency decides"
          line="Keep the visit as scheduled until your Caregiver Administrator approves."
        />
      )}

      <SectionLabel>Which visit?</SectionLabel>
      {upcoming.length === 0 ? (
        <Empty title="No visits to change" line="Your upcoming visits show here once your agency plans them." />
      ) : (
        <View accessibilityRole="radiogroup">
          <Group>
            {upcoming.map((v) => (
              <ChoiceRow
                key={v.id}
                left={<DayTile day={formatDay(v.day).split(',')[0]} date={v.day.getDate()} />}
                title={v.client}
                line={`${formatRange(v)}${asked(v.id) ? ' · change asked' : ''}`}
                on={v.id === visitId}
                label={`Visit: ${v.client}, ${formatDay(v.day)}${asked(v.id) ? ', change already asked' : ''}`}
                onPress={() => {
                  setVisitId(v.id);
                  setSent(false);
                }}
              />
            ))}
          </Group>
        </View>
      )}

      {upcoming.length ? (
        <>
          <SectionLabel>What do you need?</SectionLabel>
          <View accessibilityRole="radiogroup">
            <Group>
              {changeKinds.map((k) => (
                <ChoiceRow
                  key={k}
                  left={<Badge icon={LOOK[k]?.icon ?? CalendarSync} tone={LOOK[k]?.tone ?? 'teal'} />}
                  title={k}
                  on={k === kind}
                  label={`Change: ${k}`}
                  onPress={() => setKind(k)}
                />
              ))}
            </Group>
          </View>
          <NoteBox
            value={note}
            onChangeText={setNote}
            placeholder="What would work instead? (optional)"
            accessibilityLabel="Note for your agency"
          />
        </>
      ) : null}

      {par ? (
        <Lead
          icon={FileSearch}
          tone={par.need === 'no' ? 'teal' : 'amber'}
          title={
            par.need === 'no'
              ? 'No new authorization needed'
              : par.need === 'likely'
                ? 'A new authorization is likely needed'
                : 'The office checks the authorization'
          }
          line={par.line}
        />
      ) : null}
      {ready ? (
        <>
          <SectionLabel>Who approves it</SectionLabel>
          <StepList
            steps={approvers.map((a) => ({
              title: a,
              line: a === 'Supervising nurse' ? 'First, because this is a skilled shift' : 'Makes the final decision',
            }))}
          />
        </>
      ) : null}

      {changeRequests.length ? <SectionLabel>My requests</SectionLabel> : null}
      {changeRequests.map((c) => (
        <Panel key={c.id}>
          <View style={styles.sentTop}>
            <Badge icon={LOOK[c.kind]?.icon ?? CalendarSync} tone="blue" />
            <View style={{ flex: 1, gap: 1 }}>
              <Text weight="semibold" size={type.cardTitle} color={colors.text}>
                {c.kind}
              </Text>
              <Text size={type.helper} color={colors.secondary}>
                {c.visitLine}
              </Text>
            </View>
            <StatusTag label="Waiting" tone="amber" />
          </View>
          {c.note ? (
            <Text size={type.body} color={colors.body}>
              “{c.note}”
            </Text>
          ) : null}
          <Text size={type.helper} color={colors.secondary}>
            Approval: {c.approvers.join(', then ')}
            {c.par.need !== 'no' ? '. The office also checks the authorization.' : ''}
          </Text>
        </Panel>
      ))}

      <Text size={type.label} color={colors.empty} style={styles.center}>
        The exact rules for shift changes are still being set. Demo: no agency is connected, so a request stays on
        “Waiting”.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  sentTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
});
