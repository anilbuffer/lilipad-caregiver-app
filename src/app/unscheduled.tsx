import { useRouter } from 'expo-router';
import {
  Ban,
  BellRing,
  CalendarX2,
  Clock,
  HandHeart,
  PenLine,
  Play,
  Siren,
  TriangleAlert,
  UsersRound,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Badge, Group, SectionLabel } from '@/components/List';
import { ChoiceRow, Lead, Panel } from '@/components/Panels';
import { Button, Screen, Tap, Text } from '@/components/ui';
import { Avatar, useNowMinutes } from '@/components/visit';
import { formatRange, unscheduledReasons, type Visit } from '@/data/mock';
import { listAddress } from '@/data/confidential';
import { useStore } from '@/store';
import { colors, fonts, noOutline, tones, type } from '@/theme';
import { agencyRules, conflictLine, limitProblem } from '@/visitRules';

const LENGTHS = [1, 2, 3, 4];
const REASON_ICONS: Record<string, LucideIcon> = {
  'Client asked for extra help': HandHeart,
  'Covering for another caregiver': UsersRound,
  'Urgent need': Siren,
  'Schedule was not updated': CalendarX2,
};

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
      art="bloom"
      footer={
        // The next step stays in reach, with what is still missing written above it.
        <View style={styles.foot}>
          <Text
            weight={block ? 'semibold' : 'regular'}
            size={type.helper}
            color={block ? tones.red.fg : colors.secondary}
            style={styles.center}>
            {ready
              ? 'Next you clock in, the same as any visit.'
              : block
                ? busy
                  ? 'Clock out first to start another visit.'
                  : `${block} Call the office if the visit is still needed.`
                : needsNote
                  ? 'Say why it is needed to go on.'
                  : !who
                    ? 'Choose who it is for.'
                    : 'Choose why it is needed.'}
          </Text>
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
        </View>
      }>
      {/* What happens to an unscheduled visit, said before anything is entered. */}
      {busy ? (
        <Lead icon={Ban} tone="red" title="This visit cannot start yet" line={block} />
      ) : selfDirected ? null : (
        <Lead
          icon={BellRing}
          title="Your agency is told straight away"
          line={
            rules.needsApproval
              ? `${rules.notify[0].toUpperCase()}${rules.notify.slice(1)} gets a message. The visit is marked “Unscheduled” until they approve it.`
              : `${rules.notify[0].toUpperCase()}${rules.notify.slice(1)} gets a message. The visit is marked “Unscheduled”.`
          }
        />
      )}

      <SectionLabel>Who is it for?</SectionLabel>
      <View accessibilityRole="radiogroup">
        <Group>
          {clients.map((c) => (
            <ChoiceRow
              key={c.client}
              left={<Avatar name={c.client} size={40} />}
              title={c.client}
              line={listAddress(c.client, c.address)}
              on={who === c.client}
              label={`Client: ${c.client}`}
              onPress={() => setWho(c.client)}
            />
          ))}
        </Group>
      </View>
      <Text size={type.helper} color={colors.secondary} style={styles.under}>
        Someone not listed? Call the office. You can only start visits for your own clients.
      </Text>

      {/* The length, with the times it comes to, so nobody has to work them out. */}
      <SectionLabel>How long?</SectionLabel>
      <Panel>
        <View style={styles.span}>
          <Badge icon={Clock} tone="teal" />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="bold" size={type.pageTitle} color={colors.text} style={styles.spanText}>
              {formatRange(span)}
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              If you clock in now
            </Text>
          </View>
        </View>
        <View style={styles.lengths} accessibilityRole="radiogroup">
          {LENGTHS.map((h) => {
            const on = h === hours;
            return (
              <Tap
                key={h}
                onPress={() => setHours(h)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`Length: ${h} ${h === 1 ? 'hour' : 'hours'}`}
                style={[styles.length, on && styles.lengthOn]}>
                <Text weight="bold" size={type.cardTitle} color={on ? colors.white : colors.text}>
                  {h}
                </Text>
                <Text size={type.label} color={on ? 'rgba(255,255,255,0.8)' : colors.secondary}>
                  {h === 1 ? 'hour' : 'hours'}
                </Text>
              </Tap>
            );
          })}
        </View>
      </Panel>

      {selfDirected ? null : <SectionLabel>Why is it needed?</SectionLabel>}
      {selfDirected ? null : (
        <View accessibilityRole="radiogroup">
          <Group>
            {unscheduledReasons.map((r) => (
              <ChoiceRow
                key={r}
                left={<Badge icon={REASON_ICONS[r] ?? PenLine} tone={r === reason ? 'teal' : 'grey'} />}
                title={r}
                on={r === reason}
                label={`Reason: ${r}`}
                onPress={() => setReason(r)}
              />
            ))}
          </Group>
        </View>
      )}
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

      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: no agency is connected, so nobody is told and nothing is approved.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  under: { paddingHorizontal: 4 },
  foot: { gap: 8 },
  span: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  spanText: { fontVariant: ['tabular-nums'], letterSpacing: -0.4 },
  lengths: { flexDirection: 'row', gap: 8 },
  length: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.tealRow,
  },
  lengthOn: { backgroundColor: colors.header, boxShadow: '0 6px 14px rgba(11,59,60,0.22)' },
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
