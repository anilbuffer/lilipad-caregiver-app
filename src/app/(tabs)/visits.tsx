import { useRouter } from 'expo-router';
import { CircleCheck, ClipboardPen, Hourglass, Plus, TriangleAlert } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DoneMark, Group, LinkChip, ListRow, SectionLabel } from '@/components/List';
import { DayTile, Empty, Panel } from '@/components/Panels';
import { GlassTabs } from '@/components/Tabs';
import { isVisitDone } from '@/components/Timeline';
import { Button, FadeIn, GlassTile, Screen, Stats, StatusTag, Text } from '@/components/ui';
import { asHours, Avatar, Rise, useNowMinutes } from '@/components/visit';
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
import { colors, tones, type } from '@/theme';
import { chartingDaysLeft, chartingLine, docsMissing, hoursWorked } from '@/visitRules';

type Tab = 'finish' | 'upcoming' | 'done';
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** How many finished visits show under "To finish". */
const RECENT = 3;

/** "This week", "Next week", "Last week", or the dates of a week further away. */
function weekName(day: Date, today: Date) {
  const monday = startOfWeek(day);
  const off = Math.round((monday.getTime() - startOfWeek(today).getTime()) / (7 * 86400000));
  if (off === 0) return 'This week';
  if (off === 1) return 'Next week';
  if (off === -1) return 'Last week';
  return `${formatShortDay(monday)} – ${formatShortDay(addDays(monday, 6))}`;
}

/** The visits in the order given, split where the week changes. */
function byWeek(list: Visit[], today: Date) {
  const weeks: { name: string; visits: Visit[] }[] = [];
  for (const v of list) {
    const name = weekName(v.day, today);
    const last = weeks[weeks.length - 1];
    if (last?.name === name) last.visits.push(v);
    else weeks.push({ name, visits: [v] });
  }
  return weeks;
}

/**
 * Every visit as a record: the ones whose paperwork is not finished first, then what is coming
 * up, then what is completed. The Schedule tab answers "when"; this tab answers "is it done".
 */
export default function Visits() {
  const router = useRouter();
  const { visits, thisWeek, today } = useStore();
  const now = useNowMinutes();

  const toFinish = visits.filter((v) => docsMissing(v).length);
  const upcoming = visits.filter((v) => v.day >= today && (v.status === 'scheduled' || v.callOff));
  // Newest first, with nothing still owed.
  const completed = visits.filter((v) => isVisitDone(v) && !docsMissing(v).length).reverse();
  // The next one still going ahead stands on its own; the rest follow week by week.
  const next = upcoming.find((v) => !v.callOff);
  const later = upcoming.filter((v) => v !== next);
  const weekDone = thisWeek.filter(isVisitDone).length;
  const weekHours = hoursWorked(thisWeek, now, today);

  const [tab, setTab] = useState<Tab>(toFinish.length ? 'finish' : 'upcoming');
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
      <GlassTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'finish', label: 'To finish', count: toFinish.length },
          { key: 'upcoming', label: 'Upcoming', count: upcoming.length },
          { key: 'done', label: 'Completed', count: completed.length },
        ]}
      />
    </>
  );

  return (
    <Screen eyebrow="My visits" title="Visits" art="visits" hero={hero}>
      <FadeIn key={tab} soft style={styles.stack}>
        {tab === 'finish' ? (
          <>
            {toFinish.length ? (
              toFinish.map((v, i) => (
                <ToFinish key={v.id} visit={v} today={today} order={i} onOpen={() => open(v.id)} />
              ))
            ) : (
              <Empty title="You are all caught up" line="Every record is finished. Thank you." />
            )}
            {completed.length ? (
              <>
                <SectionLabel right={<LinkChip label="See all" onPress={() => setTab('done')} />}>
                  Recently completed
                </SectionLabel>
                <VisitGroup visits={completed.slice(0, RECENT)} onOpen={open} />
              </>
            ) : null}
          </>
        ) : null}

        {tab === 'upcoming' ? (
          next || later.length ? (
            <>
              {next ? <NextVisit visit={next} today={today} now={now} onOpen={() => open(next.id)} /> : null}
              {byWeek(later, today).map((w) => (
                <Week key={w.name} name={w.name} visits={w.visits} onOpen={open} />
              ))}
            </>
          ) : (
            <Empty title="Nothing coming up" line="New visits show here when they are on your schedule." />
          )
        ) : null}

        {tab === 'done' ? (
          completed.length ? (
            byWeek(completed, today).map((w) => <Week key={w.name} name={w.name} visits={w.visits} onOpen={open} />)
          ) : (
            <Empty title="No completed visits yet" line="A visit shows here once its record is finished." />
          )
        ) : null}
      </FadeIn>
    </Screen>
  );
}

/** One week of visits: its name, how many hours it holds, and a card of short rows. */
function Week({ name, visits, onOpen }: { name: string; visits: Visit[]; onOpen: (id: string) => void }) {
  const minutes = visits.reduce((sum, v) => (v.daily || v.callOff ? sum : sum + v.end - v.start), 0);
  return (
    <>
      <SectionLabel
        right={
          <Text weight="semibold" size={type.helper} color={colors.secondary}>
            {visits.length} {visits.length === 1 ? 'visit' : 'visits'}
            {minutes ? ` · ${asHours(minutes)}` : ''}
          </Text>
        }>
        {name}
      </SectionLabel>
      <VisitGroup visits={visits} onOpen={onOpen} />
    </>
  );
}

