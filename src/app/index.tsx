import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/Logo';
import { Text } from '@/components/ui';
import { hasSeenOnboarding } from '@/onboardingSeen';
import { colors, pageGradient, type } from '@/theme';

const SHOW_FOR_MS = 2200;

/** Splash: the logo comes in, then the app moves on to the welcome slides (first time only) or to login. */
export default function Splash() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const logo = useState(() => new Animated.Value(0))[0];
  const words = useState(() => new Animated.Value(0))[0];
  const bar = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    Animated.sequence([
      Animated.timing(logo, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(words, { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start();
    Animated.timing(bar, {
      toValue: 1,
      duration: SHOW_FOR_MS - 200,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => router.replace(hasSeenOnboarding() ? '/login' : '/onboarding'), SHOW_FOR_MS);
    return () => clearTimeout(timer);
  }, [router, logo, words, bar]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <LinearGradient {...pageGradient} style={StyleSheet.absoluteFill} />

      <View style={styles.center}>
        <Animated.View
          style={{
            opacity: logo,
            transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
          }}>
          <Logo width={260} />
        </Animated.View>

        <Animated.View style={[styles.words, { opacity: words }]}>
          <Text weight="bold" size={type.cardTitle} color={colors.header} style={styles.product}>
            LiliPad OS
          </Text>
          <Text weight="medium" size={type.helper} color={colors.secondary}>
            Caregiver app
          </Text>
        </Animated.View>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 40 }]}>
        <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel="Loading">
          <Animated.View style={[styles.bar, { transform: [{ scaleX: bar }] }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28 },
  words: { alignItems: 'center', gap: 4 },
  product: { letterSpacing: 2, textTransform: 'uppercase' },
  bottom: { alignItems: 'center' },
  track: { width: 120, height: 4, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' },
  bar: { width: 120, height: 4, borderRadius: 2, backgroundColor: colors.teal, transformOrigin: 'left' },
});
