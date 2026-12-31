import { useRouter } from 'expo-router';
import {
  CalendarClock,
  CalendarOff,
  CalendarSync,
  Check,
  Hourglass,
  Moon,
  Send,
  ShieldCheck,
  Sun,
  Sunrise,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, ListRow, SectionLabel } from '@/components/List';
import { DayTile, Lead, NoteBox, Panel, PickChips } from '@/components/Panels';
import { GlassTabs } from '@/components/Tabs';
import { Button, FadeIn, Screen, StatusTag, Tap, Text } from '@/components/ui';
import {
  addDays,
  formatShortDay,
  hourWishes,
  sameDay,
  slots,
  startOfWeek,
  timeOffReasons,
  weekdayNames,
  type Availability,
  type Slot,
  type TimeOff,
} from '@/data/mock';
import { availabilityScope } from '@/data/scheduleRules';
import { services } from '@/data/services';
import { useStore } from '@/store';
import { colors, type } from '@/theme';

type Tab = 'week' | 'off';
const SLOT_ICON: Record<Slot, LucideIcon> = { morning: Sunrise, afternoon: Sun, evening: Moon };
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
/** How many weeks ahead a day off can be picked. */
const WEEKS = 4;

const daysIn = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / 86400000) + 1;
const rangeText = (from: Date, to: Date) =>
  sameDay(from, to) ? formatShortDay(from) : `${formatShortDay(from)} – ${formatShortDay(to)}`;
/** Hours in the free parts of one day. The evening is the shorter part. */
const hoursOf = (day: Slot[]) => day.length * 6 - (day.includes('evening') ? 2 : 0);
const countText = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

/**
 * When the caregiver can work, and the days they ask to have off. Two sides of one screen: the
 * hours that repeat every week, and single requests the agency answers.
 */
export default function AvailabilityScreen() {
  const router = useRouter();
  const { availability, saveAvailability, timeOff, hourWish, setHourWish, changeRequests, role } = useStore();
  // What applies depends on the kind of caregiver and the service: set by the office.
  const scope = availabilityScope(role);
  const [wish, setWish] = useState(hourWish);
  const [tab, setTab] = useState<Tab>(scope.weekly ? 'week' : 'off');
  const [draft, setDraft] = useState<Availability>(availability);
  const [saved, setSaved] = useState(false);

  const changed = JSON.stringify(draft) !== JSON.stringify(availability) || wish !== hourWish;
  const freeDays = draft.filter((d) => d.length).length;
  const freeHours = draft.reduce((sum, d) => sum + hoursOf(d), 0);
  const waiting = timeOff.filter((t) => t.status === 'pending').length;

  const toggle = (day: number, slot: Slot) => {
    setSaved(false);
    setDraft((all) =>
      all.map((d, i) =>
        i !== day
          ? d
          : d.includes(slot)
            ? d.filter((s) => s !== slot)
            : slots.map((s) => s.key).filter((s) => s === slot || d.includes(s)),
      ),
    );
  };

  const hero = (
    <GlassTabs<Tab>
      value={tab}
      onChange={setTab}
      tabs={[
        { key: 'week', label: 'Weekly hours' },
        { key: 'off', label: scope.offTitle, count: waiting },
      ]}
    />
  );

  const footer =
    tab === 'week' && scope.weekly ? (
      <>
        <Text size={type.helper} color={saved ? colors.tealDark : colors.secondary} style={styles.center}>
          {saved ? 'Saved. Your agency sees your new hours.' : changed ? 'Not saved yet.' : 'Your hours are saved.'}
        </Text>
        <Button
          label="Save my hours"
          icon={Check}
          disabled={!changed}
          onPress={() => {
            saveAvailability(draft);
            setHourWish(wish);
            setSaved(true);
          }}
        />
      </>
    ) : undefined;

  return (
    <Screen
      back
      eyebrow="My record"
      title="Availability & time off"
      intro="When you can work, and the days you need off."
      art="bloom"
      hero={hero}
      footer={footer}>
      {tab === 'week' && !scope.weekly ? (
        <Lead
          key="none"
          icon={CalendarClock}
          title="You are there day and night"
          line={`${scope.weeklyLine} Use “${scope.offTitle}” for days you need cover.`}
        />
      ) : tab === 'week' ? (
        <FadeIn key="week" style={styles.stack}>
          <Lead
            icon={CalendarClock}
            title={freeDays ? `Free ${countText(freeDays)} a week, ${freeHours} hours` : 'You are not free on any day'}
            line={scope.weeklyLine}
          />

          <SectionLabel>Tap when you can work</SectionLabel>
          <Panel>
            {/* The parts of the day across the top, the days of the week down the side. */}
            <View style={styles.gridRow}>
              <View style={styles.gridDay} />
              {slots.map((s) => {
                const Icon = SLOT_ICON[s.key];
                return (
                  <View key={s.key} style={styles.gridHead}>
                    <Icon size={17} color={colors.tealDark} strokeWidth={2} />
                    <Text weight="semibold" size={type.label} color={colors.text} numberOfLines={1}>
                      {s.label}
                    </Text>
                    <Text size={type.label} color={colors.secondary} numberOfLines={1}>
                      {s.hours.replace(/ [AP]M/g, '')}
                    </Text>
                  </View>
                );
              })}
              <View style={styles.gridSum} />
            </View>
            {weekdayNames.map((name, i) => {
              const day = draft[i];
              return (
                <View key={name} style={styles.gridRow}>
                  <Text
                    weight="semibold"
                    size={type.body}
                    color={day.length ? colors.text : colors.empty}
                    style={styles.gridDay}>
                    {name.slice(0, 3)}
                  </Text>
                  {slots.map((s) => {
                    const on = day.includes(s.key);
                    return (
                      <Tap
                        key={s.key}
                        onPress={() => toggle(i, s.key)}
                        hitSlop={0}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        accessibilityLabel={`${name}: ${s.label}`}
                        style={[styles.slot, on && styles.slotOn]}>
                        {on ? (
                          <Check size={17} color={colors.white} strokeWidth={3} />
                        ) : (
                          <View style={styles.slotDot} />
                        )}
                      </Tap>
                    );
                  })}
                  <Text
                    weight="medium"
                    size={type.label}
                    color={day.length ? colors.tealDark : colors.empty}
                    style={styles.gridSum}>
                    {day.length ? `${hoursOf(day)} h` : 'Off'}
                  </Text>
                </View>
              );
            })}
          </Panel>

          {/* How much work the caregiver would like, apart from when. */}
          <SectionLabel>Hours I would like each week</SectionLabel>
          <PickChips
            name="Hours each week"
            options={hourWishes}
            value={wish}
            onPick={(w) => {
              setWish(w as typeof wish);
              setSaved(false);
            }}
          />

          <View style={styles.note}>
            <ShieldCheck size={17} color={colors.tealDark} />
            <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
              These are your wishes. Your Caregiver Administrator makes the final schedule and may still offer visits
              outside them.
            </Text>
          </View>
          <Text size={type.label} color={colors.empty} style={styles.center}>
            Demo: your hours stay on this phone. No agency is connected yet.
          </Text>
        </FadeIn>
      ) : (
        <FadeIn key="off" style={styles.stack}>
          {/* What time away means for this kind of caregiver, and who decides. */}
          <Lead icon={CalendarOff} tone="blue" title={`Ask for ${scope.offTitle.toLowerCase()}`} line={scope.offLine}>
            <Text weight="semibold" size={type.helper} color={colors.tealDark}>
              Decided by: {scope.approver}
            </Text>
          </Lead>
          <AskOff />
          <Requests list={timeOff} />
          {services[role].daily ? null : (
            <>
              <SectionLabel>A visit you already have</SectionLabel>
              <ListRow
                left={<Badge icon={CalendarSync} tone="blue" />}
                title="Ask for a shift change or a replacement"
                line={
                  changeRequests.length
                    ? `${changeRequests.length} waiting for your agency`
                    : 'Move a visit or have it covered'
                }
                onPress={() => router.navigate('/schedule-change')}
              />
            </>
          )}
        </FadeIn>
      )}
    </Screen>
  );
}

