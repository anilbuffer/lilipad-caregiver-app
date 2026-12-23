import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Eye, EyeOff, Heart, Lock, Mail, MapPin, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/Logo';
import { Button, Label, Text } from '@/components/ui';
import { caregiver } from '@/data/mock';
import { colors, fonts, pageGradient, radius, touch, type } from '@/theme';

export default function Login() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState(caregiver.email);
  const [password, setPassword] = useState('demo-password');
  const [show, setShow] = useState(false);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <LinearGradient {...pageGradient} style={StyleSheet.absoluteFill} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled">
          <Logo width={230} />

          <View style={styles.form}>
            <LinearGradient
              colors={[colors.coral, colors.teal]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.accent}
            />
            <Text weight="bold" size={30} color={colors.text}>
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

            <Label style={{ marginTop: 24 }}>Email Address</Label>
            <View style={styles.field}>
              <Mail size={18} color={colors.empty} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                accessibilityLabel="Email Address"
                style={styles.input}
              />
            </View>

            <Label style={{ marginTop: 16 }}>Password</Label>
            <View style={styles.field}>
              <Lock size={18} color={colors.empty} />
              <TextInput
                value={password}
                onChangeText={setPassword}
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

            <Button
              label="Sign In"
              kind="dark"
              iconAfter={ArrowRight}
              onPress={() => router.replace('/today')}
              style={{ marginTop: 24, minHeight: 52 }}
            />
            <Text size={type.helper} color={colors.secondary} style={{ textAlign: 'center', marginTop: 14 }}>
              Demo sign-in. No real account is used.
            </Text>
          </View>

          <View style={styles.trust}>
            <View style={styles.trustItem}>
              <ShieldCheck size={14} color={colors.tealDark} />
              <Text size={type.label} color={colors.secondary}>
                HIPAA compliant
              </Text>
            </View>
            <View style={styles.trustItem}>
              <MapPin size={14} color={colors.tealDark} />
              <Text size={type.label} color={colors.secondary}>
                EVV verified
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  content: { flexGrow: 1, paddingHorizontal: 24 },
  form: { flex: 1, justifyContent: 'center', paddingVertical: 32 },
  accent: { width: 40, height: 3, borderRadius: 2, marginBottom: 18 },
  signingAs: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: touch + 4,
    paddingHorizontal: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
  },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.text, paddingVertical: 12 },
  trust: { flexDirection: 'row', justifyContent: 'center', gap: 18, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 16 },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
