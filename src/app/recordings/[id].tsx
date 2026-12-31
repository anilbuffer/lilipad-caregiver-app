import { useLocalSearchParams } from 'expo-router';
import {
  Check,
  FileText,
  Image as ImageIcon,
  Trash2,
  Folder as FolderIcon,
  Link2,
  ListTodo,
  Lock,
  Pencil,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { DoneMark, Group, ListRow, Sheet } from '@/components/List';
import { CameraPreview, Chips } from '@/components/Recording';
import { Tabs } from '@/components/Tabs';
import { Button, Screen, StatusTag, Tap, Text, Swap } from '@/components/ui';
import { asClock, asLength, dueChoices, teammates, type Line, type Shot, type Suggestion } from '@/data/recordings';
import { useRecordings } from '@/recordings';
import { useStore } from '@/store';
import { colors, fonts, noOutline, type } from '@/theme';

type Tab = 'words' | 'summary' | 'todos' | 'shots';

/**
 * A saved recording: its transcript (search it, correct it), its summary and main points (change
 * them), and the to-dos the assistant suggests. A suggestion goes to nobody until the caregiver
 * has checked it, picked the person and the date, and given it.
 */
export default function RecordingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useStore();
  const { recordings, folders, change, give, dismiss } = useRecordings();
  const rec = recordings.find((r) => r.id === id);
  const [picked, setTab] = useState<Tab>('summary');
  const [find, setFind] = useState('');
  const [fixing, setFixing] = useState<Line | null>(null);
  const [fixText, setFixText] = useState('');
  const [editing, setEditing] = useState(false);
  const [summary, setSummary] = useState('');
  const [points, setPoints] = useState('');
  const [sharing, setSharing] = useState(false);
  const [filing, setFiling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shotAt, setShotAt] = useState<number | null>(null);
  const setShot = (s: Shot | null) => setShotAt(s ? s.at : null);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  if (!rec)
    return (
      <Screen back eyebrow="Recordings" title="Not found" art="bloom">
        <Text size={type.body} color={colors.body}>
          This recording is not here, or you do not have permission to open it.
        </Text>
      </Screen>
    );

  const own = rec.by === me.name;
  // A screenshot taken by itself has no words, summary or to-dos: it is only its picture.
  const still = rec.source === 'shot';
  const tab: Tab = still ? 'shots' : picked;
  const shot = rec.shots.find((s) => s.at === shotAt) ?? null;
  const shotShared = shot?.sharedWith ?? [];
  const folder = folders.find((f) => f.id === rec.folder);
  const waiting = rec.suggestions.filter((s) => s.state === 'suggested');
  const q = find.trim().toLowerCase();
  const shown = q ? rec.lines.filter((l) => `${l.who} ${l.text}`.toLowerCase().includes(q)) : rec.lines;
  // Folders I may put this in: the ones I can open.
  const myFolders = folders.filter((f) => f.madeBy === me.name || f.access === 'team' || f.access.includes(me.name));

  const hero = (
    <View style={styles.actions}>
      <Action
        icon={Share2}
        label={rec.sharedWith.length ? `Shared · ${rec.sharedWith.length}` : 'Share'}
        onPress={() => setSharing(true)}
      />
      <Action icon={FolderIcon} label={folder ? folder.name : 'Folder'} onPress={() => setFiling(true)} />
      <Action
        icon={copied ? Check : Link2}
        label={copied ? 'Link copied' : 'Copy link'}
        onPress={() => setCopied(true)}
      />
    </View>
  );

  return (
    <Screen
      back
      eyebrow={`${rec.when} · ${still ? 'Screenshot' : asLength(rec.seconds)} · by ${own ? 'you' : rec.by}`}
      title={rec.name}
      intro={rec.people.length ? `With ${rec.people.filter((p) => p !== me.name).join(', ') || 'you'}` : undefined}
      art="bloom"
      hero={hero}>
      {still ? null : (
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            { key: 'summary', label: 'Summary', icon: Sparkles },
            { key: 'words', label: 'Transcript', icon: FileText, count: rec.lines.length },
            { key: 'todos', label: 'To-dos', icon: ListTodo, count: waiting.length },
            { key: 'shots', label: 'Screenshots', icon: ImageIcon, count: rec.shots.length },
          ]}
        />
      )}

      {/* The part chosen above: it arrives under a soft shimmer instead of snapping in. */}
      <Swap id={tab}>
        {tab === 'summary' ? (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Sparkles size={15} color={colors.tealDark} />
              <Text weight="semibold" size={type.label} color={colors.tealDark} style={[styles.caps, { flex: 1 }]}>
                Made by the assistant
              </Text>
              {own ? (
                <Tap
                  onPress={() => {
                    if (editing) {
                      change(rec.id, {
                        summary: summary.trim(),
                        points: points
                          .split('\n')
                          .map((p) => p.trim())
                          .filter(Boolean),
                      });
                    } else {
                      setSummary(rec.summary);
                      setPoints(rec.points.join('\n'));
                    }
                    setEditing((e) => !e);
                  }}
                  accessibilityLabel={editing ? 'Save summary' : 'Change summary'}
                  hitSlop={8}
                  style={styles.edit}>
                  {editing ? <Check size={13} color={colors.tealDark} /> : <Pencil size={13} color={colors.tealDark} />}
                  <Text weight="semibold" size={type.label} color={colors.tealDark}>
                    {editing ? 'Save' : 'Change'}
                  </Text>
                </Tap>
              ) : null}
            </View>
            {editing ? (
              <>
                <TextInput
                  value={summary}
                  onChangeText={setSummary}
                  multiline
                  accessibilityLabel="Summary"
                  style={[styles.input, styles.area]}
                />
                <Text size={type.label} color={colors.secondary}>
                  Main points, one on each line
                </Text>
                <TextInput
                  value={points}
                  onChangeText={setPoints}
                  multiline
                  accessibilityLabel="Main points"
                  style={[styles.input, styles.area]}
                />
              </>
            ) : (
              <>
                <Text size={type.body} color={colors.text} style={{ lineHeight: 19 }}>
                  {rec.summary}
                </Text>
                {rec.points.map((p) => (
                  <View key={p} style={styles.point}>
                    <View style={styles.dot} />
                    <Text size={type.body} color={colors.body} style={{ flex: 1, lineHeight: 18 }}>
                      {p}
                    </Text>
                  </View>
                ))}
              </>
            )}
          </View>
        ) : null}

        {tab === 'words' ? (
          <>
            <View style={styles.search}>
              <Search size={16} color={colors.secondary} />
              <TextInput
                value={find}
                onChangeText={setFind}
                placeholder="Search the transcript"
                placeholderTextColor={colors.empty}
                accessibilityLabel="Search the transcript"
                style={styles.searchInput}
              />
              {find ? (
                <Tap onPress={() => setFind('')} accessibilityLabel="Clear search" hitSlop={10}>
                  <X size={16} color={colors.secondary} />
                </Tap>
              ) : null}
            </View>
            {shown.length ? (
              <View style={styles.card}>
                {shown.map((l) => (
                  <Tap
                    key={l.at}
                    disabled={!own}
                    onPress={() => {
                      setFixing(l);
                      setFixText(l.text);
                    }}
                    accessibilityLabel={`${asClock(l.at)}, ${l.who}: ${l.text}${own ? '. Correct this line' : ''}`}
                    style={styles.line}>
                    <Text weight="medium" size={type.label} color={colors.tealDark} style={styles.at}>
                      {asClock(l.at)}
                    </Text>
                    <View style={{ flex: 1 }}>
                      <Text weight="semibold" size={type.helper} color={colors.text}>
                        {l.who}
                      </Text>
                      <Text size={type.body} color={colors.body} style={{ lineHeight: 18 }}>
                        {l.text}
                      </Text>
                    </View>
                    {own ? <Pencil size={13} color={colors.empty} /> : null}
                  </Tap>
                ))}
              </View>
            ) : (
              <Text size={type.helper} color={colors.secondary} style={styles.center}>
                {q ? `Nobody said “${find.trim()}”.` : 'Nothing was said in this recording.'}
              </Text>
            )}
            {own && shown.length ? (
              <Text size={type.label} color={colors.secondary} style={styles.center}>
                Tap a line to correct a word the assistant heard wrong.
              </Text>
            ) : null}
          </>
        ) : null}

        {tab === 'todos' ? (
          rec.suggestions.length ? (
            <>
              <Text size={type.helper} color={colors.secondary}>
                The assistant only suggests. Nothing goes to anyone until you check it and give it.
              </Text>
              {rec.suggestions.map((s) => (
                <SuggestionCard
                  key={s.id}
                  s={s}
                  canGive={own}
                  people={[me.name, ...teammates.map((t) => t.name)]}
                  onGive={(to) => give(rec.id, s.id, to)}
                  onDismiss={() => dismiss(rec.id, s.id)}
                />
              ))}
            </>
          ) : (
            <Text size={type.helper} color={colors.secondary} style={styles.center}>
              The assistant found no to-dos in this recording.
            </Text>
          )
        ) : null}

        {tab === 'shots' ? (
          rec.shots.length ? (
            <View style={styles.grid}>
              {rec.shots.map((s) => (
                <Tap
                  key={s.at}
                  onPress={() => setShot(s)}
                  accessibilityLabel={`Screenshot at ${asClock(s.at)}. ${s.caption}`}
                  style={styles.thumb}>
                  <CameraPreview name={rec.by} height={92} bare />
                  <View style={styles.thumbFoot}>
                    <Text weight="semibold" size={type.label} color={colors.tealDark}>
                      {still ? rec.when : asClock(s.at)}
                    </Text>
                    <Text size={type.label} color={colors.secondary} numberOfLines={2}>
                      {s.caption}
                    </Text>
                  </View>
                </Tap>
              ))}
            </View>
          ) : (
            <Text size={type.helper} color={colors.secondary} style={styles.center}>
              No screenshots were taken. Use “Take screenshot” while a recording runs.
            </Text>
          )
        ) : null}
      </Swap>

      {/* One screenshot, larger, with what was being said. */}
      <Sheet
        open={!!shot}
        onClose={() => setShot(null)}
        title={shot ? (still ? 'Screenshot' : `Screenshot at ${asClock(shot.at)}`) : ''}
        line={rec.name}
        icon={ImageIcon}>
        {shot ? (
          <>
            <CameraPreview name={rec.by} height={180} bare />
            <Text size={type.body} color={colors.body} style={{ lineHeight: 18 }}>
              {shot.caption}
            </Text>
            <Text size={type.label} color={colors.secondary}>
              Demo: the picture is a stand-in. A real build saves the camera picture of this moment.
            </Text>
            {own ? (
              <>
                <Text weight="semibold" size={type.label} color={colors.secondary} style={styles.caps}>
                  {shotShared.length ? `Shared with ${shotShared.length}` : 'Share this screenshot'}
                </Text>
                <Chips
                  label="Share screenshot with"
                  options={teammates.map((t) => t.name)}
                  chosen={shotShared}
                  onToggle={(p) =>
                    change(rec.id, {
                      shots: rec.shots.map((x) =>
                        x.at === shot.at
                          ? {
                              ...x,
                              sharedWith: shotShared.includes(p)
                                ? shotShared.filter((n) => n !== p)
                                : [...shotShared, p],
                            }
                          : x,
                      ),
                    })
                  }
                />
                <Button
                  label={copied ? 'Link copied' : 'Copy link'}
                  kind="soft"
                  icon={copied ? Check : Link2}
                  onPress={() => setCopied(true)}
                />
              </>
            ) : null}
            {own ? (
              <Button
                label="Delete screenshot"
                kind="outline"
                icon={Trash2}
                onPress={() => {
                  change(rec.id, { shots: rec.shots.filter((x) => x.at !== shot.at) });
                  setShot(null);
                }}
              />
            ) : null}
          </>
        ) : null}
      </Sheet>

      {/* Correct one line of the transcript. */}
      <Sheet
        open={!!fixing}
        onClose={() => setFixing(null)}
        title="Correct this line"
        line={fixing ? `${asClock(fixing.at)} · ${fixing.who}` : undefined}
        icon={Pencil}>
        <TextInput
          value={fixText}
          onChangeText={setFixText}
          multiline
          accessibilityLabel="Line text"
          style={[styles.input, styles.area]}
        />
        <Button
          label="Save line"
          icon={Check}
          disabled={fixText.trim().length < 2}
          onPress={() => {
            if (fixing)
              change(rec.id, {
                lines: rec.lines.map((l) => (l.at === fixing.at ? { ...l, text: fixText.trim() } : l)),
              });
            setFixing(null);
          }}
        />
      </Sheet>

      <Sheet
        open={sharing}
        onClose={() => setSharing(false)}
        title="Share recording"
        line={rec.sharedWith.length ? `Shared with ${rec.sharedWith.length}` : 'Not shared yet'}
        icon={Share2}>
        {own ? (
          <Chips
            label="Share with"
            options={teammates.map((t) => t.name)}
            chosen={rec.sharedWith}
            onToggle={(p) =>
              change(rec.id, {
                sharedWith: rec.sharedWith.includes(p) ? rec.sharedWith.filter((x) => x !== p) : [...rec.sharedWith, p],
              })
            }
          />
        ) : (
          <Text size={type.helper} color={colors.body}>
            {rec.by} shared this with you. Only they can share it with more people.
          </Text>
        )}
        <Button
          label={copied ? 'Link copied' : 'Copy link'}
          kind="soft"
          icon={copied ? Check : Link2}
          onPress={() => setCopied(true)}
        />
        <View style={styles.note}>
          <Lock size={14} color={colors.secondary} />
          <Text size={type.label} color={colors.secondary} style={{ flex: 1 }}>
            The link opens only for people who are signed in and have permission: the ones you shared it with, or who
            can open its folder. Demo: no link is really copied.
          </Text>
        </View>
      </Sheet>

      <Sheet
        open={filing}
        onClose={() => setFiling(false)}
        title="Put in a folder"
        line="A recording sits in one folder at a time"
        icon={FolderIcon}
        tone="amber">
        {own ? (
          <Group>
            {[undefined, ...myFolders.map((f) => f.id)].map((fid) => {
              const f = folders.find((x) => x.id === fid);
              const on = rec.folder === fid;
              return (
                <ListRow
                  key={fid ?? 'none'}
                  title={f ? f.name : 'No folder'}
                  line={
                    f
                      ? f.access === 'team'
                        ? 'Everyone on the team can open it'
                        : `${f.access.length} people can open it`
                      : 'Only people you share it with'
                  }
                  right={on ? <DoneMark /> : null}
                  label={`${f ? f.name : 'No folder'}${on ? ', chosen' : ''}`}
                  onPress={() => {
                    change(rec.id, { folder: fid });
                    setFiling(false);
                  }}
                />
              );
            })}
          </Group>
        ) : (
          <Text size={type.helper} color={colors.body}>
            {folder ? `This is in “${folder.name}”.` : 'This is not in a folder.'} Only {rec.by} can move it.
          </Text>
        )}
      </Sheet>
    </Screen>
  );
}