/** Asking for days off: pick the first and last day, say why, send. */
function AskOff() {
  const { today, visits, askTimeOff } = useStore();
  const [from, setFrom] = useState<Date | null>(null);
  const [to, setTo] = useState<Date | null>(null);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);

  const monday = startOfWeek(today);
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(monday, i));
  const last = to ?? from;
  const inRange = (d: Date) => !!from && !!last && d >= from && d <= last;

  // First tap picks the first day. A later day ends the range; anything else starts again.
  const pick = (d: Date) => {
    setSent(false);
    if (from && !to && d > from) setTo(d);
    else {
      setFrom(d);
      setTo(null);
    }
  };

  const booked = from && last ? visits.filter((v) => v.day >= from && v.day <= last).length : 0;
  const ready = !!from && !!reason;

  return (
    <>
      <SectionLabel>Pick the days</SectionLabel>
      <Panel>
        <View style={styles.week}>
          {LETTERS.map((l, i) => (
            <Text key={i} weight="bold" size={12} color={colors.secondary} style={styles.cellHead}>
              {l}
            </Text>
          ))}
        </View>
        {Array.from({ length: WEEKS }, (_, w) => (
          <View key={w} style={styles.week}>
            {days.slice(w * 7, w * 7 + 7).map((d) => {
              const past = d <= today;
              const on = inRange(d);
              const edge = (from && sameDay(d, from)) || (last && sameDay(d, last));
              return (
                <Tap
                  key={d.getTime()}
                  disabled={past}
                  onPress={() => pick(d)}
                  hitSlop={0}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled: past }}
                  accessibilityLabel={`Day off ${formatShortDay(d)}`}
                  style={[styles.cell, on && styles.cellOn, on && edge && styles.cellEdge]}>
                  <Text
                    weight={on ? 'bold' : 'medium'}
                    size={13}
                    color={past ? colors.empty : on && edge ? colors.white : on ? colors.tealDark : colors.text}>
                    {d.getDate()}
                  </Text>
                  {d.getDate() === 1 || sameDay(d, monday) ? (
                    <Text
                      size={type.label}
                      weight="bold"
                      color={on && edge ? colors.white : colors.secondary}
                      style={styles.month}>
                      {formatShortDay(d).split(' ')[0]}
                    </Text>
                  ) : null}
                </Tap>
              );
            })}
          </View>
        ))}
        <View style={styles.picked}>
          <CalendarOff size={17} color={from ? colors.tealDark : colors.secondary} />
          <Text weight="semibold" size={type.body} color={from ? colors.text : colors.secondary} style={{ flex: 1 }}>
            {from && last
              ? `${rangeText(from, last)} · ${countText(daysIn(from, last))}`
              : 'Tap the first day, then the last day'}
          </Text>
        </View>
      </Panel>

      {booked ? (
        <Lead
          icon={TriangleAlert}
          tone="amber"
          title={`You have ${booked} ${booked === 1 ? 'visit' : 'visits'} on these days`}
          line="Your agency has to find cover, so ask as early as you can."
        />
      ) : null}

      <SectionLabel>Why?</SectionLabel>
      <PickChips name="Reason" options={timeOffReasons} value={reason} onPick={setReason} />
      <NoteBox
        value={note}
        onChangeText={setNote}
        placeholder="Note for your agency (optional)"
        accessibilityLabel="Note for your agency"
      />

      <Button
        label="Send request"
        icon={Send}
        disabled={!ready}
        onPress={() => {
          if (!from) return;
          askTimeOff({ from, to: last ?? from, reason, note: note.trim() || undefined });
          setFrom(null);
          setTo(null);
          setReason('');
          setNote('');
          setSent(true);
        }}
      />
      <Text size={type.helper} color={sent ? colors.tealDark : colors.secondary} style={styles.center}>
        {sent
          ? 'Sent. You will see the answer below.'
          : ready
            ? 'You are still on your visits until your agency approves it.'
            : 'Pick the days and a reason to send.'}
      </Text>
    </>
  );
}

