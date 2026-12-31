import { useRouter } from 'expo-router';
import {
  Check,
  CircleHelp,
  Copy,
  KeyRound,
  Languages,
  Lock,
  Mail,
  MailOpen,
  ShieldCheck,
  Smartphone,
  Ticket,
} from 'lucide-react-native';
import { useEffect, useState, type ComponentProps } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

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
} from '@/components/Auth';
import { Flag } from '@/components/Flag';
import { FadeIn, Tap, Text } from '@/components/ui';
import { getLanguage, languages, saveLanguage, type LanguageCode } from '@/language';
import { locationAllowed } from '@/location';
import { useStore } from '@/store';
import { colors, type } from '@/theme';

type Step = 1 | 2 | 3 | 4;

/** The picture on top changes with the step. */
const pictures: Record<Step, Pick<ComponentProps<typeof HeroPicture>, 'icon' | 'tags'>> = {
  1: { icon: MailOpen, tags: [{ icon: Mail, label: 'Your invite' }, { label: 'From your agency' }] },
  2: { icon: Lock, tags: [{ icon: Lock, label: 'Your password' }, { label: 'Only you know it' }] },
  3: { icon: Languages, tags: [{ label: 'English' }, { label: 'Español' }] },
  4: { icon: ShieldCheck, tags: [{ icon: Smartphone, label: 'Authenticator' }, { label: '6-digit code' }] },
};

const emailLooksRight = (email: string) => /^\S+@\S+\.\S+$/.test(email.trim());

/** The set-up key the caregiver types into their authenticator app. Made up for the demo. */
const SETUP_KEY = 'LILI PAD4 OS7K 2QXM';

/**
 * First-time set-up, in the order the agency's invite leads through it: the invite itself, a
 * password, English or Spanish, then an authenticator app as the second step of every sign-in.
 * Location comes straight after, on its own screen.
 */
