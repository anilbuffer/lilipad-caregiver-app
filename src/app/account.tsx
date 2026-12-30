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

import { Badge, FLOAT, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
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
      <Text weight="bold" size={18} color={colors.white} style={{ letterSpacing: -0.3 }}>
        {me.name}
      </Text>
      <Text size={type.helper} color="rgba(255,255,255,0.78)">
        {me.title} · {job.id}
      </Text>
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
      <View style={styles.card}>
        <Text size={type.label} color={colors.secondary}>
          Program
        </Text>
        <Text weight="bold" size={type.body} color={colors.text}>
          {info.short} · {info.name}
        </Text>
        {waivers.length ? (
          <>
            <Text size={type.label} color={colors.secondary} style={{ marginTop: 6 }}>
              Waiver or benefit
            </Text>
            <View style={styles.tags}>
              {waivers.map((w) => (
                <StatusTag key={w} label={w} tone="teal" />
              ))}
            </View>
          </>
        ) : null}
        <Text size={type.label} color={colors.secondary} style={{ marginTop: 6 }}>
          Service types you are authorized for
        </Text>
        <View style={styles.tags}>
          {info.groups.map((g) => (
            <StatusTag key={g.title} label={g.title} tone="grey" />
          ))}
        </View>
        <Text size={type.label} color={colors.secondary} style={{ marginTop: 4 }}>
          Set by your agency. You only see visits for these services.
        </Text>
      </View>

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

      <Sheet open={panel === 'contact'} onClose={() => setPanel(null)} title="Contact details" icon={Pencil}>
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
        <Text size={type.helper} color={colors.secondary} style={styles.center}>
          Your name and email are changed by your agency. Call the office for those.
        </Text>
      </Sheet>

      <Sheet open={panel === 'password'} onClose={() => setPanel(null)} title="Change password" icon={KeyRound}>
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
        {weak ? <Hint>Use at least 8 characters.</Hint> : null}
        <Label>New password again</Label>
        <TextInput
          value={again}
          onChangeText={setAgain}
          secureTextEntry
          autoCapitalize="none"
          accessibilityLabel="New password again"
          style={styles.box}
        />
        {differs ? <Hint>The two new passwords are not the same.</Hint> : null}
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

function Hint({ children }: { children: string }) {
  return (
    <Text weight="semibold" size={type.helper} color={tones.red.fg}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  who: { alignItems: 'center', gap: 3, marginTop: 14 },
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
  card: {
    padding: 16,
    gap: 4,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  edit: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 32, paddingHorizontal: 8 },
  box: {
    ...noOutline,
    minHeight: 48,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
});
