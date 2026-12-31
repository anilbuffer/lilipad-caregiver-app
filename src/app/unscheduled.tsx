import { useRouter } from 'expo-router';
import { Ban, BellRing, Check, Play, ShieldCheck, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { FLOAT, SectionLabel } from '@/components/List';
import { Button, Screen, Tap, Text } from '@/components/ui';
import { Avatar, useNowMinutes } from '@/components/visit';
import { unscheduledReasons, type Visit } from '@/data/mock';
import { listAddress } from '@/data/confidential';
import { useStore } from '@/store';
import { colors, fonts, noOutline, tones, type } from '@/theme';
import { agencyRules, conflictLine, limitProblem } from '@/visitRules';

const LENGTHS = [1, 2, 3, 4];

/**
 * Starting a visit that is not on the schedule. The caregiver says who it is for, why and for how
 * long; the app checks the hour limits and the schedule, tells the agency, and opens clock in.
 */
export default function Unscheduled() {
  const router = useRouter();
  const { visits, today, startUnscheduled, selfDirected } = useStore();
  const now = useNowMinutes();
  const rules = agencyRules.unscheduled;

  // The people this caregiver already supports, each once.
  const clients: Visit[] = [];
  for (const v of visits) if (!v.daily && !clients.some((c) => c.client === v.client)) clients.push(v);

  const [who, setWho] = useState<string | null>(clients.length === 1 ? clients[0].client : null);
  const [hours, setHours] = useState(2);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');

  const span = { day: today, start: now, end: now + hours * 60 };
  const mine = visits.filter((v) => !v.daily && !v.callOff && v.day.getTime() === today.getTime());
  // A visit already going on stops a new one. A later visit that it would run into is only flagged.
  const busy = mine.find((v) => v.status === 'in_progress');
  const overlap = mine.find((v) => v.status === 'scheduled' && v.start < span.end && span.start < v.end);
  const block = busy ? `Clock out of ${conflictLine(busy)} first.` : limitProblem(span, visits, today);
  const needsNote = reason === 'Other' && !note.trim();
  // A self-directed client has no schedule, so every visit starts here and needs no reason.
  const ready = !!who && (selfDirected || (!!reason && !needsNote)) && !block;

  if (!rules.allowed && !selfDirected) {
    return (
      <Screen back eyebrow="Not on the schedule" title="Unscheduled visit">
        <View style={styles.rule}>
          <Ban size={18} color={tones.red.fg} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            Your agency does not allow visits that are not on the schedule. Call the office to have one added.
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      back
      eyebrow={selfDirected ? 'Self-directed care' : 'Not on the schedule'}
      title={selfDirected ? 'Start a visit' : 'Unscheduled visit'}
      intro={
        selfDirected
          ? 'Your client decides when you come. Start the visit when you arrive.'
          : 'Use this only for a visit your agency did not put on your schedule.'
      }
      art="bloom">
      {/* What happens to an unscheduled visit, said before anything is entered. */}
      <View style={[styles.how, selfDirected && { display: 'none' }]}>
        <View style={styles.howRow}>
          <BellRing size={17} color={colors.tealDark} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            Your agency is told straight away: {rules.notify}.
          </Text>
        </View>
        <View style={styles.howRow}>
          <ShieldCheck size={17} color={colors.tealDark} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            {rules.needsApproval
              ? 'The visit waits for your agency’s approval. It is marked “Unscheduled” until then.'
              : 'Your agency does not need to approve it, but it is marked “Unscheduled”.'}
          </Text>
        </View>
      </View>

      <SectionLabel>Who is it for?</SectionLabel>
      <View style={styles.list} accessibilityRole="radiogroup">
        {clients.map((c) => {
          const on = who === c.client;
          return (
            <Tap
              key={c.client}
              onPress={() => setWho(c.client)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`Client: ${c.client}`}
              style={[styles.person, on && styles.personOn]}>
              <Avatar name={c.client} size={42} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text weight="bold" size={type.body} color={colors.text} numberOfLines={1}>
                  {c.client}
                </Text>
                <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
                  {listAddress(c.client, c.address)}
                </Text>
              </View>
              <View style={[styles.dot, on && styles.dotOn]}>
                {on ? <Check size={13} color={colors.white} strokeWidth={3.4} /> : null}
              </View>
            </Tap>
          );
        })}
      </View>
      <Text size={type.label} color={colors.secondary}>
        Someone not listed? Call the office. You can only start visits for your own clients.
      </Text>

      <SectionLabel>How long?</SectionLabel>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {LENGTHS.map((h) => {
          const on = h === hours;
          return (
            <Tap
              key={h}
              onPress={() => setHours(h)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`Length: ${h} ${h === 1 ? 'hour' : 'hours'}`}
              style={[styles.chip, styles.chipEven, on && styles.chipOn]}>
              <Text weight={on ? 'bold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
                {h} {h === 1 ? 'hour' : 'hours'}
              </Text>
            </Tap>
          );
        })}
      </View>

      {selfDirected ? null : <SectionLabel>Why is it needed?</SectionLabel>}
      <View
        style={[styles.chips, { flexWrap: 'wrap' }, selfDirected && { display: 'none' }]}
        accessibilityRole="radiogroup">
        {unscheduledReasons.map((r) => {
          const on = r === reason;
          return (
            <Tap
              key={r}
              onPress={() => setReason(r)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`Reason: ${r}`}
              style={[styles.chip, on && styles.chipOn]}>
              <Text weight={on ? 'bold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
                {r}
              </Text>
            </Tap>
          );
        })}
      </View>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder={reason === 'Other' ? 'Say why it is needed' : 'Add a note (optional)'}
        placeholderTextColor={colors.empty}
        accessibilityLabel="Note for your agency"
        style={styles.box}
      />

      {!block && overlap ? (
        <View style={[styles.rule, styles.warn]}>
          <TriangleAlert size={18} color={tones.amber.fg} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            <Text weight="semibold" size={type.helper} color={colors.text}>
              It runs into {conflictLine(overlap)}.
            </Text>{' '}
            Your agency will see both. Pick a shorter time if you can.
          </Text>
        </View>
      ) : null}

      {block ? (
        <View style={styles.rule}>
          <Ban size={18} color={tones.red.fg} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            <Text weight="semibold" size={type.helper} color={colors.text}>
              This visit cannot start.
            </Text>{' '}
            {block}
          </Text>
        </View>
      ) : null}

      <Button
        label={selfDirected ? 'Go to clock in' : 'Tell my agency and clock in'}
        icon={Play}
        disabled={!ready}
        onPress={() => {
          const from = clients.find((c) => c.client === who);
          if (!from) return;
          const id = startUnscheduled(
            from,
            hours * 60,
            selfDirected ? 'Self-directed visit' : reason,
            note.trim() || undefined,
            selfDirected,
          );
          router.replace({ pathname: '/clock-in/[id]', params: { id } });
        }}
      />
      <Text size={type.helper} color={colors.secondary} style={styles.center}>
        {ready
          ? 'Next you clock in, the same as any visit.'
          : block
            ? 'Call the office if the visit is still needed.'
            : needsNote
              ? 'Say why it is needed to go on.'
              : 'Choose who it is for and why.'}
      </Text>
      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: no agency is connected, so nobody is told and nothing is approved.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  how: {
    gap: 8,
    padding: 13,
    borderRadius: 20,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
  howRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  list: { gap: 8 },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: 'rgba(11,59,60,0.06)',
    boxShadow: FLOAT,
  },
  personOn: { borderColor: colors.teal },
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
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipEven: { flex: 1, paddingHorizontal: 4 },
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
  warn: { backgroundColor: tones.amber.bg, borderColor: 'rgba(245,158,11,0.35)' },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 13,
    borderRadius: 18,
    backgroundColor: tones.red.bg,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
  },
});
