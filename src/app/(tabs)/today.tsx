import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  CalendarDays,
  Car,
  Check,
  ChevronRight,
  CircleCheck,
  Clock,
  HeartHandshake,
  History,
  LogIn,
  MapPin,
  Navigation,
  NotebookPen,
  PartyPopper,
  Phone,
  Sparkles,
  Square,
  Sun,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';

import { SyncPanel, SyncTag } from '@/components/Sync';
import {
  Card,
  FadeIn,
  IconSquare,
  prefersReducedMotion,
  Screen,
  StatusTag,
  Tap,
  Text,
  useCountUp,
} from '@/components/ui';
import {
  asHours,
  asTimer,
  callNumber,
  LiveBadge,
  LiveDot,
  minutesSince,
  openInMaps,
  useNowMinutes,
  useSeconds,
} from '@/components/visit';
import {
  formatDay,
  formatRange,
  formatTime,
  sameDay,
  statusLabel,
  statusTone,
  type OpenVisit,
  type Visit,
} from '@/data/mock';
import { useStore } from '@/store';
import { colors, shadow, space, tones, type, type Tone } from '@/theme';

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const native = Platform.OS !== 'web';

type Tab = 'today' | 'upcoming' | 'open' | 'recent';
type TabItem = { id: Tab; label: string; count: number; icon: LucideIcon; tone: Tone };

/**
 * Home, kept to about one screen: the visit happening now (or the next one) with its one main
 * button, then what is still owed, then one list at a time behind four tabs: today, the days to
 * come, open visits and recent ones.
 */
