import * as ImagePicker from 'expo-image-picker';
import {
  BadgeCheck,
  Briefcase,
  Camera,
  Check,
  HeartHandshake,
  IdCard,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldAlert,
} from 'lucide-react-native';
import { useState } from 'react';
import { Image, StyleSheet, TextInput, View } from 'react-native';

import { Badge, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Lead, Panel } from '@/components/Panels';
import { Button, Screen, StatusTag, Tap, Text } from '@/components/ui';
import { Avatar } from '@/components/visit';
import { services } from '@/data/services';
import { employment } from '@/data/work';
import { useStore } from '@/store';
import { colors, fonts, noOutline, tones, type } from '@/theme';

/**
 * The caregiver's own account: who they are and how to reach them, their job with the agency,
 * the services they are authorized for, and their password. Contact details can be changed here;
 * the rest is set by the agency.
 */
export default function Account() {
  const { me, role, restricted, visits, contact, saveContact, photo, setPhoto } = useStore();
  const job = employment(role);
  const info = services[role];
  const waivers = [...new Set(visits.map((v) => v.waiver).filter(Boolean))] as string[];

  const [panel, setPanel] = useState<'contact' | 'password' | null>(null);
  const [phone, setPhone] = useState(contact.phone);
  const [address, setAddress] = useState(contact.address);
  const [problem, setProblem] = useState('');

  const [now, setNow] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [changed, setChanged] = useState(false);
  const weak = next.length > 0 && next.length < 8;
  const differs = again.length > 0 && again !== next;
  const canChange = !!now && next.length >= 8 && again === next;

  const pickPhoto = async () => {
    setProblem('');
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (!picked.canceled) setPhoto(picked.assets[0].uri);
    } catch {
      setProblem('Your photos could not be opened on this device.');
    }
  };

  const hero = (
    <View style={styles.who}>
      <Tap onPress={pickPhoto} accessibilityLabel="Change my photo" style={styles.ring}>
        {photo ? <Image source={{ uri: photo }} style={styles.photo} /> : <Avatar name={me.name} size={76} />}
        <View style={styles.camera}>
          <Camera size={14} color={colors.header} strokeWidth={2.4} />
        </View>
      </Tap>
      <Text weight="bold" size={17} color={colors.white} style={{ letterSpacing: -0.3 }}>
        {me.name}
      </Text>
      {/* The service and the job title; the service is left out when the title already starts with it. */}
      <View style={styles.role}>
        {me.title.startsWith(info.short) ? null : (
          <Text weight="bold" size={type.helper} color={colors.mint}>
            {info.short}
          </Text>
        )}
        <Text weight="semibold" size={type.helper} color={colors.white} numberOfLines={1}>
          {me.title}
        </Text>
      </View>
    </View>
  );

  return (
    <Screen back eyebrow="Profile" title="My account" art="bloom" hero={hero}>
      {problem ? (
        <Text weight="semibold" size={type.helper} color={tones.red.fg}>
          {problem}
        </Text>
      ) : null}

      <SectionLabel right={<EditLink onPress={() => setPanel('contact')} />}>Personal profile</SectionLabel>
      <Group>
        <ListRow left={<Badge icon={Mail} tone="blue" />} title="Email" line={me.email} />
        <ListRow left={<Badge icon={Phone} tone="teal" />} title="Mobile phone" line={contact.phone} />
        <ListRow left={<Badge icon={MapPin} tone="green" />} title="Home address" line={contact.address} />
      </Group>

      <SectionLabel>Employment details</SectionLabel>
      <Group>
        <ListRow left={<Badge icon={IdCard} tone="purple" />} title="Employee ID" line={job.id} />
        <ListRow left={<Badge icon={Briefcase} tone="teal" />} title="Role" line={me.title} />
        <ListRow
          left={<Badge icon={restricted ? ShieldAlert : BadgeCheck} tone={restricted ? 'red' : 'green'} />}
          title="Employment status"
          line={restricted ? `Restricted: ${restricted.name} is out of date` : `${job.kind} · since ${job.since}`}
          right={<StatusTag label={restricted ? 'Restricted' : 'Active'} tone={restricted ? 'red' : 'green'} />}
        />
        <ListRow left={<Badge icon={HeartHandshake} tone="blue" />} title="Supervisor" line={job.supervisor} />
      </Group>

      <SectionLabel>Assigned services</SectionLabel>
      <Panel>
        <View style={styles.program}>
          <Badge icon={HeartHandshake} tone="teal" />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="semibold" size={type.cardTitle} color={colors.text}>
              {info.name}
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              {[...new Set([info.short, ...waivers])].join(' · ')}
            </Text>
          </View>
        </View>
        <View style={styles.tags}>
          {info.groups.map((g) => (
            <View key={g.title} style={styles.tag}>
              <Check size={13} color={colors.tealDark} strokeWidth={2.8} />
              <Text weight="medium" size={type.helper} color={colors.body}>
                {g.title}
              </Text>
            </View>
          ))}
        </View>
        <Text size={type.helper} color={colors.secondary}>
          Set by your agency. You only see visits for these services.
        </Text>
      </Panel>

      <SectionLabel>Security</SectionLabel>
      <ListRow
        left={<Badge icon={KeyRound} tone="amber" />}
        title="Change password"
        line={changed ? 'Changed just now' : 'Use at least 8 characters'}
        onPress={() => setPanel('password')}
      />

      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: every detail here is made up, and changes stay on this phone.
      </Text>

      <Sheet
        open={panel === 'contact'}
        onClose={() => setPanel(null)}
        title="Contact details"
        line="How your agency reaches you"
        icon={Pencil}>
        <Lead
          icon={Phone}
          title="Keep these up to date"
          line="Your name and email are changed by your agency. Call the office for those."
        />
        <Label>Mobile phone</Label>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          accessibilityLabel="Mobile phone"
          style={styles.box}
        />
        <Label>Home address</Label>
        <TextInput value={address} onChangeText={setAddress} accessibilityLabel="Home address" style={styles.box} />
        <Button
          label="Save"
          icon={Check}
          disabled={!phone.trim() || !address.trim()}
          onPress={() => {
            saveContact({ phone: phone.trim(), address: address.trim() });
            setPanel(null);
          }}
        />
      </Sheet>

      <Sheet
        open={panel === 'password'}
        onClose={() => setPanel(null)}
        title="Change password"
        line="Only you should know it"
        icon={KeyRound}
        tone="amber">
        <Label>Current password</Label>
        <TextInput
          value={now}
          onChangeText={setNow}
          secureTextEntry
          autoCapitalize="none"
          accessibilityLabel="Current password"
          style={styles.box}
        />
        <Label>New password</Label>
        <TextInput
          value={next}
          onChangeText={setNext}
          secureTextEntry
          autoCapitalize="none"
          accessibilityLabel="New password"
          style={styles.box}
        />
        <Label>New password again</Label>
        <TextInput
          value={again}
          onChangeText={setAgain}
          secureTextEntry
          autoCapitalize="none"
          accessibilityLabel="New password again"
          style={styles.box}
        />
        {/* What a good password needs, ticked off while it is typed. */}
        <View style={styles.checks}>
          <Rule ok={next.length >= 8} bad={weak} text="At least 8 characters" />
          <Rule ok={!!again && again === next} bad={differs} text="Both new passwords are the same" />
        </View>
        <Button
          label="Change password"
          icon={KeyRound}
          disabled={!canChange}
          onPress={() => {
            setChanged(true);
            setNow('');
            setNext('');
            setAgain('');
            setPanel(null);
          }}
        />
        <Text size={type.helper} color={colors.secondary} style={styles.center}>
          Demo: no real account is connected, so the password is not really changed.
        </Text>
      </Sheet>
    </Screen>
  );
}