export default function Activate() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [tried, setTried] = useState(false);

  const { me, extraHours, setExtraHours } = useStore();
  const [email, setEmail] = useState(me.email);
  const [invite, setInvite] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [language, setLanguage] = useState<LanguageCode>(getLanguage);
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const emailOk = emailLooksRight(email);
  const inviteOk = invite.trim().length >= 6;
  const passwordOk = password.length >= 8;
  const sameOk = again === password;
  const codeOk = code.length === 6;

  function go(to: Step) {
    setTried(false);
    setStep(to);
  }

  async function finish() {
    if (busy) return;
    setBusy(true);
    const allowed = await locationAllowed();
    setBusy(false);
    // The account is ready and the caregiver is in. Location is the last thing asked.
    router.replace(allowed ? '/today' : '/location');
  }

  function next() {
    setTried(true);
    if (step === 1 && emailOk && inviteOk) go(2);
    else if (step === 2 && passwordOk && sameOk) go(3);
    else if (step === 3) {
      saveLanguage(language);
      go(4);
    } else if (step === 4 && codeOk) finish();
  }

  const back = () => (step === 1 ? router.replace('/login') : go((step - 1) as Step));

  const eye = <EyeToggle shown={show} onToggle={() => setShow((v) => !v)} />;

  return (
    <AuthShell small onBack={back} hero={<HeroPicture key={step} {...pictures[step]} />}>
      <StepBars step={step} total={4} />

      {/* Each step slides in fresh. */}
      <FadeIn key={step}>
        {step === 1 ? (
          <>
            <AuthTitle
              title="Open your invite."
              line="Your agency sent you an invite by email or text. Enter it here."
            />
            <Field
              label="Email Address"
              icon={Mail}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              error={tried && !emailOk ? 'Enter a full email address, like name@example.com.' : undefined}
            />
            <Field
              label="Invite code"
              icon={Ticket}
              value={invite}
              onChangeText={(t) => setInvite(t.toUpperCase().slice(0, 12))}
              placeholder="From your invite, like LP-48213"
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={next}
              error={tried && !inviteOk ? 'Enter the code from your invite. It has at least 6 characters.' : undefined}
            />
            <InfoPanel
              icon={CircleHelp}
              title="No invite?"
              line="Only your agency can invite you. Ask the office to send it again."
            />
            <Note tone="teal">Demo: no invite is really checked. Any 6 characters work.</Note>
            <PrimaryButton label="Continue" onPress={next} />
          </>
        ) : null}

        {step === 2 ? (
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
            <PrimaryButton label="Continue" onPress={next} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <AuthTitle title="Choose your language." line="Elige tu idioma. You can change it later in your profile." />
            <View style={styles.choices} accessibilityRole="radiogroup">
              {languages.map((l) => {
                const on = l.code === language;
                return (
                  <Tap
                    key={l.code}
                    onPress={() => setLanguage(l.code)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={l.name}
                    style={[styles.choice, on && styles.choiceOn]}>
                    <Flag code={l.code} size={30} />
                    <Text weight={on ? 'semibold' : 'medium'} size={15} color={colors.text} style={{ flex: 1 }}>
                      {l.name}
                    </Text>
                    <View style={[styles.radio, on && styles.radioOn]}>
                      {on ? <Check size={13} color={colors.white} strokeWidth={3.2} /> : null}
                    </View>
                  </Tap>
                );
              })}
            </View>
            {/* Asked once here, and changeable at any time under Schedule, Open visits. */}
            <View style={[styles.choice, { marginBottom: 18, paddingVertical: 10 }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="semibold" size={type.body} color={colors.text}>
                  Offer me extra hours
                </Text>
                <Text size={type.helper} color={colors.body}>
                  Visits with clients you have not worked with yet. You can change this later in Schedule.
                </Text>
              </View>
              <Switch
                value={extraHours}
                onValueChange={setExtraHours}
                accessibilityLabel="Offer me extra hours with new clients"
                trackColor={{ false: colors.empty, true: colors.teal }}
                thumbColor={colors.white}
              />
            </View>
            <PrimaryButton label="Continue" onPress={next} />
          </>
        ) : null}

        {step === 4 ? (
          <>
            <AuthTitle
              title="Add your authenticator app."
              line="It gives a new 6-digit code every 30 seconds. You enter one each time you sign in."
            />
            <View style={styles.steps}>
              <How
                n={1}
                text="Open an authenticator app on this phone (Google Authenticator, Microsoft Authenticator or Authy)."
              />
              <How n={2} text="Add an account and choose “Enter a setup key”." />
              <How n={3} text="Type this key, then enter the code the app shows." />
            </View>
            <Tap
              onPress={() => setCopied(true)}
              accessibilityLabel={`Setup key ${SETUP_KEY}. ${copied ? 'Copied' : 'Copy'}`}
              style={styles.key}>
              <KeyRound size={18} color={colors.tealDark} />
              <Text weight="bold" size={15} color={colors.text} style={styles.keyText}>
                {SETUP_KEY}
              </Text>
              {copied ? <Check size={16} color={colors.tealDark} /> : <Copy size={16} color={colors.tealDark} />}
              <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                {copied ? 'Copied' : 'Copy'}
              </Text>
            </Tap>
            <CodeBoxes
              label="Code from the app"
              value={code}
              onChangeText={setCode}
              error={tried && !codeOk ? 'The code has 6 digits.' : undefined}
            />
            <Note tone="teal">
              Demo: no authenticator is really linked and nothing is copied. Any 6 digits work here.
            </Note>
            <PrimaryButton label={busy ? 'Finishing…' : 'Finish set-up'} onPress={next} disabled={busy} />
          </>
        ) : null}
      </FadeIn>
    </AuthShell>
  );
}

/** One numbered line of the "how to" for the authenticator app. */
function How({ n, text }: { n: number; text: string }) {
  return (
    <View style={styles.how}>
      <View style={styles.howN}>
        <Text weight="bold" size={type.label} color={colors.white}>
          {n}
        </Text>
      </View>
      <Text size={type.helper} color={colors.body} style={{ flex: 1, lineHeight: 18 }}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  choices: { gap: 10, marginTop: 14, marginBottom: 18 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1.5,
    borderColor: 'rgba(11,127,103,0.14)',
  },
  choiceOn: { borderColor: colors.teal, backgroundColor: colors.tealRow },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.empty,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  steps: { gap: 8, marginTop: 12, marginBottom: 14 },
  how: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  howN: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.header,
    alignItems: 'center',
    justifyContent: 'center',
  },
  key: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 14,
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.3)',
  },
  keyText: { flex: 1, letterSpacing: 1.2 },
});
