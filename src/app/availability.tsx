import { useRouter } from 'expo-router';
import {
  CalendarSync,
  ShieldCheck,
  CalendarClock,
  CalendarOff,
  Check,
  Hourglass,
  Plane,
  Send,
  TriangleAlert,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Badge, FLOAT, LinkChip, ListRow, SectionLabel } from '@/components/List';
import { Button, FadeIn, GlassTile, Screen, Stats, StatusTag, Tap, Text } from '@/components/ui';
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
import { colors, fonts, noOutline, tones, type } from '@/theme';

type Tab = 'week' | 'off';
const TABS: { key: Tab; label: string }[] = [
  { key: 'week', label: 'Weekly hours' },
  { key: 'off', label: 'Time off' },
];
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
/** How many weeks ahead a day off can be picked. */
const WEEKS = 4;

const daysIn = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / 86400000) + 1;
const rangeText = (from: Date, to: Date) =>
  sameDay(from, to) ? formatShortDay(from) : `${formatShortDay(from)} – ${formatShortDay(to)}`;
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
  const waiting = timeOff.filter((t) => t.status === 'pending').length;
  const approved = timeOff.filter((t) => t.status === 'approved').length;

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
    <>
      <Stats style={styles.tiles}>
        {/* A live-in provider has no weekly hours, so the tile says so in place of a count. */}
        {scope.weekly ? (
          <GlassTile label="Free" value={String(freeDays)} line="Days a week" icon={CalendarClock} />
        ) : (
          <GlassTile label="Schedule" value="24/7" line="Live-in care" icon={CalendarClock} />
        )}
        <GlassTile
          label="Waiting"
          value={String(waiting)}
          line="Time off"
          icon={Hourglass}
          color={waiting ? '#FFD9A0' : colors.mint}
        />
        <GlassTile label="Approved" value={String(approved)} line="Time off" icon={Plane} />
      </Stats>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = t.key === tab;
          return (
            <Tap
              key={t.key}
              onPress={() => setTab(t.key)}
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              accessibilityState={{ selected: on }}
              style={[styles.tab, on && styles.tabOn]}>
              <Text weight="semibold" size={type.body} color={on ? colors.header : 'rgba(255,255,255,0.86)'}>
                {t.key === 'off' ? scope.offTitle : t.label}
              </Text>
            </Tap>
          );
        })}
      </View>
    </>
  );

  const footer =
    tab === 'week' && scope.weekly ? (
      <>
        <Text size={type.helper} color={saved ? colors.tealDark : colors.secondary} style={styles.center}>
          {saved ? 'Saved. Your agency sees your new hours.' : changed ? 'Not saved yet.' : scope.weeklyLine}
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
    <Screen back eyebrow="My record" title="Availability & time off" art="bloom" hero={hero} footer={footer}>
      {tab === 'week' && !scope.weekly ? (
        <View key="none" style={styles.admin}>
          <ShieldCheck size={18} color={colors.tealDark} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            {scope.weeklyLine} Use “{scope.offTitle}” for days you need cover.
          </Text>
        </View>
      ) : tab === 'week' ? (
        <FadeIn key="week" style={styles.stack}>
          <View style={styles.say}>
            <Text weight="bold" size={15} color={colors.text} style={styles.sayLine}>
              {freeDays ? `You are free ${countText(freeDays)} a week.` : 'You are not free on any day.'}
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              Tap the parts of each day you can work. {scope.weeklyLine}
            </Text>
          </View>

          {weekdayNames.map((name, i) => {
            const day = draft[i];
            return (
              <View key={name} style={styles.day}>
                <View style={styles.dayTop}>
                  <Text weight="bold" size={13} color={colors.text} style={{ flex: 1 }}>
                    {name}
                  </Text>
                  <Text weight="semibold" size={type.label} color={day.length ? colors.tealDark : colors.secondary}>
                    {day.length ? `${day.length * 6 - (day.includes('evening') ? 2 : 0)} hours free` : 'Not free'}
                  </Text>
                </View>
                <View style={styles.chips}>
                  {slots.map((s) => {
                    const on = day.includes(s.key);
                    return (
                      <Tap
                        key={s.key}
                        onPress={() => toggle(i, s.key)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        accessibilityLabel={`${name}: ${s.label}`}
                        style={[styles.chip, on && styles.chipOn]}>
                        <Text
                          weight={on ? 'bold' : 'medium'}
                          size={type.helper}
                          color={on ? colors.white : colors.body}
                          numberOfLines={1}>
                          {s.label}
                        </Text>
                      </Tap>
                    );
                  })}
                </View>
              </View>
            );
          })}

          {/* How much work the caregiver would like, apart from when. */}
          <View style={styles.day}>
            <Text weight="bold" size={13} color={colors.text}>
              Hours I would like each week
            </Text>
            <View style={styles.wishes} accessibilityRole="radiogroup">
              {hourWishes.map((w) => {
                const on = w === wish;
                return (
                  <Tap
                    key={w}
                    onPress={() => {
                      setWish(w);
                      setSaved(false);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`Hours each week: ${w}`}
                    style={[styles.wish, on && styles.chipOn]}>
                    <Text weight={on ? 'bold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
                      {w}
                    </Text>
                  </Tap>
                );
              })}
            </View>
          </View>

          <View style={styles.admin}>
            <ShieldCheck size={18} color={colors.tealDark} />
            <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
              These are your wishes. Your Caregiver Administrator makes the final schedule and may still offer visits
              outside them.
            </Text>
          </View>

          <Text size={type.label} color={colors.secondary} style={styles.center}>
            {slots.map((s) => `${s.label} ${s.hours}`).join('  ·  ')}
          </Text>
          <Text size={type.label} color={colors.empty} style={styles.center}>
            Demo: your hours stay on this phone. No agency is connected yet.
          </Text>
        </FadeIn>
      ) : (
        <FadeIn key="off" style={styles.stack}>
          {/* What time away means for this kind of caregiver, and who decides. */}
          <View style={styles.admin}>
            <ShieldCheck size={18} color={colors.tealDark} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text weight="semibold" size={type.helper} color={colors.text}>
                {scope.offTitle} · decided by: {scope.approver}
              </Text>
              <Text size={type.helper} color={colors.body}>
                {scope.offLine}
              </Text>
            </View>
          </View>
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
      <View style={styles.say}>
        <Text weight="bold" size={15} color={colors.text} style={styles.sayLine}>
          Ask for time off or say when you cannot work.
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          Tap the first day, then the last day. Your agency answers each request.
        </Text>
      </View>

      <View style={styles.card}>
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
                      size={9}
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
          <CalendarOff size={16} color={from ? colors.tealDark : colors.secondary} />
          <Text weight="semibold" size={type.helper} color={from ? colors.text : colors.secondary} style={{ flex: 1 }}>
            {from && last ? `${rangeText(from, last)} · ${countText(daysIn(from, last))}` : 'No days picked yet'}
          </Text>
        </View>
      </View>

      {booked ? (
        <View style={styles.warn}>
          <TriangleAlert size={17} color={tones.amber.fg} />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            <Text weight="semibold" size={type.helper} color={colors.text}>
              You have {booked} {booked === 1 ? 'visit' : 'visits'} on these days.
            </Text>{' '}
            Your agency will need to find cover, so ask as early as you can.
          </Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
          Why?
        </Text>
        <View style={styles.reasons} accessibilityRole="radiogroup">
          {timeOffReasons.map((r) => {
            const on = r === reason;
            return (
              <Tap
                key={r}
                onPress={() => setReason(r)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`Reason: ${r}`}
                style={[styles.reason, on && styles.chipOn]}>
                <Text weight={on ? 'bold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
                  {r}
                </Text>
              </Tap>
            );
          })}
        </View>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Note for your agency (optional)"
          placeholderTextColor={colors.empty}
          accessibilityLabel="Note for your agency"
          style={styles.box}
        />
      </View>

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
          <View key={t.id} style={styles.card}>
            <View style={styles.reqTop}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="bold" size={13} color={colors.text}>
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
              <Text size={type.helper} color={colors.body}>
                “{t.note}”
              </Text>
            ) : null}
            {no && t.answer ? (
              <View style={styles.answer}>
                <Text size={type.helper} color={colors.body}>
                  <Text weight="semibold" size={type.helper} color={colors.text}>
                    Your agency said:
                  </Text>{' '}
                  {t.answer}
                </Text>
              </View>
            ) : null}
            {pending ? (
              <View style={styles.reqFoot}>
                <Text size={type.label} color={colors.secondary} style={{ flex: 1 }}>
                  Waiting for your agency. Keep your visits until then.
                </Text>
                <LinkChip label="Cancel" onPress={() => cancelTimeOff(t.id)} />
              </View>
            ) : null}
          </View>
        );
      })}
      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: no agency is connected, so a new request stays on “Waiting”.
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 11 },
  center: { textAlign: 'center' },
  caps: { textTransform: 'uppercase', letterSpacing: 1.1 },
  tiles: { marginTop: 16 },
  tabs: {
    flexDirection: 'row',
    padding: 4,
    marginTop: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
  tabOn: { backgroundColor: colors.white, boxShadow: '0 6px 16px rgba(0,0,0,0.22)' },

  say: { gap: 2, marginTop: 2 },
  sayLine: { letterSpacing: -0.4, lineHeight: 21 },

  day: {
    padding: 13,
    gap: 8,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  dayTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderRadius: 14,
    backgroundColor: colors.page,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.header, borderColor: colors.header },

  card: {
    padding: 13,
    gap: 10,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  week: { flexDirection: 'row', gap: 4 },
  cellHead: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  cellOn: { backgroundColor: colors.tealSoft },
  cellEdge: { backgroundColor: colors.header },
  month: { position: 'absolute', bottom: 3, textTransform: 'uppercase', letterSpacing: 0.4 },
  picked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  warn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 13,
    borderRadius: 18,
    backgroundColor: tones.amber.bg,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.35)',
  },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reason: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 22,
    backgroundColor: colors.page,
    borderWidth: 1,
    borderColor: colors.border,
  },
  box: {
    ...noOutline,
    minHeight: 44,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  wishes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wish: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 22,
    backgroundColor: colors.page,
    borderWidth: 1,
    borderColor: colors.border,
  },
  admin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 13,
    borderRadius: 18,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
  answer: { padding: 8, borderRadius: 12, backgroundColor: tones.red.bg },
  reqTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reqFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