/** Every request so far, newest first, with the agency's answer. */
function Requests({ list }: { list: TimeOff[] }) {
  const { cancelTimeOff } = useStore();
  if (!list.length) return null;
  return (
    <>
      <SectionLabel>My requests</SectionLabel>
      {list.map((t) => {
        const pending = t.status === 'pending';
        const no = t.status === 'rejected';
        return (
          <Panel key={t.id}>
            <View style={styles.reqTop}>
              <DayTile
                day={WEEKDAYS[t.from.getDay()]}
                date={t.from.getDate()}
                tone={pending ? 'amber' : no ? 'red' : 'green'}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="semibold" size={type.cardTitle} color={colors.text}>
                  {rangeText(t.from, t.to)}
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {t.reason} · {countText(daysIn(t.from, t.to))}
                </Text>
              </View>
              <StatusTag
                label={pending ? 'Waiting' : no ? 'Not approved' : 'Approved'}
                tone={pending ? 'amber' : no ? 'red' : 'green'}
              />
            </View>
            {t.note ? (
              <Text size={type.body} color={colors.body}>
                “{t.note}”
              </Text>
            ) : null}
            {no && t.answer ? (
              <Text size={type.helper} color={colors.body}>
                <Text weight="semibold" size={type.helper} color={colors.text}>
                  Your agency said:
                </Text>{' '}
                {t.answer}
              </Text>
            ) : null}
            {pending ? (
              <View style={styles.reqFoot}>
                <Hourglass size={15} color={colors.secondary} />
                <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
                  Keep your visits until it is approved.
                </Text>
                <Tap
                  onPress={() => cancelTimeOff(t.id)}
                  accessibilityLabel={`Cancel the request for ${rangeText(t.from, t.to)}`}
                  hitSlop={10}
                  style={styles.cancel}>
                  <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                    Cancel
                  </Text>
                </Tap>
              </View>
            ) : null}
          </Panel>
        );
      })}
      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: no agency is connected, so a new request stays on “Waiting”.
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  center: { textAlign: 'center' },

  gridRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: -4 },
  gridDay: { width: 32 },
  gridSum: { width: 28, textAlign: 'right' },
  gridHead: { flex: 1, alignItems: 'center', gap: 2, marginBottom: 4 },
  slot: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#F1F4F2',
  },
  slotOn: { backgroundColor: colors.teal },
  slotDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#C3CFCD' },
  note: { flexDirection: 'row', gap: 9, paddingHorizontal: 4 },

  week: { flexDirection: 'row', marginBottom: -6 },
  cellHead: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  cellOn: { backgroundColor: colors.tealSoft },
  cellEdge: { backgroundColor: colors.header },
  month: { position: 'absolute', bottom: 0, lineHeight: 13 },
  picked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },

  reqTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  reqFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  cancel: { minHeight: 26, justifyContent: 'center', paddingHorizontal: 6 },
});
