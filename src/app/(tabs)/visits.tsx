import { useRouter } from 'expo-router';
import { CircleCheck, ClipboardPen, Clock, FileWarning, Hourglass, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CareArt } from '@/components/Art';
import { Chevron, FLOAT } from '@/components/List';
import { isVisitDone } from '@/components/Timeline';
import { FadeIn, GlassTile, Screen, StatusTag, Tap, Text } from '@/components/ui';
import { Avatar, useNowMinutes } from '@/components/visit';
import { formatDay, formatRange, statusLabel, statusTone, type Visit } from '@/data/mock';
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
      <View style={styles.tiles}>
        <GlassTile label="Completed" value={String(weekDone)} line="This week" icon={CircleCheck} />
        <GlassTile
          label="To finish"
          value={String(toFinish.length)}
          line={toFinish.length ? 'Records' : 'All done'}
          icon={ClipboardPen}
          color={toFinish.length ? '#FFD9A0' : colors.mint}
        />
        <GlassTile label="Hours" value={String(weekHours)} line="This week" icon={Hourglass} />
      </View>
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
    <Screen eyebrow="My visits" title="Visits" art="bloom" hero={hero}>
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
          list.map((v) => <VisitRow key={v.id} visit={v} today={today} onOpen={() => open(v.id)} />)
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
function VisitRow({ visit: v, today, onOpen }: { visit: Visit; today: Date; onOpen: () => void }) {
  const missing = docsMissing(v);
  const left = missing.length ? chartingDaysLeft(v, today) : null;
  return (
    <Tap
      onPress={onOpen}
      accessibilityLabel={`${v.client}, ${formatDay(v.day)}, ${statusLabel[v.status]}${
        missing.length ? `. Missing: ${missing.join(', ')}` : ''
      }`}
      style={[styles.row, missing.length > 0 && styles.rowDue]}>
      <View style={styles.top}>
        <Avatar name={v.client} size={46} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="bold" size={14} color={colors.text} numberOfLines={1}>
            {v.client}
          </Text>
          <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
            {v.service}
          </Text>
        </View>
        <Chevron />
      </View>
      <View style={styles.rule} />
      <View style={styles.foot}>
        <Clock size={15} color={colors.tealDark} strokeWidth={2.2} />
        <Text weight="semibold" size={type.helper} color={colors.body} style={{ flex: 1 }} numberOfLines={1}>
          {formatDay(v.day)} · {v.daily ? 'All day' : formatRange(v)}
        </Text>
      </View>
      <View style={styles.foot}>
        <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
        {v.unscheduled ? (
          <StatusTag
            label={v.unscheduled.approval === 'pending' ? 'Unscheduled · waiting' : 'Unscheduled · approved'}
            tone="amber"
          />
        ) : null}
        {left !== null ? <StatusTag label={chartingLine(left)} tone={left <= 0 ? 'red' : 'amber'} /> : null}
      </View>
      {missing.length ? (
        <View style={styles.missing}>
          <FileWarning size={16} color={tones.amber.fg} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            <Text weight="semibold" size={type.helper} color={colors.text}>
              Missing:
            </Text>{' '}
            {missing.join(' · ')}
          </Text>
        </View>
      ) : null}
      {left !== null && left < 0 ? (
        <View style={[styles.missing, { backgroundColor: tones.red.bg }]}>
          <TriangleAlert size={16} color={tones.red.fg} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            The time to chart this visit has passed. Call the office to add to it.
          </Text>
        </View>
      ) : null}
    </Tap>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 18 },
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
  row: {
    padding: 16,
    gap: 10,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  rowDue: { borderWidth: 1.5, borderColor: tones.amber.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  missing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 14,
    backgroundColor: tones.amber.bg,
  },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 24 },
});