/** Visits as short rows in one card. A status is only written out when there is something to notice. */
function VisitGroup({ visits, onOpen }: { visits: Visit[]; onOpen: (id: string) => void }) {
  return (
    <Group>
      {visits.map((v) => {
        const fine = isVisitDone(v) && (statusTone[v.status] === 'green' || statusTone[v.status] === 'teal');
        return (
          <ListRow
            key={v.id}
            left={<DayTile day={WEEKDAYS[v.day.getDay()]} date={v.day.getDate()} tone={v.callOff ? 'grey' : 'teal'} />}
            title={v.client}
            line={v.daily ? v.service : `${v.service}\n${formatRange(v)}`}
            label={`${v.client}, ${formatDay(v.day)}, ${statusLabel[v.status]}`}
            right={
              v.unscheduled ? (
                <StatusTag label="Unscheduled" tone="amber" />
              ) : fine ? (
                <DoneMark />
              ) : v.status === 'scheduled' ? null : (
                <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
              )
            }
            onPress={() => onOpen(v.id)}
          />
        );
      })}
    </Group>
  );
}

/** The next visit, larger than the rest: who, when, how long until it starts, and the way in. */
function NextVisit({ visit: v, today, now, onOpen }: { visit: Visit; today: Date; now: number; onOpen: () => void }) {
  const isToday = sameDay(v.day, today);
  const wait = v.start - now;
  const day = isToday ? 'Today' : sameDay(v.day, addDays(today, 1)) ? 'Tomorrow' : formatDay(v.day);
  return (
    <Rise order={0}>
      <View style={styles.next}>
        <LinearGradient
          colors={['#D2F0E6', '#FFFFFF']}
          start={{ x: 1, y: 0 }}
          end={{ x: 0.2, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={styles.top}>
          <Avatar name={v.client} size={50} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text weight="semibold" size={type.helper} color={colors.tealDark}>
              Next visit
            </Text>
            <Text weight="bold" size={16} color={colors.text} style={styles.name} numberOfLines={1}>
              {v.client}
            </Text>
            <Text size={type.helper} color={colors.body} numberOfLines={1}>
              {v.service}
            </Text>
          </View>
          {isToday && !v.daily ? (
            <StatusTag label={wait > 0 ? `In ${asHours(wait)}` : 'Time to start'} tone={wait > 0 ? 'teal' : 'amber'} />
          ) : null}
        </View>
        <View style={styles.when}>
          <Text weight="semibold" size={type.body} color={colors.text}>
            {day}
          </Text>
          <View style={styles.whenDot} />
          <Text weight="medium" size={type.body} color={colors.body}>
            {formatRange(v)}
          </Text>
        </View>
        <Button label="Open visit" go onPress={onOpen} />
      </View>
    </Rise>
  );
}

/** A visit whose record is not finished: what is still missing, one line each, and one button to finish it. */
function ToFinish({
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
  const left = chartingDaysLeft(v, today);
  const closed = left !== null && left < 0;
  return (
    <Rise order={order}>
      <Panel>
        <View style={styles.top}>
          <Avatar name={v.client} size={46} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text weight="bold" size={15} color={colors.text} style={styles.name} numberOfLines={1}>
              {v.client}
            </Text>
            <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
              {v.service}
            </Text>
            <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
              {formatDay(v.day)} · {v.daily ? 'Daily log' : formatRange(v)}
            </Text>
          </View>
        </View>
        {v.unscheduled || left !== null ? (
          <View style={styles.tags}>
            {v.unscheduled ? (
              <StatusTag
                label={v.unscheduled.approval === 'pending' ? 'Unscheduled · waiting' : 'Unscheduled · approved'}
                tone="amber"
              />
            ) : null}
            {left !== null ? <StatusTag label={chartingLine(left)} tone={left <= 0 ? 'red' : 'amber'} /> : null}
          </View>
        ) : null}
        <View style={styles.missing}>
          <Text weight="semibold" size={type.helper} color={tones.amber.fg}>
            Still to add
          </Text>
          {missing.map((m) => (
            <View key={m} style={styles.missingRow}>
              <View style={styles.missingMark}>
                <Plus size={13} color={tones.amber.fg} strokeWidth={2.8} />
              </View>
              <Text weight="medium" size={type.body} color={colors.text} style={{ flex: 1 }}>
                {m}
              </Text>
            </View>
          ))}
        </View>
        {closed ? (
          <View style={styles.late}>
            <TriangleAlert size={16} color={tones.red.fg} />
            <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
              The time to chart this visit has passed. Call the office to add to it.
            </Text>
          </View>
        ) : null}
        <Button
          label={closed ? 'Open this visit' : 'Finish this visit'}
          kind={closed ? 'soft' : 'main'}
          go
          onPress={onOpen}
        />
      </Panel>
    </Rise>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  tiles: { marginTop: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { letterSpacing: -0.3 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  next: {
    gap: 13,
    padding: 15,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.16)',
  },
  when: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 13,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  whenDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.empty },
  missing: { gap: 9, padding: 13, borderRadius: 16, backgroundColor: '#FFF8E6' },
  missingRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  missingMark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDEBC4',
  },
  late: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 14,
    backgroundColor: tones.red.bg,
  },
});