function EditLink({ onPress }: { onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel="Edit contact details" style={styles.edit}>
      <Pencil size={13} color={colors.tealDark} strokeWidth={2.4} />
      <Text weight="semibold" size={type.label} color={colors.tealDark}>
        Edit
      </Text>
    </Tap>
  );
}

function Label({ children }: { children: string }) {
  return (
    <Text weight="semibold" size={type.helper} color={colors.text}>
      {children}
    </Text>
  );
}

/** One thing the new password needs: grey until it is true, red when it is wrong. */
function Rule({ ok, bad, text }: { ok: boolean; bad: boolean; text: string }) {
  return (
    <View style={styles.check} accessibilityLabel={`${text}: ${ok ? 'yes' : 'not yet'}`}>
      <View style={[styles.checkMark, ok && { backgroundColor: colors.teal }]}>
        <Check size={12} color={ok ? colors.white : colors.empty} strokeWidth={3.2} />
      </View>
      <Text weight="medium" size={type.helper} color={ok ? colors.tealDark : bad ? tones.red.fg : colors.secondary}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  who: { alignItems: 'center', gap: 3, marginTop: 11 },
  role: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 28,
    marginTop: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  ring: {
    padding: 3,
    borderRadius: 44,
    borderWidth: 2,
    borderColor: colors.mint,
    marginBottom: 6,
  },
  photo: { width: 76, height: 76, borderRadius: 38 },
  camera: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mint,
    borderWidth: 2,
    borderColor: colors.header,
  },
  program: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.tealRow,
  },
  checks: { gap: 8, paddingVertical: 2 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkMark: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E9EEF3',
  },
  edit: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 32, paddingHorizontal: 8 },
  box: {
    ...noOutline,
    minHeight: 44,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
