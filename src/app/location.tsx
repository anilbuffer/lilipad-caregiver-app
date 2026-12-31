import { useRouter } from 'expo-router';
import { Check, Home, Lock, LogIn, LogOut, MapPin, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { AuthShell, Note, PrimaryButton, SecondaryButton } from '@/components/Auth';
import type { SceneTag } from '@/components/SceneLayer';
import { Text } from '@/components/ui';
import { askForLocation } from '@/location';
import { colors, type } from '@/theme';

const native = Platform.OS !== 'web';

/** What stands at each end of the road in the picture. */
const tags: SceneTag[] = [
  { icon: MapPin, label: 'You are here', at: [72, 180] },
  { icon: Home, label: 'Client’s home', at: [262, 156], roomy: true },
];

/**
 * Shown after signing in while location is not allowed. The state's visit-verification rules ask
 * for it, but a phone (an iPhone above all) lets its owner say no, so the app cannot force it:
 * "Not now" goes on into the app, and the caregiver is reminded on Home and at every clock in.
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
    <AuthShell tags={tags}>
      <Text weight="bold" size={type.label} color={colors.tealDark} style={styles.eyebrow}>
        One last step
      </Text>
      <Text weight="bold" size={19} color={colors.text} style={styles.title} accessibilityRole="header">
        Allow location.
      </Text>
      <Text size={type.body} color={colors.body} style={styles.line}>
        Your state requires the location of each visit to be recorded for the services you provide. LiliPad OS reads it
        only when you clock in and out.
      </Text>

      <View style={styles.panel}>
        <Reason icon={LogIn} title="Clock in" line="When you arrive at the client’s home" />
        <View style={styles.rule} />
        <Reason icon={LogOut} title="Clock out" line="When the visit is done" />
      </View>

      <View style={styles.private}>
        <Lock size={14} color={colors.body} />
        <Text size={type.helper} color={colors.body}>
          Only while the app is open.
        </Text>
      </View>

      {refused ? (
        <Note tone="amber">
          Location is still off. Your state asks for it on every visit, so we will remind you.{' '}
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
      <SecondaryButton label="Not now" onPress={enter} style={styles.settings} />
      <Text size={type.helper} color={colors.body} style={styles.must}>
        Required by your state for these services (electronic visit verification). Your phone lets you say no, so we
        will remind you on Home and each time you clock in.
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
        <Text size={type.helper} color={colors.body} style={{ marginTop: 2 }}>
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
  title: { letterSpacing: -0.9, textAlign: 'center', marginTop: 6 },
  line: { textAlign: 'center', lineHeight: 20, marginTop: 8, paddingHorizontal: 6 },
  panel: {
    marginTop: 18,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderWidth: 1,
    borderColor: 'rgba(11,127,103,0.14)',
  },
  rule: { height: 1, marginHorizontal: 16, backgroundColor: 'rgba(11,127,103,0.12)' },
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
