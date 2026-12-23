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
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, TextInput, View } from 'react-native';

import { Button, Card, FadeIn, Message, Screen, Tap, Text } from '@/components/ui';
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

  return (
    <Screen back eyebrow={formatDay(v.day)} title="Visit notes" intro="Add notes about this visit, then save.">
      <FadeIn style={styles.stack}>
        <Card style={styles.client}>
          <Avatar name={v.client} size={48} />
          <View style={{ flex: 1 }}>
            <Text weight="bold" size={type.cardTitle} color={colors.text} numberOfLines={1}>
              {v.client}
            </Text>
            <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
              {formatRange(v)} · {v.service}
            </Text>
          </View>
        </Card>

        <Card style={styles.card}>
          <View style={styles.labelRow}>
            <NotebookPen size={16} color={colors.tealDark} />
            <Text weight="semibold" size={type.body} color={colors.text} style={{ flex: 1 }}>
              Notes
            </Text>
            <Text size={type.label} color={note.length >= NOTE_LIMIT ? colors.danger : colors.secondary}>
              {note.length}/{NOTE_LIMIT}
            </Text>
          </View>
          <NoteBox
            value={note}
            onChangeText={(text) => {
              setNote(text);
              setSaved(false);
            }}
          />
          <Text size={type.label} color={colors.secondary}>
            Write what you did and how the client was. Your agency can read this note.
          </Text>
        </Card>

        <Attachments
          files={files}
          onChange={(next) => {
            setFiles(next);
            setSaved(false);
          }}
        />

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
        <Tap
          onPress={() => router.navigate({ pathname: '/notes', params: { visit: v.id } })}
          accessibilityRole="link"
          style={styles.link}>
          <Sparkles size={15} color={colors.tealDark} />
          <Text weight="semibold" size={type.helper} color={colors.tealDark}>
            Write it with the AI coach instead
          </Text>
        </Tap>
      </FadeIn>
    </Screen>
  );
}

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
    <Card style={styles.card}>
      <View style={styles.labelRow}>
        <Paperclip size={16} color={colors.tealDark} />
        <Text weight="semibold" size={type.body} color={colors.text} style={{ flex: 1 }}>
          Add photos{' '}
          <Text size={type.helper} color={colors.secondary}>
            (optional)
          </Text>
        </Text>
        <Text size={type.label} color={colors.secondary}>
          {files.length}/{ATTACH_LIMIT}
        </Text>
      </View>

      <View style={styles.pickers}>
        <Picker icon={Camera} label="Take photo" onPress={takePhoto} disabled={full} />
        <Picker icon={Images} label="Choose from gallery" onPress={fromGallery} disabled={full} />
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
    </Card>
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
  client: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  card: { padding: space.card, gap: 10 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
    minHeight: 92,
    gap: 8,
    padding: 10,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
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
  link: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
  },
});
