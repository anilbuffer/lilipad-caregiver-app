import { useRouter } from 'expo-router';
import {
  CalendarCheck,
  CalendarDays,
  CalendarX2,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  EyeOff,
  Hourglass,
  Info,
  LogIn,
  MapPin,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import {
  Card,
  Divider,
  FadeIn,
  GlassTile,
  Message,
  prefersReducedMotion,
  Screen,
  softWhite,
  StatusTag,
  Tap,
  Text,
} from '@/components/ui';
import {
  addDays,
  formatDay,
  formatRange,
  formatShortDay,
  sameDay,
  startOfWeek,
  statusLabel,
  statusTone,
  type OpenVisit,
  type Visit,
} from '@/data/mock';
import { useStore } from '@/store';
import { colors, shadow, space, type } from '@/theme';

const native = Platform.OS !== 'web';

type Week = 'this' | 'next';
type View_ = 'calendar' | 'open';

/** How many open visits are shown before "See more". */
const FIRST_OPEN = 3;

/** "Dec 21 – 27", or "Dec 28 – Jan 3" when the week crosses into a new month. */
function weekRange(monday: Date) {
  const sunday = addDays(monday, 6);
  return `${formatShortDay(monday)} – ${
    sunday.getMonth() === monday.getMonth() ? sunday.getDate() : formatShortDay(sunday)
  }`;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Schedule() {
  const router = useRouter();
  const {
    today,
    thisWeek,
    nextWeek,
    openVisits,
    requested,
    assigned,
    hiddenOpenVisits,
    requestOpenVisit,
    declineOpenVisit,
    hideOpenVisit,
    showHiddenOpenVisits,
  } = useStore();
  const [view, setView] = useState<View_>('calendar');
  const [week, setWeek] = useState<Week>('this');
  const [more, setMore] = useState(false);
  // The day tapped in the strip, counted from Monday. Nothing tapped means the whole week is listed.
  const [picked, setPicked] = useState<number | null>(null);

  const waiting = openVisits.filter((o) => !requested.includes(o.id));
  const pending = openVisits.filter((o) => requested.includes(o.id) && !assigned.includes(o.id));
  const shown = more ? openVisits : openVisits.slice(0, FIRST_OPEN);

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

  const pickedDay = picked == null ? null : addDays(monday, picked);
  const shownDays = pickedDay ? days.filter((d) => sameDay(d.day, pickedDay)) : days;

  const hours = visits.reduce((sum, v) => sum + (v.end - v.start) / 60, 0);
  const clients = new Set(visits.map((v) => v.client)).size;

  // The week at a glance, on the dark teal picture.
  const hero = (
    <>
      <Switch
        dark
        value={view}
        onChange={setView}
        options={[
          { key: 'calendar', label: 'Calendar', count: thisWeek.length + nextWeek.length, icon: CalendarDays },
          { key: 'open', label: 'Open visits', count: waiting.length, icon: Sparkles, alert: waiting.length > 0 },
        ]}
      />

      <FadeIn key={view} soft>
        {view === 'open' ? (
          <View style={styles.tiles}>
            <GlassTile label="Open" value={String(waiting.length)} line="To answer" />
            <GlassTile label="Requested" value={String(pending.length)} line="With agency" />
            <GlassTile label="Assigned" value={String(assigned.length)} line="On calendar" />
          </View>
        ) : (
          <>
            <DayStrip
              monday={monday}
              today={today}
              visits={visits}
              picked={picked}
              onPick={(i) => setPicked((now) => (now === i ? null : i))}
            />

            <View style={styles.tiles}>
              <GlassTile
                label="Visits"
                value={String(visits.length)}
                line={week === 'this' ? 'This week' : 'Next week'}
              />
              <GlassTile label="Hours" value={`${hours}h`} line="Scheduled" />
              <GlassTile label="Clients" value={String(clients)} line="You care for" />
            </View>
          </>
        )}
      </FadeIn>
    </>
  );

  return (
    <Screen
      eyebrow={
        view === 'open'
          ? 'Visits that need a caregiver'
          : `${formatShortDay(monday)} – ${formatShortDay(sunday)}, ${sunday.getFullYear()}`
      }
      title={view === 'open' ? 'Open Visits' : 'My Schedule'}
      hero={hero}>
      {view === 'open' ? (
        <FadeIn key="open" soft style={styles.stack}>
          {/* What happens after "Request", said once at the top. */}
          <View style={styles.info}>
            <Info size={16} color={colors.tealDark} />
            <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
              After you request a visit you may be assigned right away, or your agency may need to confirm it. Contact
              your agency for more information.
            </Text>
          </View>

          {openVisits.length === 0 ? (
            <Message icon={Sparkles} tone="grey" title="No open visits" line="Nothing is waiting for you right now." />
          ) : null}

          {shown.map((o) => (
            <FadeIn key={o.id}>
              <OpenRow
                visit={o}
                state={assigned.includes(o.id) ? 'assigned' : requested.includes(o.id) ? 'requested' : 'open'}
                onRequest={() => requestOpenVisit(o.id)}
                onDecline={() => declineOpenVisit(o.id)}
                onHide={() => hideOpenVisit(o.id)}
                onView={() => router.navigate({ pathname: '/visit/[id]', params: { id: o.id } })}
              />
            </FadeIn>
          ))}

          {!more && openVisits.length > FIRST_OPEN ? (
            <Tap onPress={() => setMore(true)} accessibilityLabel="See more open visits" style={styles.moreButton}>
              <Text weight="semibold" size={type.body} color={colors.tealDark}>
                See more ({openVisits.length - FIRST_OPEN})
              </Text>
              <ChevronDown size={17} color={colors.tealDark} />
            </Tap>
          ) : null}

          {hiddenOpenVisits > 0 ? (
            <Tap onPress={showHiddenOpenVisits} accessibilityLabel="Show hidden visits" style={styles.hiddenLink}>
              <EyeOff size={15} color={colors.secondary} />
              <Text weight="semibold" size={type.helper} color={colors.secondary}>
                {hiddenOpenVisits} hidden · show again
              </Text>
            </Tap>
          ) : null}
        </FadeIn>
      ) : (
        <FadeIn key="calendar" soft style={styles.stack}>
          {/* Which of the two weeks the calendar shows. */}
          <Switch
            value={week}
            onChange={(next) => {
              setWeek(next);
              setPicked(null);
            }}
            options={[
              { key: 'this', label: 'This week', count: thisWeek.length, sub: weekRange(startOfWeek(today)) },
              {
                key: 'next',
                label: 'Next week',
                count: nextWeek.length,
                sub: weekRange(addDays(startOfWeek(today), 7)),
              },
            ]}
          />

          {/* The days settle in again, softly, each time the week changes. */}
          <FadeIn key={`${week}-${picked}`} soft style={styles.stack}>
            {pickedDay ? (
              <Tap onPress={() => setPicked(null)} accessibilityLabel="Show the whole week" style={styles.onlyDay}>
                <Text weight="semibold" size={type.helper} color={colors.tealDark} style={{ flex: 1 }}>
                  {formatDay(pickedDay)} only
                </Text>
                <Text weight="semibold" size={type.helper} color={colors.secondary}>
                  Show whole week
                </Text>
                <X size={15} color={colors.secondary} />
              </Tap>
            ) : null}

            {pickedDay && shownDays.length === 0 ? (
              <Message
                icon={CalendarX2}
                tone="grey"
                title="No visits"
                line={`Nothing is scheduled for ${formatDay(pickedDay)}.`}
              />
            ) : null}

            {days.length === 0 ? (
              <Message icon={CalendarX2} tone="grey" title="No visits" line="Nothing is scheduled for this week." />
            ) : null}

            {/* One card per day: the date on the left, that day's visits on the right. */}
            {shownDays.map(({ day, visits: list }) => {
              const isToday = sameDay(day, today);
              return (
                <Card key={day.toISOString()} style={[styles.day, isToday && styles.dayToday]}>
                  <View style={[styles.date, isToday && { backgroundColor: colors.teal }]}>
                    <Text weight="bold" size={11} color={isToday ? colors.white : colors.tealDark} style={styles.caps}>
                      {WEEKDAYS[(day.getDay() + 6) % 7]}
                    </Text>
                    <Text weight="bold" size={21} color={isToday ? colors.white : colors.header}>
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
                        {/* Tapping a visit opens it, to clock in and out and enter the visit's details. */}
                        <Tap
                          onPress={() => router.navigate({ pathname: '/visit/[id]', params: { id: v.id } })}
                          accessibilityLabel={`Open visit with ${v.client}, ${formatRange(v)}`}
                          style={[
                            styles.visit,
                            i > 0 && { paddingTop: 14 },
                            i < list.length - 1 && { paddingBottom: 14 },
                          ]}>
                          <View style={styles.name}>
                            <Text weight="bold" size={16} color={colors.text} style={{ flex: 1 }} numberOfLines={1}>
                              {v.client}
                            </Text>
                            <ChevronRight size={18} color={colors.empty} />
                          </View>
                          <View style={styles.line}>
                            <Clock size={14} color={colors.secondary} />
                            <Text weight="semibold" size={type.helper} color={colors.body}>
                              {formatRange(v)}
                            </Text>
                          </View>
                          <View style={styles.line}>
                            <LogIn size={14} color={colors.secondary} />
                            <Text
                              size={type.helper}
                              color={v.clockIn ? colors.tealDark : colors.secondary}
                              style={{ flex: 1 }}>
                              {v.clockIn
                                ? `In ${v.clockIn} · ${v.clockOut ? `Out ${v.clockOut}` : 'not clocked out'}`
                                : 'Not clocked in'}
                            </Text>
                          </View>
                          <View style={styles.line}>
                            <ClipboardList size={14} color={colors.secondary} />
                            <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
                              {v.service}
                            </Text>
                          </View>
                          <View style={styles.line}>
                            <MapPin size={14} color={colors.secondary} />
                            <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }} numberOfLines={1}>
                              {v.address}
                            </Text>
                          </View>
                          <View style={styles.tag}>
                            <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />
                          </View>
                        </Tap>
                      </View>
                    ))}
                  </View>
                </Card>
              );
            })}
          </FadeIn>
        </FadeIn>
      )}
    </Screen>
  );
}

