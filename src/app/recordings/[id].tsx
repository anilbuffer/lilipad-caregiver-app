import { useLocalSearchParams } from 'expo-router';
import {
  Check,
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

import { Badge, Group, SectionLabel, Sheet } from '@/components/List';
import { ChoiceRow, Empty, Lead, Panel, Points } from '@/components/Panels';
import { CameraPreview, Chips, PeoplePicker } from '@/components/Recording';
import { GlassTabs } from '@/components/Tabs';
import { Button, Screen, StatusTag, Tap, Text, Swap } from '@/components/ui';
import { Avatar } from '@/components/visit';
import { asClock, asLength, dueChoices, teammates, type Line, type Shot, type Suggestion } from '@/data/recordings';
import { useRecordings } from '@/recordings';
import { useStore } from '@/store';
import { colors, fonts, noOutline, radius, shadow, type } from '@/theme';

const everyone = teammates.map((t) => ({ name: t.name, line: t.role }));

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
      <Screen back title="Not found" art="bloom">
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
    <>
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
      {still ? null : (
        <GlassTabs<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            { key: 'summary', label: 'Summary' },
            { key: 'words', label: 'Transcript' },
            { key: 'todos', label: 'To-dos', count: waiting.length },
            { key: 'shots', label: 'Pictures', count: rec.shots.length },
          ]}
        />
      )}
    </>
  );

  return (
    <Screen back title={rec.name} art="bloom" hero={hero}>
      {/* When it was made, by whom, and who was there. */}
      <Text size={type.helper} color={colors.secondary}>
        {[
          rec.when,
          still ? 'Screenshot' : asLength(rec.seconds),
          `by ${own ? 'you' : rec.by}`,
          rec.people.length ? `with ${rec.people.filter((p) => p !== me.name).join(', ') || 'you'}` : '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>

      {/* The part chosen above: it arrives under a soft shimmer instead of snapping in. */}
      <Swap id={tab}>
        {tab === 'summary' ? (
          <View style={styles.stack}>
            {editing ? (
              <Panel>
                <Text weight="semibold" size={type.helper} color={colors.text}>
                  Summary
                </Text>
                <TextInput
                  value={summary}
                  onChangeText={setSummary}
                  multiline
                  accessibilityLabel="Summary"
                  style={[styles.input, styles.area]}
                />
                <Text weight="semibold" size={type.helper} color={colors.text}>
                  Main points, one on each line
                </Text>
                <TextInput
                  value={points}
                  onChangeText={setPoints}
                  multiline
                  accessibilityLabel="Main points"
                  style={[styles.input, styles.area]}
                />
              </Panel>
            ) : (
              <>
                <Lead icon={Sparkles} title="What it was about" line={rec.summary} />
                {rec.points.length ? <SectionLabel>Main points</SectionLabel> : null}
                {rec.points.length ? <Points items={rec.points} icon={Check} numbered /> : null}
              </>
            )}
            {own ? (
              <Button
                label={editing ? 'Save summary' : 'Change summary'}
                kind={editing ? 'main' : 'soft'}
                icon={editing ? Check : Pencil}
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
              />
            ) : null}
            <Text size={type.helper} color={colors.secondary} style={styles.center}>
              Written by the assistant from what was said.
            </Text>
          </View>
        ) : null}

        {tab === 'words' ? (
          <View style={styles.stack}>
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
              // Who spoke, when and what, as in a conversation.
              <Group>
                {shown.map((l) => (
                  <Tap
                    key={l.at}
                    disabled={!own}
                    onPress={() => {
                      setFixing(l);
                      setFixText(l.text);
                    }}
                    accessibilityLabel={`${asClock(l.at)}, ${l.who}: ${l.text}${own ? '. Correct this line' : ''}`}
                    style={styles.line}
                    pressedStyle={{ backgroundColor: colors.tealRow }}>
                    <Avatar name={l.who} size={34} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.lineTop}>
                        <Text weight="semibold" size={type.helper} color={colors.text} style={{ flex: 1 }}>
                          {l.who}
                        </Text>
                        <Text weight="medium" size={type.label} color={colors.secondary} style={styles.at}>
                          {asClock(l.at)}
                        </Text>
                      </View>
                      <Text size={type.body} color={colors.body} style={{ lineHeight: 19 }}>
                        {l.text}
                      </Text>
                    </View>
                  </Tap>
                ))}
              </Group>
            ) : (
              <Empty
                title={q ? 'No match' : 'No words'}
                line={q ? `Nobody said “${find.trim()}”.` : 'Nothing was said in this recording.'}
              />
            )}
            {own && shown.length ? (
              <Text size={type.label} color={colors.secondary} style={styles.center}>
                Tap a line to correct a word the assistant heard wrong.
              </Text>
            ) : null}
          </View>
        ) : null}

        {tab === 'todos' ? (
          rec.suggestions.length ? (
            <View style={styles.stack}>
              <Lead
                icon={ListTodo}
                tone="purple"
                title={waiting.length ? `${waiting.length} to check` : 'All checked'}
                line="The assistant only suggests. Nothing goes to anyone until you give it."
              />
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
            </View>
          ) : (
            <Empty title="No to-dos" line="The assistant found none in this recording." />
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
            <Empty title="No screenshots" line="Ones taken with the desktop extension show here." />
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
            <Lead icon={ImageIcon} title="What was being said" line={shot.caption} />
            <Text size={type.label} color={colors.secondary}>
              Demo: the picture is a stand-in. A real build saves the camera picture of this moment.
            </Text>
            {own ? (
              <>
                <SectionLabel>
                  {shotShared.length ? `Shared with ${shotShared.length}` : 'Share this screenshot'}
                </SectionLabel>
                <PeoplePicker
                  label="Share screenshot with"
                  people={everyone}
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
          <>
            <Lead
              icon={Share2}
              title={rec.sharedWith.length ? `${rec.sharedWith.length} can open this` : 'Only you can open this'}
              line="Tap a person to share it with them. Tap again to stop."
            />
            <PeoplePicker
              label="Share with"
              people={everyone}
              chosen={rec.sharedWith}
              onToggle={(p) =>
                change(rec.id, {
                  sharedWith: rec.sharedWith.includes(p)
                    ? rec.sharedWith.filter((x) => x !== p)
                    : [...rec.sharedWith, p],
                })
              }
            />
          </>
        ) : (
          <Lead icon={Lock} tone="grey" title={`Shared by ${rec.by}`} line="Only they can share it with more people." />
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
                <ChoiceRow
                  key={fid ?? 'none'}
                  left={<Badge icon={f ? FolderIcon : Lock} tone={f ? 'amber' : 'grey'} />}
                  title={f ? f.name : 'No folder'}
                  line={
                    f
                      ? f.access === 'team'
                        ? 'Everyone on the team can open it'
                        : `${f.access.length} people can open it`
                      : 'Only people you share it with'
                  }
                  on={on}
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
          <Lead
            icon={FolderIcon}
            tone="amber"
            title={folder ? `In “${folder.name}”` : 'Not in a folder'}
            line={`Only ${rec.by} can move it.`}
          />
        )}
      </Sheet>
    </Screen>
  );
}

/** One round action on the dark header. */
function Action({ icon: Icon, label, onPress }: { icon: typeof Share2; label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={styles.action}>
      <Icon size={18} color={colors.mint} strokeWidth={2.2} />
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
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.06)',
  },
  thumbFoot: { padding: 8, gap: 1 },
  actions: { flexDirection: 'row', gap: 6, marginTop: 12 },
  action: {
    flex: 1,
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 6,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  card: {
    gap: 10,
    padding: 15,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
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
  stack: { gap: 12 },
  line: { flexDirection: 'row', gap: 11, paddingHorizontal: 13, paddingVertical: 11, backgroundColor: colors.white },
  lineTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  at: { fontVariant: ['tabular-nums'] },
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
