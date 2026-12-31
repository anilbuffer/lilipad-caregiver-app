import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FLOAT } from '@/components/List';
import { Tap, Text } from '@/components/ui';
import { sameDay } from '@/data/mock';
import { colors, type } from '@/theme';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * One month as a grid, to pick a single day. Only the days `can` allows may be picked; days in
 * `marked` carry a dot (for example: days with a visit).
 */
export function MonthPicker({
  today,
  value,
  onPick,
  can,
  marked,
}: {
  today: Date;
  value: Date | null;
  onPick: (day: Date) => void;
  can: (day: Date) => boolean;
  marked?: (day: Date) => boolean;
}) {
  // Opens on the first month that has a day to pick, so the last days of a month do not show a dead grid.
  const [shift, setShift] = useState(() => {
    for (let m = 0; m <= 2; m++) {
      const days = new Date(today.getFullYear(), today.getMonth() + m + 1, 0).getDate();
      for (let d = 1; d <= days; d++) if (can(new Date(today.getFullYear(), today.getMonth() + m, d))) return m;
    }
    return 0;
  });
  const first = new Date(today.getFullYear(), today.getMonth() + shift, 1);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  // Weeks start on Monday.
  const lead = (first.getDay() + 6) % 7;
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: count }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <Tap
          onPress={() => setShift(shift - 1)}
          disabled={shift === 0}
          accessibilityLabel="Previous month"
          style={[styles.arrow, shift === 0 && { opacity: 0.3 }]}>
          <ChevronLeft size={18} color={colors.tealDark} strokeWidth={2.4} />
        </Tap>
        <Text weight="bold" size={type.cardTitle} color={colors.text} style={{ flex: 1, textAlign: 'center' }}>
          {MONTHS[first.getMonth()]} {first.getFullYear()}
        </Text>
        <Tap
          onPress={() => setShift(shift + 1)}
          disabled={shift >= 2}
          accessibilityLabel="Next month"
          style={[styles.arrow, shift >= 2 && { opacity: 0.3 }]}>
          <ChevronRight size={18} color={colors.tealDark} strokeWidth={2.4} />
        </Tap>
      </View>
      <View style={styles.row}>
        {DAYS.map((d, i) => (
          <Text key={i} weight="semibold" size={type.label} color={colors.secondary} style={styles.cellText}>
            {d}
          </Text>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, w) => (
        <View key={w} style={styles.row}>
          {cells.slice(w * 7, w * 7 + 7).map((d, i) => {
            if (!d) return <View key={i} style={styles.cell} />;
            const ok = can(d);
            const on = !!value && sameDay(value, d);
            return (
              <Tap
                key={i}
                onPress={() => onPick(d)}
                disabled={!ok}
                accessibilityRole="radio"
                accessibilityState={{ selected: on, disabled: !ok }}
                accessibilityLabel={`${MONTHS[d.getMonth()]} ${d.getDate()}${ok ? '' : ', not available'}`}
                style={styles.cell}>
                <View style={[styles.day, on && styles.dayOn, sameDay(d, today) && !on && styles.dayToday]}>
                  <Text
                    weight={ok ? 'semibold' : 'regular'}
                    size={type.body}
                    color={on ? colors.white : ok ? colors.text : colors.empty}>
                    {d.getDate()}
                  </Text>
                  {marked?.(d) ? <View style={[styles.dot, on && { backgroundColor: colors.white }]} /> : null}
                </View>
              </Tap>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: 10,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  cell: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  cellText: { flex: 1, textAlign: 'center', paddingVertical: 4 },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.teal },
  dayToday: { borderWidth: 1.5, borderColor: colors.teal },
  dot: { position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.teal },
});
