import { useLocalSearchParams } from 'expo-router';
import {
  Check,
  Eye,
  FileClock,
  KeyRound,
  Lock,
  MapPinOff,
  Navigation,
  ShieldCheck,
  ShieldX,
  X,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Badge, Group, ListRow, SectionLabel } from '@/components/List';
import { Button, Label, Message, Screen, StatusTag, Tap, Text } from '@/components/ui';
import {
  auditLabel,
  isConfidential,
  officeRoles,
  officeStaff,
  substitute,
  type AuditAction,
  type OfficeRole,
} from '@/data/confidential';
import { useStore } from '@/store';
import { colors, fonts, noOutline, type, type Tone } from '@/theme';

const auditIcon: Record<AuditAction, { icon: typeof Eye; tone: Tone }> = {
  address_viewed: { icon: Eye, tone: 'blue' },
  maps_opened: { icon: Navigation, tone: 'blue' },
  override_on: { icon: ShieldCheck, tone: 'green' },
  override_off: { icon: MapPinOff, tone: 'amber' },
  override_refused: { icon: ShieldX, tone: 'red' },
  evv_sent: { icon: Check, tone: 'green' },
  evv_held: { icon: Lock, tone: 'amber' },
};

/**
 * The office side of address confidentiality, for one client: whether the state record uses the
 * substitute address, the control that changes it, and the audit log.
 *
 * Changing the override is gated three ways: the staff member's role must allow it, they sign in
 * again with their authenticator code, and a second person approves. Every attempt is logged,
 * including one that is refused.
 *
 * Demo: this belongs to the office console, under an office sign-in. It is reachable from the
 * caregiver app only so the whole flow can be walked through on one phone.
 */
