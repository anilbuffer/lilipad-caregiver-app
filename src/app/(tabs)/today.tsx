import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Car,
  Check,
  Clock,
  Navigation,
  NotebookPen,
  Phone,
  Sparkles,
  Square,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Group, ListRow, SectionLabel } from '@/components/List';
import { SyncPanel, SyncTag } from '@/components/Sync';
import { Button, Screen, Tap, Text } from '@/components/ui';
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
  formatShortDay,
  formatTime,
  sameDay,
  statusLabel,
  statusTone,
  type Visit,
} from '@/data/mock';
import { useStore } from '@/store';
import { colors, shadow, tones, type } from '@/theme';

/**
 * Home, kept to what a caregiver needs at a glance: the visit happening now (or the next one) with
 * its one main button, anything still owed, and today's visits as a plain list. Everything else
 * lives on the Schedule tab.
 */
export default function Today() {
  const router = useRouter();
  const { today, todayVisits, nextVisit, notesToWrite, timesToFix, upcoming, openVisits, updateVisit } = useStore();
  const now = useNowMinutes();

  const openVisit = (id: string) => router.navigate({ pathname: '/visit/[id]', params: { id } });
  const count = todayVisits.length;
  const done = todayVisits.filter((v) => v.clockOut || v.status === 'logged').length;
  const live = todayVisits.find((v) => v.status === 'in_progress');
  // The visit to put in front: the one in progress, else the next one today, else the next day's.
  const focus = live ?? todayVisits.find((v) => v.status === 'scheduled') ?? nextVisit;
  const next = upcoming.filter((v) => v.id !== focus?.id).slice(0, 2);
  const logsOnly = count > 0 && todayVisits.every((v) => v.daily);
  const owed = notesToWrite.length + timesToFix.length;

  return (
    <Screen
      eyebrow={formatDay(today)}
      title={
        logsOnly
          ? 'Today’s daily log'
          : count
            ? `${count} ${count === 1 ? 'visit' : 'visits'} today`
            : 'No visits today'
      }
      intro={logsOnly ? (done ? 'Submitted' : 'Not submitted yet') : count ? `${done} of ${count} finished` : undefined}
      hero={
        focus ? (
          <NowCard
            visit={focus}
            today={today}
            now={now}
            onOpen={() => openVisit(focus.id)}
            onChange={(change) => updateVisit(focus.id, change)}
          />
        ) : (
          <View style={styles.now}>
            <Text weight="bold" size={17} color={colors.text}>
              Nothing scheduled
            </Text>
            <Text size={type.body} color={colors.secondary}>
              New visits from your agency will show up here.
            </Text>
          </View>
        )
      }>
      {/* Says nothing while online and synced. */}
      <SyncPanel />

      {owed ? (
        <>
          <SectionLabel>To do</SectionLabel>
          <Group>
            {notesToWrite.length ? (
              <ListRow
                left={<Glyph icon={NotebookPen} color={tones.amber.fg} />}
                title={`${notesToWrite.length} care ${notesToWrite.length === 1 ? 'note' : 'notes'} to write`}
                line={`Oldest is from ${formatDay(notesToWrite[0].day)}`}
                onPress={() => router.navigate('/notes')}
              />
            ) : null}
            {timesToFix.length ? (
              <ListRow
                left={<Glyph icon={Clock} color={tones.red.fg} />}
                title={`${timesToFix.length} clock ${timesToFix.length === 1 ? 'time' : 'times'} to fix`}
                line={`${statusLabel[timesToFix[0].status]} · ${formatDay(timesToFix[0].day)}`}
                onPress={() => router.navigate('/time-corrections')}
              />
            ) : null}
          </Group>
        </>
      ) : null}

      {count ? (
        <>
          <SectionLabel>Today</SectionLabel>
          <Group>
            {todayVisits.map((v) => (
              <VisitRow key={v.id} visit={v} onOpen={() => openVisit(v.id)} />
            ))}
          </Group>
        </>
      ) : null}

      {next.length ? (
        <>
          <SectionLabel
            right={
              <Tap onPress={() => router.navigate('/schedule')} accessibilityRole="link" style={styles.link}>
                <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                  Full schedule
                </Text>
              </Tap>
            }>
            Coming up
          </SectionLabel>
          <Group>
            {next.map((v) => (
              <VisitRow key={v.id} visit={v} showDay onOpen={() => openVisit(v.id)} />
            ))}
          </Group>
        </>
      ) : null}

      {openVisits.length ? (
        <Group>
          <ListRow
            left={<Glyph icon={Sparkles} color={colors.tealDark} />}
            title={`${openVisits.length} open ${openVisits.length === 1 ? 'visit' : 'visits'} to pick up`}
            line="See them on the Schedule tab"
            onPress={() => router.navigate('/schedule')}
          />
        </Group>
      ) : null}
    </Screen>
  );
}

/** A plain icon at the start of a row. */
function Glyph({ icon: Icon, color }: { icon: LucideIcon; color: string }) {
  return (
    <View style={styles.glyph}>
      <Icon size={20} color={color} strokeWidth={2.1} />
    </View>
  );
}

