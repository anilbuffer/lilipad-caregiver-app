import { useRouter } from 'expo-router';
import { Camera, Image as ImageIcon, Mic, Monitor, MonitorPlay, Video } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { SectionLabel } from '@/components/List';
import { CameraPreview, Chips, MicLevel, TickLine } from '@/components/Recording';
import { Button, Screen, Tap, Text } from '@/components/ui';
import { sources, teammates, type RecSource } from '@/data/recordings';
import { useRecordings } from '@/recordings';
import { useStore } from '@/store';
import { colors, fonts, noOutline, type } from '@/theme';

const sourceIcon = { both: MonitorPlay, screen: Monitor, camera: Camera, shot: ImageIcon };

/**
 * Setting up a recording: what to record, its name, who is in the room, a look at the camera and
 * microphone, and the tick that everyone has been told. Without that tick it cannot start.
 */
export default function NewRecording() {
  const router = useRouter();
  const { me } = useStore();
  const { live, start, saveShot } = useRecordings();
  const [source, setSource] = useState<RecSource>('camera');
  // A screenshot is one picture with no sound; it does not need the recorder to be free.
  const still = source === 'shot';
  const [name, setName] = useState('');
  const [people, setPeople] = useState<string[]>([]);
  const [told, setTold] = useState(false);
  const ready = name.trim().length >= 3 && told && (still || !live);

  return (
    <Screen
      back
      eyebrow="Recordings"
      title="New recording"
      intro="Record a meeting or a training. You get the words, a summary and to-dos afterwards."
      art="bloom">
      <SectionLabel>What to record</SectionLabel>
      <View style={styles.sources} accessibilityRole="radiogroup">
        {sources.map((s) => {
          const Icon = sourceIcon[s.key];
          const on = s.key === source;
          return (
            <Tap
              key={s.key}
              disabled={!s.phone}
              onPress={() => setSource(s.key)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on, disabled: !s.phone }}
              accessibilityLabel={`${s.label}. ${s.line}`}
              style={[styles.source, on && styles.sourceOn, !s.phone && { opacity: 0.55 }]}>
              <Icon size={18} color={on ? colors.white : colors.secondary} strokeWidth={2} />
              <View style={{ flex: 1 }}>
                <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.body} numberOfLines={1}>
                  {s.label}
                </Text>
                <Text size={type.label} color={on ? 'rgba(255,255,255,0.8)' : colors.secondary} numberOfLines={1}>
                  {!s.phone ? 'Computer only' : s.key === 'shot' ? 'One picture' : 'With sound'}
                </Text>
              </View>
            </Tap>
          );
        })}
      </View>

      <SectionLabel>Name</SectionLabel>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Weekly enrollments meeting"
        placeholderTextColor={colors.empty}
        accessibilityLabel="Recording name"
        maxLength={60}
        returnKeyType="done"
        style={styles.input}
      />

      <SectionLabel>Who is there</SectionLabel>
      <Chips
        label="Who is there"
        options={teammates.map((t) => t.name)}
        chosen={people}
        onToggle={(p) => setPeople((all) => (all.includes(p) ? all.filter((x) => x !== p) : [...all, p]))}
      />

      <SectionLabel>{still ? 'Camera' : 'Microphone and camera'}</SectionLabel>
      <View style={styles.check}>
        <CameraPreview name={me.name} height={132} />
        {still ? null : (
          <View style={styles.micRow}>
            <Mic size={16} color={colors.tealDark} />
            <Text weight="medium" size={type.helper} color={colors.body}>
              Microphone
            </Text>
            <MicLevel />
          </View>
        )}
        <View style={styles.micRow}>
          <Video size={16} color={colors.tealDark} />
          <Text size={type.label} color={colors.secondary} style={{ flex: 1 }}>
            {still
              ? 'Demo: the camera is not opened. The picture is a stand-in.'
              : 'Demo: the camera and microphone are not opened. The picture and the level are stand-ins.'}
          </Text>
        </View>
      </View>

      <TickLine checked={told} onPress={() => setTold((t) => !t)}>
        {still
          ? 'I have told everyone in the picture that it is being taken, and no client is in it.'
          : 'I have told everyone here that this is being recorded, and no client is in it.'}
      </TickLine>

      <Button
        label={still ? 'Take screenshot' : 'Start recording'}
        icon={still ? ImageIcon : Video}
        disabled={!ready}
        onPress={() => {
          if (still) {
            const id = saveShot({ name: name.trim(), people });
            router.replace({ pathname: '/recordings/[id]', params: { id } });
            return;
          }
          start({ name: name.trim(), source, people });
          router.replace('/recordings/live');
        }}
      />
      <Text size={type.helper} color={colors.secondary} style={{ textAlign: 'center' }}>
        {live && !still
          ? 'A recording is already running. Stop it first.'
          : name.trim().length < 3
            ? still
              ? 'Give the screenshot a name.'
              : 'Give the recording a name.'
            : told
              ? still
                ? 'It is saved to Recordings, where you can share it or put it in a folder.'
                : 'A recording can run for up to 1 hour.'
              : 'Tick the box once everyone knows. It cannot start without it.'}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sources: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  source: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 46,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sourceOn: { backgroundColor: colors.header, borderColor: colors.header },
  input: {
    ...noOutline,
    minHeight: 46,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  check: {
    gap: 10,
    padding: 10,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
  },
  micRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
