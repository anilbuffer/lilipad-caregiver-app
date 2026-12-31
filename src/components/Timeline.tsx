import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from 'lucide-react-native';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { SyncTag } from '@/components/Sync';
import { softWhite, StatusTag, Tap, Text } from '@/components/ui';
import { asHours, Avatar, Rise } from '@/components/visit';
import { formatRange, formatTime, statusLabel, statusTone, type Visit } from '@/data/mock';
import { colors, headerGradient, radius, shadow, tones, type } from '@/theme';

export const isVisitDone = (v: Visit) => !!v.clockOut || v.status === 'logged';
export const isVisitProblem = (v: Visit) => v.status === 'missing_clock_out' || v.status === 'no_clock_in';

/**
 * A day from top to bottom: each visit at its time, with the free time between two visits. Used for
 * today on Home and for each day on the Schedule tab, so both read the same way.
 */
export function DayTimeline({ visits, onOpen }: { visits: Visit[]; onOpen: (visit: Visit) => void }) {
  return (
    <View>
      {visits.map((v, i) => {
        const before = visits[i - 1];
        const gap = before && !v.daily && !before.daily ? v.start - before.end : 0;
        return (
          <Fragment key={v.id}>
            {gap > 0 ? (
              <View style={styles.gap}>
                <View style={styles.gapRail}>
                  <View style={styles.gapDot} />
                  <View style={styles.gapDot} />
                  <View style={styles.gapDot} />
                </View>
                <Text size={type.label} color={colors.secondary}>
                  {asHours(gap)} between visits
                </Text>
              </View>
            ) : null}
            {before && gap <= 0 ? <View style={{ height: 10 }} /> : null}
            <Rise order={i}>
              <DayVisit visit={v} onOpen={() => onOpen(v)} />
            </Rise>
          </Fragment>
        );
      })}
    </View>
  );
}

/**
 * One visit on the day's timeline: when it starts on the left, and the visit as a card. The visit
 * happening now is the dark card, so it is the first thing seen.
 */
function DayVisit({ visit: v, onOpen }: { visit: Visit; onOpen: () => void }) {
  const live = v.status === 'in_progress';
  const tone = tones[statusTone[v.status]];
  const [clock, half] = formatTime(v.start).split(' ');
  return (
    <View style={styles.row}>
      <View style={styles.time}>
        <Text weight="bold" size={type.cardTitle} color={colors.header} style={styles.number}>
          {v.daily ? 'All' : clock}
        </Text>
        <Text weight="medium" size={type.label} color={colors.secondary}>
          {v.daily ? 'day' : half}
        </Text>
        <View style={[styles.rail, { backgroundColor: live ? colors.teal : tone.edge }]} />
      </View>
      <Tap
        onPress={onOpen}
        accessibilityLabel={`${v.client}, ${v.service}, ${formatRange(v)}, ${statusLabel[v.status]}`}
        style={[styles.visit, live && styles.visitLive]}
        pressedStyle={live ? { opacity: 0.94 } : { backgroundColor: colors.tealRow }}>
        {live ? <LinearGradient {...headerGradient} style={StyleSheet.absoluteFill} pointerEvents="none" /> : null}
        <View style={styles.visitTop}>
          <Avatar name={v.client} size={42} />
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.visitLine}>
              <Text
                weight="semibold"
                size={type.cardTitle}
                color={live ? colors.white : colors.text}
                style={{ flex: 1 }}
                numberOfLines={1}>
                {v.client}
              </Text>
              <ChevronRight size={18} color={live ? colors.mint : colors.tealDark} strokeWidth={2.2} />
            </View>
            {/* The state moves to its own line when the two do not fit side by side. */}
            <View style={[styles.visitLine, { flexWrap: 'wrap' }]}>
              <Text
                size={type.helper}
                color={live ? softWhite : colors.secondary}
                style={[styles.number, { flexGrow: 1 }]}>
                {v.daily ? 'Daily log' : `Until ${formatTime(v.end)} · ${asHours(v.end - v.start)}`}
              </Text>
              {live ? (
                <View style={styles.liveTag}>
                  <View style={styles.liveDot} />
                  <Text weight="semibold" size={type.label} color={colors.mint}>
                    Now
                  </Text>
                </View>
              ) : (
                <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
              )}
            </View>
          </View>
        </View>
        {v.pendingSync ? <SyncTag pending /> : null}
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  number: { fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: 10 },
  time: { width: 44, alignItems: 'center', paddingTop: 12 },
  rail: { flex: 1, width: 3, marginTop: 7, borderRadius: 2, opacity: 0.55 },
  gap: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 34 },
  gapRail: { width: 44, alignItems: 'center', gap: 4 },
  gapDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#B9C8C4' },
  visit: {
    flex: 1,
    gap: 11,
    padding: 13,
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  visitLive: { borderColor: 'transparent', boxShadow: '0 14px 28px -12px rgba(11,59,60,0.55)' },
  visitTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  visitLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveTag: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(94,224,181,0.16)',
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.mint },
});
