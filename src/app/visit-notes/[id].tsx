import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Camera,
  Check,
  FileText,
  Images,
  NotebookPen,
  Paperclip,
  Plus,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, TextInput, View } from 'react-native';

import { Badge, FLOAT, ListRow } from '@/components/List';
import { Button, FadeIn, Message, Screen, softWhite, Tap, Text } from '@/components/ui';
import { Avatar } from '@/components/visit';
import { formatDay, formatRange, type Attachment, type Visit } from '@/data/mock';
import { useStore } from '@/store';
import { colors, fonts, noOutline, space, type } from '@/theme';

const NOTE_LIMIT = 500;
/** How many photos and files one note can carry. */
const ATTACH_LIMIT = 6;

/** The note for one visit: write it, add photos or a document if you like, and save. One screen, one button. */
export default function VisitNotes() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits } = useStore();
  const visit = visits.find((v) => v.id === id);

  if (!visit) {
    return (
      <Screen back eyebrow="Visit notes" title="Visit not found">
        <Message icon={X} tone="red" title="This visit could not be opened." line="Go back and pick it again." />
      </Screen>
    );
  }
  return <Form visit={visit} />;
}

function Form({ visit: v }: { visit: Visit }) {
  const router = useRouter();
  const { updateVisit, saveNote } = useStore();
  const [note, setNote] = useState(v.note ?? '');
  const [files, setFiles] = useState<Attachment[]>(v.attachments ?? []);
  const [saved, setSaved] = useState(false);
  const empty = !note.trim() && files.length === 0;

  // After saving, the button says "Saved" for a moment and the screen goes back to the visit.
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => {
      if (router.canGoBack()) router.back();
      else router.replace({ pathname: '/visit/[id]', params: { id: v.id } });
    }, 700);
    return () => clearTimeout(timer);
  }, [saved, router, v.id]);

  const addPhrase = (phrase: string) => {
    const next = (note.trim() ? `${note.trim()} ${phrase}` : phrase).slice(0, NOTE_LIMIT);
    setNote(next);
    setSaved(false);
  };

  // Who the note is about, on the header.
  const hero = (
    <View style={styles.who}>
      <View style={styles.ring}>
        <Avatar name={v.client} size={46} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text weight="bold" size={17} color={colors.white} numberOfLines={1}>
          {v.client}
        </Text>
        <Text size={type.helper} color={softWhite} numberOfLines={1}>
          {formatRange(v)} · {v.service}
        </Text>
      </View>
    </View>
  );

  return (
    <Screen
      back
      art="bloom"
      eyebrow={formatDay(v.day)}
      title="Visit notes"
      hero={hero}
      footer={
        <Button
          label={saved ? 'Saved' : 'Save notes'}
          icon={saved ? Check : undefined}
          kind={saved ? 'soft' : 'main'}
          disabled={empty && !v.note}
          onPress={() => {
            updateVisit(v.id, { note, attachments: files });
            if (note.trim()) saveNote(v.id);
            setSaved(true);
          }}
        />
      }>
      <View style={styles.card}>
        <View style={styles.head}>
          <Badge icon={NotebookPen} tone="purple" />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="bold" size={17} color={colors.text} style={styles.title}>
              What happened today?
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              Your agency can read this note.
            </Text>
          </View>
        </View>
        <NoteBox
          value={note}
          onChangeText={(text) => {
            setNote(text);
            setSaved(false);
          }}
        />
        {/* How much room is left, as a thin bar and a count. */}
        <View style={styles.room}>
          <View style={styles.roomTrack}>
            <View
              style={[
                styles.roomFill,
                { width: `${(note.length / NOTE_LIMIT) * 100}%` },
                note.length >= NOTE_LIMIT && { backgroundColor: colors.danger },
              ]}
            />
          </View>
          <Text weight="medium" size={type.label} color={note.length >= NOTE_LIMIT ? colors.danger : colors.secondary}>
            {note.length}/{NOTE_LIMIT}
          </Text>
        </View>
        {/* Common lines, added with one tap. */}
        <Text weight="bold" size={11} color={colors.secondary} style={styles.caps}>
          Quick add
        </Text>
        <View style={styles.phrases}>
          {PHRASES.map((phrase) => (
            <Tap
              key={phrase}
              onPress={() => addPhrase(phrase)}
              disabled={note.length >= NOTE_LIMIT}
              accessibilityLabel={`Add: ${phrase}`}
              style={styles.phrase}
              pressedStyle={{ backgroundColor: colors.tealSoft }}>
              <Plus size={13} color={colors.tealDark} strokeWidth={2.6} />
              <Text weight="medium" size={type.helper} color={colors.body}>
                {phrase}
              </Text>
            </Tap>
          ))}
        </View>
      </View>

      <Attachments
        files={files}
        onChange={(next) => {
          setFiles(next);
          setSaved(false);
        }}
      />

      <ListRow
        left={<Badge icon={Sparkles} tone="amber" />}
        title="Write it with the AI coach"
        line="Get help with the wording"
        onPress={() => router.navigate({ pathname: '/notes', params: { visit: v.id } })}
      />
    </Screen>
  );
}

/** Short lines a caregiver often writes, offered as one-tap starts. Examples for the demo. */
const PHRASES = [
  'In good spirits today.',
  'Ate and drank well.',
  'Took medications as reminded.',
  'No changes to report.',
];

