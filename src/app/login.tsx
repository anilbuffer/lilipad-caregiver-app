import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyRound, Lock, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { usernameFor } from '@/account';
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
import { caregiver } from '@/data/mock';
import { locationAllowed } from '@/location';
import { colors, type } from '@/theme';

export default function Login() {
  const router = useRouter();
  const { activated } = useLocalSearchParams<{ activated?: string }>();
  const [username, setUsername] = useState(() => usernameFor(caregiver.name));
  // After activating, the caregiver types the password they just set. Otherwise the demo fills one in.
  const [password, setPassword] = useState(activated ? '' : 'demo-password');
  const [show, setShow] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  async function signIn() {
    setTried(true);
    if (!username || !password || busy) return;
    setBusy(true);
    // Location is needed for clocking in and out, so ask for it once before the first screen.
    const allowed = await locationAllowed();
    setBusy(false);
    router.replace(allowed ? '/today' : '/location');
  }

  return (
    <AuthShell
      onBack={() => router.replace('/welcome')}
      below={
        <View>
          <Text size={type.helper} color={colors.secondary} style={{ textAlign: 'center', marginBottom: 10 }}>
            First time here?
          </Text>
          <SecondaryButton label="Activate Account" icon={KeyRound} onPress={() => router.push('/activate')} />
          <Text size={type.helper} color={colors.secondary} style={{ textAlign: 'center', marginTop: 14 }}>
            Demo sign-in. No real account is used.
          </Text>
        </View>
      }>
      <AuthTitle title="Welcome back." line="Sign in with your username and password." />

      {activated ? <Note tone="green">Your account is activated. Sign in with your new password.</Note> : null}

      <Field
        label="Username"
        icon={UserRound}
        value={username}
        onChangeText={(t) => setUsername(t.replace(/\s/g, '').toLowerCase())}
        placeholder="firstnamelastname"
        autoCapitalize="none"
        autoCorrect={false}
        error={tried && !username ? 'Enter your username.' : undefined}
        hint="Your first and last name together, like johndoe."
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
    </AuthShell>
  );
}
