import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card, NumberTile, PageTitle, Screen, StatusTag, Text } from '@/components/ui';
import {
  addDays,
  formatDay,
  formatRange,
  formatShortDay,
  sameDay,
  startOfWeek,
  statusLabel,
  statusTone,
  type Visit,
} from '@/data/mock';
import { useStore } from '@/store';
import { colors, space, type } from '@/theme';

type Week = 'this' | 'next';

export default function Schedule() {
  const { today, thisWeek, nextWeek } = useStore();
  const [week, setWeek] = useState<Week>('this');

  const visits = week === 'this' ? thisWeek : nextWeek;
  const monday = addDays(startOfWeek(today), week === 'this' ? 0 : 7);
  const sunday = addDays(monday, 6);

  const days = useMemo(() => {
    const groups: { day: Date; visits: Visit[] }[] = [];
    for (const v of visits) {
      const last = groups[groups.length - 1];
      if (last && sameDay(last.day, v.day)) last.visits.push(v);
      else groups.push({ day: v.day, visits: [v] });
    }
    return groups;
  }, [visits]);

  const hours = visits.reduce((sum, v) => sum + (v.end - v.start) / 60, 0);
  const clients = new Set(visits.map((v) => v.client)).size;

  return (
    <Screen>
      <PageTitle title="My Schedule" chip={`${formatShortDay(monday)} – ${formatShortDay(sunday)}, ${sunday.getFullYear()}`} />

      <View style={styles.tabs} accessibilityRole="tablist">
        <WeekTab label="This week" count={thisWeek.length} active={week === 'this'} onPress={() => setWeek('this')} />
        <WeekTab label="Next week" count={nextWeek.length} active={week === 'next'} onPress={() => setWeek('next')} />
      </View>

      <View style={styles.tiles}>
        <NumberTile label="Visits" value={String(visits.length)} line={week === 'this' ? 'This week' : 'Next week'} tone="blue" />
        <NumberTile label="Hours" value={`${hours}h`} line="Scheduled" tone="teal" />
        <NumberTile label="Clients" value={String(clients)} line="You care for" tone="purple" />
      </View>

      <Card style={{ overflow: 'hidden' }}>
        {days.map(({ day, visits: list }) => {
          const isToday = sameDay(day, today);
          return (
            <View key={day.toISOString()}>
              <View style={[styles.dayHeader, isToday && { backgroundColor: colors.tealSoft }]}>
                <Text
                  weight="semibold"
                  size={type.label}
                  color={isToday ? colors.tealDark : colors.secondary}
                  style={styles.caps}>
                  {formatDay(day)}
                  {isToday ? ' · Today' : ''}
                </Text>
              </View>
              {list.map((v, i) => (
                <View key={v.id} style={[styles.row, i > 0 && styles.rowLine]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text weight="semibold" size={type.body} color={colors.text}>
                      {formatRange(v)}
                    </Text>
                    <Text size={type.helper} color={colors.secondary}>
                      {v.client} · {v.service}
                    </Text>
                  </View>
                  <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
                </View>
              ))}
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}

function WeekTab({
  label,
  count,
  active,
  onPress,
}: {
  label: string;
  count: number;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      style={[styles.tab, active && { borderBottomColor: colors.teal }]}>
      <Text weight="semibold" size={type.body} color={active ? colors.tealDark : colors.secondary}>
        {label}
      </Text>
      <View style={[styles.count, { backgroundColor: active ? colors.tealSoft : colors.line }]}>
        <Text weight="semibold" size={type.label} color={active ? colors.tealDark : colors.secondary}>
          {count}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  count: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 1 },
  tiles: { flexDirection: 'row', gap: space.gap },
  dayHeader: { backgroundColor: colors.fill, paddingHorizontal: space.card, paddingVertical: 8 },
  caps: { textTransform: 'uppercase', letterSpacing: 0.4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.card, paddingVertical: 12, minHeight: 60 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.line },
});
