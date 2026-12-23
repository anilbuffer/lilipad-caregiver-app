import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, ChevronLeft, Eye, EyeOff, Heart, Lock, Mail, MapPin, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { LogoMark } from '@/components/Logo';
import { HeroArt } from '@/components/OnboardingArt';
import { FadeIn, Label, Tap, Text } from '@/components/ui';
import { caregiver } from '@/data/mock';
import { colors, fonts, headerGradient, pageGradient, shadow, type } from '@/theme';

export default function Login() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState(caregiver.email);
  const [password, setPassword] = useState('demo-password');
  const [show, setShow] = useState(false);
  const [focus, setFocus] = useState<'email' | 'password' | null>(null);
  const [forgot, setForgot] = useState(false);

  const signIn = () => router.replace('/today');

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}>
          {/* The same dark teal picture as the welcome slides, with the logo on it. */}
          <LinearGradient
            {...headerGradient}
            style={[styles.hero, { paddingTop: insets.top, height: 348 + insets.top }]}>
            <View style={[styles.art, { top: insets.top }]}>
              <HeroArt />
            </View>
            <Pressable
              onPress={() => router.replace('/language')}
              accessibilityRole="button"
              accessibilityLabel="Back to language"
              hitSlop={12}
              style={[styles.back, { top: insets.top + 10 }]}>
              <ChevronLeft size={22} color={colors.white} />
            </Pressable>
            <View style={styles.badge}>
              <LogoMark width={74} />
            </View>
            <Text weight="bold" size={36} color={colors.white} style={styles.name} accessibilityRole="header">
              LiliPad{' '}
              <Text weight="bold" size={36} color={colors.mint}>
                OS
              </Text>
            </Text>
            <Text weight="semibold" size={type.label} color="rgba(255,255,255,0.72)" style={styles.product}>
              Caregiver app
            </Text>
          </LinearGradient>

          {/* The form is a white card that floats over the bottom of the picture. */}
          <View style={[styles.page, { paddingBottom: insets.bottom + 20 }]}>
            <LinearGradient {...pageGradient} style={StyleSheet.absoluteFill} />
            <View style={styles.column}>
              <FadeIn delay={60} style={styles.card}>
                <LinearGradient
                  colors={[colors.coral, colors.teal]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.accent}
                />
                <Text weight="bold" size={32} color={colors.text} style={{ letterSpacing: -0.9 }}>
                  Welcome back.
                </Text>
                <View style={styles.signingAs}>
                  <Text size={type.body} color={colors.secondary}>
                    Signing in as
                  </Text>
                  <Heart size={15} color={colors.coral} />
                  <Text weight="semibold" size={type.body} color={colors.text}>
                    Caregiver
                  </Text>
                </View>

                <Label style={{ marginTop: 22 }}>Email Address</Label>
                <View style={[styles.field, focus === 'email' && styles.fieldFocus]}>
                  <View style={styles.fieldIcon}>
                    <Mail size={18} color={colors.tealDark} />
                  </View>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    onFocus={() => setFocus('email')}
                    onBlur={() => setFocus(null)}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    accessibilityLabel="Email Address"
                    style={styles.input}
                  />
                </View>

                <View style={styles.labelRow}>
                  <Label style={{ marginBottom: 0 }}>Password</Label>
                  <Pressable onPress={() => setForgot(true)} accessibilityRole="button" hitSlop={10}>
                    <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                      Forgot Password?
                    </Text>
                  </Pressable>
                </View>
                <View style={[styles.field, focus === 'password' && styles.fieldFocus]}>
                  <View style={styles.fieldIcon}>
                    <Lock size={18} color={colors.tealDark} />
                  </View>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => setFocus('password')}
                    onBlur={() => setFocus(null)}
                    secureTextEntry={!show}
                    accessibilityLabel="Password"
                    style={styles.input}
                  />
                  <Pressable
                    onPress={() => setShow((s) => !s)}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel={show ? 'Hide password' : 'Show password'}>
                    {show ? <EyeOff size={18} color={colors.empty} /> : <Eye size={18} color={colors.empty} />}
                  </Pressable>
                </View>

                {forgot ? (
                  <Text size={type.helper} color={colors.secondary} style={styles.forgotNote}>
                    Password reset is not connected in this demo.
                  </Text>
                ) : null}

                <Tap onPress={signIn} accessibilityLabel="Sign In" style={styles.signIn}>
                  <LinearGradient
                    colors={['#12615B', colors.header]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.signInFill}>
                    <Text weight="bold" size={17} color={colors.white} style={styles.signInLabel}>
                      Sign In
                    </Text>
                    <View style={styles.signInArrow}>
                      <ArrowRight size={20} color={colors.header} />
                    </View>
                  </LinearGradient>
                </Tap>
              </FadeIn>

              <FadeIn delay={220}>
                <View style={styles.or}>
                  <View style={styles.orLine} />
                  <Text weight="semibold" size={type.label} color={colors.secondary} style={styles.orText}>
                    or
                  </Text>
                  <View style={styles.orLine} />
                </View>

                <Tap onPress={signIn} style={styles.google} pressedStyle={{ backgroundColor: colors.fill }}>
                  <GoogleMark />
                  <Text weight="semibold" size={16} color={colors.text}>
                    Continue with Google
                  </Text>
                </Tap>

                <Text size={type.helper} color={colors.secondary} style={{ textAlign: 'center', marginTop: 14 }}>
                  Demo sign-in. No real account is used.
                </Text>
              </FadeIn>

              <View style={styles.trust}>
                <View style={styles.trustItem}>
                  <ShieldCheck size={14} color={colors.tealDark} />
                  <Text weight="semibold" size={type.label} color={colors.tealDark}>
                    HIPAA compliant
                  </Text>
                </View>
                <View style={styles.trustItem}>
                  <MapPin size={14} color={colors.tealDark} />
                  <Text weight="semibold" size={type.label} color={colors.tealDark}>
                    EVV verified
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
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
  back: {
    position: 'absolute',
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  forgotNote: { textAlign: 'right', marginTop: 8 },
  signIn: { marginTop: 24, borderRadius: 999, boxShadow: shadow.dark },
  signInFill: {
    minHeight: 62,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 62,
    paddingRight: 9,
  },
  // The label is centered; the arrow sits in a mint disc at the right end.
  signInLabel: { flex: 1, textAlign: 'center' },
  signInArrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 18, paddingHorizontal: 8 },
  orText: { textTransform: 'uppercase', letterSpacing: 1.6 },
  orLine: { flex: 1, height: 1, backgroundColor: 'rgba(11,59,60,0.16)' },
  google: {
    minHeight: 60,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.9)',
    boxShadow: shadow.card,
  },
  // Dark behind everything, so the status bar area matches the picture.
  root: { flex: 1, backgroundColor: colors.header },
  hero: { alignItems: 'center', justifyContent: 'center', paddingBottom: 84, overflow: 'hidden' },
  art: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  badge: {
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(94,224,181,0.55)',
    boxShadow: shadow.dark,
  },
  name: { marginTop: 18, letterSpacing: -1 },
  product: { marginTop: 6, textTransform: 'uppercase', letterSpacing: 2.2 },
  page: { flexGrow: 1, paddingHorizontal: 16, backgroundColor: colors.cream },
  // Keeps the form phone-sized on a tablet or in a browser.
  column: { flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  card: {
    marginTop: -64,
    padding: 22,
    borderRadius: 30,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    boxShadow: shadow.lift,
  },
  accent: { width: 44, height: 4, borderRadius: 2, marginBottom: 16 },
  signingAs: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingLeft: 10,
    paddingRight: 16,
    backgroundColor: colors.fill,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 18,
  },
  fieldIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldFocus: { borderColor: colors.teal, backgroundColor: colors.white, boxShadow: '0 0 0 4px rgba(14,163,131,0.12)' },
  // No browser focus ring; the field's own teal border shows focus instead.
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.text, paddingVertical: 12, outlineWidth: 0 },
  // Pushed to the bottom of the sheet on tall phones.
  trust: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 'auto', paddingTop: 24 },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
  },
});