export default function Today() {
  const router = useRouter();
  const {
    today,
    todayVisits,
    nextVisit,
    notesToWrite,
    timesToFix,
    upcoming,
    recent,
    openVisits,
    requested,
    requestOpenVisit,
    updateVisit,
  } = useStore();
  const now = useNowMinutes();

  const openVisit = (id: string) => router.navigate({ pathname: '/visit/[id]', params: { id } });
  const count = todayVisits.length;
  const done = todayVisits.filter((v) => v.clockOut).length;
  const live = todayVisits.find((v) => v.status === 'in_progress');
  // The visit to put in front: the one in progress, else the next one today, else the next day's.
  const focus = live ?? todayVisits.find((v) => v.status === 'scheduled') ?? nextVisit;
  const [tab, setTab] = useState<Tab>(count ? 'today' : 'upcoming');
  const tabs: TabItem[] = [
    { id: 'today', label: 'Today', count, icon: Sun, tone: 'teal' },
    { id: 'upcoming', label: 'Upcoming', count: upcoming.length, icon: CalendarDays, tone: 'blue' },
    { id: 'open', label: 'Open', count: openVisits.length, icon: Sparkles, tone: 'purple' },
    { id: 'recent', label: 'Recent', count: recent.length, icon: History, tone: 'amber' },
  ];

  return (
    <Screen
      eyebrow={formatDay(today)}
      title={count ? `${count} ${count === 1 ? 'visit' : 'visits'} today` : 'No visits today'}
      intro={count ? `${done} of ${count} finished` : undefined}
      heroIcon={HeartHandshake}
      hero={
        focus ? (
          <FocusCard
            visit={focus}
            today={today}
            now={now}
            onOpen={() => openVisit(focus.id)}
            onChange={(change) => updateVisit(focus.id, change)}
          />
        ) : (
          <View style={styles.focus}>
            <Text weight="bold" size={17} color={colors.text}>
              Nothing scheduled
            </Text>
            <Text size={type.body} color={colors.secondary}>
              New visits from your agency will show up here.
            </Text>
          </View>
        )
      }>
      {/* Online or offline, and what is waiting to be sent. */}
      <SyncPanel />

      {/* What is still owed, always in view above the tabs. */}
      <Card>
        {notesToWrite.length === 0 && timesToFix.length === 0 ? (
          <Row
            icon={PartyPopper}
            tone="green"
            title="You’re all caught up"
            line="No notes to write and no clock times to fix."
          />
        ) : null}
        {notesToWrite.length ? (
          <Row
            icon={NotebookPen}
            tone="amber"
            title={`${notesToWrite.length} care ${notesToWrite.length === 1 ? 'note' : 'notes'} to write`}
            line={`Oldest is from ${formatDay(notesToWrite[0].day)}`}
            onPress={() => router.navigate('/notes')}
          />
        ) : null}
        {notesToWrite.length && timesToFix.length ? <View style={styles.rule} /> : null}
        {timesToFix.length ? (
          <Row
            icon={Clock}
            tone="red"
            title={`${timesToFix.length} clock ${timesToFix.length === 1 ? 'time' : 'times'} to fix`}
            line={`${statusLabel[timesToFix[0].status]} · ${formatDay(timesToFix[0].day)}`}
            onPress={() => router.navigate('/time-corrections')}
          />
        ) : null}
      </Card>

      {/* One list at a time. Each tab shows how many visits are behind it. */}
      <TabBar tabs={tabs} active={tab} onPick={setTab} />

      {/* The list settles into place each time the tab changes. */}
      <FadeIn key={tab} soft style={styles.list}>
        {tab === 'today' ? (
          count === 0 ? (
            <Empty line="No visits today. Enjoy your day." />
          ) : (
            // Today, in order, as a timeline.
            <View>
              {todayVisits.map((v, i) => (
                <View key={v.id} style={styles.step}>
                  <View style={styles.rail}>
                    <Marker visit={v} />
                    {i < count - 1 ? <View style={styles.railLine} /> : null}
                  </View>
                  <View style={[styles.stepBody, i === count - 1 && styles.stepLast]}>
                    <VisitRow
                      visit={v}
                      today={today}
                      onOpen={() => openVisit(v.id)}
                      onTravel={(change) => updateVisit(v.id, change)}
                    />
                  </View>
                </View>
              ))}
            </View>
          )
        ) : null}

        {tab === 'upcoming' ? (
          <>
            {upcoming.length === 0 ? <Empty line="Nothing else is scheduled yet." /> : null}
            {upcoming.map((v) => (
              <VisitRow key={v.id} visit={v} today={today} onOpen={() => openVisit(v.id)} />
            ))}
            <Tap onPress={() => router.navigate('/schedule')} accessibilityRole="link" style={styles.more}>
              <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                See my full schedule
              </Text>
              <ChevronRight size={15} color={colors.tealDark} />
            </Tap>
          </>
        ) : null}

        {tab === 'open' ? (
          <>
            {openVisits.length === 0 ? <Empty line="No open visits for you right now." /> : null}
            {openVisits.map((v) => (
              <OpenCard key={v.id} visit={v} asked={requested.includes(v.id)} onAsk={() => requestOpenVisit(v.id)} />
            ))}
          </>
        ) : null}

        {tab === 'recent' ? (
          <>
            {recent.length === 0 ? <Empty line="No recent visits yet." /> : null}
            {recent.map((v) => (
              <VisitRow key={v.id} visit={v} today={today} onOpen={() => openVisit(v.id)} />
            ))}
          </>
        ) : null}
      </FadeIn>
    </Screen>
  );
}

/** A ring that fills with `share` (0 to 1), with a big value and a small word in the middle. */
function Ring({ share, value, word }: { share: number; value: string; word: string }) {
  const size = 76;
  const stroke = 8;
  const r = (size - stroke) / 2;
  const around = 2 * Math.PI * r;
  // The ring sweeps round to its place instead of jumping there.
  const shown = useCountUp(Math.round(share * 1000), 900) / 1000;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={styles.ringSvg}>
        <Defs>
          <SvgGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#22CFA8" />
            <Stop offset="1" stopColor={colors.teal} />
          </SvgGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.tealSoft} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#ring)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${around} ${around}`}
          strokeDashoffset={around * (1 - Math.min(1, Math.max(0, shown)))}
          // Start the ring at the top instead of at three o'clock.
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text weight="bold" size={value.length > 5 ? 13 : 17} color={colors.text} style={{ letterSpacing: -0.5 }}>
        {value}
      </Text>
      <Text weight="semibold" size={9} color={colors.secondary} style={styles.caps}>
        {word}
      </Text>
    </View>
  );
}

/** A small worded link with an icon: "Open in Maps" or "Call". */
function LinkAction({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityRole="link" accessibilityLabel={label} hitSlop={6} style={styles.linkAction}>
      <Icon size={14} color={colors.tealDark} strokeWidth={2.3} />
      <Text weight="semibold" size={type.label} color={colors.tealDark}>
        {label}
      </Text>
    </Tap>
  );
}

