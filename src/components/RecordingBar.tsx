import { usePathname, useRouter } from 'expo-router';
import { Camera, Pause, Play, Square, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Tap, Text } from '@/components/ui';
import { LiveDot } from '@/components/visit';
import { asClock } from '@/data/recordings';
import { useRecordings } from '@/recordings';
import { colors, type } from '@/theme';

/**
 * The thin strip at the very top of the phone while a recording runs, the way a phone shows a
 * call that is still going. It stays there on every screen, so the caregiver can move around the
 * app and still pause, stop or throw the recording away. Tapping the time opens the recording.
 */
export function RecordingBar() {
  const { live, elapsed, togglePause, snap, stop, discard } = useRecordings();
  const router = useRouter();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  // "Throw away" asks once more: the first tap arms it, the second one does it.
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const timer = setTimeout(() => setSure(false), 3500);
    return () => clearTimeout(timer);
  }, [sure]);

  if (!live || path === '/recordings/live') return null;
  const paused = !!live.pausedAt;

  return (
    <View style={[styles.bar, { paddingTop: insets.top + 4 }]}>
      <Tap
        onPress={() => router.navigate('/recordings/live')}
        accessibilityLabel={`${paused ? 'Recording paused' : 'Recording'}, ${asClock(elapsed)}. Open it`}
        style={styles.what}>
        {paused ? <View style={styles.pausedDot} /> : <LiveDot color="#FF6B6B" />}
        <Text weight="bold" size={type.body} color={colors.white} style={styles.time}>
          {asClock(elapsed)}
        </Text>
        <Text size={type.helper} color="rgba(255,255,255,0.78)" numberOfLines={1} style={{ flex: 1 }}>
          {paused ? 'Paused' : live.name}
        </Text>
      </Tap>
      <Tap
        onPress={snap}
        disabled={paused}
        accessibilityLabel={`Take screenshot. ${live.shots.length} taken`}
        hitSlop={6}
        style={[styles.button, paused && { opacity: 0.45 }]}>
        <Camera size={15} color={colors.white} />
      </Tap>
      <Tap
        onPress={togglePause}
        accessibilityLabel={paused ? 'Go on recording' : 'Pause recording'}
        hitSlop={6}
        style={styles.button}>
        {paused ? <Play size={15} color={colors.white} /> : <Pause size={15} color={colors.white} />}
      </Tap>
      <Tap
        onPress={() => {
          const id = stop();
          if (id) router.navigate({ pathname: '/recordings/[id]', params: { id } });
        }}
        accessibilityLabel="Stop and save recording"
        hitSlop={6}
        style={[styles.button, styles.stop]}>
        <Square size={13} color="#B91C1C" fill="#B91C1C" />
      </Tap>
      <Tap
        onPress={() => (sure ? (setSure(false), discard()) : setSure(true))}
        accessibilityLabel={sure ? 'Yes, throw this recording away' : 'Throw away recording'}
        hitSlop={6}
        style={[styles.button, sure && styles.sure]}>
        {sure ? (
          <Text weight="bold" size={type.label} color={colors.white}>
            Throw away?
          </Text>
        ) : (
          <Trash2 size={15} color={colors.white} />
        )}
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 5,
    backgroundColor: '#7F1D1D',
  },
  what: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 34 },
  time: { fontVariant: ['tabular-nums'] },
  pausedDot: { width: 8, height: 8, borderRadius: 2, backgroundColor: '#FCD34D' },
  button: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 9,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  stop: { backgroundColor: colors.white },
  sure: { backgroundColor: '#DC2626' },
});
