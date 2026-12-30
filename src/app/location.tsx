import { useRouter } from 'expo-router';
import { Check, Home, Lock, LogIn, LogOut, MapPin, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { AuthShell, HeroPicture, Note, PrimaryButton, SecondaryButton } from '@/components/Auth';
import { Text } from '@/components/ui';
import { askForLocation } from '@/location';
import { colors, type } from '@/theme';

const native = Platform.OS !== 'web';

/**
 * Shown after signing in until location is allowed. Clocking in and out depend on it, so there is
 * no way past this screen without it.
 */
export default function LocationAccess() {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [refused, setRefused] = useState<{ canAskAgain: boolean } | null>(null);

  const enter = () => router.replace('/today');

  async function allow() {
    setAsking(true);
    const answer = await askForLocation();
    setAsking(false);
    if (answer.granted) enter();
    else setRefused({ canAskAgain: answer.canAskAgain });
  }

  return (
    <AuthShell
      hero={<HeroPicture icon={MapPin} tags={[{ icon: Home, label: 'Client’s home' }, { label: 'You are here' }]} />}>
      <Text weight="bold" size={type.label} color={colors.tealDark} style={styles.eyebrow}>
        One last step
      </Text>
      <Text weight="bold" size={19} color={colors.text} style={styles.title} accessibilityRole="header">
        Allow location.
      </Text>
      <Text size={type.body} color={colors.secondary} style={styles.line}>
        LiliPad OS uses your phone’s location to clock you in and out of each visit.
      </Text>

      <View style={styles.panel}>
        <Reason icon={LogIn} title="Clock in" line="When you arrive at the client’s home" />
        <View style={styles.rule} />
        <Reason icon={LogOut} title="Clock out" line="When the visit is done" />
      </View>

      <View style={styles.private}>
        <Lock size={14} color={colors.secondary} />
        <Text size={type.helper} color={colors.secondary}>
          Only while the app is open.
        </Text>
      </View>

      {refused ? (
        <Note tone="amber">
          Location is needed to use the app. Without it you cannot clock in or out.{' '}
          {refused.canAskAgain
            ? 'Tap “Allow location” to try again.'
            : 'Turn it on for LiliPad OS in your phone’s settings.'}
        </Note>
      ) : null}

      <PrimaryButton
        label={asking ? 'Asking…' : 'Allow location'}
        onPress={allow}
        disabled={asking}
        style={styles.allow}
      />
      {refused && !refused.canAskAgain && native ? (
        <SecondaryButton label="Open phone settings" onPress={() => Linking.openSettings()} style={styles.settings} />
      ) : null}
      <Text size={type.helper} color={colors.secondary} style={styles.must}>
        Your agency requires location for every caregiver.
      </Text>
    </AuthShell>
  );
}

function Reason({ icon: Icon, title, line }: { icon: LucideIcon; title: string; line: string }) {
  return (
    <View style={styles.reason}>
      <View style={styles.reasonIcon}>
        <Icon size={20} color={colors.tealDark} />
      </View>
      <View style={styles.reasonText}>
        <Text weight="bold" size={13} color={colors.text}>
          {title}
        </Text>
        <Text size={type.helper} color={colors.secondary} style={{ marginTop: 2 }}>
          {line}
        </Text>
      </View>
      <View style={styles.tick}>
        <Check size={14} color={colors.white} strokeWidth={3} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrow: { textTransform: 'uppercase', letterSpacing: 1.6, textAlign: 'center', marginTop: 4 },
  title: { letterSpacing: -0.9, textAlign: 'center', marginTop: 10 },
  line: { textAlign: 'center', lineHeight: 20, marginTop: 8, paddingHorizontal: 6 },
  panel: {
    marginTop: 26,
    borderRadius: 22,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rule: { height: 1, marginHorizontal: 16, backgroundColor: colors.border },
  reason: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  reasonIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonText: { flex: 1 },
  tick: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  private: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 },
  allow: { marginTop: 26 },
  settings: { marginTop: 12 },
  must: { textAlign: 'center', marginTop: 16, marginBottom: 4 },
});