/**
 * The one white card on the dark picture: the visit that matters right now. It shows how long is
 * left (or how long until it starts), where to go, and one main button.
 */
function FocusCard({
  visit: v,
  today,
  now,
  onOpen,
  onChange,
}: {
  visit: Visit;
  today: Date;
  now: number;
  onOpen: () => void;
  onChange: (change: Partial<Visit>) => void;
}) {
  const live = v.status === 'in_progress';
  const isToday = sameDay(v.day, today);
  const traveling = v.travelStartedAt != null;
  const at = useSeconds(traveling);

  const length = Math.max(1, v.end - v.start);
  const left = v.end - now;
  const until = v.start - now;
  const ring = live
    ? left > 0
      ? { share: Math.min(1, (now - v.start) / length), value: asHours(left), word: 'left' }
      : { share: 1, value: 'Time', word: 'is up' }
    : isToday && until > 0
      ? { share: Math.max(0.04, 1 - until / 120), value: asHours(until), word: 'to start' }
      : isToday
        ? { share: 1, value: 'Now', word: 'starting' }
        : { share: 0, value: weekdays[v.day.getDay()], word: formatTime(v.start).replace(':00', '') };

  return (
    <View style={styles.focus}>
      <View style={styles.focusTop}>
        {live ? (
          <LiveBadge />
        ) : (
          <View style={styles.upNext}>
            <Text weight="bold" size={type.label} color={colors.tealDark} style={styles.caps}>
              Up next
            </Text>
          </View>
        )}
        <Text weight="semibold" size={type.helper} color={colors.secondary}>
          {isToday ? formatRange(v) : `${formatDay(v.day)} · ${formatTime(v.start)}`}
        </Text>
      </View>

      <Tap onPress={onOpen} accessibilityLabel={`Open visit with ${v.client}`} style={styles.focusMain}>
        <Ring {...ring} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text
            weight="bold"
            size={18}
            color={colors.text}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}>
            {v.client}
          </Text>
          <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
            {v.service}
          </Text>
          <View style={styles.focusChip}>
            <LogIn size={13} color={v.clockIn ? colors.tealDark : colors.secondary} />
            <Text weight="semibold" size={type.label} color={v.clockIn ? colors.tealDark : colors.secondary}>
              {v.clockIn ? `Clocked in ${v.clockIn}` : 'Not clocked in yet'}
            </Text>
          </View>
        </View>
      </Tap>

      <View style={styles.where}>
        <MapPin size={14} color={colors.tealDark} strokeWidth={2.3} />
        <Text weight="medium" size={type.helper} color={colors.body} style={styles.address} numberOfLines={2}>
          {v.address}
        </Text>
      </View>
      <View style={styles.links}>
        <LinkAction icon={Navigation} label="Open in Maps" onPress={() => openInMaps(v.address)} />
        {v.phone ? <LinkAction icon={Phone} label="Call" onPress={() => callNumber(v.phone!)} /> : null}
      </View>

      {/* One main button: what to do next for this visit. */}
      <Tap onPress={onOpen} style={styles.mainShadow}>
        <LinearGradient
          colors={['#12615B', colors.header]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.main}>
          <Text weight="bold" size={15} color={colors.white} style={styles.mainLabel}>
            {live ? 'Open visit to clock out' : v.clockIn ? 'Open visit' : 'Open visit to clock in'}
          </Text>
          <View style={styles.mainArrow}>
            <ArrowRight size={17} color={colors.header} />
          </View>
        </LinearGradient>
      </Tap>

      {!live && isToday && !v.clockIn ? (
        <Tap
          onPress={() =>
            onChange(
              traveling
                ? { travelStartedAt: undefined, travelMinutes: minutesSince(v.travelStartedAt!) }
                : { travelStartedAt: Date.now() },
            )
          }
          style={[styles.travel, traveling && styles.travelOn]}>
          {traveling ? <Square size={15} color={colors.white} /> : <Car size={16} color={colors.tealDark} />}
          <Text weight="semibold" size={type.helper} color={traveling ? colors.white : colors.tealDark}>
            {traveling ? `Stop travel time · ${asTimer(v.travelStartedAt!, at)}` : 'Start Travel Time for This Visit'}
          </Text>
        </Tap>
      ) : null}
    </View>
  );
}

