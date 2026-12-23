import { CalendarX2, Clock, MapPin } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card, Divider, GlassTile, Message, Screen, softWhite, StatusTag, Text } from '@/components/ui';
import {
  addDays,
  formatRange,
  formatShortDay,
  sameDay,
  startOfWeek,
  statusLabel,
  statusTone,
  type Visit,
} from '@/data/mock';
import { useStore } from '@/store';
import { colors, radius, shadow, space, type } from '@/theme';

type Week = 'this' | 'next';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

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

  // The week at a glance, on the dark teal picture.
  const hero = (
    <>
      <View style={styles.tabs} accessibilityRole="tablist">
        <WeekTab label="This week" count={thisWeek.length} active={week === 'this'} onPress={() => setWeek('this')} />
        <WeekTab label="Next week" count={nextWeek.length} active={week === 'next'} onPress={() => setWeek('next')} />
      </View>

      {/* Seven days: today is the white one, and a dot marks each day with a visit. */}
      <View style={styles.strip}>
        {WEEKDAYS.map((name, i) => {
          const day = addDays(monday, i);
          const isToday = sameDay(day, today);
          const busy = visits.some((v) => sameDay(v.day, day));
          return (
            <View
              key={name}
              style={[styles.stripDay, isToday && styles.stripToday]}
              accessibilityLabel={`${name} ${day.getDate()}${isToday ? ', today' : ''}${busy ? ', has visits' : ''}`}>
              <Text weight="semibold" size={11} color={isToday ? colors.tealDark : softWhite} style={styles.caps}>
                {name}
              </Text>
              <Text weight="bold" size={17} color={isToday ? colors.header : colors.white}>
                {day.getDate()}
              </Text>
              <View
                style={[styles.stripDot, busy && { backgroundColor: isToday ? colors.teal : colors.mint }]}
              />
            </View>
          );
        })}
      </View>

      <View style={styles.tiles}>
        <GlassTile label="Visits" value={String(visits.length)} line={week === 'this' ? 'This week' : 'Next week'} />
        <GlassTile label="Hours" value={`${hours}h`} line="Scheduled" />
        <GlassTile label="Clients" value={String(clients)} line="You care for" />
      </View>
    </>
  );

  return (
    <Screen
      eyebrow={`${formatShortDay(monday)} – ${formatShortDay(sunday)}, ${sunday.getFullYear()}`}
      title="My Schedule"
      hero={hero}>
      {days.length === 0 ? (
        <Message icon={CalendarX2} tone="grey" title="No visits" line="Nothing is scheduled for this week." />
      ) : null}

      {/* One card per day: the date on the left, that day's visits on the right. */}
      {days.map(({ day, visits: list }) => {
        const isToday = sameDay(day, today);
        return (
          <Card key={day.toISOString()} style={[styles.day, isToday && styles.dayToday]}>
            <View style={[styles.date, isToday && { backgroundColor: colors.teal }]}>
              <Text weight="bold" size={11} color={isToday ? colors.white : colors.tealDark} style={styles.caps}>
                {WEEKDAYS[(day.getDay() + 6) % 7]}
              </Text>
              <Text weight="bold" size={24} color={isToday ? colors.white : colors.header}>
                {day.getDate()}
              </Text>
              {isToday ? (
                <Text weight="semibold" size={10} color={colors.white} style={styles.caps}>
                  Today
                </Text>
              ) : null}
            </View>

            <View style={styles.visits}>
              {list.map((v, i) => (
                <View key={v.id}>
                  {i > 0 ? <Divider /> : null}
                  <View style={[styles.visit, i > 0 && { paddingTop: 14 }, i < list.length - 1 && { paddingBottom: 14 }]}>
                    <Text weight="bold" size={17} color={colors.text}>
                      {v.client}
                    </Text>
                    <View style={styles.line}>
                      <Clock size={14} color={colors.secondary} />
                      <Text weight="semibold" size={type.helper} color={colors.body}>
                        {formatRange(v)}
                      </Text>
                    </View>
                    <View style={styles.line}>
                      <MapPin size={14} color={colors.secondary} />
                      <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
                        {v.service}
                      </Text>
                    </View>
                    <View style={styles.tag}>
                      <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </Card>
        );
      })}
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
      style={[styles.tab, active && styles.tabActive]}>
      <Text weight="semibold" size={type.body} color={active ? colors.header : 'rgba(255,255,255,0.8)'}>
        {label}
      </Text>
      <View style={[styles.count, { backgroundColor: active ? colors.tealSoft : 'rgba(255,255,255,0.16)' }]}>
        <Text weight="semibold" size={type.label} color={active ? colors.tealDark : colors.white}>
          {count}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // A two-part switch on the dark picture: the chosen week is a white pill on a glass track.
  tabs: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    marginTop: 18,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  tab: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.control,
  },
  tabActive: { backgroundColor: colors.white, boxShadow: shadow.card },
  count: { borderRadius: radius.tag, paddingHorizontal: 8, paddingVertical: 1 },
  caps: { textTransform: 'uppercase', letterSpacing: 0.8 },

  strip: { flexDirection: 'row', gap: 6, marginTop: 10 },
  stripDay: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  stripToday: { backgroundColor: colors.white, borderColor: colors.white, boxShadow: shadow.dark },
  stripDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'transparent' },
  tiles: { flexDirection: 'row', gap: 8, marginTop: 10 },

  day: { flexDirection: 'row', gap: 14, padding: 14 },
  dayToday: { borderColor: colors.teal, borderWidth: 1.5, padding: 13.5 },
  date: {
    width: 62,
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 1,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: colors.tealSoft,
  },
  visits: { flex: 1 },
  visit: { gap: 5, paddingVertical: 2, paddingRight: space.card - 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tag: { alignSelf: 'flex-start', marginTop: 4 },
});