/** One open visit: when and where it is, why it suits this caregiver, and the three answers. */
function OpenRow({
  visit: o,
  state,
  onRequest,
  onDecline,
  onHide,
  onView,
}: {
  visit: OpenVisit;
  state: 'open' | 'requested' | 'assigned';
  onRequest: () => void;
  onDecline: () => void;
  onHide: () => void;
  onView: () => void;
}) {
  return (
    <Card style={styles.open}>
      <View style={styles.openTop}>
        <View style={styles.date}>
          <Text weight="bold" size={11} color={colors.tealDark} style={styles.caps}>
            {WEEKDAYS[(o.day.getDay() + 6) % 7]}
          </Text>
          <Text weight="bold" size={21} color={colors.header}>
            {o.day.getDate()}
          </Text>
        </View>
        <View style={styles.openText}>
          <Text weight="bold" size={16} color={colors.text} numberOfLines={1}>
            {o.client}
          </Text>
          <View style={styles.line}>
            <Clock size={14} color={colors.secondary} />
            <Text weight="semibold" size={type.helper} color={colors.body}>
              {formatRange(o)}
            </Text>
          </View>
          <View style={styles.line}>
            <ClipboardList size={14} color={colors.secondary} />
            <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }} numberOfLines={1}>
              {o.service}
            </Text>
          </View>
          <View style={styles.line}>
            <MapPin size={14} color={colors.secondary} />
            <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }} numberOfLines={1}>
              {o.address}
            </Text>
          </View>
          <View style={styles.why}>
            <Sparkles size={12} color={colors.tealDark} />
            <Text weight="semibold" size={type.label} color={colors.tealDark}>
              {o.why}
            </Text>
          </View>
        </View>
      </View>

      {state === 'open' ? (
        <View style={styles.answers}>
          <Answer icon={Check} label="Request" solid onPress={onRequest} style={{ flex: 1 }} />
          <Answer icon={X} label="Decline" onPress={onDecline} />
          <Answer icon={EyeOff} label="Hide" onPress={onHide} />
        </View>
      ) : state === 'requested' ? (
        <FadeIn style={[styles.result, styles.resultWait]}>
          <Hourglass size={16} color="#B45309" />
          <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
            <Text weight="semibold" size={type.helper} color={colors.text}>
              Requested.
            </Text>{' '}
            Waiting for your agency to confirm.
          </Text>
        </FadeIn>
      ) : (
        <FadeIn>
          <Tap onPress={onView} accessibilityLabel={`View visit with ${o.client}`} style={styles.result}>
            <CalendarCheck size={16} color={colors.tealDark} />
            <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
              <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                Assigned to you.
              </Text>{' '}
              It is on your calendar.
            </Text>
            <ChevronRight size={17} color={colors.tealDark} />
          </Tap>
        </FadeIn>
      )}
    </Card>
  );
}

