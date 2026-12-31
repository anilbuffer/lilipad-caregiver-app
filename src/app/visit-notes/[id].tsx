import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Camera,
  Check,
  CircleAlert,
  CircleCheck,
  FileText,
  History,
  Images,
  ListChecks,
  ListTree,
  Lock,
  NotebookPen,
  Paperclip,
  Plus,
  ScrollText,
  Send,
  Sparkles,
  Stethoscope,
  Undo2,
  WandSparkles,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Badge, SectionLabel } from '@/components/List';
import { Button, FadeIn, Message, Screen, softWhite, StatusTag, Tap, Text } from '@/components/ui';
import { Avatar, Rise } from '@/components/visit';
import { MicButton, VoiceSheet } from '@/components/Voice';
import {
  checkNote,
  noteStatusLabel,
  noteStatusTone,
  noteTemplates,
  polishNote,
  structureNote,
  summarizeNote,
  tasksHeard,
  visitSpeech,
} from '@/data/assistant';
import { noteRule } from '@/data/careConfig';
import { formatDay, formatRange, type Attachment, type TaskMark, type Visit } from '@/data/mock';
import { services } from '@/data/services';
import { useStore } from '@/store';
import { colors, fonts, noOutline, radius, shadow, space, tones, type } from '@/theme';

const NOTE_LIMIT = 800;
/** How many photos and files one note can carry. */
const ATTACH_LIMIT = 6;

/**
 * The note for one visit, written with the notes assistant. The caregiver types or speaks; the
 * assistant can sort the words into the parts of a note, tidy the wording, sum them up, and point
 * out what is missing or does not match the visit's checklist. The caregiver reads it, confirms
 * it, and sends it to the supervising nurse, who approves it or returns it with feedback. Every
 * save and every review is kept in the note's history.
 */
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
  // A service that asks for no care note has no note screen: nothing to dictate, nothing to coach.
  if (!noteRule(visit.client, visit.line)) {
    return (
      <Screen back eyebrow="Care note" title="No note for this service">
        <Message
          icon={X}
          tone="grey"
          title={`${services[visit.line].short} visits are recorded with Tasks, not a care note.`}
          line="If something happened that the office should know, use “Report an incident” on the visit."
        />
      </Screen>
    );
  }
  return <Form visit={visit} />;
}

