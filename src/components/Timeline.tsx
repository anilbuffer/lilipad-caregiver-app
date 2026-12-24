import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Chevron } from '@/components/List';
import { SyncTag } from '@/components/Sync';
import { Tap, Text } from '@/components/ui';
import { formatRange, formatTime, statusLabel, statusTone, type Visit } from '@/data/mock';
import { colors, shadow, tones, type } from '@/theme';

export const isVisitDone = (v: Visit) => !!v.clockOut || v.status === 'logged';
export const isVisitProblem = (v: Visit) => v.status === 'missing_clock_out' || v.status === 'no_clock_in';

/**
 * One visit on a day's timeline: the start time, a mark on the rail, and the visit as a card.
 * Used for today's visits on Home and for each day on the Schedule tab, so both read the same way.
 */
export function TimelineStep({ visit: v, last, onOpen }: { visit: Visit; last: boolean; onOpen: () => void }) {
  const live = v.status === 'in_progress';
  const problem = isVisitProblem(v);
  const done = isVisitDone(v) && !problem;
  const plain = v.status === 'scheduled';
  const [time, half] = formatTime(v.start).split(' ');
  return (
    <View style={styles.step}>
      <View style={styles.time}>
        <Text weight="bold" size={type.helper} color={colors.text}>
          {v.daily ? 'All day' : time}
        </Text>
        {v.daily ? null : (
          <Text weight="medium" size={12} color={colors.secondary}>
            {half}
          </Text>
        )}
      </View>
      <View style={styles.rail}>
        <View style={[styles.mark, done && styles.markDone, live && styles.markLive, problem && styles.markProblem]}>
          {done ? <Check size={11} color={colors.white} strokeWidth={3.5} /> : null}
          {live ? <View style={styles.markDot} /> : null}
        </View>
        {last ? null : <View style={styles.railLine} />}
      </View>
      <Tap
        onPress={onOpen}
        accessibilityLabel={`${v.client}, ${formatRange(v)}, ${statusLabel[v.status]}`}
        style={[styles.card, live && styles.cardLive, !last && { marginBottom: 12 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text weight="semibold" size={16} color={colors.text} numberOfLines={1}>
            {v.client}
          </Text>
          <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
            {v.service}
          </Text>
          {/* The planned hours, then how the visit stands when there is something to say. */}
          {v.daily && plain ? null : (
            <View style={styles.facts}>
              {v.daily ? null : (
                <Text weight="semibold" size={type.label} color={colors.body}>
                  {formatRange(v)}
                </Text>
              )}
              {plain ? null : (
                <Text weight="semibold" size={type.label} color={tones[statusTone[v.status]].fg}>
                  {statusLabel[v.status]}
                </Text>
              )}
            </View>
          )}
        </View>
        {v.pendingSync ? <SyncTag pending /> : null}
        <Chevron />
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', alignItems: 'stretch' },
  // The hours and the status sit side by side, and the status drops under the hours on a narrow phone.
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 1, marginTop: 2 },
  time: { width: 50, paddingTop: 16, alignItems: 'flex-end' },
  rail: { width: 34, alignItems: 'center', paddingTop: 16 },
  mark: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    backgroundColor: colors.page,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markDone: { borderColor: colors.teal, backgroundColor: colors.teal },
  markLive: { borderColor: colors.teal, backgroundColor: colors.white },
  markProblem: { borderColor: '#F0A64A', backgroundColor: '#FEF6E7' },
  markDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.teal },
  railLine: { flex: 1, width: 2, borderRadius: 1, backgroundColor: '#DCE5E3', marginTop: 4, marginBottom: -12 },
  card: {
    flex: 1,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  cardLive: { borderColor: colors.teal },
});
