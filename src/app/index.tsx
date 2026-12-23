import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { LogoMark } from '@/components/Logo';
import { Text } from '@/components/ui';
import { getServer } from '@/account';
import { hasSeenOnboarding } from '@/onboardingSeen';
import { colors, headerGradient, shadow, type } from '@/theme';

const SHOW_FOR_MS = 2600;
const RINGS = [190, 270, 350];

/** Splash: the logo comes in, then the app moves on to the welcome slides (first time only) or to login. */
export default function Splash() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const logo = useState(() => new Animated.Value(0))[0];
  const words = useState(() => new Animated.Value(0))[0];
  const bar = useState(() => new Animated.Value(0))[0];
  const pulse = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    Animated.sequence([
      Animated.spring(logo, { toValue: 1, friction: 7, tension: 60, useNativeDriver: true }),
      Animated.timing(words, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
    Animated.timing(bar, {
      toValue: 1,
      duration: SHOW_FOR_MS - 200,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start();
    // The rings around the logo breathe out and fade, again and again.
    const breathe = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    );
    breathe.start();

    const timer = setTimeout(
      () => router.replace(!hasSeenOnboarding() ? '/onboarding' : getServer() ? '/login' : '/server'),
      SHOW_FOR_MS,
    );
    return () => {
      breathe.stop();
      clearTimeout(timer);
    };
  }, [router, logo, words, bar, pulse]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <LinearGradient {...headerGradient} style={StyleSheet.absoluteFill} />

      {/* Two soft hills along the bottom, the same ones as on the welcome slides. */}
      <View style={styles.hills} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 320 160" preserveAspectRatio="none">
          <Defs>
            <SvgGradient id="s-hill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#1E8A78" />
              <Stop offset="1" stopColor="#12584F" />
            </SvgGradient>
          </Defs>
          <Path d="M0 46 C50 14 110 34 170 42 C230 50 270 22 320 34 L320 160 L0 160 Z" fill="#14605A" />
          <Path d="M0 86 C60 62 150 74 210 82 C262 88 290 72 320 78 L320 160 L0 160 Z" fill="url(#s-hill)" />
        </Svg>
      </View>

      <View style={styles.center}>
        <View style={styles.emblem}>
          <View style={styles.glow} pointerEvents="none">
            <Svg width="100%" height="100%" viewBox="0 0 100 100">
              <Defs>
                <RadialGradient id="s-glow" cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">
                  <Stop offset="0" stopColor={colors.mint} stopOpacity={0.42} />
                  <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx={50} cy={50} r={50} fill="url(#s-glow)" />
            </Svg>
          </View>
          {RINGS.map((size, i) => (
            <Animated.View
              key={size}
              pointerEvents="none"
              style={[
                styles.ring,
                {
                  width: size,
                  height: size,
                  borderRadius: size / 2,
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.34 - i * 0.1, 0.04] }),
                  transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) }],
                },
              ]}
            />
          ))}
          <Animated.View
            style={[
              styles.badge,
              {
                opacity: logo,
                transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
              },
            ]}>
            <LogoMark width={86} />
          </Animated.View>
        </View>

        <Animated.View
          style={[
            styles.words,
            {
              opacity: words,
              transform: [{ translateY: words.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
            },
          ]}>
          <Text weight="bold" size={30} color={colors.white} style={styles.name} accessibilityRole="header">
            LiliPad{' '}
            <Text weight="bold" size={30} color={colors.mint}>
              OS
            </Text>
          </Text>
          <View style={styles.productRow}>
            <View style={styles.productLine} />
            <Text weight="semibold" size={type.label} color="rgba(255,255,255,0.78)" style={styles.product}>
              Caregiver app
            </Text>
            <View style={styles.productLine} />
          </View>
        </Animated.View>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 36 }]}>
        <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel="Loading">
          <Animated.View style={[styles.bar, { transform: [{ scaleX: bar }] }]} />
        </View>
        <Text weight="medium" size={type.label} color="rgba(255,255,255,0.62)">
          HIPAA compliant · EVV verified
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.header },
  hills: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 210 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 34, paddingBottom: 40 },
  // The badge is the only part with a size; the glow and rings are centered on it.
  emblem: { width: 132, height: 132, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 460, height: 460 },
  ring: { position: 'absolute', borderWidth: 1.5, borderColor: colors.mint },
  badge: {
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: colors.white,
    borderWidth: 4,
    borderColor: 'rgba(94,224,181,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadow.dark,
  },
  words: { alignItems: 'center', gap: 12 },
  name: { letterSpacing: -1.4 },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  productLine: { width: 26, height: 1, backgroundColor: 'rgba(255,255,255,0.35)' },
  product: { letterSpacing: 3, textTransform: 'uppercase' },
  bottom: { alignItems: 'center', gap: 16 },
  track: { width: 140, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  bar: { width: 140, height: 4, borderRadius: 2, backgroundColor: colors.mint, transformOrigin: 'left' },
});