/** One of the answers under an open visit. The main one is solid teal, the others are outlined. */
function Answer({
  icon: Icon,
  label,
  solid,
  onPress,
  style,
}: {
  icon: LucideIcon;
  label: string;
  solid?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      style={[styles.answer, solid && styles.answerSolid, style]}
      pressedStyle={{ backgroundColor: solid ? colors.tealDark : colors.tealSoft }}>
      <Icon size={16} color={solid ? colors.white : colors.body} strokeWidth={2.5} />
      <Text weight="semibold" size={type.helper} color={solid ? colors.white : colors.body}>
        {label}
      </Text>
    </Tap>
  );
}

/**
 * The seven days of the week. Tapping a day lists only that day's visits, and a white pill glides
 * to it; tapping it again goes back to the whole week. Today has a mint edge, and a dot marks each
 * day with a visit.
 */
function DayStrip({
  monday,
  today,
  visits,
  picked,
  onPick,
}: {
  monday: Date;
  today: Date;
  visits: Visit[];
  picked: number | null;
  onPick: (index: number) => void;
}) {
  const [slide] = useState(() => new Animated.Value(picked ?? 0));
  const [show] = useState(() => new Animated.Value(picked == null ? 0 : 1));
  const [width, setWidth] = useState(0);
  const GAP = 6;
  const each = width ? (width - GAP * 6) / 7 : 0;

  useEffect(() => {
    const still = prefersReducedMotion();
    if (picked != null) {
      if (still) slide.setValue(picked);
      else Animated.spring(slide, { toValue: picked, friction: 9, tension: 80, useNativeDriver: native }).start();
    }
    if (still) show.setValue(picked == null ? 0 : 1);
    else Animated.timing(show, { toValue: picked == null ? 0 : 1, duration: 180, useNativeDriver: native }).start();
  }, [picked, slide, show]);

  return (
    <View style={styles.strip} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {each ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.stripPill,
            { width: each },
            {
              opacity: show,
              transform: [
                { translateX: slide.interpolate({ inputRange: [0, 6], outputRange: [0, (each + GAP) * 6] }) },
              ],
            },
          ]}
        />
      ) : null}
      {WEEKDAYS.map((name, i) => {
        const day = addDays(monday, i);
        const isToday = sameDay(day, today);
        const on = picked === i;
        const busy = visits.some((v) => sameDay(v.day, day));
        return (
          <Tap
            key={name}
            onPress={() => onPick(i)}
            accessibilityLabel={`${name} ${day.getDate()}${isToday ? ', today' : ''}${busy ? ', has visits' : ''}`}
            accessibilityState={{ selected: on }}
            style={[styles.stripDay, isToday && styles.stripToday, on && styles.stripOn]}>
            <Text
              weight="semibold"
              size={11}
              color={on ? colors.tealDark : isToday ? colors.mint : softWhite}
              style={styles.caps}>
              {name}
            </Text>
            <Text weight="bold" size={16} color={on ? colors.header : colors.white}>
              {day.getDate()}
            </Text>
            <View style={[styles.stripDot, busy && { backgroundColor: on ? colors.teal : colors.mint }]} />
          </Tap>
        );
      })}
    </View>
  );
}

