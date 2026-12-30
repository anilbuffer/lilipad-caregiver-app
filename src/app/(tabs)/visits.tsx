import { useRouter } from 'expo-router';
import { CircleCheck, ClipboardPen, FileWarning, Hourglass, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CareArt } from '@/components/Art';
import { isVisitDone } from '@/components/Timeline';
import { FadeIn, GlassTile, GoChevrons, Screen, Stats, StatusTag, Tap, Text } from '@/components/ui';
import { useNowMinutes, VisitTicket } from '@/components/visit';
import { formatDay, statusLabel, type Visit } from '@/data/mock';
import { useStore } from '@/store';
import { colors, tones, type } from '@/theme';
import { chartingDaysLeft, chartingLine, docsMissing, hoursWorked } from '@/visitRules';

type Tab = 'finish' | 'upcoming' | 'done';

/**
 * Every visit as a record: the ones whose paperwork is not finished first, then what is coming
 * up, then what is completed. The Schedule tab answers "when"; this tab answers "is it done".
 */
export default function Visits() {
  const router = useRouter();
  const { visits, thisWeek, today } = useStore();
  const now = useNowMinutes();

  const toFinish = visits.filter((v) => docsMissing(v).length);
  const upcoming = visits.filter((v) => v.day >= today && (v.status === 'scheduled' || v.callOff)).slice(0, 10);
  // Newest first, with nothing still owed.
  const completed = visits.filter((v) => isVisitDone(v) && !docsMissing(v).length).reverse();
  const weekDone = thisWeek.filter(isVisitDone).length;
  const weekHours = hoursWorked(thisWeek, now, today);

  const [tab, setTab] = useState<Tab>(toFinish.length ? 'finish' : 'upcoming');
  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: 'finish', label: 'To finish', count: toFinish.length },
    { key: 'upcoming', label: 'Upcoming', count: upcoming.length },
    { key: 'done', label: 'Completed', count: completed.length },
  ];
  const list = tab === 'finish' ? toFinish : tab === 'upcoming' ? upcoming : completed;
  const open = (id: string) => router.navigate({ pathname: '/visit/[id]', params: { id } });

  const hero = (
    <>
      <Stats style={styles.tiles}>
        <GlassTile label="Completed" value={String(weekDone)} line="This week" icon={CircleCheck} />
        <GlassTile
          label="To finish"
          value={String(toFinish.length)}
          line={toFinish.length ? 'Records' : 'All done'}
          icon={ClipboardPen}
          color={toFinish.length ? '#FFD9A0' : colors.mint}
        />
        <GlassTile label="Hours" value={String(weekHours)} line="This week" icon={Hourglass} />
      </Stats>
      <View style={styles.tabs} accessibilityRole="tablist">
        {tabs.map((t) => {
          const on = t.key === tab;
          return (
            <Tap
              key={t.key}
              onPress={() => setTab(t.key)}
              accessibilityRole="tab"
              accessibilityLabel={`${t.label}, ${t.count}`}
              accessibilityState={{ selected: on }}
              style={[styles.tab, on && styles.tabOn]}>
              <Text weight="semibold" size={type.helper} color={on ? colors.header : 'rgba(255,255,255,0.86)'}>
                {t.label}
              </Text>
            </Tap>
          );
        })}
      </View>
    </>
  );

  const say =
    tab === 'finish'
      ? toFinish.length
        ? `${toFinish.length} ${toFinish.length === 1 ? 'visit needs' : 'visits need'} finishing.`
        : 'Every record is finished.'
      : tab === 'upcoming'
        ? upcoming.length
          ? `${upcoming.length} visits coming up.`
          : 'Nothing coming up.'
        : `${completed.length} visits completed.`;
  const hint =
    tab === 'finish'
      ? toFinish.length
        ? 'Open a visit to add what is missing.'
        : 'Nothing is owed. Thank you.'
      : tab === 'upcoming'
        ? 'Open a visit to clock in or call it off.'
        : 'Finished, with every record in.';

  return (
    <Screen eyebrow="My visits" title="Visits" art="visits" hero={hero}>
      <FadeIn key={tab} soft style={styles.stack}>
        <View style={styles.say}>
          <Text weight="bold" size={16} color={colors.text} style={styles.sayLine}>
            {say}
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            {hint}
          </Text>
        </View>

        {list.length ? (
          list.map((v, i) => <VisitRow key={v.id} visit={v} today={today} order={i} onOpen={() => open(v.id)} />)
        ) : (
          <View style={styles.empty}>
            <CareArt size={110} />
            <Text size={type.body} color={colors.secondary} style={{ textAlign: 'center' }}>
              {tab === 'finish' ? 'You are all caught up.' : 'Nothing to show here yet.'}
            </Text>
          </View>
        )}
      </FadeIn>
    </Screen>
  );
}

/** One visit: who and when, how it stands, and anything still missing from its records. */
function VisitRow({
  visit: v,
  today,
  order,
  onOpen,
}: {
  visit: Visit;
  today: Date;
  order: number;
  onOpen: () => void;
}) {
  const missing = docsMissing(v);
  const left = missing.length ? chartingDaysLeft(v, today) : null;
  return (
    <VisitTicket
      visit={v}
      lead="day"
      order={order}
      onOpen={onOpen}
      label={`${v.client}, ${formatDay(v.day)}, ${statusLabel[v.status]}${
        missing.length ? `. Missing: ${missing.join(', ')}` : ''
      }`}
      aside={
        v.unscheduled || left !== null ? (
          <>
            {v.unscheduled ? (
              <StatusTag
                label={v.unscheduled.approval === 'pending' ? 'Unscheduled · waiting' : 'Unscheduled · approved'}
                tone="amber"
              />
            ) : null}
            {left !== null ? <StatusTag label={chartingLine(left)} tone={left <= 0 ? 'red' : 'amber'} /> : null}
          </>
        ) : null
      }>
      {missing.length ? (
        <View style={styles.missing}>
          <View style={styles.missingTop}>
            <FileWarning size={14} color={tones.amber.fg} />
            <Text weight="semibold" size={12} color={tones.amber.fg} style={{ flex: 1 }}>
              {missing.length} to finish
            </Text>
            <Text weight="semibold" size={12} color={colors.tealDark}>
              Finish now
            </Text>
            <GoChevrons color={colors.tealDark} size={12} />
          </View>
          <View style={styles.chips}>
            {missing.map((m) => (
              <View key={m} style={styles.chip}>
                <Text weight="medium" size={12} color={colors.body}>
                  {m}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {left !== null && left < 0 ? (
        <View style={styles.late}>
          <TriangleAlert size={15} color={tones.red.fg} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            The time to chart this visit has passed. Call the office to add to it.
          </Text>
        </View>
      ) : null}
    </VisitTicket>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  tiles: { marginTop: 18 },
  tabs: {
    flexDirection: 'row',
    padding: 4,
    marginTop: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
  tabOn: { backgroundColor: colors.white, boxShadow: '0 6px 16px rgba(0,0,0,0.22)' },
  say: { gap: 2, marginTop: 2 },
  sayLine: { letterSpacing: -0.4, lineHeight: 23 },
  missing: { padding: 12, gap: 9, borderRadius: 16, backgroundColor: '#FFF8E6' },
  missingTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.white },
  late: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 14,
    backgroundColor: tones.red.bg,
  },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 24 },
});
