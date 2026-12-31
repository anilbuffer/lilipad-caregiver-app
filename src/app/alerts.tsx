import { useRouter } from 'expo-router';
import {
  Award,
  BellRing,
  Check,
  CalendarClock,
  CalendarPlus,
  Clock,
  Mail,
  Megaphone,
  MessageSquareText,
  NotebookPen,
  PartyPopper,
  Siren,
  Smartphone,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { needsYou, useAlerts, type Alert, type AlertKind } from '@/alerts';
import { Badge, GoPill, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Button, FadeIn, GlassTile, Message, Screen, Stats, Tap, Text } from '@/components/ui';
import { useStore } from '@/store';
import { colors, noOutline, tones, type } from '@/theme';

type Filter = 'all' | AlertKind;

const kinds: { id: AlertKind; label: string; title: string; icon: LucideIcon }[] = [
  { id: 'clock', label: 'Reminders', title: 'Visit reminders and missed clock times', icon: Clock },
  { id: 'schedule', label: 'Schedule', title: 'New shifts and schedule changes', icon: CalendarClock },
  { id: 'notes', label: 'Notes', title: 'Documentation to finish', icon: NotebookPen },
  { id: 'cert', label: 'Training', title: 'Training, certifications and documents', icon: Award },
  { id: 'open', label: 'Open visits', title: 'Open visits', icon: CalendarPlus },
  { id: 'incident', label: 'Incidents', title: 'Incident follow-ups', icon: Siren },
  { id: 'news', label: 'News', title: 'Company announcements', icon: Megaphone },
  { id: 'message', label: 'Messages', title: 'Messages from the office', icon: Mail },
];

/**
 * Every notification, by kind: visit reminders and missed clock times, new shifts and schedule
 * changes, documentation to finish, credentials to renew, open visits, incident follow-ups,
 * company announcements and messages from the agency's office.
 */
export default function Alerts() {
  const router = useRouter();
  const { alerts, badge } = useAlerts();
  const { readMessage, notify, acknowledge } = useStore();
  // How a critical alert reaches the caregiver besides this list.
  const sentBy = [notify.push ? 'push' : null, notify.sms ? 'text message' : null].filter(Boolean).join(' and ');
  const [filter, setFilter] = useState<Filter>('all');
  const [reading, setReading] = useState<Alert | null>(null);

  function open(a: Alert) {
    // Opening an alert marks it as read. One with its own text is read in place.
    if (a.unread) readMessage(a.id);
    if (a.body) return setReading(a);
    if (!a.go) return;
    if (a.go.to === 'note') router.navigate({ pathname: '/visit-notes/[id]', params: { id: a.go.id } });
    else if (a.go.to === 'visit') router.navigate({ pathname: '/visit/[id]', params: { id: a.go.id } });
    else if (a.go.to === 'fix') router.navigate('/time-corrections');
    else if (a.go.to === 'training')
      router.navigate({
        pathname: '/training',
        params: { cred: a.go.cred, course: a.go.course, supervisory: a.go.supervisory },
      });
    else if (a.go.to === 'documents') router.navigate('/documents');
    else router.navigate('/schedule');
  }

  // The kinds to choose from, on the dark header, each with how many it holds.
  const unread = alerts.filter((a) => a.unread).length;
  const toRenew = alerts.filter((a) => a.kind === 'cert').length;
  const hero = (
    <>
      <Stats style={styles.tiles}>
        <GlassTile
          label="Need you"
          value={String(badge)}
          line={badge ? 'Act on these' : 'All clear'}
          icon={BellRing}
          color={badge ? '#FFD08A' : colors.mint}
          onPress={() => setFilter('all')}
        />
        <GlassTile
          label="Unread"
          value={String(unread)}
          line="Not opened"
          icon={Mail}
          onPress={() => setFilter('all')}
        />
        <GlassTile
          label="To renew"
          value={String(toRenew)}
          line="Credentials"
          icon={Award}
          onPress={() => setFilter('cert')}
        />
      </Stats>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="All" count={alerts.length} on={filter === 'all'} onPress={() => setFilter('all')} />
        {kinds
          .filter((k) => alerts.some((a) => a.kind === k.id))
          .map((k) => (
            <Chip
              key={k.id}
              label={k.label}
              count={alerts.filter((a) => a.kind === k.id).length}
              on={filter === k.id}
              onPress={() => setFilter(k.id)}
            />
          ))}
      </ScrollView>
    </>
  );

  // On "All", what needs doing now is lifted to the top and left out of the lists under it.
  const needs = filter === 'all' ? alerts.filter(needsYou) : [];
  const rest = alerts.filter((a) => !needs.includes(a));
  const shown = kinds.filter((k) => filter === 'all' || filter === k.id);
  const empty = !needs.length && shown.every((k) => !rest.some((a) => a.kind === k.id));

  return (
    <Screen
      back
      eyebrow={badge ? `${badge} need${badge === 1 ? 's' : ''} you` : 'All caught up'}
      title="Alerts"
      art="bloom"
      hero={hero}>
      {empty ? (
        <Message icon={PartyPopper} tone="green" title="Nothing here" line="New alerts will show up in this list." />
      ) : null}

      {needs.length ? (
        <FadeIn key="needs" soft style={styles.stack}>
          <SectionLabel>Do these first</SectionLabel>
          <Group>
            {needs.map((a) => (
              <NeedRow key={a.id} alert={a} icon={kinds.find((k) => k.id === a.kind)!.icon} onOpen={() => open(a)} />
            ))}
          </Group>
          {sentBy && needs.some((a) => a.critical) ? (
            <View style={styles.sent}>
              <Smartphone size={12} color={colors.secondary} />
              <Text size={type.label} color={colors.secondary} style={{ flex: 1 }}>
                The most important ones also reach you by {sentBy}.
              </Text>
            </View>
          ) : null}
        </FadeIn>
      ) : null}

      {shown.map((k) => {
        const list = rest.filter((a) => a.kind === k.id);
        if (!list.length) return null;
        return (
          <FadeIn key={`${filter}-${k.id}`} soft style={styles.stack}>
            <SectionLabel
              right={
                <Text weight="semibold" size={type.label} color={colors.secondary}>
                  {list.length}
                </Text>
              }>
              {k.title}
            </SectionLabel>
            <Group>
              {list.map((a) => (
                <ListRow
                  key={a.id}
                  left={<Badge icon={k.icon} tone={a.tone} dot={a.unread} />}
                  title={a.title}
                  line={a.line}
                  label={`${a.title}. ${a.line}${a.unread ? '. Unread' : ''}`}
                  right={
                    a.when ? (
                      <Text
                        weight={a.urgent ? 'semibold' : 'medium'}
                        size={type.label}
                        color={a.urgent ? tones[a.tone].fg : colors.secondary}>
                        {a.when}
                      </Text>
                    ) : null
                  }
                  onPress={() => open(a)}
                />
              ))}
            </Group>
          </FadeIn>
        );
      })}

      <Text size={type.label} color={colors.empty} style={styles.foot}>
        Demo: alerts show inside the app only. Push notifications, text messages and real office messages are not
        connected yet.
      </Text>

      <MessageSheet
        message={reading ? (alerts.find((a) => a.id === reading.id) ?? reading) : null}
        onAck={() => reading && acknowledge(reading.id)}
        sentBy={reading?.critical ? sentBy : ''}
        onClose={() => setReading(null)}
        onReply={() => {
          setReading(null);
          router.navigate({ pathname: '/chat/[id]', params: { id: 'supervisor' } });
        }}
      />
    </Screen>
  );
}

/** What the button on an alert that needs doing says. */
function actionFor(a: Alert) {
  if (a.body) return 'Read';
  if (a.go?.to === 'note') return a.title.startsWith('Note returned') ? 'Fix note' : 'Write note';
  if (a.go?.to === 'fix') return 'Fix time';
  if (a.go?.to === 'visit') return 'Open visit';
  if (a.go?.to === 'training') return a.go.course ? 'Continue' : 'Renew';
  if (a.go?.to === 'documents') return 'Open';
  return 'Open';
}

/** An alert that needs doing now: what it is, when, and the one thing to do about it. The whole row is the button. */
function NeedRow({ alert: a, icon, onOpen }: { alert: Alert; icon: LucideIcon; onOpen: () => void }) {
  return (
    <Tap
      onPress={onOpen}
      accessibilityLabel={`${a.title}. ${a.line}. ${a.when ?? ''}. ${actionFor(a)}`}
      style={styles.need}
      pressedStyle={{ backgroundColor: colors.tealRow }}>
      <Badge icon={icon} tone={a.tone} dot={a.unread} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text weight="medium" size={type.cardTitle} color={colors.text} numberOfLines={2}>
          {a.title}
        </Text>
        <Text size={type.helper} color={colors.secondary} numberOfLines={2}>
          {a.when && !a.line.includes(a.when) ? (
            <Text weight="semibold" size={type.helper} color={tones[a.tone].fg}>
              {a.when} ·{' '}
            </Text>
          ) : null}
          {a.line}
        </Text>
      </View>
      <GoPill label={actionFor(a)} />
    </Tap>
  );
}

/** One message from the office, opened in a sheet. */
function MessageSheet({
  message,
  sentBy,
  onClose,
  onReply,
  onAck,
}: {
  onAck: () => void;
  message: Alert | null;
  sentBy: string;
  onClose: () => void;
  onReply: () => void;
}) {
  return (
    <Sheet open={!!message} onClose={onClose} title={message?.title ?? 'Message'}>
      <View style={styles.from}>
        <BellRing size={15} color={colors.tealDark} />
        <Text weight="semibold" size={type.helper} color={colors.tealDark} style={{ flex: 1 }}>
          {message?.line}
        </Text>
        <Text size={type.label} color={colors.secondary}>
          {message?.when}
        </Text>
      </View>
      <Text size={type.body} color={colors.text} style={{ lineHeight: 19 }}>
        {message?.body}
      </Text>
      {sentBy ? (
        <View style={styles.sent}>
          <Smartphone size={12} color={colors.secondary} />
          <Text size={type.label} color={colors.secondary}>
            Critical: also sent by {sentBy}
          </Text>
        </View>
      ) : null}
      {message?.ack === 'needed' ? <Button label="I have read this" icon={Check} onPress={onAck} /> : null}
      {message?.ack === 'done' ? (
        <View style={styles.from}>
          <Check size={15} color={colors.tealDark} strokeWidth={3} />
          <Text weight="semibold" size={type.helper} color={colors.tealDark} style={{ flex: 1 }}>
            Acknowledged. Your office can see that you have read it.
          </Text>
        </View>
      ) : null}
      {message?.kind === 'incident' || message?.kind === 'message' ? (
        <Button label="Message my supervisor" kind="soft" icon={MessageSquareText} onPress={onReply} />
      ) : null}
    </Sheet>
  );
}

/** One choice on the dark header: a name and how many alerts it holds. */
function Chip({ label, count, on, onPress }: { label: string; count: number; on: boolean; onPress: () => void }) {
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`${label}, ${count}`}
      style={[styles.chip, on && styles.chipOn]}>
      <Text weight="semibold" size={type.helper} color={on ? colors.header : colors.white}>
        {label}
      </Text>
      <View style={[styles.chipCount, on && { backgroundColor: colors.tealSoft }]}>
        <Text weight="bold" size={type.label} color={on ? colors.tealDark : colors.white}>
          {count}
        </Text>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  tiles: { marginTop: 12 },
  chips: { gap: 8, paddingRight: 4, paddingTop: 12 },
  stack: { gap: 12 },
  need: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingLeft: 13,
    paddingRight: 10,
    paddingVertical: 9,
    backgroundColor: colors.white,
  },
  sent: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 4 },
  chip: {
    ...noOutline,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  chipCount: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  chipOn: { backgroundColor: colors.white, borderColor: colors.white },
  from: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  foot: { textAlign: 'center', marginTop: 4 },
});
