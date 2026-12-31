import { useRouter } from 'expo-router';
import {
  Circle,
  CircleCheck,
  Folder as FolderIcon,
  Image as ImageIcon,
  FolderPlus,
  ListTodo,
  Lock,
  Users,
  Video,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Badge, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Chips } from '@/components/Recording';
import { Tabs } from '@/components/Tabs';
import { Button, GlassTile, Screen, Stats, StatusTag, Tap, Text, Swap } from '@/components/ui';
import { LiveDot } from '@/components/visit';
import { asClock, asLength, teammates, type Folder, type Recording } from '@/data/recordings';
import { useRecordings } from '@/recordings';
import { useStore } from '@/store';
import { colors, fonts, noOutline, type } from '@/theme';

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
  const { recordings, folders, todos, myTodos, live, elapsed, toggleTodo, addFolder, setAccess } = useRecordings();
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

  const row = (r: Recording) => {
    const waiting = r.suggestions.filter((s) => s.state === 'suggested').length;
    const f = folders.find((x) => x.id === r.folder);
    return (
      <ListRow
        key={r.id}
        left={
          <Badge
            icon={r.source === 'shot' ? ImageIcon : Video}
            tone={r.source === 'shot' ? 'purple' : r.by === me.name ? 'teal' : 'blue'}
          />
        }
        title={r.name}
        line={`${r.when} · ${r.source === 'shot' ? 'Screenshot' : asLength(r.seconds)}${r.by === me.name ? '' : ` · by ${r.by.split(/[ ,]/)[0]}`}${
          f ? ` · ${f.name}` : ''
        }`}
        right={waiting ? <StatusTag label={`${waiting} to-do${waiting === 1 ? '' : 's'}`} tone="amber" /> : null}
        onPress={() => open(r)}
      />
    );
  };

  const hero = (
    <Stats style={{ marginTop: 12 }}>
      <GlassTile label="Mine" value={String(mine.length)} line="Recorded" />
      <GlassTile label="Shared" value={String(shared.length)} line="With me" />
      <GlassTile
        label="To-dos"
        value={String(myTodos.length)}
        line="For me"
        color={myTodos.length ? '#FFD9A0' : colors.mint}
      />
    </Stats>
  );

  return (
    <Screen back eyebrow="My record" title="Recordings" art="bloom" hero={hero}>
      {live ? (
        <Tap
          onPress={() => router.navigate('/recordings/live')}
          accessibilityLabel={`Recording now: ${live.name}. Open it`}
          style={styles.live}>
          <LiveDot color="#DC2626" />
          <View style={{ flex: 1 }}>
            <Text weight="semibold" size={type.body} color={colors.text} numberOfLines={1}>
              {live.name}
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              {live.pausedAt ? 'Paused' : 'Recording now'} · {asClock(elapsed)}
            </Text>
          </View>
          <StatusTag label="Open" tone="red" />
        </Tap>
      ) : (
        <Button label="New recording" icon={Video} onPress={() => router.navigate('/recordings/new')} />
      )}

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'all', label: 'All', icon: Video, count: visible.length },
          { key: 'shared', label: 'Shared with me', icon: Users, count: shared.length },
          { key: 'folders', label: 'Folders', icon: FolderIcon, count: folders.filter(canOpen).length },
          { key: 'todos', label: 'My to-dos', icon: ListTodo, count: myTodos.length },
        ]}
      />

      {/* The part chosen above: it arrives under a soft shimmer instead of snapping in. */}
      <Swap id={tab}>
        {tab === 'all' || tab === 'shared' ? (
          (tab === 'all' ? visible : shared).length ? (
            <Group>{(tab === 'all' ? visible : shared).map(row)}</Group>
          ) : (
            <Text size={type.helper} color={colors.secondary} style={styles.empty}>
              {tab === 'all' ? 'No recordings yet. Start one above.' : 'Nothing has been shared with you yet.'}
            </Text>
          )
        ) : null}

        {tab === 'folders' ? (
          <>
            <Group>
              {folders.filter(canOpen).map((f) => (
                <ListRow
                  key={f.id}
                  left={<Badge icon={FolderIcon} tone="amber" />}
                  title={f.name}
                  line={`${visible.filter((r) => r.folder === f.id).length} recordings · ${accessLine(f)}`}
                  onPress={() => setOpenFolder(f.id)}
                />
              ))}
            </Group>
            <Button label="New folder" kind="soft" icon={FolderPlus} onPress={() => setAdding(true)} />
            <Text size={type.label} color={colors.secondary} style={styles.empty}>
              A recording sits in one folder at a time. Whoever made the folder, or an Admin, decides who can open it.
            </Text>
          </>
        ) : null}

        {tab === 'todos' ? (
          <>
            <SectionLabel>Given to me</SectionLabel>
            {forMe.length ? (
              <Group>
                {forMe.map((t) => (
                  <ListRow
                    key={t.id}
                    left={
                      t.done ? <CircleCheck size={24} color={colors.teal} /> : <Circle size={24} color={colors.empty} />
                    }
                    title={t.task}
                    line={`${t.done ? 'Done' : `Due ${t.due}`} · from ${t.from}`}
                    label={`${t.task}. ${t.done ? 'Done. Mark as not done' : 'Mark as done'}`}
                    onPress={() => toggleTodo(t.id)}
                  />
                ))}
              </Group>
            ) : (
              <Text size={type.helper} color={colors.secondary} style={styles.empty}>
                Nobody has given you a to-do.
              </Text>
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
          </>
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
              <Text size={type.helper} color={colors.secondary}>
                This folder is empty. Open a recording and choose “Folder” to put it here.
              </Text>
            )}
            <SectionLabel>Who can open this folder</SectionLabel>
            {folder.madeBy === me.name ? (
              <>
                <Chips
                  label="Can open"
                  options={['Everyone on the team', ...teammates.map((t) => t.name)]}
                  chosen={folder.access === 'team' ? ['Everyone on the team'] : folder.access}
                  onToggle={(p) => {
                    if (p === 'Everyone on the team')
                      return setAccess(folder.id, folder.access === 'team' ? [me.name] : 'team');
                    const now = folder.access === 'team' ? [me.name] : folder.access;
                    setAccess(folder.id, now.includes(p) ? now.filter((x) => x !== p) : [...now, p]);
                  }}
                />
                <Text size={type.label} color={colors.secondary}>
                  You made this folder, so you decide. You can always open it yourself.
                </Text>
              </>
            ) : (
              <View style={styles.locked}>
                <Lock size={15} color={colors.secondary} />
                <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
                  {accessLine(folder)}. Only {folder.madeBy} or an Admin can change this.
                </Text>
              </View>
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
        <Chips
          label="Can open"
          options={teammates.map((t) => t.name)}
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
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: 'rgba(220,38,38,0.35)',
  },
  locked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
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
