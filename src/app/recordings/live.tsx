import { Redirect, useRouter } from 'expo-router';
import { Pause, Play, Square, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SectionLabel, Sheet } from '@/components/List';
import { CameraPreview, MicLevel } from '@/components/Recording';
import { Button, Screen, Text } from '@/components/ui';
import { LiveDot } from '@/components/visit';
import { asClock, MAX_SECONDS } from '@/data/recordings';
import { useRecordings } from '@/recordings';
import { useStore } from '@/store';
import { colors, type } from '@/theme';

/**
 * A recording while it runs: the camera, the clock, the words as they are heard, and Pause, Stop
 * and Throw away. Leaving this screen does not stop it; the strip at the top stays on every screen.
 */
export default function LiveRecording() {
  const router = useRouter();
  const { me } = useStore();
  const { live, elapsed, liveLines, togglePause, stop, discard } = useRecordings();
  const [asking, setAsking] = useState(false);

  // Stopped, thrown away, or it reached one hour and saved itself.
  if (!live) return <Redirect href="/recordings" />;
  const paused = !!live.pausedAt;
  const left = MAX_SECONDS - elapsed;

  const hero = (
    <View style={styles.clock}>
      <View style={styles.clockTop}>
        {paused ? <View style={styles.pausedDot} /> : <LiveDot color="#FF6B6B" />}
        <Text weight="semibold" size={type.label} color={paused ? '#FCD34D' : '#FFB4B4'} style={styles.caps}>
          {paused ? 'Paused' : 'Recording'}
        </Text>
        <MicLevel on={!paused} light />
      </View>
      <Text weight="bold" size={30} color={colors.white} style={styles.time}>
        {asClock(elapsed)}
      </Text>
      <Text size={type.label} color="rgba(255,255,255,0.72)">
        {left <= 300 ? `Stops by itself in ${asClock(left)}` : 'Up to 1 hour · camera and microphone'}
      </Text>
    </View>
  );

  return (
    <Screen
      back
      eyebrow={live.people.length ? `With ${live.people.map((p) => p.split(/[ ,]/)[0]).join(', ')}` : 'Recording'}
      title={live.name}
      art="bloom"
      hero={hero}
      footer={
        <View style={styles.controls}>
          <Button
            label={paused ? 'Go on' : 'Pause'}
            kind="soft"
            icon={paused ? Play : Pause}
            style={{ flex: 1 }}
            onPress={togglePause}
          />
          <Button
            label="Stop and save"
            kind="danger"
            icon={Square}
            style={{ flex: 1.3 }}
            onPress={() => {
              const id = stop();
              if (id) router.replace({ pathname: '/recordings/[id]', params: { id } });
            }}
          />
        </View>
      }>
      <CameraPreview name={me.name} height={150} off={paused} />

      <SectionLabel>Words as they are said</SectionLabel>
      <View style={styles.words}>
        {liveLines.length ? (
          liveLines.slice(-5).map((l) => (
            <View key={l.at} style={styles.line}>
              <Text weight="medium" size={type.label} color={colors.tealDark} style={styles.at}>
                {asClock(l.at)}
              </Text>
              <Text size={type.body} color={colors.text} style={{ flex: 1, lineHeight: 18 }}>
                <Text weight="semibold" size={type.body} color={colors.text}>
                  {l.who.split(/[ ,]/)[0]}:{' '}
                </Text>
                {l.text}
              </Text>
            </View>
          ))
        ) : (
          <Text size={type.helper} color={colors.secondary}>
            {paused ? 'Paused. Nothing is being heard.' : 'Listening… the words show up here as people talk.'}
          </Text>
        )}
      </View>

      <Text size={type.helper} color={colors.secondary} style={{ textAlign: 'center' }}>
        You can go to other screens. The red strip at the top keeps Pause, Stop and Throw away with you.
      </Text>
      <Button label="Throw away" kind="outline" icon={Trash2} onPress={() => setAsking(true)} />

      <Sheet
        open={asking}
        onClose={() => setAsking(false)}
        title="Throw this recording away?"
        line="Nothing is saved. This cannot be undone."
        icon={Trash2}
        tone="red">
        <Button
          label="Yes, throw it away"
          kind="danger"
          icon={Trash2}
          onPress={() => {
            setAsking(false);
            discard();
          }}
        />
        <Button label="Keep recording" kind="soft" onPress={() => setAsking(false)} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  clock: { marginTop: 10, gap: 1 },
  clockTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  caps: { textTransform: 'uppercase', letterSpacing: 0.9 },
  time: { fontVariant: ['tabular-nums'], letterSpacing: -0.8, lineHeight: 36 },
  pausedDot: { width: 8, height: 8, borderRadius: 2, backgroundColor: '#FCD34D' },
  controls: { flexDirection: 'row', gap: 8 },
  words: {
    gap: 8,
    minHeight: 76,
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
  },
  line: { flexDirection: 'row', gap: 8 },
  at: { width: 38, fontVariant: ['tabular-nums'], lineHeight: 18 },
});
