import { Check, ClipboardCheck, Clock, Hourglass, Smartphone, Square } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, TextInput, View } from 'react-native';

import { Badge, SectionLabel } from '@/components/List';
import { isSigned, SignaturePad } from '@/components/SignaturePad';
import { Button, Label, Screen, Tap, Text } from '@/components/ui';
import { ClientCard, Row, RowRule, Rows } from '@/components/VisitFlow';
import { formatDay, formatTime, type Signature, type Visit, type VisitConfirmation } from '@/data/mock';
import type { ResponsibleParty } from '@/data/careConfig';
import { careName } from '@/data/services';
import { colors, fonts, noOutline, type } from '@/theme';
import { taskMarks } from '@/visitRules';

const people: { key: VisitConfirmation['by']; label: string }[] = [
  { key: 'client', label: 'Client' },
  { key: 'representative', label: 'Representative' },
  { key: 'remote', label: 'Sign remotely' },
  { key: 'nobody', label: 'Can’t confirm' },
];

const reasons = [
  'Asleep or resting',
  'Not able to sign',
  'Nobody available to confirm',
  'Does not agree with the visit',
  'Other',
];

/**
 * The last step of clocking out. The caregiver hands over the phone, and the client (or their
 * representative) checks the times and care, then signs. When nobody can confirm, the caregiver
 * says why and can still clock out, so they are never stuck; the office sees it as an exception.
 *
 * When the person who signs is not at the visit, the request can go to the client's responsible
 * party instead: they sign later from their own phone, in the limited-access app, and the visit
 * shows as waiting until they do.
 *
 * Leaving this step clears it: the times or tasks may change, and a signature must match them.
 */