/**
 * The four tabs. Each has its own color and icon with the number of visits pinned to it, and a dark
 * pill slides under the chosen one.
 */
function TabBar({ tabs, active, onPick }: { tabs: TabItem[]; active: Tab; onPick: (tab: Tab) => void }) {
  const index = Math.max(
    0,
    tabs.findIndex((t) => t.id === active),
  );
  const [slide] = useState(() => new Animated.Value(index));
  const [width, setWidth] = useState(0);
  // The track has 5 px of padding on each side; the rest is shared equally.
  const each = width ? (width - 10) / tabs.length : 0;

  useEffect(() => {
    if (prefersReducedMotion()) {
      slide.setValue(index);
      return;
    }
    const run = Animated.spring(slide, { toValue: index, friction: 9, tension: 90, useNativeDriver: native });
    run.start();
    return () => run.stop();
  }, [slide, index]);

  return (
    <View style={styles.tabs} accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {each ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.tabPill,
            {
              width: each,
              transform: [
                {
                  translateX: slide.interpolate({
                    inputRange: [0, tabs.length - 1],
                    outputRange: [0, each * (tabs.length - 1)],
                  }),
                },
              ],
            },
          ]}>
          <LinearGradient
            colors={['#17806F', colors.header]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.tabPillFill}
          />
        </Animated.View>
      ) : null}
      {tabs.map((t) => {
        const on = t.id === active;
        const tone = tones[t.tone];
        return (
          <Tap
            key={t.id}
            onPress={() => onPick(t.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${t.label}, ${t.count}`}
            style={styles.tab}>
            <View style={[styles.tabIcon, { backgroundColor: on ? 'rgba(255,255,255,0.16)' : tone.bg }]}>
              <t.icon size={18} color={on ? colors.mint : tone.fg} />
              <View
                style={[
                  styles.tabCount,
                  on
                    ? { backgroundColor: colors.mint, borderColor: colors.header }
                    : { backgroundColor: tone.edge, borderColor: colors.white },
                ]}>
                <Text weight="bold" size={11} color={on ? colors.header : colors.white}>
                  {t.count}
                </Text>
              </View>
            </View>
            <Text
              weight={on ? 'bold' : 'semibold'}
              size={type.label}
              color={on ? colors.white : colors.body}
              numberOfLines={1}>
              {t.label}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

/** One quiet line for a tab with nothing in it. */
function Empty({ line }: { line: string }) {
  return (
    <Card style={styles.empty}>
      <Text size={type.body} color={colors.secondary}>
        {line}
      </Text>
    </Card>
  );
}

/** A row in the "Needs your attention" card. */
function Row({
  icon,
  tone,
  title,
  line,
  onPress,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  line: string;
  onPress?: () => void;
}) {
  return (
    <Tap onPress={onPress} style={styles.row} pressedStyle={{ backgroundColor: colors.tealRow }}>
      <IconSquare icon={icon} tone={tone} />
      <View style={{ flex: 1 }}>
        <Text weight="bold" size={type.body} color={colors.text}>
          {title}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {line}
        </Text>
      </View>
      {onPress ? (
        <View style={styles.go}>
          <ChevronRight size={16} color={colors.tealDark} />
        </View>
      ) : null}
    </Tap>
  );
}

/** The dot on the day's timeline: a tick when finished, a live dot when in progress, hollow when still to come. */
function Marker({ visit: v }: { visit: Visit }) {
  if (v.clockOut) {
    return (
      <View style={[styles.marker, styles.markerDone]}>
        <Check size={12} color={colors.white} strokeWidth={3.5} />
      </View>
    );
  }
  if (v.status === 'in_progress') {
    return (
      <View style={[styles.marker, styles.markerLive]}>
        <LiveDot />
      </View>
    );
  }
  return <View style={styles.marker} />;
}

/**
 * A visit in one compact card: the day, who, when, the clock times and the address, with
 * "Open in Maps" and "Call" links. The left part opens the visit.
 */
function VisitRow({
  visit: v,
  today,
  onOpen,
  onTravel,
}: {
  visit: Visit;
  today: Date;
  onOpen: () => void;
  /** Given for today's visits, where travel time can be started from the card. */
  onTravel?: (change: Partial<Visit>) => void;
}) {
  const live = v.status === 'in_progress';
  const traveling = v.travelStartedAt != null;
  const at = useSeconds(traveling);
  const canTravel = !!onTravel && !v.daily && v.status === 'scheduled' && sameDay(v.day, today);
  const clock = v.clockIn
    ? `In ${v.clockIn} · ${v.clockOut ? `Out ${v.clockOut}` : 'not clocked out'}`
    : 'Not clocked in';

  return (
    <Card style={[styles.visit, live && styles.visitLive]}>
      <View style={styles.visitTop}>
        <Tap onPress={onOpen} accessibilityLabel={`Open visit with ${v.client}`} style={styles.visitOpen}>
          <View style={[styles.date, live && styles.dateLive]}>
            <Text weight="bold" size={10} color={live ? colors.mint : colors.tealDark} style={styles.caps}>
              {weekdays[v.day.getDay()]}
            </Text>
            <Text weight="bold" size={16} color={live ? colors.white : colors.header}>
              {v.day.getDate()}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text weight="bold" size={15} color={colors.text} numberOfLines={1}>
              {v.client}
            </Text>
            <Text weight="semibold" size={type.helper} color={colors.body} numberOfLines={1}>
              {formatRange(v)}
            </Text>
            <Text size={type.helper} color={v.clockIn ? colors.tealDark : colors.secondary} numberOfLines={1}>
              {clock}
            </Text>
          </View>
        </Tap>
        {live ? <LiveBadge /> : <StatusTag label={statusLabel[v.status]} tone={statusTone[v.status]} />}
      </View>

      <View style={styles.visitWhere}>
        <MapPin size={14} color={colors.secondary} strokeWidth={2.3} />
        <Text weight="medium" size={type.helper} color={colors.body} style={styles.address} numberOfLines={1}>
          {v.address}
        </Text>
        {/* A finished visit says whether it has been sent yet. */}
        {v.clockOut ? <SyncTag pending={!!v.pendingSync} /> : null}
      </View>
      <View style={styles.links}>
        <LinkAction icon={Navigation} label="Open in Maps" onPress={() => openInMaps(v.address)} />
        {v.phone ? <LinkAction icon={Phone} label="Call" onPress={() => callNumber(v.phone!)} /> : null}
      </View>

      {v.travelMinutes && !traveling ? (
        <View style={styles.traveled}>
          <Car size={14} color={colors.tealDark} />
          <Text weight="semibold" size={type.label} color={colors.tealDark}>
            Travel time {asHours(v.travelMinutes)}
          </Text>
        </View>
      ) : null}

      {canTravel ? (
        <Tap
          onPress={() =>
            onTravel(
              traveling
                ? { travelStartedAt: undefined, travelMinutes: minutesSince(v.travelStartedAt!) }
                : { travelStartedAt: Date.now() },
            )
          }
          style={[styles.travel, traveling && styles.travelOn]}>
          {traveling ? <Square size={15} color={colors.white} /> : <Car size={16} color={colors.tealDark} />}
          <Text weight="semibold" size={type.helper} color={traveling ? colors.white : colors.tealDark}>
            {traveling ? `Stop travel time · ${asTimer(v.travelStartedAt!, at)}` : 'Start Travel Time for This Visit'}
          </Text>
        </Tap>
      ) : null}
    </Card>
  );
}

/** A visit nobody has taken yet. It can be asked for, but not opened or clocked into. */
function OpenCard({ visit: v, asked, onAsk }: { visit: OpenVisit; asked: boolean; onAsk: () => void }) {
  return (
    <Card style={styles.open}>
      <View style={styles.openTop}>
        <View style={styles.date}>
          <Text weight="bold" size={10} color={colors.tealDark} style={styles.caps}>
            {weekdays[v.day.getDay()]}
          </Text>
          <Text weight="bold" size={16} color={colors.header}>
            {v.day.getDate()}
          </Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text weight="bold" size={15} color={colors.text} numberOfLines={1}>
            {v.client}
          </Text>
          <Text weight="semibold" size={type.helper} color={colors.body} numberOfLines={1}>
            {formatRange(v)}
          </Text>
        </View>
      </View>

      <View style={styles.why}>
        <Sparkles size={14} color={tones.purple.fg} />
        <Text weight="semibold" size={type.label} color={tones.purple.fg} numberOfLines={1}>
          {v.why}
        </Text>
      </View>

      <View style={styles.visitWhere}>
        <MapPin size={14} color={colors.secondary} strokeWidth={2.3} />
        <Text weight="medium" size={type.helper} color={colors.body} style={styles.address} numberOfLines={2}>
          {v.address}
        </Text>
      </View>
      <View style={styles.links}>
        <LinkAction icon={Navigation} label="Open in Maps" onPress={() => openInMaps(v.address)} />
      </View>

      {asked ? (
        <View style={styles.asked}>
          <CircleCheck size={16} color={colors.tealDark} />
          <Text weight="semibold" size={type.label} color={colors.tealDark} style={{ flex: 1 }}>
            Asked for. Demo: nothing is sent.
          </Text>
        </View>
      ) : (
        <Tap onPress={onAsk} style={styles.ask}>
          <Text weight="bold" size={type.helper} color={colors.white}>
            Ask for this visit
          </Text>
        </Tap>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },

  focus: {
    marginTop: 16,
    padding: 14,
    gap: 10,
    borderRadius: 24,
    backgroundColor: colors.white,
    boxShadow: shadow.lift,
  },
  focusTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  upNext: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },
  focusMain: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  ringSvg: { position: 'absolute', top: 0, left: 0 },
  focusChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  where: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 9,
    paddingLeft: 10,
    borderRadius: 14,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  address: { flex: 1, lineHeight: 17 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  linkAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },
  mainShadow: { borderRadius: 999, boxShadow: shadow.dark },
  main: {
    minHeight: 48,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 42,
    paddingRight: 6,
  },
  mainLabel: { flex: 1, textAlign: 'center' },
  mainArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  travel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },
  travelOn: { backgroundColor: colors.teal, borderColor: colors.teal },

  // Four equal tabs on a white track. The pill under the chosen one is placed by TabBar.
  tabs: {
    flexDirection: 'row',
    padding: 5,
    borderRadius: 26,
    backgroundColor: colors.white,
    boxShadow: shadow.lift,
  },
  tabPill: { position: 'absolute', top: 5, bottom: 5, left: 5, borderRadius: 21, boxShadow: shadow.dark },
  tabPillFill: { flex: 1, borderRadius: 21 },
  tab: { flex: 1, minHeight: 70, alignItems: 'center', justifyContent: 'center', gap: 5 },
  tabIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tabCount: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { gap: space.gap },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 40,
  },
  empty: { padding: space.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 20 },
  rule: { height: 1, marginHorizontal: 14, backgroundColor: colors.line },
  go: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Today's timeline: a rail of markers down the left, a card for each visit on the right.
  step: { flexDirection: 'row', gap: 10 },
  rail: { width: 22, alignItems: 'center', paddingTop: 24 },
  railLine: {
    flex: 1,
    width: 2,
    marginTop: 4,
    marginBottom: -22,
    borderRadius: 1,
    backgroundColor: 'rgba(14,163,131,0.25)',
  },
  marker: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: 'rgba(14,163,131,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerDone: { backgroundColor: colors.teal, borderColor: colors.teal },
  markerLive: { backgroundColor: colors.tealSoft, borderColor: colors.teal },
  stepBody: { flex: 1, paddingBottom: space.gap },
  stepLast: { paddingBottom: 0 },

  visit: { padding: 12, gap: 8 },
  // The visit happening now gets a teal edge so it stands out from the rest.
  visitLive: { borderWidth: 1.5, borderColor: 'rgba(14,163,131,0.45)' },
  visitTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  visitOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  date: {
    width: 44,
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateLive: { backgroundColor: colors.header, borderColor: colors.header },
  visitWhere: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  traveled: { flexDirection: 'row', alignItems: 'center', gap: 6 },

  open: { padding: 12, gap: 8 },
  openTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  why: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: tones.purple.bg,
  },
  asked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
  },
  ask: {
    minHeight: 40,
    borderRadius: 999,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
