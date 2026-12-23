import { CircleCheck, Send } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button, Card, Divider, Label, Message, Screen, StatusTag, Text } from '@/components/ui';
import { formatDay, formatRange, formatTime, statusLabel, statusTone, type Visit } from '@/data/mock';
import { useStore } from '@/store';
import { colors, fonts, radius, space, touch, type, noOutline } from '@/theme';

export default function TimeCorrections() {
  const { visits, timesToFix } = useStore();
  const pending = visits.filter((v) => v.status === 'correction_pending');

  return (
    <Screen
      back
      eyebrow="Clock times"
      title="Fix my clock times"
      intro="Forgot to clock out? Send the right time. Compliance checks it and approves.">
      {timesToFix.length === 0 && pending.length === 0 ? (
        <Message icon={CircleCheck} tone="green" title="Nothing to fix" line="All your clock times are complete." />
      ) : null}

      {timesToFix.map((v) => (
        <FixCard key={v.id} visit={v} />
      ))}

      {pending.map((v) => (
        <Card key={v.id}>
          <VisitTop visit={v} />
          <Divider />
          <View style={styles.body}>
            <Text size={type.body} color={colors.body}>
              You asked for clock-out at{' '}
              <Text weight="semibold" size={type.body} color={colors.text}>
                {v.clockOut}
              </Text>
              . Waiting for Compliance.
            </Text>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

function VisitTop({ visit: v }: { visit: Visit }) {
  return (
    <View style={styles.top}>
      <View style={styles.topRow}>
        <Text weight="bold" size={type.cardTitle} color={colors.text} style={{ flex: 1 }}>
          {v.client}
        </Text>
        <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
      </View>
      <Text size={type.helper} color={colors.secondary}>
        {formatDay(v.day)} · {v.service}
      </Text>
      <Text size={type.helper} color={colors.secondary}>
        {formatRange(v)} · Clocked in {v.clockIn ?? '—'}
      </Text>
    </View>
  );
}

function FixCard({ visit }: { visit: Visit }) {
  const { sendCorrection } = useStore();
  const [time, setTime] = useState(formatTime(visit.end));
  const [reason, setReason] = useState('');
  const [focus, setFocus] = useState<'time' | 'reason' | null>(null);
  const ready = time.trim().length > 0 && reason.trim().length > 0;

  return (
    <Card>
      <VisitTop visit={visit} />
      <Divider />
      <View style={styles.body}>
        <Label>When did you leave?</Label>
        <TextInput
          value={time}
          onChangeText={setTime}
          placeholder="7:00 PM"
          placeholderTextColor={colors.empty}
          accessibilityLabel="Clock-out time"
          onFocus={() => setFocus('time')}
          onBlur={() => setFocus(null)}
          style={[styles.input, focus === 'time' && styles.inputFocus]}
        />
        <Label style={{ marginTop: 14 }}>Why was it missed?</Label>
        <TextInput
          value={reason}
          onChangeText={setReason}
          multiline
          placeholder="For example: my phone had no signal"
          placeholderTextColor={colors.empty}
          accessibilityLabel="Reason"
          onFocus={() => setFocus('reason')}
          onBlur={() => setFocus(null)}
          style={[styles.input, styles.reason, focus === 'reason' && styles.inputFocus]}
        />
        <Button
          label="Send correction"
          icon={Send}
          disabled={!ready}
          onPress={() => sendCorrection(visit.id, time.trim())}
          style={{ marginTop: 16 }}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { padding: space.card, gap: 3 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  body: { padding: space.card },
  input: {
    // No browser focus ring; the teal border shows focus instead.
    ...noOutline,
    minHeight: touch,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputFocus: { borderColor: colors.teal, boxShadow: '0 0 0 4px rgba(14,163,131,0.12)' },
  reason: { minHeight: 84, textAlignVertical: 'top' },
});
