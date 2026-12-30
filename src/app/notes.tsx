import { useRouter } from 'expo-router';
import { CircleCheck, Hourglass, NotebookPen, Sparkles, Undo2 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Badge, Group, ListRow, SectionLabel } from '@/components/List';
import { GlassTile, Message, Screen, Stats, StatusTag, Text } from '@/components/ui';
import { Rise } from '@/components/visit';
import { noteStatusLabel, noteStatusTone, type NoteStatus } from '@/data/assistant';
import { formatRange, formatShortDay, type Visit } from '@/data/mock';
import { useStore } from '@/store';
import { colors, type } from '@/theme';

/**
 * Every visit note in one place: the ones still to write, the ones the supervising nurse sent
 * back, the ones waiting for review and the ones approved. Opening one leads to the note itself,
 * with the notes assistant, the nurse's feedback and the note's history.
 */
export default function Notes() {
  const router = useRouter();
  const { visits, notesToWrite, noteRecords } = useStore();
  const withStatus = (s: NoteStatus) => visits.filter((v) => noteRecords[v.id]?.status === s).reverse();
  const returned = withStatus('returned');
  const waiting = withStatus('submitted');
  const approved = withStatus('approved');
  const open = (v: Visit) => router.navigate({ pathname: '/visit-notes/[id]', params: { id: v.id } });

  const hero = (
    <Stats style={styles.tiles}>
      <GlassTile
        label="To write"
        value={String(notesToWrite.length)}
        line="Visits"
        color={notesToWrite.length ? '#FFD9A0' : colors.mint}
      />
      <GlassTile
        label="Returned"
        value={String(returned.length)}
        line="To fix"
        color={returned.length ? '#FFD9A0' : colors.mint}
      />
      <GlassTile label="Approved" value={String(approved.length)} line="By the nurse" />
    </Stats>
  );

  const rows = (
    list: Visit[],
    icon: typeof NotebookPen,
    tone: 'amber' | 'purple' | 'blue' | 'green',
    line: (v: Visit) => string,
  ) => (
    <Group>
      {list.map((v) => {
        const status = noteRecords[v.id]?.status;
        return (
          <ListRow
            key={v.id}
            left={<Badge icon={icon} tone={tone} />}
            title={v.client}
            line={line(v)}
            right={status === 'draft' ? <StatusTag label={noteStatusLabel.draft} tone={noteStatusTone.draft} /> : null}
            label={`${v.client}, ${line(v)}. Open the note`}
            onPress={() => open(v)}
          />
        );
      })}
    </Group>
  );
  const when = (v: Visit) => `${formatShortDay(v.day)} · ${v.daily ? 'Daily log' : formatRange(v)}`;
  const nothing = !notesToWrite.length && !returned.length && !waiting.length && !approved.length;

  return (
    <Screen back eyebrow="Notes assistant" title="Visit notes" art="bloom" hero={hero}>
      <View style={styles.tip}>
        <Sparkles size={16} color={colors.tealDark} />
        <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
          Type or say what happened. The assistant sorts it, tidies the wording and checks what is missing. You read it
          and send it.
        </Text>
      </View>

      {nothing ? (
        <Message icon={CircleCheck} tone="green" title="All notes are written" line="Nothing is waiting for you." />
      ) : null}

      {returned.length ? (
        <Rise style={styles.stack}>
          <SectionLabel>Returned to you</SectionLabel>
          {rows(
            returned,
            Undo2,
            'amber',
            (v) => `${when(v)} · ${noteRecords[v.id]?.feedback?.from ?? 'Your supervisor'} asked for changes`,
          )}
        </Rise>
      ) : null}
      {notesToWrite.length ? (
        <Rise order={1} style={styles.stack}>
          <SectionLabel>To write</SectionLabel>
          {rows(notesToWrite, NotebookPen, 'purple', when)}
        </Rise>
      ) : null}
      {waiting.length ? (
        <Rise order={2} style={styles.stack}>
          <SectionLabel>Waiting for review</SectionLabel>
          {rows(waiting, Hourglass, 'blue', when)}
        </Rise>
      ) : null}
      {approved.length ? (
        <Rise order={3} style={styles.stack}>
          <SectionLabel>Approved</SectionLabel>
          {rows(approved, CircleCheck, 'green', when)}
        </Rise>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tiles: { marginTop: 18 },
  stack: { gap: 10 },
  tip: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.tealSoft },
});