/**
 * Photos and files for the note: take a photo, choose from the gallery, or add a document. What is
 * added shows underneath and can be removed. In this demo they stay on the phone.
 */
function Attachments({ files, onChange }: { files: Attachment[]; onChange: (next: Attachment[]) => void }) {
  const [problem, setProblem] = useState('');
  const full = files.length >= ATTACH_LIMIT;
  const add = (more: Attachment[]) => onChange([...files, ...more].slice(0, ATTACH_LIMIT));

  const takePhoto = async () => {
    setProblem('');
    try {
      const allowed = await ImagePicker.requestCameraPermissionsAsync();
      if (!allowed.granted) {
        setProblem('The camera is not allowed. Turn it on for LiliPad OS in your phone’s settings.');
        return;
      }
      const shot = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
      if (!shot.canceled)
        add(
          shot.assets.map((a, i) => ({
            kind: 'photo',
            name: a.fileName ?? `Photo ${files.length + i + 1}`,
            uri: a.uri,
          })),
        );
    } catch {
      setProblem('The camera could not be opened on this device.');
    }
  };

  const fromGallery = async () => {
    setProblem('');
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.7,
      });
      if (!picked.canceled)
        add(
          picked.assets.map((a, i) => ({
            kind: 'photo',
            name: a.fileName ?? `Photo ${files.length + i + 1}`,
            uri: a.uri,
          })),
        );
    } catch {
      setProblem('Your photos could not be opened.');
    }
  };

  const addDocument = async () => {
    setProblem('');
    try {
      const picked = await DocumentPicker.getDocumentAsync({ multiple: true });
      if (!picked.canceled) add(picked.assets.map((a) => ({ kind: 'document', name: a.name, uri: a.uri })));
    } catch {
      setProblem('Your files could not be opened.');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Badge icon={Paperclip} tone="blue" />
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="bold" size={17} color={colors.text} style={styles.title}>
            Photos and files
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            Optional · {files.length} of {ATTACH_LIMIT} added
          </Text>
        </View>
      </View>

      <View style={styles.pickers}>
        <Picker icon={Camera} label="Take photo" onPress={takePhoto} disabled={full} />
        <Picker icon={Images} label="From gallery" onPress={fromGallery} disabled={full} />
        <Picker icon={FileText} label="Add document" onPress={addDocument} disabled={full} />
      </View>

      {problem ? (
        <Text size={type.helper} color={colors.danger}>
          {problem}
        </Text>
      ) : null}

      {files.length ? (
        <View style={styles.files}>
          {files.map((file, i) => (
            <FadeIn key={`${file.uri}-${i}`} style={styles.file}>
              {file.kind === 'photo' ? (
                <Image source={{ uri: file.uri }} style={styles.thumb} accessibilityIgnoresInvertColors />
              ) : (
                <View style={[styles.thumb, styles.thumbDoc]}>
                  <FileText size={18} color={colors.tealDark} />
                </View>
              )}
              <Text size={type.helper} color={colors.body} style={{ flex: 1 }} numberOfLines={1}>
                {file.name}
              </Text>
              <Tap
                onPress={() => onChange(files.filter((_, at) => at !== i))}
                accessibilityLabel={`Remove ${file.name}`}
                style={styles.remove}>
                <X size={15} color={colors.secondary} />
              </Tap>
            </FadeIn>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** One of the three ways to add something: a square with an icon and two short words. */
function Picker({
  icon: Icon,
  label,
  onPress,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={[styles.picker, disabled && { opacity: 0.45 }]}
      pressedStyle={{ backgroundColor: colors.tealSoft }}>
      <View style={styles.pickerIcon}>
        <Icon size={18} color={colors.tealDark} />
      </View>
      <Text weight="semibold" size={type.label} color={colors.body} style={styles.center}>
        {label}
      </Text>
    </Tap>
  );
}

/** The big text box for the note, with the app's teal focus edge. */
function NoteBox({ value, onChangeText }: { value: string; onChangeText: (text: string) => void }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      multiline
      maxLength={NOTE_LIMIT}
      placeholder="Write your visit notes here…"
      placeholderTextColor={colors.empty}
      accessibilityLabel="Visit notes"
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[styles.note, focused && styles.noteFocus]}
    />
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.gap },
  center: { textAlign: 'center' },
  caps: { textTransform: 'uppercase', letterSpacing: 1.2, marginTop: 2 },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    padding: 12,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  ring: { padding: 3, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.22)' },
  card: {
    padding: space.card,
    gap: 12,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { letterSpacing: -0.2 },
  room: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  roomTrack: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: colors.border },
  roomFill: { height: 4, borderRadius: 2, backgroundColor: colors.teal },
  phrases: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  phrase: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 36,
    paddingLeft: 10,
    paddingRight: 13,
    borderRadius: 18,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  note: {
    ...noOutline,
    minHeight: 150,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 23,
    color: colors.text,
    backgroundColor: colors.fill,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 14,
  },
  noteFocus: { borderColor: colors.teal, backgroundColor: colors.white, boxShadow: '0 0 0 4px rgba(14,163,131,0.14)' },
  pickers: { flexDirection: 'row', gap: 8 },
  picker: {
    flex: 1,
    minHeight: 96,
    gap: 8,
    padding: 10,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  files: { gap: 8 },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 6,
    borderRadius: 14,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.border },
  thumbDoc: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.tealSoft },
  remove: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