export function VisitConfirm({
  visit: v,
  caregiver,
  now,
  worked,
  gate,
  remote,
  busy,
  onBack,
  onConfirm,
}: {
  /** The client's responsible party, when they have one who can sign from their own phone. */
  remote?: ResponsibleParty;
  /** True while the phone's location is being read for the clock-out. */
  busy?: boolean;
  visit: Visit;
  caregiver: string;
  now: number;
  worked: string;
  /** Whether clocking out is still allowed, and why not. */
  gate: { ok: boolean; line: string };
  onBack: () => void;
  onConfirm: (confirmation: Omit<VisitConfirmation, 'at'>) => void;
}) {
  const [by, setBy] = useState<VisitConfirmation['by']>('client');
  const [name, setName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [signature, setSignature] = useState<Signature>();
  const [reason, setReason] = useState('');
  const [other, setOther] = useState('');

  // Android's own Back button goes to the step before, not out of clocking out.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const first = v.client.split(' ')[0];
  const nobody = by === 'nobody';
  const away = by === 'remote';
  const choices = people.filter((p) => p.key !== 'remote' || remote);
  const care = Object.entries(taskMarks(v))
    .filter(([, mark]) => mark.status === 'done')
    .map(([task]) => task);

  // The one thing still missing, or nothing when the visit can be closed.
  const missing = !gate.ok
    ? gate.line
    : nobody
      ? !reason
        ? 'Choose why nobody can confirm.'
        : reason === 'Other' && !other.trim()
          ? 'Write a short reason.'
          : ''
      : away
        ? ''
        : by === 'representative' && !name.trim()
          ? 'Enter the representative’s name.'
          : !agreed
            ? 'Tick the box to confirm the visit.'
            : !isSigned(signature)
              ? 'A signature is needed for this visit.'
              : '';

  // Another person means another agreement and another signature.
  const pick = (next: VisitConfirmation['by']) => {
    if (next === by) return;
    setBy(next);
    setAgreed(false);
    setSignature(undefined);
  };

  const finish = () =>
    onConfirm(
      nobody
        ? { by, reason: reason === 'Other' ? other.trim() : reason }
        : away && remote
          ? {
              by,
              name: remote.name,
              remote: { status: 'requested', relation: remote.relation, phone: remote.phone, sentAt: formatTime(now) },
            }
          : {
              by,
              name: by === 'client' ? v.client : name.trim(),
              signature: isSigned(signature) ? signature : undefined,
            },
    );

  return (
    <Screen
      back
      onBack={onBack}
      art="bloom"
      title="Confirm the visit"
      footer={
        <View style={{ gap: 8 }}>
          <Text size={type.label} color={colors.secondary} style={{ textAlign: 'center' }}>
            {busy
              ? 'Reading your location for the visit record…'
              : missing ||
                (away
                  ? `You clock out now. ${remote?.name.split(' ')[0]} signs afterwards.`
                  : 'You can do this once. The time cannot be changed afterwards.')}
          </Text>
          <Button
            label={busy ? 'Capturing location…' : away ? 'Send and clock out' : 'Clock out'}
            icon={Square}
            kind="danger"
            disabled={!!missing || busy}
            onPress={finish}
          />
        </View>
      }>
      <ClientCard name={v.client} line={`${careName(v.service)} with ${caregiver}`} />
      <Rows>
        <Row icon={Clock} label={formatDay(v.day)} value={`${v.clockIn} – ${formatTime(now)}`} />
        <RowRule />
        <Row icon={Hourglass} label="Total time" value={worked} />
        <RowRule />
        <Row icon={ClipboardCheck} label="Care given" value={care.join(', ') || 'None recorded'} stacked />
      </Rows>

      <SectionLabel>Who is confirming?</SectionLabel>
      <Text size={type.helper} color={colors.secondary}>
        Hand the phone to {first} or their representative.
      </Text>
      <View style={styles.people} accessibilityRole="radiogroup">
        {choices.map((p) => {
          const on = p.key === by;
          return (
            <Tap
              key={p.key}
              onPress={() => pick(p.key)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={p.label}
              style={[styles.person, choices.length > 3 && { flexBasis: '46%' }, on && styles.on]}>
              <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.text} numberOfLines={1}>
                {p.label}
              </Text>
            </Tap>
          );
        })}
      </View>

      {away && remote ? (
        <>
          <View style={styles.remote}>
            <Badge icon={Smartphone} tone="blue" />
            <View style={{ flex: 1, gap: 2 }}>
              <Text weight="bold" size={type.cardTitle} color={colors.text}>
                {remote.name}
              </Text>
              <Text size={type.helper} color={colors.secondary}>
                {remote.relation} · {remote.phone}
              </Text>
            </View>
          </View>
          <Text size={type.helper} color={colors.secondary}>
            {remote.name.split(' ')[0]} gets the request in their LiliPad OS app and by text. Their access is limited:
            they see the times and care of the visits waiting for them, and can sign or say what is not right. Nothing
            else of {first}’s record is shown.
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            The visit stays “Waiting for sign-off” until they sign. You can remind them from the visit.
          </Text>
        </>
      ) : nobody ? (
        <>
          <View style={styles.reasons} accessibilityRole="radiogroup">
            {reasons.map((r) => {
              const on = r === reason;
              return (
                <Tap
                  key={r}
                  onPress={() => setReason(r)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={r}
                  style={[styles.reason, on && styles.on]}>
                  <Text weight="medium" size={type.helper} color={on ? colors.white : colors.text}>
                    {r}
                  </Text>
                </Tap>
              );
            })}
          </View>
          {reason === 'Other' ? (
            <TextInput
              value={other}
              onChangeText={setOther}
              placeholder="What happened?"
              placeholderTextColor={colors.empty}
              accessibilityLabel="Reason nobody can confirm"
              style={styles.box}
            />
          ) : null}
          <Text size={type.helper} color={colors.secondary}>
            You can still clock out. Your office will see that the visit was not confirmed.
          </Text>
        </>
      ) : (
        <>
          {by === 'representative' ? (
            <View>
              <Label>Representative’s full name</Label>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Full name"
                placeholderTextColor={colors.empty}
                autoCapitalize="words"
                accessibilityLabel="Representative’s full name"
                style={styles.box}
              />
            </View>
          ) : null}
          <Tap
            onPress={() => setAgreed((yes) => !yes)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agreed }}
            accessibilityLabel="I confirm these times and this care are correct"
            style={[styles.agree, agreed && { borderColor: colors.teal }]}>
            <View style={[styles.tick, agreed && styles.on]}>
              {agreed ? <Check size={14} color={colors.white} strokeWidth={3.4} /> : null}
            </View>
            <Text weight="medium" size={type.body} color={colors.text} style={{ flex: 1 }}>
              I confirm these times and this care are correct.
            </Text>
          </Tap>
          <View>
            <Label>Signature</Label>
            <SignaturePad value={signature} onChange={setSignature} />
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  remote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  person: {
    flexGrow: 1,
    flexBasis: '30%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  on: { backgroundColor: colors.teal, borderColor: colors.teal },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reason: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  agree: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  tick: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.empty,
  },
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
});
