import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Check,
  CircleCheck,
  ClipboardCheck,
  Clock,
  Hourglass,
  ShieldCheck,
  TriangleAlert,
  X,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { SectionLabel } from '@/components/List';
import { isSigned, SignatureImage, SignaturePad } from '@/components/SignaturePad';
import { Button, Label, Message, Screen, Tap, Text } from '@/components/ui';
import { ClientCard, Row, RowRule, Rows } from '@/components/VisitFlow';
import { formatClock, formatDay, type Signature, type Visit } from '@/data/mock';
import { careName } from '@/data/services';
import { useStore } from '@/store';
import { colors, fonts, noOutline, type } from '@/theme';
import { taskMarks } from '@/visitTemplate';

/**
 * Remote sign-off: what the client's responsible party sees on their own phone, in the
 * limited-access app. They are shown one visit (its times and the care given) and can sign it or
 * say what is not right. Nothing else of the client's record is reachable from here.
 *
 * Demo: in the real app this screen runs under the responsible party's own sign-in, not the
 * caregiver's. It is opened from the visit so the whole flow can be walked through on one phone.
 */
export default function SignOff() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits } = useStore();
  const visit = visits.find((v) => v.id === id);
  const remote = visit?.confirmation?.remote;

  if (!visit || !visit.confirmation || !remote) {
    return (
      <Screen back eyebrow="Remote sign-off" title="Nothing to sign">
        <Message
          icon={X}
          tone="red"
          title="This visit is not waiting for a remote signature."
          line="Go back and open the visit again."
        />
      </Screen>
    );
  }
  return <Body visit={visit} />;
}

function Body({ visit: v }: { visit: Visit }) {
  const router = useRouter();
  const { me, updateVisit } = useStore();
  const c = v.confirmation!;
  const remote = c.remote!;
  const [agreed, setAgreed] = useState(false);
  const [signature, setSignature] = useState<Signature>();
  const [objecting, setObjecting] = useState(false);
  const [note, setNote] = useState('');

  const who = c.name ?? 'Responsible party';
  const first = v.client.split(' ')[0];
  const care = Object.entries(taskMarks(v))
    .filter(([, mark]) => mark.status === 'done')
    .map(([task]) => task);
  const open = remote.status === 'requested';

  const finish = (change: { status: 'signed' | 'disputed'; note?: string }) =>
    updateVisit(v.id, {
      confirmation: {
        ...c,
        at: formatClock(new Date()),
        signature: change.status === 'signed' && isSigned(signature) ? signature : undefined,
        remote: { ...remote, status: change.status, note: change.note },
      },
    });

  const missing = objecting
    ? note.trim()
      ? ''
      : 'Write what is not right.'
    : !agreed
      ? 'Tick the box to confirm the visit.'
      : !isSigned(signature)
        ? 'Sign in the box.'
        : '';

  return (
    <Screen
      back
      art="bloom"
      eyebrow="Limited access · Responsible party"
      title={open ? 'Sign this visit' : remote.status === 'signed' ? 'Visit signed' : 'Sent to the agency'}
      intro={open ? `Signed in as ${who}. You see only the visits waiting for your signature.` : `Signed in as ${who}.`}
      footer={
        open ? (
          <View style={{ gap: 8 }}>
            <Text size={type.label} color={colors.secondary} style={{ textAlign: 'center' }}>
              {missing || (objecting ? 'The agency reads this and calls you.' : 'Your signature closes this visit.')}
            </Text>
            <Button
              label={objecting ? 'Send to the agency' : 'Sign the visit'}
              icon={objecting ? TriangleAlert : Check}
              kind={objecting ? 'danger' : 'main'}
              disabled={!!missing}
              onPress={() => finish(objecting ? { status: 'disputed', note: note.trim() } : { status: 'signed' })}
            />
          </View>
        ) : (
          <Button label="Back to the visit" onPress={() => router.back()} />
        )
      }>
      <View style={styles.limited}>
        <ShieldCheck size={16} color={colors.tealDark} strokeWidth={2.2} />
        <Text size={type.label} color={colors.tealDark} style={{ flex: 1 }}>
          Demo of the responsible party’s app. No care plan, notes, medications or other visits are shown here.
        </Text>
      </View>

      <ClientCard name={v.client} line={`${careName(v.service)} with ${me.name}`} />
      <Rows>
        <Row icon={Clock} label={formatDay(v.day)} value={`${v.clockIn} – ${v.clockOut}`} />
        <RowRule />
        <Row icon={Hourglass} label="Requested" value={remote.sentAt} />
        <RowRule />
        <Row icon={ClipboardCheck} label="Care given" value={care.join(', ') || 'None recorded'} stacked />
      </Rows>

      {!open ? (
        <>
          <Message
            icon={remote.status === 'signed' ? CircleCheck : TriangleAlert}
            tone={remote.status === 'signed' ? 'green' : 'amber'}
            title={remote.status === 'signed' ? `Signed at ${c.at}. Thank you.` : 'The agency has been told.'}
            line={
              remote.status === 'signed'
                ? `${me.name} and the agency can see that you signed.`
                : (remote.note ?? 'Someone from the office will call you.')
            }
          />
          {c.signature ? <SignatureImage value={c.signature} /> : null}
        </>
      ) : objecting ? (
        <>
          <SectionLabel>What is not right?</SectionLabel>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder={`For example: the visit ended earlier, or ${first} was not bathed`}
            placeholderTextColor={colors.empty}
            multiline
            accessibilityLabel="What is not right about this visit"
            style={[styles.box, styles.tall]}
          />
          <Tap onPress={() => setObjecting(false)} accessibilityRole="link" style={styles.link}>
            <Text weight="semibold" size={type.body} color={colors.tealDark}>
              Back to signing
            </Text>
          </Tap>
        </>
      ) : (
        <>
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
          <Tap onPress={() => setObjecting(true)} accessibilityRole="link" style={styles.link}>
            <Text weight="semibold" size={type.body} color={colors.danger}>
              Something is not right
            </Text>
          </Tap>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  limited: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
  },
  agree: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  tick: {
    width: 24,
    height: 24,
    borderRadius: 8,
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
  tall: { minHeight: 96, paddingTop: 12, textAlignVertical: 'top' },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
