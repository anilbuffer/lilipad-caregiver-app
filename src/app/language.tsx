import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Flag } from '@/components/Flag';
import { HeroArt } from '@/components/OnboardingArt';
import { Button, FadeIn, softWhite, Tap, Text } from '@/components/ui';
import { getLanguage, languages, saveLanguage, type LanguageCode } from '@/language';
import { colors, headerGradient, shadow } from '@/theme';

/** Shown after the welcome slides: pick a language, then go on to the agency server number. */
export default function Language() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [picked, setPicked] = useState<LanguageCode>(getLanguage);

  function next() {
    saveLanguage(picked);
    router.push('/server');
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* The same dark teal picture as the welcome slides and sign-in, with the headline on it. */}
      <LinearGradient {...headerGradient} style={[styles.hero, { paddingTop: insets.top + 10 }]}>
        <View style={[styles.art, { top: insets.top }]} pointerEvents="none">
          <HeroArt />
        </View>
        <View style={styles.column}>
          <Pressable
            onPress={() => router.replace('/onboarding')}
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={12}
            style={styles.back}>
            <ChevronLeft size={22} color={colors.white} />
          </Pressable>
          <Text size={27} color={colors.white} style={styles.title} accessibilityRole="header">
            Select{'\n'}
            <Text weight="bold" size={27} color={colors.mint}>
              Language
            </Text>
          </Text>
          <Text size={15} color={softWhite} style={styles.body}>
            Choose your preferred language to continue.
          </Text>
        </View>
      </LinearGradient>

      {/* The list is a white sheet that rises over the picture. */}
      <View style={styles.sheet}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[styles.column, styles.list]}
          showsVerticalScrollIndicator={false}
          accessibilityRole="radiogroup">
          {languages.map((l, i) => {
            const active = l.code === picked;
            return (
              <FadeIn key={l.code} delay={80 + i * 55}>
                <Tap
                  onPress={() => setPicked(l.code)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={l.name}
                  style={[styles.row, active && styles.rowActive]}>
                  <Flag code={l.code} />
                  <Text weight={active ? 'bold' : 'medium'} size={16} color={colors.text} style={styles.name}>
                    {l.name}
                  </Text>
                  <View style={[styles.radio, active && styles.radioActive]}>
                    {active ? <View style={styles.radioDot} /> : null}
                  </View>
                </Tap>
              </FadeIn>
            );
          })}
        </ScrollView>

        <View style={[styles.column, styles.bottom, { paddingBottom: insets.bottom + 22 }]}>
          <Button label="Continue" iconAfter={ArrowRight} kind="dark" onPress={next} style={{ minHeight: 50 }} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.header },
  hero: { paddingBottom: 58, overflow: 'hidden' },
  art: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: 0.4 },
  // Keeps the page phone-sized on a tablet or in a browser.
  column: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: { lineHeight: 32, letterSpacing: -0.8 },
  body: { lineHeight: 21, marginTop: 8 },
  sheet: {
    flex: 1,
    marginTop: -32,
    backgroundColor: colors.white,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
  },
  list: { paddingTop: 26, paddingBottom: 12, gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: colors.fill,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  rowActive: { backgroundColor: colors.tealRow, borderColor: colors.teal, boxShadow: shadow.card },
  // Arabic would otherwise jump to the right edge of the row.
  name: { flex: 1, textAlign: 'left' },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.empty,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: colors.teal },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.teal },
  bottom: { paddingTop: 12 },
});
