import { useRouter } from 'expo-router';
import { Building2, KeyRound } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { getServer } from '@/account';
import { AuthShell, AuthTitle, PrimaryButton, SecondaryButton } from '@/components/Auth';
import { Text } from '@/components/ui';
import { colors, type } from '@/theme';

/** After the server number: sign in, or activate the account if this is the first time. */
export default function Welcome() {
  const router = useRouter();
  const server = getServer();

  return (
    <AuthShell onBack={() => router.replace('/server')} backLabel="Back to server number">
      <AuthTitle title="Let’s get you in." line="Have you used LiliPad OS before?" />

      {server ? (
        <View style={styles.server}>
          <Building2 size={14} color={colors.tealDark} />
          <Text weight="semibold" size={type.helper} color={colors.tealDark}>
            Agency server {server}
          </Text>
        </View>
      ) : null}

      <PrimaryButton label="Sign in" onPress={() => router.push('/login')} />
      <Text size={type.helper} color={colors.secondary} style={styles.caption}>
        I have already activated my account
      </Text>

      <View style={styles.or}>
        <View style={styles.orLine} />
        <Text weight="semibold" size={type.label} color={colors.secondary} style={styles.orText}>
          or
        </Text>
        <View style={styles.orLine} />
      </View>

      <SecondaryButton label="Activate Account" icon={KeyRound} onPress={() => router.push('/activate')} />
      <Text size={type.helper} color={colors.secondary} style={styles.caption}>
        It’s my first time here
      </Text>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  server: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
  },
  caption: { textAlign: 'center', marginTop: 10 },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 18, paddingHorizontal: 8 },
  orText: { textTransform: 'uppercase', letterSpacing: 1.6 },
  orLine: { flex: 1, height: 1, backgroundColor: 'rgba(11,59,60,0.16)' },
});
