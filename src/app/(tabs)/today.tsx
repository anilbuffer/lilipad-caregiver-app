import { useRouter } from 'expo-router';
import { CircleCheck, Clock, MapPin, Sparkles, Square } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  Button,
  Card,
  CardHeader,
  Divider,
  Message,
  NumberTile,
  PageTitle,
  Screen,
  StatusTag,
  Text,
} from '@/components/ui';
import { caregiver, formatDay, formatRange, formatTime, statusLabel, statusTone } from '@/data/mock';
import { useStore } from '@/store';
import { colors, space, touch, type } from '@/theme';

export default function Today() {
  const router = useRouter();
  const { today, todayVisits, nextVisit, notesToWrite, timesToFix, clockOut } = useStore();
  const [clockedOutAt, setClockedOutAt] = useState<string | null>(null);

  return (
    <Screen>
      <PageTitle title={`Good day, ${caregiver.firstName}`} chip={formatDay(today)} />

      <View style={styles.tiles}>
        <NumberTile
          label="Visits today"
          value={String(todayVisits.length)}
          line={todayVisits[0]?.client ?? 'No visits'}
          tone="blue"
        />
        <NumberTile
          label="Next visit"
          value={nextVisit ? formatDay(nextVisit.day) : '—'}
          line={nextVisit ? `${formatTime(nextVisit.start)} · ${nextVisit.client}` : 'Nothing scheduled'}
          tone="purple"
          onPress={() => router.navigate('/schedule')}
        />
      </View>
      <View style={styles.tiles}>
        <NumberTile
          label="Notes to write"
          value={String(notesToWrite.length)}
          line={notesToWrite.length ? 'Write them today' : 'All written'}
          tone={notesToWrite.length ? 'amber' : 'green'}
          onPress={() => router.navigate('/notes')}
        />
        <NumberTile
          label="Times to fix"
          value={String(timesToFix.length)}
          line={timesToFix.length ? 'Missing clock-out' : 'Nothing to fix'}
          tone={timesToFix.length ? 'red' : 'green'}
          onPress={() => router.navigate('/time-corrections')}
        />
      </View>

      {clockedOutAt ? (
        <Message
          icon={CircleCheck}
          tone="green"
          title={`Clocked out at ${clockedOutAt}`}
          line="Now write the care note for this visit."
        />
      ) : null}

      <Card>
        <CardHeader title="Today's visits" link="My schedule" onLink={() => router.navigate('/schedule')} />
        <Divider />
        {todayVisits.length === 0 ? (
          <Text size={type.body} color={colors.secondary} style={styles.emptyRow}>
            No visits today.
          </Text>
        ) : null}
        {todayVisits.map((v, i) => (
          <View key={v.id}>
            {i > 0 ? <Divider /> : null}
            <View style={styles.visit}>
              <View style={styles.visitTop}>
                <Text weight="semibold" size={type.cardTitle} color={colors.text} style={{ flex: 1 }}>
                  {v.client}
                </Text>
                <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
              </View>
              <View style={styles.visitLine}>
                <MapPin size={15} color={colors.secondary} />
                <Text size={type.body} color={colors.secondary} style={{ flex: 1 }}>
                  {v.service}
                </Text>
              </View>
              <View style={styles.visitLine}>
                <Clock size={15} color={colors.secondary} />
                <Text size={type.body} color={colors.secondary} style={{ flex: 1 }}>
                  {formatRange(v)}
                </Text>
              </View>
              {v.clockIn ? (
                <Text size={type.helper} color={colors.secondary}>
                  Clocked in {v.clockIn}
                  {v.clockOut ? ` · out ${v.clockOut}` : ''}
                </Text>
              ) : (
                <Text size={type.helper} color={colors.secondary}>
                  Clock in from the EVV app when you arrive.
                </Text>
              )}
              {v.status === 'in_progress' ? (
                <Button
                  label="Clock out"
                  kind="danger"
                  icon={Square}
                  onPress={() => setClockedOutAt(clockOut(v.id))}
                  style={{ marginTop: 8 }}
                />
              ) : null}
            </View>
          </View>
        ))}
      </Card>

      <Card>
        <CardHeader title="Notes still to write" link="Write a note" onLink={() => router.navigate('/notes')} />
        <Divider />
        {notesToWrite.length === 0 ? (
          <Text size={type.body} color={colors.secondary} style={styles.emptyRow}>
            All your notes are written.
          </Text>
        ) : null}
        {notesToWrite.map((v, i) => (
          <View key={v.id}>
            {i > 0 ? <Divider /> : null}
            <Pressable
              onPress={() => router.navigate({ pathname: '/notes', params: { visit: v.id } })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.noteRow, pressed && { backgroundColor: colors.tealRow }]}>
              <Sparkles size={18} color={colors.teal} />
              <View style={{ flex: 1 }}>
                <Text weight="semibold" size={type.body} color={colors.text}>
                  {v.client}
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {formatDay(v.day)} · {v.service}
                </Text>
              </View>
            </Pressable>
          </View>
        ))}
      </Card>

      {timesToFix.length ? (
        <Button
          label={`Fix ${timesToFix.length} missing clock-out`}
          icon={Clock}
          onPress={() => router.navigate('/time-corrections')}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: space.gap },
  visit: { padding: space.card, gap: 6 },
  visitTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  visitLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.card, minHeight: touch + 8, paddingVertical: 8 },
  emptyRow: { padding: space.card },
});