function Form({ visit: v }: { visit: Visit }) {
  const router = useRouter();
  const { updateVisit, saveDraft, submitNote, noteRecords, chartingBlock } = useStore();
  const record = noteRecords[v.id];
  const status = record?.status;
  // Sent or approved: the note can be read but not changed.
  const locked = status === 'submitted' || status === 'approved';

  const [note, setNote] = useState(v.note ?? '');
  const [files, setFiles] = useState<Attachment[]>(v.attachments ?? []);
  // What the assistant last did, and the text before it, so it can be undone.
  const [ai, setAi] = useState<{ did: string; before: string } | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [heard, setHeard] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  const change = (text: string) => {
    setNote(text.slice(0, NOTE_LIMIT));
    setConfirmed(false);
    setSaved(false);
  };
  // Anything the assistant writes can be taken back with one tap.
  const assist = (did: string, text: string) => {
    setAi({ did, before: note });
    change(text);
  };

  const checks = note.trim() ? checkNote(v, note) : [];
  const missing = checks.filter((c) => c.kind === 'missing');
  const conflicts = checks.filter((c) => c.kind === 'conflict');
  const empty = !note.trim();
  // A template's blanks must be filled in before the note can be confirmed and sent.
  const blanks = /_{2,}/.test(note);

  const tick = () => {
    const all: Record<string, TaskMark> = { ...(v.tasks ?? {}) };
    for (const name of heard) all[name] = { status: 'done' };
    updateVisit(v.id, { tasks: all, adls: Object.keys(all).filter((n) => all[n].status === 'done') });
    setHeard([]);
  };

  // Who the note is about, on the header.
  const hero = (
    <View style={styles.who}>
      <View style={styles.ring}>
        <Avatar name={v.client} size={46} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text weight="bold" size={13} color={colors.white} numberOfLines={1}>
          {v.client}
        </Text>
        <Text size={type.helper} color={softWhite} numberOfLines={1}>
          {v.daily ? 'Daily log' : formatRange(v)}
        </Text>
      </View>
      {status ? <StatusTag label={noteStatusLabel[status]} tone={noteStatusTone[status]} /> : null}
    </View>
  );

  const footer = locked ? undefined : (
    <View style={{ gap: 8 }}>
      {chartingBlock ? (
        <Tap
          onPress={() => router.navigate({ pathname: '/training', params: { course: chartingBlock.go.course ?? '' } })}
          accessibilityLabel={`Charting is on hold. ${chartingBlock.title}. Open training`}
          style={styles.hold}>
          <Lock size={16} color={tones.red.fg} strokeWidth={2.3} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            <Text weight="bold" size={type.helper} color={tones.red.fg}>
              Charting is on hold.{' '}
            </Text>
            {chartingBlock.title}. You can save a draft, and submit once the course is finished. Tap to open it.
          </Text>
        </Tap>
      ) : null}
      <Tap
        onPress={() => setConfirmed((c) => !c)}
        disabled={empty || blanks}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: confirmed, disabled: empty || blanks }}
        accessibilityLabel="I have read this note. It is true and complete."
        style={[styles.confirm, (empty || blanks) && { opacity: 0.5 }]}>
        <View style={[styles.box, confirmed && styles.boxOn]}>
          {confirmed ? <Check size={14} color={colors.white} strokeWidth={3.2} /> : null}
        </View>
        <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
          {blanks ? 'Fill in every ___ in the note first.' : 'I have read this note. It is true and complete.'}
        </Text>
      </Tap>
      <View style={styles.row}>
        <Button
          label={saved ? 'Saved' : 'Save draft'}
          kind="soft"
          icon={saved ? Check : undefined}
          disabled={empty}
          onPress={() => {
            updateVisit(v.id, { attachments: files });
            saveDraft(v.id, note);
            setSaved(true);
          }}
          style={{ flex: 1 }}
        />
        <Button
          label={status === 'returned' ? 'Send again' : 'Submit'}
          icon={Send}
          disabled={empty || blanks || !confirmed || !!chartingBlock}
          onPress={() => {
            updateVisit(v.id, { attachments: files });
            submitNote(v.id, note);
            setAi(null);
          }}
          style={{ flex: 1.3 }}
        />
      </View>
    </View>
  );

  return (
    <Screen back art="bloom" eyebrow={formatDay(v.day)} title="Visit notes" hero={hero} footer={footer}>
      {/* What the supervising nurse said, first: it is the reason to be here. */}
      {status === 'returned' && record?.feedback ? (
        <Review
          tone="amber"
          title={`Returned by ${record.feedback.from}`}
          text={record.feedback.text}
          at={record.feedback.at}>
          Change the note below and send it again.
        </Review>
      ) : null}
      {status === 'approved' && record?.feedback ? (
        <Review
          tone="green"
          title={`Approved by ${record.feedback.from}`}
          text={record.feedback.text}
          at={record.feedback.at}
        />
      ) : null}
      {status === 'submitted' ? (
        <Review
          tone="blue"
          title="Sent to your supervising nurse"
          text="You will get an alert when it is approved or returned.">
          Demo: nobody is reviewing, so it is approved by itself in a few seconds.
        </Review>
      ) : null}

      {locked ? (
        <View style={styles.card}>
          <View style={styles.head}>
            <Badge icon={Lock} tone="grey" />
            <View style={{ flex: 1, gap: 1 }}>
              <Text weight="semibold" size={13} color={colors.text}>
                The note as sent
              </Text>
              <Text size={type.helper} color={colors.secondary}>
                {status === 'approved' ? 'Approved notes cannot be changed.' : 'It can be changed if it is returned.'}
              </Text>
            </View>
          </View>
          <Text size={type.body} color={colors.text} style={{ lineHeight: 19 }}>
            {v.note}
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <View style={styles.head}>
              <Badge icon={NotebookPen} tone="purple" />
              <View style={{ flex: 1, gap: 1 }}>
                <Text weight="semibold" size={13} color={colors.text} style={styles.title}>
                  What happened today?
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  Type it, or say it out loud.
                </Text>
              </View>
              <MicButton onPress={() => setSpeaking(true)} label="Say the note out loud" />
            </View>

            {/* Templates: a ready-made outline with blanks to fill in. */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.templates}
              style={styles.bleed}>
              {noteTemplates.map((t) => (
                <Tap
                  key={t.key}
                  onPress={() =>
                    assist(
                      `Added the “${t.title}” template`,
                      note.trim() ? `${note.trim()}\n${t.text(v.client)}` : t.text(v.client),
                    )
                  }
                  accessibilityLabel={`Use the template: ${t.title}. ${t.line}`}
                  style={styles.template}
                  pressedStyle={{ backgroundColor: colors.tealSoft }}>
                  <ScrollText size={14} color={colors.tealDark} />
                  <View>
                    <Text weight="semibold" size={type.helper} color={colors.text}>
                      {t.title}
                    </Text>
                    <Text size={type.label} color={colors.secondary}>
                      {t.line}
                    </Text>
                  </View>
                </Tap>
              ))}
            </ScrollView>

            <NoteBox value={note} onChangeText={change} />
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
              <Text
                weight="medium"
                size={type.label}
                color={note.length >= NOTE_LIMIT ? colors.danger : colors.secondary}>
                {note.length}/{NOTE_LIMIT}
              </Text>
            </View>

            {/* The assistant's three tools. Each one rewrites the note and can be undone. */}
            <View style={styles.tools}>
              <Tool
                icon={ListTree}
                label="Structure"
                disabled={empty}
                onPress={() => assist('Sorted your words into the parts of a note', structureNote(note))}
              />
              <Tool
                icon={WandSparkles}
                label="Polish"
                disabled={empty}
                onPress={() => {
                  const done = polishNote(note, v.client);
                  assist(
                    done.changes
                      ? `Tidied the wording in ${done.changes} ${done.changes === 1 ? 'place' : 'places'}`
                      : 'The wording was already fine',
                    done.text,
                  );
                }}
              />
              <Tool
                icon={Sparkles}
                label="Summarize"
                disabled={empty}
                onPress={() =>
                  assist('Added a short summary at the top', `${summarizeNote(note, v.client)}\n${note.trim()}`)
                }
              />
            </View>
            {ai ? (
              <FadeIn key={ai.did} style={styles.did}>
                <Sparkles size={14} color={tones.purple.fg} />
                <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
                  {ai.did}. Read it and change anything that is not right.
                </Text>
                <Tap
                  onPress={() => {
                    change(ai.before);
                    setAi(null);
                  }}
                  accessibilityLabel="Undo what the assistant did"
                  style={styles.undo}>
                  <Undo2 size={13} color={tones.purple.fg} strokeWidth={2.4} />
                  <Text weight="semibold" size={type.label} color={tones.purple.fg}>
                    Undo
                  </Text>
                </Tap>
              </FadeIn>
            ) : null}
          </View>

          {/* Tasks the caregiver said out loud, offered as ticks for the visit's checklist. */}
          {heard.length ? (
            <Rise style={styles.card}>
              <View style={styles.head}>
                <Badge icon={ListChecks} tone="teal" />
                <View style={{ flex: 1, gap: 1 }}>
                  <Text weight="semibold" size={13} color={colors.text}>
                    You mentioned {heard.length} {heard.length === 1 ? 'task' : 'tasks'}
                  </Text>
                  <Text size={type.helper} color={colors.secondary}>
                    Tick them on the visit’s checklist? Take out any you did not do.
                  </Text>
                </View>
              </View>
              <View style={styles.heard}>
                {heard.map((name) => (
                  <Tap
                    key={name}
                    onPress={() => setHeard((list) => list.filter((n) => n !== name))}
                    accessibilityLabel={`${name}. Remove`}
                    style={styles.heardChip}>
                    <Check size={13} color={colors.tealDark} strokeWidth={3} />
                    <Text weight="medium" size={type.helper} color={colors.text}>
                      {name}
                    </Text>
                    <X size={13} color={colors.secondary} />
                  </Tap>
                ))}
              </View>
              <View style={styles.row}>
                <Button label="Not now" kind="soft" onPress={() => setHeard([])} style={{ flex: 1 }} />
                <Button label={`Tick ${heard.length}`} icon={Check} onPress={tick} style={{ flex: 1.3 }} />
              </View>
            </Rise>
          ) : null}

          {/* What is missing, and where the note and the checklist disagree. */}
          {empty ? null : (
            <View style={styles.card}>
              <View style={styles.head}>
                <Badge icon={Sparkles} tone={checks.length ? 'amber' : 'green'} />
                <View style={{ flex: 1, gap: 1 }}>
                  <Text weight="semibold" size={13} color={colors.text}>
                    Assistant check
                  </Text>
                  <Text size={type.helper} color={colors.secondary}>
                    {checks.length
                      ? [
                          missing.length ? `${missing.length} missing` : null,
                          conflicts.length ? `${conflicts.length} to look at` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')
                      : 'Nothing missing. The note matches the visit.'}
                  </Text>
                </View>
              </View>
              {checks.map((c) => (
                <View
                  key={c.key}
                  style={[styles.check, { backgroundColor: tones[c.kind === 'conflict' ? 'red' : 'amber'].bg }]}>
                  <CircleAlert
                    size={16}
                    color={tones[c.kind === 'conflict' ? 'red' : 'amber'].fg}
                    style={{ marginTop: 1 }}
                  />
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text weight="semibold" size={type.helper} color={colors.text}>
                      {c.title}
                    </Text>
                    <Text size={type.label} color={colors.body}>
                      {c.line}
                    </Text>
                  </View>
                  {c.add || c.go ? (
                    <Tap
                      onPress={() => {
                        if (c.add) assist(`Added a line for “${c.title}”`, `${note.trim()}\n${c.add}`);
                        else if (c.go === 'incident')
                          router.navigate({ pathname: '/incident', params: { visit: v.id } });
                        else router.navigate({ pathname: '/visit/[id]', params: { id: v.id } });
                      }}
                      accessibilityLabel={
                        c.add
                          ? `Add a line for ${c.title}`
                          : c.go === 'incident'
                            ? 'Report an incident'
                            : 'Open the visit'
                      }
                      style={styles.fix}>
                      {c.add ? <Plus size={13} color={colors.tealDark} strokeWidth={2.6} /> : null}
                      <Text weight="semibold" size={type.label} color={colors.tealDark}>
                        {c.add ? 'Add' : c.go === 'incident' ? 'Report' : 'Open'}
                      </Text>
                    </Tap>
                  ) : null}
                </View>
              ))}
              {checks.length === 0 ? (
                <View style={[styles.check, { backgroundColor: tones.green.bg }]}>
                  <CircleCheck size={16} color={tones.green.fg} />
                  <Text weight="medium" size={type.helper} color={tones.green.fg} style={{ flex: 1 }}>
                    Ready to read through and send.
                  </Text>
                </View>
              ) : null}
            </View>
          )}

          <Attachments
            files={files}
            onChange={(next) => {
              setFiles(next);
              setSaved(false);
            }}
          />
        </>
      )}

      {record?.history.length ? (
        <>
          <SectionLabel>History</SectionLabel>
          <View style={styles.card}>
            {[...record.history].reverse().map((e, i) => (
              <View key={`${e.at}-${i}`} style={styles.event}>
                <View style={styles.eventMark}>
                  {e.who === 'You' ? (
                    <History size={13} color={colors.tealDark} />
                  ) : (
                    <Stethoscope size={13} color={colors.tealDark} />
                  )}
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text weight="medium" size={type.helper} color={colors.text}>
                    {e.action}
                  </Text>
                  <Text size={type.label} color={colors.secondary}>
                    {e.who} · {e.at}
                  </Text>
                  {e.text ? (
                    <View style={styles.eventText}>
                      <Text size={type.label} color={colors.body} numberOfLines={2}>
                        {e.text.replace(/\n/g, ' ')}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
          <Text size={type.label} color={colors.empty} style={styles.center}>
            Every save, send and review is kept and cannot be removed.
          </Text>
        </>
      ) : null}

      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: the assistant follows simple rules, not a real AI model. Always read what it writes.
      </Text>

      <VoiceSheet
        open={speaking}
        onClose={() => setSpeaking(false)}
        title="Say the visit note"
        hint="What you did, what was eaten, how they seemed"
        sample={visitSpeech(v.client)}
        onUse={(words) => {
          // What was said is tidied and sorted into the parts of the note, and the tasks that
          // were mentioned are offered as ticks. Nothing is sent until the caregiver confirms.
          const all = note.trim() ? `${note.trim()} ${words}` : words;
          assist('Turned what you said into a note', structureNote(polishNote(all, v.client).text));
          setHeard(tasksHeard(v, words));
        }}
      />
    </Screen>
  );
}

/** What the supervising nurse wrote back, or where the note is. */
function Review({
  tone,
  title,
  text,
  at,
  children,
}: {
  tone: 'amber' | 'green' | 'blue';
  title: string;
  text: string;
  at?: string;
  children?: string;
}) {
  return (
    <Rise style={[styles.review, { backgroundColor: tones[tone].bg }]}>
      <View style={styles.head}>
        <Stethoscope size={17} color={tones[tone].fg} />
        <Text weight="semibold" size={type.body} color={tones[tone].fg} style={{ flex: 1 }}>
          {title}
        </Text>
        {at ? (
          <Text size={type.label} color={colors.secondary}>
            {at.split(' · ')[0]}
          </Text>
        ) : null}
      </View>
      <Text size={type.body} color={colors.text} style={{ lineHeight: 19 }}>
        {text}
      </Text>
      {children ? (
        <Text size={type.helper} color={colors.secondary}>
          {children}
        </Text>
      ) : null}
    </Rise>
  );
}

function Tool({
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
      accessibilityLabel={`Assistant: ${label}`}
      accessibilityState={{ disabled: !!disabled }}
      style={[styles.tool, disabled && { opacity: 0.45 }]}
      pressedStyle={{ backgroundColor: '#E9E3FF' }}>
      <Icon size={15} color={tones.purple.fg} strokeWidth={2.2} />
      <Text weight="semibold" size={type.helper} color={tones.purple.fg} numberOfLines={1}>
        {label}
      </Text>
    </Tap>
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
    <View style={styles.card}>
      <View style={styles.head}>
        <Badge icon={Paperclip} tone="blue" />
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="bold" size={13} color={colors.text} style={styles.title}>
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
  hold: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 14,
    backgroundColor: tones.red.bg,
    borderWidth: 1,
    borderColor: tones.red.edge,
  },
  row: { flexDirection: 'row', gap: 8 },
  bleed: { marginHorizontal: -space.card, flexGrow: 0 },
  templates: { gap: 8, paddingHorizontal: space.card },
  template: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 14,
    backgroundColor: colors.fill,
  },
  tools: { flexDirection: 'row', gap: 8 },
  tool: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 42,
    paddingHorizontal: 6,
    borderRadius: 14,
    backgroundColor: tones.purple.bg,
  },
  did: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 14,
    backgroundColor: tones.purple.bg,
  },
  undo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    minHeight: 32,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
  heard: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  heardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: colors.tealSoft,
  },
  check: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 14 },
  fix: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    alignSelf: 'center',
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
  review: { padding: 13, gap: 8, borderRadius: 20 },
  confirm: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.empty,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  boxOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  event: { flexDirection: 'row', gap: 8 },
  eventMark: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  eventText: { marginTop: 3, padding: 8, borderRadius: 10, backgroundColor: colors.fill },
  center: { textAlign: 'center' },
  caps: { textTransform: 'uppercase', letterSpacing: 1.2, marginTop: 2 },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    padding: 10,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  ring: { padding: 3, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.22)' },
  card: {
    padding: space.card,
    gap: 10,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    boxShadow: shadow.card,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { letterSpacing: -0.2 },
  room: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  roomTrack: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: colors.border },
  roomFill: { height: 4, borderRadius: 2, backgroundColor: colors.teal },
  phrases: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  phrase: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
    paddingLeft: 8,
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
    lineHeight: 19,
    color: colors.text,
    backgroundColor: colors.fill,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 13,
  },
  noteFocus: { borderColor: colors.teal, backgroundColor: colors.white, boxShadow: '0 0 0 4px rgba(14,163,131,0.14)' },
  pickers: { flexDirection: 'row', gap: 8 },
  picker: {
    flex: 1,
    minHeight: 96,
    gap: 8,
    padding: 8,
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
    gap: 8,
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
