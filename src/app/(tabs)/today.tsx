import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { CalendarClock, ChevronRight, CircleCheck, Clock, MapPin, Sparkles, Square } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  Button,
  Card,
  CardHeader,
  Divider,
  GlassTile,
  Message,
  Screen,
  StatusTag,
  Tap,
  Text,
} from '@/components/ui';
import { formatDay, formatRange, formatTime, statusLabel, statusTone } from '@/data/mock';
import { useStore } from '@/store';
import { colors, shadow, space, touch, type } from '@/theme';

const gold = '#FFD9A0';

export default function Today() {
  const router = useRouter();
  const { today, todayVisits, nextVisit, notesToWrite, timesToFix, clockOut } = useStore();
  const [clockedOutAt, setClockedOutAt] = useState<string | null>(null);

  const count = todayVisits.length;
  const first = todayVisits[0];

  // The day at a glance, on the dark teal picture.
  const hero = (
    <>
      {/* The next visit is the one white card on the picture, so it is the first thing seen. */}
      <Tap onPress={() => router.navigate('/schedule')} style={styles.next}>
        <LinearGradient colors={['#22CFA8', colors.teal]} style={styles.nextIcon}>
          <CalendarClock size={22} color={colors.white} />
        </LinearGradient>
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="bold" size={11} color={colors.tealDark} style={styles.caps}>
            Next visit
          </Text>
          <Text weight="bold" size={19} color={colors.text} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {nextVisit ? `${formatDay(nextVisit.day)} · ${formatTime(nextVisit.start)}` : 'Nothing scheduled'}
          </Text>
          {nextVisit ? (
            <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
              {nextVisit.client}
            </Text>
          ) : null}
        </View>
        <View style={styles.nextGo}>
          <ChevronRight size={18} color={colors.tealDark} />
        </View>
      </Tap>

      <View style={styles.glassRow}>
        <GlassTile
          label="Notes to write"
          value={String(notesToWrite.length)}
          line={notesToWrite.length ? 'Write them today' : 'All written'}
          color={notesToWrite.length ? gold : colors.mint}
          onPress={() => router.navigate('/notes')}
        />
        <GlassTile
          label="Times to fix"
          value={String(timesToFix.length)}
          line={timesToFix.length ? 'Missing clock-out' : 'Nothing to fix'}
          color={timesToFix.length ? '#FFB199' : colors.mint}
          onPress={() => router.navigate('/time-corrections')}
        />
      </View>
    </>
  );

  return (
    <Screen
      eyebrow={formatDay(today)}
      title={count ? `${count} ${count === 1 ? 'visit' : 'visits'} today` : 'No visits today'}
      intro={first ? `${first.client} · ${formatRange(first)}` : undefined}
      hero={hero}>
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
                <Text weight="bold" size={19} color={colors.text} style={{ flex: 1 }}>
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
              <View style={styles.clockNote}>
                <Text size={type.helper} color={colors.tealDark}>
                  {v.clockIn
                    ? `Clocked in ${v.clockIn}${v.clockOut ? ` · out ${v.clockOut}` : ''}`
                    : 'Clock in from the EVV app when you arrive.'}
                </Text>
              </View>
              {v.status === 'in_progress' ? (
                <Button
                  label="Clock out"
                  kind="danger"
                  icon={Square}
                  onPress={() => setClockedOutAt(clockOut(v.id))}
                  style={{ marginTop: 6 }}
                />
              ) : null}
            </View>
          </View>
        ))}
      </Card>

      <Card style={{ overflow: 'hidden' }}>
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
              <View style={styles.noteIcon}>
                <Sparkles size={18} color={colors.teal} />
              </View>
              <View style={{ flex: 1 }}>
                <Text weight="semibold" size={type.body} color={colors.text}>
                  {v.client}
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {formatDay(v.day)} · {v.service}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.empty} />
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
  caps: { textTransform: 'uppercase', letterSpacing: 1.4 },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    marginTop: 20,
    borderRadius: 24,
    backgroundColor: colors.white,
    boxShadow: shadow.lift,
  },
  nextIcon: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  nextGo: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassRow: { flexDirection: 'row', gap: space.gap, marginTop: 10 },

  visit: { padding: space.card, gap: 7 },
  visitTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  visitLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  clockNote: {
    alignSelf: 'flex-start',
    backgroundColor: colors.tealRow,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 4,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: space.card,
    minHeight: touch + 16,
    paddingVertical: 10,
  },
  noteIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyRow: { padding: space.card },
});