export default function AddressOverrideScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const { addressOverrides, addressAudit, setAddressOverride, logAddress } = useStore();
  const [role, setRole] = useState<OfficeRole>('compliance');
  const [code, setCode] = useState('');
  const [reason, setReason] = useState('');
  const [approver, setApprover] = useState('');
  const [done, setDone] = useState('');

  if (!name || !isConfidential(name)) {
    return (
      <Screen back eyebrow="Office · Demo" title="Not a confidential address">
        <Message
          icon={X}
          tone="grey"
          title="This client is not in the address confidentiality program."
          line="Nothing about their address is restricted."
        />
      </Screen>
    );
  }

  const override = addressOverrides[name];
  const on = !!override?.on;
  const who = officeStaff[role];
  const may = officeRoles.find((r) => r.key === role)!.may;
  const roleLabel = officeRoles.find((r) => r.key === role)!.label;
  // The second person: anyone allowed to change it, other than the one asking.
  const approvers = officeRoles.filter((r) => r.may && r.key !== role).map((r) => officeStaff[r.key]);
  const log = addressAudit.filter((a) => a.client === name);
  const first = name.split(' ')[0];

  const missing = !may
    ? `A ${roleLabel.toLowerCase()} cannot change this.`
    : code.length !== 6
      ? 'Enter the 6-digit code from your authenticator app.'
      : reason.trim().length < 8
        ? 'Write the reason. It is kept in the audit log.'
        : !approver
          ? 'Choose who approves this.'
          : '';

  const pickRole = (next: OfficeRole) => {
    setRole(next);
    setApprover('');
    setDone('');
    // Someone without the permission opening the control is itself worth a line in the log.
    if (!officeRoles.find((r) => r.key === next)!.may) {
      logAddress({
        who: officeStaff[next],
        role: officeRoles.find((r) => r.key === next)!.label,
        client: name,
        action: 'override_refused',
      });
    }
  };

  const apply = () => {
    setAddressOverride(name, !on, { who, role: roleLabel, approver, reason: reason.trim() });
    setDone(on ? 'Override removed. State records are now held.' : 'Substitute address switched on.');
    setCode('');
    setReason('');
    setApprover('');
  };

  return (
    <Screen
      back
      art="bloom"
      eyebrow="Office · Demo"
      title="Address confidentiality"
      intro={`${name}. What the office controls, shown here for the demo.`}>
      <View style={styles.status}>
        <Badge icon={on ? ShieldCheck : Lock} tone={on ? 'green' : 'amber'} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text weight="bold" size={type.cardTitle} color={colors.text}>
            {on ? 'Substitute address is on' : 'Substitute address is off'}
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            {on
              ? `State records use: ${substitute.address}`
              : `State records for ${first} are held. The real address is never sent.`}
          </Text>
          {override ? (
            <Text size={type.label} color={colors.secondary}>
              {override.by} · approved by {override.approver} · {override.at}
            </Text>
          ) : null}
        </View>
        <StatusTag label={on ? 'On' : 'Held'} tone={on ? 'green' : 'amber'} />
      </View>

      <SectionLabel>Protected fields</SectionLabel>
      <Group>
        <ListRow
          left={<Badge icon={Lock} tone="teal" />}
          title="Home address and how to get in"
          line="Encrypted on its own. Masked in the app"
        />
        <ListRow
          left={<Badge icon={Lock} tone="teal" />}
          title="Home coordinates"
          line="Never sent to a phone. Distance is checked on the server"
        />
        <ListRow
          left={<Badge icon={Lock} tone="teal" />}
          title="Clock-in and clock-out locations"
          line="Encrypted. Kept as proof, never sent to the state"
        />
      </Group>
      <Text size={type.label} color={colors.secondary}>
        Demo: there is no server yet, so nothing is really encrypted here. The screens behave as they will.
      </Text>

      <SectionLabel>{on ? 'Remove the override' : 'Switch on the substitute address'}</SectionLabel>
      <View>
        <Label>You are signed in as</Label>
        <View style={styles.chips} accessibilityRole="radiogroup">
          {officeRoles.map((r) => {
            const picked = r.key === role;
            return (
              <Tap
                key={r.key}
                onPress={() => pickRole(r.key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: picked }}
                accessibilityLabel={r.label}
                style={[styles.chip, picked && styles.on]}>
                <Text weight="semibold" size={type.helper} color={picked ? colors.white : colors.text}>
                  {r.label}
                </Text>
              </Tap>
            );
          })}
        </View>
      </View>

      {!may ? (
        <Message
          icon={ShieldX}
          tone="red"
          title={`${who} cannot change this.`}
          line="Only a compliance officer or an agency administrator can. This attempt was added to the audit log."
        />
      ) : (
        <>
          <View>
            <Label>Authenticator code</Label>
            <View style={styles.codeRow}>
              <KeyRound size={18} color={colors.secondary} />
              <TextInput
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-digit code"
                placeholderTextColor={colors.empty}
                keyboardType="number-pad"
                accessibilityLabel="Authenticator code"
                style={styles.codeBox}
              />
            </View>
          </View>
          <View>
            <Label>Reason</Label>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder={on ? 'For example: left the program on request' : 'For example: enrolled in the program'}
              placeholderTextColor={colors.empty}
              accessibilityLabel="Reason for the change"
              style={styles.box}
            />
          </View>
          <View>
            <Label>Second approver</Label>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {approvers.map((a) => {
                const picked = a === approver;
                return (
                  <Tap
                    key={a}
                    onPress={() => setApprover(a)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: picked }}
                    accessibilityLabel={`Approver: ${a}`}
                    style={[styles.chip, picked && styles.on]}>
                    <Text weight="semibold" size={type.helper} color={picked ? colors.white : colors.text}>
                      {a}
                    </Text>
                  </Tap>
                );
              })}
            </View>
          </View>
          <Text size={type.label} color={done && !missing ? colors.tealDark : colors.secondary}>
            {done && code === '' ? done : missing || 'This is written to the audit log and cannot be erased.'}
          </Text>
          <Button
            label={on ? 'Remove the override' : 'Switch on substitute address'}
            icon={on ? MapPinOff : ShieldCheck}
            kind={on ? 'danger' : 'main'}
            disabled={!!missing}
            onPress={apply}
          />
        </>
      )}

      <SectionLabel>{`Audit log · ${log.length}`}</SectionLabel>
      <Group>
        {log.map((a) => (
          <ListRow
            key={a.id}
            left={<Badge icon={auditIcon[a.action].icon} tone={auditIcon[a.action].tone} />}
            title={auditLabel[a.action]}
            line={`${a.who} · ${a.role} · ${a.at}${a.detail ? `\n${a.detail}` : ''}`}
          />
        ))}
      </Group>
      <View style={styles.foot}>
        <FileClock size={14} color={colors.secondary} />
        <Text size={type.label} color={colors.secondary} style={{ flex: 1 }}>
          Entries are only added. Nobody can change or remove one.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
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
  on: { backgroundColor: colors.teal, borderColor: colors.teal },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  codeBox: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.text, letterSpacing: 2, ...noOutline },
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
  foot: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
