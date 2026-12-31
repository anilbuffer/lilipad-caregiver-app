import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyRound, Lock, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AuthShell, AuthTitle, EyeToggle, Field, Note, PrimaryButton, TextLink } from '@/components/Auth';
import { Text } from '@/components/ui';
import { services } from '@/data/services';
import { locationAllowed } from '@/location';
import { useStore } from '@/store';
import { colors, type } from '@/theme';

/** Sign-in in two steps: email and password, then the 6-digit code from the caregiver's authenticator app. */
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
  // The second step: a code proves it is really the caregiver signing in.
  const [step, setStep] = useState<'password' | 'code'>('password');
  const [code, setCode] = useState('');
  const [codeTried, setCodeTried] = useState(false);
  const [resent, setResent] = useState(false);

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
    if (email.trim() && password) setStep('code');
  }

  function verify() {
    setCodeTried(true);
    if (code.length === 6) enter();
  }

  if (step === 'code') {
    return (
      <AuthShell
        light
        onBack={() => {
          setStep('password');
          setCode('');
          setCodeTried(false);
        }}
        backLabel="Back to sign in"
        below={
          <View style={styles.below}>
            <TextLink
              label={resent ? 'Ask your agency to reset your authenticator' : 'Lost your phone or the app?'}
              onPress={() => setResent(true)}
            />
            <Text size={type.helper} color={colors.secondary} style={styles.demo}>
              Demo: no authenticator is linked. Any 6 digits work.
            </Text>
          </View>
        }>
        <AuthTitle
          title="Enter your code."
          line="Open your authenticator app and type the 6-digit code it shows for LiliPad OS."
        />
        <Field
          label="Authenticator Code"
          icon={KeyRound}
          value={code}
          onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          keyboardType="number-pad"
          maxLength={6}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={verify}
          error={codeTried && code.length !== 6 ? 'Enter all 6 digits of the code.' : undefined}
        />
        <PrimaryButton label="Verify" onPress={verify} disabled={busy} />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      light
      onBack={() => router.replace('/language')}
      backLabel="Back to language"
      below={
        <View style={styles.below}>
          <TextLink label="Have an invite? Set up your account" onPress={() => router.push('/activate')} />
          <TextLink
            label={`Demo role: ${services[role].short} · ${me.title}. Change`}
            onPress={() => {
              setEmail(null);
              router.push('/role');
            }}
          />
          <Text size={type.helper} color={colors.secondary} style={styles.demo}>
            Demo sign-in. No real account is used.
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
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  below: { alignItems: 'center', gap: 12 },
  demo: { textAlign: 'center' },
});
