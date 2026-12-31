import { useRouter } from 'expo-router';
import { CircleCheck, Clock, Hourglass, Minus, Plus, Send } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SectionLabel } from '@/components/List';
import { Lead, NoteBox, Panel, PickChips, StepList } from '@/components/Panels';
import { Button, Screen, Tap, Text } from '@/components/ui';
import { Avatar } from '@/components/visit';
import { formatDay, formatRange, formatTime, type Visit } from '@/data/mock';
import { useStore } from '@/store';
import { colors, tones, type } from '@/theme';

const OTHER = 'Something else';
const REASONS = ['I forgot', 'No signal', 'Battery was empty', 'Phone was not with me', OTHER];

/**
 * Putting a missing clock time right: the visit, the time that is missing, and why. The time starts
 * at the planned one and moves in steps of five minutes, so nothing has to be typed.
 */
export default function TimeCorrections() {
  const router = useRouter();
  const { visits, timesToFix } = useStore();
  const pending = visits.filter((v) => v.status === 'correction_pending');
  const n = timesToFix.length;

  return (
    <Screen
      back
      eyebrow="My work"
      title="Fix my clock times"
      intro="Send the right time. Compliance checks it and approves."
      art="bloom">
      {n ? (
        <Lead
          icon={Clock}
          tone="red"
          title={n === 1 ? '1 visit needs a time' : `${n} visits need a time`}
          line="You are paid for a visit once its times are complete."
        />
      ) : (
        <Lead
          icon={pending.length ? Hourglass : CircleCheck}
          tone={pending.length ? 'blue' : 'green'}
          title={pending.length ? 'Sent to Compliance' : 'Nothing to fix'}
          line={pending.length ? 'You get an alert when it is approved.' : 'All your clock times are complete.'}
        />
      )}

      {timesToFix.map((v) => (
        <FixCard key={v.id} visit={v} />
      ))}

      {pending.length ? <SectionLabel>Waiting for approval</SectionLabel> : null}
      {pending.map((v) => (
        <Panel key={v.id}>
          <Who visit={v} />
          <View style={styles.times}>
            <Recorded label="Clock in" value={v.clockIn ?? '—'} />
            <View style={styles.dash} />
            <Recorded label="Clock out" value={v.clockOut ?? '—'} asked />
          </View>
        </Panel>
      ))}

      {n ? (
        <>
          <SectionLabel>What happens next</SectionLabel>
          <StepList
            steps={[
              { title: 'You send the time', line: 'With the reason it was missed' },
              { title: 'Compliance checks it', line: 'They may call you or the client' },
              { title: 'It is approved', line: 'The visit is complete and counts toward your pay' },
            ]}
          />
        </>
      ) : (
        <Button label="Back to my visits" kind="soft" onPress={() => router.navigate('/visits')} />
      )}
    </Screen>
  );
}

/** Whose visit it was and when it was planned. */
function Who({ visit: v }: { visit: Visit }) {
  return (
    <View style={styles.who}>
      <Avatar name={v.client} size={40} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text weight="semibold" size={type.cardTitle} color={colors.text} numberOfLines={1}>
          {v.client}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {formatDay(v.day)} · {formatRange(v)}
        </Text>
      </View>
    </View>
  );
}

function Recorded({
  label,
  value,
  missing,
  asked,
}: {
  label: string;
  value: string;
  missing?: boolean;
  asked?: boolean;
}) {
  const color = missing ? tones.red.fg : asked ? tones.blue.fg : colors.text;
  return (
    <View style={styles.time}>
      <Text size={type.label} color={colors.secondary}>
        {label}
      </Text>
      <Text weight="bold" size={15} color={color} style={styles.number}>
        {value}
      </Text>
    </View>
  );
}

function FixCard({ visit: v }: { visit: Visit }) {
  const { sendCorrection } = useStore();
  const noIn = !v.clockIn;
  const [start, setStart] = useState(v.start);
  const [end, setEnd] = useState(v.end);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const ready = end > start && !!reason && (reason !== OTHER || note.trim().length >= 3);

  return (
    <>
      <Panel>
        <Who visit={v} />
        <View style={styles.times}>
          <Recorded label="Clock in" value={v.clockIn ?? 'Missing'} missing={noIn} />
          <View style={styles.dash} />
          <Recorded label="Clock out" value={v.clockOut ?? 'Missing'} missing={!v.clockOut} />
        </View>
      </Panel>

      {noIn ? <SectionLabel>When did you arrive?</SectionLabel> : null}
      {noIn ? <TimeStep name="Clock-in time" value={start} planned={v.start} onChange={setStart} /> : null}
      <SectionLabel>When did you leave?</SectionLabel>
      <TimeStep name="Clock-out time" value={end} planned={v.end} onChange={setEnd} />

      <SectionLabel>Why was it missed?</SectionLabel>
      <PickChips name="Reason" options={REASONS} value={reason} onPick={setReason} />
      {reason === OTHER ? (
        <NoteBox
          value={note}
          onChangeText={setNote}
          multiline
          placeholder="Say what happened"
          accessibilityLabel="What happened"
        />
      ) : null}

      <Button
        label="Send correction"
        icon={Send}
        disabled={!ready}
        onPress={() => sendCorrection(v.id, formatTime(end), noIn ? formatTime(start) : undefined)}
      />
      {ready ? null : (
        <Text size={type.helper} color={colors.secondary} style={styles.center}>
          {end > start ? 'Pick why it was missed to send.' : 'The time you left must be after you arrived.'}
        </Text>
      )}
    </>
  );
}

/** A time of day moved in steps of five minutes, with the planned time and half an hour either side ready to tap. */
function TimeStep({
  name,
  value,
  planned,
  onChange,
}: {
  name: string;
  value: number;
  planned: number;
  onChange: (next: number) => void;
}) {
  const near = [planned - 30, planned, planned + 30].filter((m) => m >= 0 && m < 1440);
  const move = (by: number) => onChange(Math.min(1435, Math.max(0, value + by)));
  return (
    <Panel>
      <View style={styles.step}>
        <Tap onPress={() => move(-5)} accessibilityLabel={`${name}: 5 minutes earlier`} style={styles.stepButton}>
          <Minus size={20} color={colors.tealDark} strokeWidth={2.4} />
        </Tap>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text
            weight="bold"
            size={26}
            color={colors.header}
            style={styles.big}
            accessibilityLabel={`${name}, ${formatTime(value)}`}>
            {formatTime(value)}
          </Text>
          <Text size={type.label} color={colors.secondary}>
            {value === planned
              ? 'As planned'
              : `${Math.abs(value - planned)} min ${value < planned ? 'before' : 'after'} the planned time`}
          </Text>
        </View>
        <Tap onPress={() => move(5)} accessibilityLabel={`${name}: 5 minutes later`} style={styles.stepButton}>
          <Plus size={20} color={colors.tealDark} strokeWidth={2.4} />
        </Tap>
      </View>
      <View style={styles.near}>
        <PickChips
          name={name}
          options={near.map(formatTime)}
          value={formatTime(value)}
          onPick={(t) => onChange(near.find((m) => formatTime(m) === t) ?? value)}
        />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  number: { fontVariant: ['tabular-nums'] },
  who: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  times: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.tealRow,
  },
  time: { gap: 1 },
  dash: { flex: 1, height: 2, borderRadius: 1, backgroundColor: '#D5E9E2' },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DDF3EC',
  },
  big: { letterSpacing: -0.8, lineHeight: 32, fontVariant: ['tabular-nums'] },
  near: { alignItems: 'center' },
});