/**
 * A switch with a pill that glides under the chosen side. `dark` is the glass one on the teal
 * header; without it the switch is the light one used on the page.
 */
function Switch<T extends string>({
  options,
  value,
  onChange,
  dark,
}: {
  /** `alert` makes the count stand out while its side is not the chosen one, for things waiting for an answer. */
  options: { key: T; label: string; count: number; icon?: LucideIcon; alert?: boolean; sub?: string }[];
  value: T;
  onChange: (next: T) => void;
  dark?: boolean;
}) {
  const index = Math.max(
    0,
    options.findIndex((o) => o.key === value),
  );
  const [slide] = useState(() => new Animated.Value(index));
  const [width, setWidth] = useState(0);
  // The track has 4 px of padding on each side; the rest is shared equally.
  const each = width ? (width - 8) / options.length : 0;

  useEffect(() => {
    if (prefersReducedMotion()) {
      slide.setValue(index);
      return;
    }
    Animated.spring(slide, { toValue: index, friction: 9, tension: 70, useNativeDriver: native }).start();
  }, [slide, index]);

  return (
    <View
      style={[styles.tabs, !dark && styles.tabsLight]}
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {each ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.tabPill,
            !dark && styles.tabPillLight,
            { width: each },
            { transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, each] }) }] },
          ]}
        />
      ) : null}
      {options.map((o) => {
        const active = o.key === value;
        const text = dark
          ? active
            ? colors.header
            : 'rgba(255,255,255,0.86)'
          : active
            ? colors.header
            : colors.secondary;
        const Icon = o.icon;
        // The count: quiet on the chosen side, mint on the other side when something is waiting.
        const loud = !!o.alert && !active;
        const badge = loud
          ? { bg: colors.mint, fg: colors.header }
          : dark
            ? active
              ? { bg: colors.header, fg: colors.white }
              : { bg: 'rgba(255,255,255,0.16)', fg: colors.white }
            : active
              ? { bg: colors.teal, fg: colors.white }
              : { bg: colors.border, fg: colors.body };
        return (
          <Tap
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityLabel={`${o.label}, ${o.count}`}
            accessibilityState={{ selected: active }}
            style={[styles.tab, !dark && styles.tabLight]}>
            {Icon ? <Icon size={17} color={dark && active ? colors.teal : text} strokeWidth={2.2} /> : null}
            {o.sub ? (
              // Two lines: the name, and the dates it covers underneath.
              <View>
                <Text weight="semibold" size={type.helper} color={text}>
                  {o.label}
                </Text>
                <Text size={11} color={active ? colors.tealDark : colors.secondary}>
                  {o.sub}
                </Text>
              </View>
            ) : (
              <Text weight="semibold" size={dark ? type.body : type.helper} color={text}>
                {o.label}
              </Text>
            )}
            <View style={[styles.count, { backgroundColor: badge.bg }]}>
              <Text weight="bold" size={11} color={badge.fg}>
                {o.count}
              </Text>
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // A two-part switch on the dark picture: the chosen week is a white pill on a glass track.
  tabs: {
    flexDirection: 'row',
    padding: 4,
    marginTop: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  tab: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 999,
  },
  tabPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 999,
    backgroundColor: colors.white,
    boxShadow: '0 6px 16px rgba(0,0,0,0.22)',
  },
  // The light switch on the page: a soft grey track with a white pill, quieter than the one in the header.
  tabsLight: { marginTop: 0, borderRadius: 20, backgroundColor: 'rgba(11,59,60,0.06)', borderColor: 'transparent' },
  tabLight: { minHeight: 50, borderRadius: 16, gap: 10 },
  tabPillLight: {
    borderRadius: 16,
    backgroundColor: colors.white,
    boxShadow: shadow.card,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
  // A group of cards with the page's usual space between them.
  stack: { gap: space.gap },
  count: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  stripToday: { borderColor: colors.mint, backgroundColor: 'rgba(94,224,181,0.14)' },
  // The chosen day shows the white pill behind it, so its own background and edge step aside.
  stripOn: { backgroundColor: 'transparent', borderColor: 'transparent' },
  stripPill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 16,
    backgroundColor: colors.white,
    boxShadow: shadow.dark,
  },
  onlyDay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 21,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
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
  name: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tag: { alignSelf: 'flex-start', marginTop: 4 },

  info: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
  open: { padding: 14, gap: 14 },
  openTop: { flexDirection: 'row', gap: 14 },
  openText: { flex: 1, gap: 5 },
  why: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
  },
  answers: { flexDirection: 'row', gap: 8 },
  answer: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  answerSolid: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
    boxShadow: '0 8px 16px rgba(14,163,131,0.26)',
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
  },
  resultWait: { backgroundColor: '#FEF6E7' },
  moreButton: {
    minHeight: 46,
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.3)',
  },
  hiddenLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44 },
});
