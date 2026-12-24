import { useLocalSearchParams, useRouter } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
  AuthShell,
  AuthTitle,
  EyeToggle,
  Field,
  Note,
  PrimaryButton,
  SecondaryButton,
  TextLink,
} from '@/components/Auth';
import { Text } from '@/components/ui';
import { services } from '@/data/services';
import { locationAllowed } from '@/location';
import { useStore } from '@/store';
import { colors, type } from '@/theme';

/** One simple sign-in: email and password, or one tap with Google. */
export default function Login() {
  const router = useRouter();
  const { activated } = useLocalSearchParams<{ activated?: string }>();
  const { me, role } = useStore();
  // Until the caregiver types, the box shows the email of the demo role that is chosen.
  const [typed, setEmail] = useState<string | null>(null);
  const email = typed ?? me.email;
  // After activating, the caregiver types the password they just set. Otherwise the demo fills one in.
  const [password, setPassword] = useState(activated ? '' : 'demo-password');
  const [show, setShow] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  async function enter() {
    if (busy) return;
    setBusy(true);
    // Location is needed for clocking in and out, so ask for it once before the first screen.
    const allowed = await locationAllowed();
    setBusy(false);
    router.replace(allowed ? '/today' : '/location');
  }

  function signIn() {
    setTried(true);
    if (email.trim() && password) enter();
  }

  return (
    <AuthShell
      stacked
      onBack={() => router.replace('/language')}
      backLabel="Back to language"
      below={
        <View style={styles.below}>
          <TextLink label="First time here? Activate your account" onPress={() => router.push('/activate')} />
          <TextLink
            label={`Demo role: ${services[role].short} · ${me.title}. Change`}
            onPress={() => {
              setEmail(null);
              router.push('/role');
            }}
          />
          <Text size={type.helper} color={colors.secondary} style={styles.demo}>
            Demo sign-in. No real account is used, and Google is not connected.
          </Text>
        </View>
      }>
      <AuthTitle title="Welcome back." line="Sign in to see your visits." />

      {activated ? <Note tone="green">Your account is activated. Sign in with your new password.</Note> : null}

      <Field
        label="Email Address"
        icon={Mail}
        value={email}
        onChangeText={setEmail}
        placeholder="name@example.com"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        error={tried && !email.trim() ? 'Enter your email address.' : undefined}
      />
      <Field
        label="Password"
        icon={Lock}
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!show}
        autoCapitalize="none"
        returnKeyType="done"
        onSubmitEditing={signIn}
        labelRight={<TextLink label="Forgot Password?" onPress={() => setForgot(true)} />}
        right={<EyeToggle shown={show} onToggle={() => setShow((v) => !v)} />}
        error={tried && !password ? 'Enter your password.' : undefined}
        hint={forgot ? 'Password reset is not connected in this demo.' : undefined}
      />

      <PrimaryButton label="Sign In" onPress={signIn} disabled={busy} />

      <View style={styles.or}>
        <View style={styles.orLine} />
        <Text weight="semibold" size={type.label} color={colors.secondary} style={styles.orText}>
          or
        </Text>
        <View style={styles.orLine} />
      </View>

      <SecondaryButton label="Continue with Google" mark={<GoogleMark />} onPress={enter} disabled={busy} />
    </AuthShell>
  );
}

function GoogleMark() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  or: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 18, paddingHorizontal: 8 },
  orText: { textTransform: 'uppercase', letterSpacing: 1.6 },
  orLine: { flex: 1, height: 1, backgroundColor: 'rgba(11,59,60,0.16)' },
  below: { alignItems: 'center', gap: 12 },
  demo: { textAlign: 'center' },
});
