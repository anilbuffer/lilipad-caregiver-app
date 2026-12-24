import { useRouter } from 'expo-router';
import { Cake, CircleHelp, Lock, Mail, MailCheck, MapPin, ShieldCheck } from 'lucide-react-native';
import { useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AuthShell,
  AuthTitle,
  CodeBoxes,
  EyeToggle,
  Field,
  HeroPicture,
  InfoPanel,
  Note,
  PasswordStrength,
  PrimaryButton,
  StepBars,
  TextLink,
} from '@/components/Auth';
import { FadeIn, Text } from '@/components/ui';
import { useStore } from '@/store';
import { colors } from '@/theme';

type Step = 1 | 2 | 3;

/** The picture in the dark area changes with the step. */
const pictures: Record<Step, Pick<ComponentProps<typeof HeroPicture>, 'icon' | 'tags'>> = {
  1: { icon: Mail, tags: [{ icon: Mail, label: 'Your email' }, { label: 'We send a code' }] },
  2: { icon: MailCheck, tags: [{ icon: MailCheck, label: 'Check your email' }, { label: '6-digit code' }] },
  3: { icon: ShieldCheck, tags: [{ icon: Lock, label: 'New password' }, { label: 'Almost done' }] },
};

const emailLooksRight = (email: string) => /^\S+@\S+\.\S+$/.test(email.trim());

/** Turns typed digits into MM/DD/YYYY as they go in. */
function asDate(text: string) {
  const d = text.replace(/[^0-9]/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

/**
 * First-time set-up, in three short steps: the email on the caregiver's profile, the code sent to
 * that email (date of birth and zip code can be added but are not required), then a new password.
 */
export default function Activate() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [tried, setTried] = useState(false);

  const { me } = useStore();
  const [email, setEmail] = useState(me.email);
  const [code, setCode] = useState('');
  const [birth, setBirth] = useState('');
  const [zip, setZip] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [resent, setResent] = useState(false);

  const emailOk = emailLooksRight(email);
  const codeOk = code.length === 6;
  // Date of birth and zip code can be left empty. If something is typed, it must be complete.
  const birthOk = birth.length === 0 || birth.length === 10;
  const zipOk = zip.length === 0 || zip.length === 5;
  const passwordOk = password.length >= 8;
  const sameOk = again === password;

  function go(to: Step) {
    setTried(false);
    setStep(to);
  }

  function next() {
    setTried(true);
    if (step === 1 && emailOk) go(2);
    else if (step === 2 && codeOk && birthOk && zipOk) go(3);
    else if (step === 3 && passwordOk && sameOk) router.replace({ pathname: '/login', params: { activated: '1' } });
  }

  const back = () => (step === 1 ? router.replace('/login') : go((step - 1) as Step));

  const eye = <EyeToggle shown={show} onToggle={() => setShow((v) => !v)} />;

  return (
    <AuthShell small onBack={back} hero={<HeroPicture small key={step} {...pictures[step]} />}>
      <StepBars step={step} total={3} />

      {/* Each step slides in fresh. */}
      <FadeIn key={step}>
        {step === 1 ? (
          <>
            <AuthTitle title="Activate your account." line="We’ll email you a code to confirm it’s you." />
            <Field
              label="Email Address"
              icon={Mail}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              returnKeyType="done"
              onSubmitEditing={next}
              error={tried && !emailOk ? 'Enter a full email address, like name@example.com.' : undefined}
            />
            <InfoPanel
              icon={CircleHelp}
              title="Which email?"
              line="The one on your LiliPad OS profile. Not sure? Ask your agency."
            />
            <PrimaryButton label="Send activation code" onPress={next} />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <AuthTitle
              title="Enter your code."
              line={
                <>
                  We sent a 6-digit activation code to{' '}
                  <Text weight="semibold" color={colors.text}>
                    {email.trim()}
                  </Text>
                  .
                </>
              }
            />
            <CodeBoxes
              label="Activation code"
              value={code}
              onChangeText={setCode}
              labelRight={<TextLink label="Resend code" onPress={() => setResent(true)} />}
              error={tried && !codeOk ? 'The code has 6 digits.' : undefined}
            />
            <View style={styles.pair}>
              <Field
                boxStyle={styles.half}
                label="Date of birth (optional)"
                icon={Cake}
                value={birth}
                onChangeText={(t) => setBirth(asDate(t))}
                placeholder="MM/DD/YYYY"
                keyboardType="number-pad"
                error={tried && !birthOk ? 'Finish the date: MM/DD/YYYY.' : undefined}
              />
              <Field
                boxStyle={styles.half}
                label="Zip code (optional)"
                icon={MapPin}
                value={zip}
                onChangeText={(t) => setZip(t.replace(/[^0-9]/g, '').slice(0, 5))}
                placeholder="5 digits"
                keyboardType="number-pad"
                error={tried && !zipOk ? 'A zip code has 5 digits.' : undefined}
              />
            </View>
            <Note tone={resent ? 'amber' : 'teal'}>
              {resent
                ? 'Demo: sending email is not connected, so no new code was sent. Any 6 digits work here.'
                : 'Demo: no email is really sent. Any 6 digits work here.'}
            </Note>
            <PrimaryButton label="Continue" onPress={next} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <AuthTitle title="Set your password." line="You’ll use it each time you sign in." />
            <Field
              label="New password"
              icon={Lock}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!show}
              autoCapitalize="none"
              right={eye}
              error={tried && !passwordOk ? 'Use at least 8 characters.' : undefined}
            />
            <PasswordStrength password={password} />
            <Field
              label="Type it again"
              icon={Lock}
              value={again}
              onChangeText={setAgain}
              secureTextEntry={!show}
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={next}
              error={tried && passwordOk && !sameOk ? 'The two passwords are not the same.' : undefined}
            />
            <PrimaryButton label="Activate account" onPress={next} />
          </>
        ) : null}
      </FadeIn>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
  // Side by side on a normal phone; one under the other when the screen is very narrow.
  half: { flexGrow: 1, flexBasis: 150 },
});