/** One round action on the dark header. */
function Action({ icon: Icon, label, onPress }: { icon: typeof Share2; label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={styles.action}>
      <Icon size={15} color={colors.white} />
      <Text weight="semibold" size={type.helper} color={colors.white} numberOfLines={1}>
        {label}
      </Text>
    </Tap>
  );
}

/** A suggested to-do: the words it came from, then the task, the person and the date to check. */
function SuggestionCard({
  s,
  canGive,
  people,
  onGive,
  onDismiss,
}: {
  s: Suggestion;
  canGive: boolean;
  people: string[];
  onGive: (to: { task: string; who: string; due: string }) => void;
  onDismiss: () => void;
}) {
  const [task, setTask] = useState(s.task);
  const [who, setWho] = useState(s.who);
  const [due, setDue] = useState(s.due);
  const [checked, setChecked] = useState(false);

  if (s.state !== 'suggested')
    return (
      <View style={[styles.card, { opacity: s.state === 'dismissed' ? 0.6 : 1 }]}>
        <View style={styles.cardTop}>
          <Text weight="semibold" size={type.body} color={colors.text} style={{ flex: 1 }}>
            {s.task}
          </Text>
          <StatusTag
            label={s.state === 'given' ? 'Given' : 'Not needed'}
            tone={s.state === 'given' ? 'green' : 'grey'}
          />
        </View>
        {s.state === 'given' ? (
          <Text size={type.helper} color={colors.secondary}>
            {s.who} · due {s.due} · now on their “My to-dos”
          </Text>
        ) : null}
      </View>
    );

  return (
    <View style={styles.card}>
      <Text size={type.helper} color={colors.secondary} style={{ fontStyle: 'italic' }}>
        “{s.quote}”
      </Text>
      <TextInput
        value={task}
        onChangeText={setTask}
        editable={canGive}
        accessibilityLabel="To-do"
        style={styles.input}
      />
      {canGive ? (
        <>
          <Text size={type.label} color={colors.secondary}>
            Who does it
          </Text>
          <Chips label="Give to" options={people} chosen={[who]} onToggle={setWho} />
          <Text size={type.label} color={colors.secondary}>
            By when
          </Text>
          <Chips label="Due" options={dueChoices} chosen={[due]} onToggle={setDue} />
          <Tap
            onPress={() => setChecked((c) => !c)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            accessibilityLabel="I checked this to-do"
            style={styles.checkRow}>
            <View style={[styles.box, checked && styles.boxOn]}>
              {checked ? <Check size={13} color={colors.white} strokeWidth={3.2} /> : null}
            </View>
            <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
              I checked the task, the person and the date.
            </Text>
          </Tap>
          <View style={styles.row}>
            <Button label="Not needed" kind="soft" style={{ flex: 1 }} onPress={onDismiss} />
            <Button
              label="Give to-do"
              icon={ListTodo}
              style={{ flex: 1.3 }}
              disabled={!checked || task.trim().length < 3}
              onPress={() => onGive({ task: task.trim(), who, due })}
            />
          </View>
        </>
      ) : (
        <Text size={type.helper} color={colors.secondary}>
          Suggested for {s.who}, due {s.due}. Only the person who recorded this can give it.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: {
    width: '48.5%',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.06)',
  },
  thumbFoot: { padding: 8, gap: 1 },
  caps: { textTransform: 'uppercase', letterSpacing: 0.8 },
  actions: { flexDirection: 'row', gap: 6, marginTop: 12 },
  action: {
    flex: 1,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  card: {
    gap: 8,
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: '0 1px 2px rgba(11,59,60,0.04), 0 10px 24px -10px rgba(11,59,60,0.10)',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  edit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 26,
    paddingHorizontal: 9,
    borderRadius: 13,
    backgroundColor: colors.tealSoft,
  },
  point: { flexDirection: 'row', gap: 8 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 7, backgroundColor: colors.teal },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    ...noOutline,
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    paddingVertical: 8,
  },
  line: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  at: { width: 38, fontVariant: ['tabular-nums'], lineHeight: 17 },
  input: {
    ...noOutline,
    minHeight: 44,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  area: { minHeight: 84, textAlignVertical: 'top' },
  note: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  row: { flexDirection: 'row', gap: 8 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 },
  box: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.empty,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.teal, borderColor: colors.teal },
});