/** The one card at the top: who, when, how it is going, and the single thing to do next. */
function NowCard({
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
  const router = useRouter();
  const live = v.status === 'in_progress';
  const isToday = sameDay(v.day, today);
  const traveling = v.travelStartedAt != null;
  const at = useSeconds(traveling);
  const until = v.start - now;
  const left = v.end - now;
  const share = live ? Math.min(1, Math.max(0, (now - v.start) / Math.max(1, v.end - v.start))) : 0;

  const status = v.daily
    ? 'Daily log · no clock in or out'
    : live
      ? left > 0
        ? `${asHours(left)} left · clocked in ${v.clockIn}`
        : `${asHours(-left)} past the planned end`
      : isToday
        ? until > 0
          ? `Starts in ${asHours(until)}`
          : 'Ready to start'
        : formatDay(v.day);

  const go = (pathname: '/clock-in/[id]' | '/clock-out/[id]') => router.navigate({ pathname, params: { id: v.id } });
  const canTravel = !live && isToday && !v.clockIn && !v.daily;

  return (
    <View style={styles.now}>
      <Tap onPress={onOpen} accessibilityLabel={`Open visit with ${v.client}`} style={styles.nowTop}>
        <View style={styles.nowHead}>
          {live ? (
            <LiveBadge />
          ) : (
            <Text weight="bold" size={type.label} color={colors.tealDark} style={styles.caps}>
              Up next
            </Text>
          )}
          <Text weight="medium" size={type.helper} color={colors.secondary}>
            {formatRange(v)}
          </Text>
        </View>
        <Text weight="bold" size={22} color={colors.text} numberOfLines={1} style={styles.name}>
          {v.client}
        </Text>
        <Text size={type.body} color={colors.secondary} numberOfLines={1}>
          {v.service}
        </Text>
        <Text
          weight="semibold"
          size={type.helper}
          color={live ? colors.tealDark : colors.body}
          style={{ marginTop: 6 }}>
          {status}
        </Text>
        {live ? (
          <View style={styles.track}>
            <View style={[styles.trackFill, { width: `${Math.round(share * 100)}%` }]} />
          </View>
        ) : null}
      </Tap>

      {/* One main button: what to do next for this visit. */}
      {live ? (
        <Button label="Clock out" icon={Square} onPress={() => go('/clock-out/[id]')} />
      ) : isToday && !v.clockIn && !v.daily ? (
        <Button label="Start visit" iconAfter={ArrowRight} onPress={() => go('/clock-in/[id]')} />
      ) : (
        <Button label={v.daily ? 'Open daily log' : 'View visit'} iconAfter={ArrowRight} onPress={onOpen} />
      )}

      {/* The quiet extras, side by side. */}
      <View style={styles.quick}>
        <Quick icon={Navigation} label="Maps" onPress={() => openInMaps(v.address)} />
        {v.phone ? <Quick icon={Phone} label="Call" onPress={() => callNumber(v.phone!)} /> : null}
        {canTravel ? (
          <Quick
            icon={traveling ? Square : Car}
            on={traveling}
            label={traveling ? asTimer(v.travelStartedAt!, at) : 'Travel time'}
            hint={traveling ? 'Stop travel time' : 'Start travel time for this visit'}
            onPress={() =>
              onChange(
                traveling
                  ? { travelStartedAt: undefined, travelMinutes: minutesSince(v.travelStartedAt!) }
                  : { travelStartedAt: Date.now() },
              )
            }
          />
        ) : null}
      </View>
    </View>
  );
}

/** A small quiet action under the main button. */
function Quick({
  icon: Icon,
  label,
  hint,
  on,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  hint?: string;
  on?: boolean;
  onPress: () => void;
}) {
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={hint ?? label}
      style={[styles.quickItem, on && { backgroundColor: colors.header }]}
      pressedStyle={{ opacity: 0.7 }}>
      <Icon size={15} color={on ? colors.white : colors.tealDark} strokeWidth={2.2} />
      <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.tealDark} numberOfLines={1}>
        {label}
      </Text>
    </Tap>
  );
}

/** One visit as a list row: the start time, who, the service, and how it stands. */
function VisitRow({ visit: v, showDay, onOpen }: { visit: Visit; showDay?: boolean; onOpen: () => void }) {
  const live = v.status === 'in_progress';
  const finished = !!v.clockOut || v.status === 'logged';
  const plain = v.status === 'scheduled';
  const [time, half] = formatTime(v.start).split(' ');
  return (
    <ListRow
      left={
        <View style={styles.time}>
          <Text weight="bold" size={15} color={colors.text}>
            {v.daily ? 'All' : time}
          </Text>
          <Text weight="medium" size={type.label} color={colors.secondary}>
            {showDay ? formatShortDay(v.day) : v.daily ? 'day' : half}
          </Text>
        </View>
      }
      title={v.client}
      line={plain || live ? v.service : `${statusLabel[v.status]} · ${v.service}`}
      label={`${v.client}, ${formatRange(v)}, ${statusLabel[v.status]}`}
      right={
        live ? (
          <LiveDot />
        ) : finished ? (
          v.pendingSync ? (
            <SyncTag pending />
          ) : (
            <Check size={18} color={colors.teal} strokeWidth={2.6} />
          )
        ) : plain ? null : (
          <View style={[styles.dot, { backgroundColor: tones[statusTone[v.status]].fg }]} />
        )
      }
      onPress={onOpen}
    />
  );
}

const styles = StyleSheet.create({
  now: { backgroundColor: colors.white, borderRadius: 22, padding: 16, gap: 12, boxShadow: shadow.card },
  nowTop: { gap: 2 },
  nowHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  caps: { textTransform: 'uppercase', letterSpacing: 1.1 },
  name: { letterSpacing: -0.5 },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.tealSoft, marginTop: 10, overflow: 'hidden' },
  trackFill: { height: 4, borderRadius: 2, backgroundColor: colors.teal },
  quick: { flexDirection: 'row', gap: 8 },
  quickItem: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    backgroundColor: colors.tealRow,
    paddingHorizontal: 8,
  },
  glyph: { width: 28, alignItems: 'center' },
  time: { width: 54 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  link: { minHeight: 32, justifyContent: 'center', paddingLeft: 12 },
});
