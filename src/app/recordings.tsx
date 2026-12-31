import { useRouter } from 'expo-router';
import {
  Folder as FolderIcon,
  Image as ImageIcon,
  FolderPlus,
  ListTodo,
  Lock,
  Users,
  Video,
  Monitor,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Badge, Chevron, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { ChoiceRow, Empty, Lead } from '@/components/Panels';
import { PeoplePicker } from '@/components/Recording';
import { GlassTabs } from '@/components/Tabs';
import { Button, Screen, StatusTag, Swap, Tap, Text } from '@/components/ui';
import { asLength, teammates, type Folder, type Recording } from '@/data/recordings';
import { useRecordings } from '@/recordings';
import { useStore } from '@/store';
import { colors, fonts, noOutline, radius, shadow, type } from '@/theme';

const people = teammates.map((t) => ({ name: t.name, line: t.role }));

type Tab = 'all' | 'shared' | 'folders' | 'todos';

const accessLine = (f: Folder) =>
  f.access === 'team' ? 'Everyone on the team can open it' : `${f.access.length} people can open it`;

/**
 * Recordings: meetings and trainings the caregiver recorded or that were shared with them, the
 * folders they sit in, and the to-dos that came out of them.
 */
export default function Recordings() {
  const router = useRouter();
  const { me } = useStore();
  const { recordings, folders, todos, myTodos, toggleTodo, addFolder, setAccess } = useRecordings();
  const [tab, setTab] = useState<Tab>('all');
  const [openFolder, setOpenFolder] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [onlyThese, setOnlyThese] = useState<string[]>([]);

  const mine = recordings.filter((r) => r.by === me.name);
  const shared = recordings.filter((r) => r.by !== me.name && r.sharedWith.includes(me.name));
  // A recording in a folder I may not open is not listed anywhere.
  const canOpen = (f: Folder) => f.madeBy === me.name || f.access === 'team' || f.access.includes(me.name);
  const visible = [...mine, ...shared];
  const folder = folders.find((f) => f.id === openFolder) ?? null;
  const given = todos.filter((t) => t.to !== me.name);
  const forMe = todos.filter((t) => t.to === me.name);
  const open = (r: Recording) => router.navigate({ pathname: '/recordings/[id]', params: { id: r.id } });

  // One recording as a card: what it was, what it was about, and what came out of it.
  const card = (r: Recording) => {
    const waiting = r.suggestions.filter((s) => s.state === 'suggested').length;
    const f = folders.find((x) => x.id === r.folder);
    const still = r.source === 'shot';
    const facts = [
      still ? 'Screenshot' : asLength(r.seconds),
      r.by === me.name ? '' : `by ${r.by.split(/[ ,]/)[0]}`,
      f?.name ?? '',
      !still && r.shots.length ? `${r.shots.length} ${r.shots.length === 1 ? 'picture' : 'pictures'}` : '',
    ].filter(Boolean);
    return (
      <Tap
        key={r.id}
        onPress={() => open(r)}
        accessibilityLabel={`${r.name}, ${r.when}, ${facts.join(', ')}${waiting ? `, ${waiting} to-dos to check` : ''}`}
        style={styles.card}
        pressedStyle={{ backgroundColor: colors.tealRow }}>
        <View style={styles.cardTop}>
          <Badge icon={still ? ImageIcon : Video} tone={still ? 'purple' : r.by === me.name ? 'teal' : 'blue'} />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="semibold" size={type.cardTitle} color={colors.text} numberOfLines={2}>
              {r.name}
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              {r.when}
            </Text>
          </View>
          <Chevron />
        </View>
        {r.summary ? (
          <Text size={type.body} color={colors.body} numberOfLines={2} style={styles.about}>
            {r.summary}
          </Text>
        ) : null}
        <View style={styles.facts}>
          {facts.map((x) => (
            <View key={x} style={styles.fact}>
              <Text weight="medium" size={type.helper} color={colors.body}>
                {x}
              </Text>
            </View>
          ))}
          {waiting ? <StatusTag label={`${waiting} to-do${waiting === 1 ? '' : 's'} to check`} tone="amber" /> : null}
        </View>
      </Tap>
    );
  };

  const hero = (
    <GlassTabs<Tab>
      value={tab}
      onChange={setTab}
      tabs={[
        { key: 'all', label: 'All', count: visible.length },
        { key: 'shared', label: 'Shared', count: shared.length },
        { key: 'folders', label: 'Folders', count: folders.filter(canOpen).length },
        { key: 'todos', label: 'To-dos', count: myTodos.length },
      ]}
    />
  );

  return (
    <Screen
      back
      eyebrow="My record"
      title="Recordings"
      intro="Meetings and trainings, with what was said and what to do next."
      art="bloom"
      hero={hero}>
      {/* The part chosen above: it arrives under a soft shimmer instead of snapping in. */}
      <Swap id={tab}>
        {tab === 'all' || tab === 'shared' ? (
          <View style={styles.stack}>
            {(tab === 'all' ? visible : shared).length ? (
              (tab === 'all' ? visible : shared).map(card)
            ) : (
              <Empty
                title={tab === 'all' ? 'No recordings yet' : 'Nothing shared yet'}
                line={
                  tab === 'all'
                    ? 'Record on a computer and it shows here.'
                    : 'Recordings your team shares with you show here.'
                }
              />
            )}
            {/* Recordings are made on a computer. The phone is for watching, reading and the to-dos. */}
            {tab === 'all' ? (
              <Lead
                icon={Monitor}
                title="Made on your computer"
                line="Record with the LiliPad OS desktop extension. Each one shows here with its transcript and to-dos."
              />
            ) : null}
          </View>
        ) : null}

        {tab === 'folders' ? (
          <View style={styles.stack}>
            <View style={styles.grid}>
              {folders.filter(canOpen).map((f) => {
                const n = visible.filter((r) => r.folder === f.id).length;
                return (
                  <Tap
                    key={f.id}
                    onPress={() => setOpenFolder(f.id)}
                    accessibilityLabel={`${f.name}, ${n} ${n === 1 ? 'recording' : 'recordings'}. ${accessLine(f)}`}
                    style={styles.folder}
                    pressedStyle={{ backgroundColor: colors.tealRow }}>
                    <View style={styles.folderTop}>
                      <FolderIcon size={30} color="#F0A64A" fill="#FDEBC4" strokeWidth={1.8} />
                      <View style={{ flex: 1 }} />
                      {f.access === 'team' ? (
                        <Users size={15} color={colors.secondary} />
                      ) : (
                        <Lock size={15} color={colors.secondary} />
                      )}
                    </View>
                    <Text weight="semibold" size={type.cardTitle} color={colors.text} numberOfLines={2}>
                      {f.name}
                    </Text>
                    <Text size={type.helper} color={colors.secondary}>
                      {n} {n === 1 ? 'recording' : 'recordings'}
                    </Text>
                    <Text size={type.label} color={colors.secondary}>
                      {f.access === 'team' ? 'Whole team' : `${f.access.length} people`}
                    </Text>
                  </Tap>
                );
              })}
            </View>
            <Button label="New folder" kind="soft" icon={FolderPlus} onPress={() => setAdding(true)} />
            <Text size={type.helper} color={colors.secondary} style={styles.empty}>
              A recording sits in one folder at a time. Whoever made the folder, or an Admin, decides who can open it.
            </Text>
          </View>
        ) : null}

        {tab === 'todos' ? (
          <View style={styles.stack}>
            <SectionLabel>Given to me</SectionLabel>
            {forMe.length ? (
              <Group>
                {forMe.map((t) => (
                  <ChoiceRow
                    key={t.id}
                    many
                    title={t.task}
                    line={`${t.done ? 'Done' : `Due ${t.due}`} · from ${t.from}`}
                    on={t.done}
                    label={`${t.task}. ${t.done ? 'Done. Mark as not done' : 'Mark as done'}`}
                    onPress={() => toggleTodo(t.id)}
                  />
                ))}
              </Group>
            ) : (
              <Empty title="Nothing to do" line="Nobody has given you a to-do." />
            )}
            {given.length ? (
              <>
                <SectionLabel>I gave to others</SectionLabel>
                <Group>
                  {given.map((t) => (
                    <ListRow
                      key={t.id}
                      left={<Badge icon={ListTodo} tone="purple" />}
                      title={t.task}
                      line={`${t.to} · due ${t.due}`}
                      right={<StatusTag label="On their list" tone="blue" />}
                    />
                  ))}
                </Group>
              </>
            ) : null}
          </View>
        ) : null}
      </Swap>

      <Text size={type.label} color={colors.empty} style={styles.empty}>
        Demo: nothing is really recorded, sent or stored outside this phone.
      </Text>

      {/* One folder: what is in it and who can open it. */}
      <Sheet
        open={!!folder}
        onClose={() => setOpenFolder(null)}
        title={folder?.name ?? ''}
        line={folder ? `Made by ${folder.madeBy}` : undefined}
        icon={FolderIcon}
        tone="amber">
        {folder ? (
          <>
            {visible.filter((r) => r.folder === folder.id).length ? (
              <Group>
                {visible
                  .filter((r) => r.folder === folder.id)
                  .map((r) => (
                    <ListRow
                      key={r.id}
                      left={<Badge icon={Video} tone="teal" />}
                      title={r.name}
                      line={`${r.when} · ${asLength(r.seconds)}`}
                      onPress={() => {
                        setOpenFolder(null);
                        open(r);
                      }}
                    />
                  ))}
              </Group>
            ) : (
              <Empty title="This folder is empty" line="Open a recording and choose “Folder” to put it here." />
            )}
            <SectionLabel>Who can open this folder</SectionLabel>
            {folder.madeBy === me.name ? (
              <>
                <Group>
                  <ChoiceRow
                    many
                    left={<Badge icon={Users} tone="teal" />}
                    title="Everyone on the team"
                    on={folder.access === 'team'}
                    label="Can open: Everyone on the team"
                    onPress={() => setAccess(folder.id, folder.access === 'team' ? [me.name] : 'team')}
                  />
                </Group>
                <PeoplePicker
                  label="Can open"
                  people={people}
                  chosen={folder.access === 'team' ? [] : folder.access}
                  onToggle={(p) => {
                    const now = folder.access === 'team' ? [me.name] : folder.access;
                    setAccess(folder.id, now.includes(p) ? now.filter((x) => x !== p) : [...now, p]);
                  }}
                />
                <Text size={type.label} color={colors.secondary}>
                  You made this folder, so you decide. You can always open it yourself.
                </Text>
              </>
            ) : (
              <Lead
                icon={Lock}
                tone="grey"
                title={folder.access === 'team' ? 'The whole team' : `${folder.access.length} people`}
                line={`Only ${folder.madeBy} or an Admin can change this.`}
              />
            )}
          </>
        ) : null}
      </Sheet>

      <Sheet
        open={adding}
        onClose={() => setAdding(false)}
        title="New folder"
        line="You decide who can open it"
        icon={FolderPlus}
        tone="amber">
        <TextInput
          value={folderName}
          onChangeText={setFolderName}
          placeholder="Folder name"
          placeholderTextColor={colors.empty}
          accessibilityLabel="Folder name"
          maxLength={30}
          style={styles.input}
        />
        <SectionLabel>Who can open it</SectionLabel>
        <PeoplePicker
          label="Can open"
          people={people}
          chosen={onlyThese}
          onToggle={(p) => setOnlyThese((all) => (all.includes(p) ? all.filter((x) => x !== p) : [...all, p]))}
        />
        <Text size={type.label} color={colors.secondary}>
          {onlyThese.length
            ? `You and ${onlyThese.length} more can open it.`
            : 'Nobody picked: everyone on the team can open it.'}
        </Text>
        <Button
          label="Make folder"
          icon={FolderPlus}
          disabled={folderName.trim().length < 2}
          onPress={() => {
            addFolder(folderName.trim(), onlyThese.length ? [me.name, ...onlyThese] : 'team');
            setFolderName('');
            setOnlyThese([]);
            setAdding(false);
          }}
        />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', paddingVertical: 6 },
  stack: { gap: 12 },
  card: {
    gap: 11,
    padding: 15,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  about: { lineHeight: 19 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  fact: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.tealRow },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  folder: {
    width: '48%',
    flexGrow: 1,
    gap: 2,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  folderTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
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
});
