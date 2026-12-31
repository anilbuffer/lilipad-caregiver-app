import { useRouter } from 'expo-router';
import {
  BellRing,
  Check,
  Bot,
  Building2,
  CalendarSync,
  Megaphone,
  MessageSquareWarning,
  FileClock,
  Siren,
  MessageSquareText,
  Phone,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { Badge, FLOAT, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Button, GlassTile, Screen, Stats, StatusTag, Tap, Text } from '@/components/ui';
import { callNumber } from '@/components/visit';
import { chatContacts, criticalAlerts, emergencyContacts, type ChatId } from '@/data/chat';
import { announcementsFor, type Announcement } from '@/data/messages';
import { notifyTopics } from '@/data/work';
import { incidentStatusLabel, incidentStatusTone } from '@/data/incident';
import { useStore } from '@/store';
import { colors, tones, type } from '@/theme';

const CHAT_ICON: Record<ChatId, LucideIcon> = { office: Building2, supervisor: Stethoscope, assistant: Bot };

/**
 * Everything about staying in touch, in one place: chats with the office, the supervisor and the
 * assistant, then the requests a caregiver can send, who to call in an emergency, and how
 * critical alerts reach the phone.
 */
export default function Communication() {
  const router = useRouter();
  const {
    chats,
    unreadChats,
    issues,
    incidents,
    changeRequests,
    notify,
    setNotify,
    readMessages,
    readMessage,
    acknowledged,
    acknowledge,
    me,
    mutedTopics,
    toggleTopic,
  } = useStore();
  const [panel, setPanel] = useState<'emergency' | 'alerts' | null>(null);
  const [news, setNews] = useState<Announcement | null>(null);
  const ways = [notify.push ? 'Push' : null, notify.sms ? 'Text' : null].filter(Boolean).join(' and ');

  const hero = (
    <Stats style={styles.tiles}>
      <GlassTile
        label="Unread"
        value={String(unreadChats.length)}
        line="Chats"
        icon={MessageSquareText}
        color={unreadChats.length ? '#FFD9A0' : colors.mint}
      />
      <GlassTile label="Issues" value={String(issues.length)} line="Reported" icon={MessageSquareWarning} />
      <GlassTile label="Changes" value={String(changeRequests.length)} line="Asked for" icon={CalendarSync} />
    </Stats>
  );

  return (
    <Screen back eyebrow="Stay in touch" title="Communication" art="bloom" hero={hero}>
      {/* In an emergency the phone comes first, so it sits above everything else. */}
      <Tap
        onPress={() => setPanel('emergency')}
        accessibilityLabel="Emergency contacts"
        style={styles.urgent}
        pressedStyle={{ opacity: 0.9 }}>
        <Siren size={20} color={tones.red.fg} strokeWidth={2.2} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="bold" size={type.body} color={tones.red.fg}>
            Emergency contacts
          </Text>
          <Text size={type.helper} color={colors.body}>
            911, the on-call nurse, your supervisor
          </Text>
        </View>
        <Phone size={18} color={tones.red.fg} />
      </Tap>

      <SectionLabel>Chats</SectionLabel>
      {chatContacts.map((c) => {
        const list = chats[c.id];
        const last = list[list.length - 1];
        const unread = unreadChats.includes(c.id);
        return (
          <Tap
            key={c.id}
            onPress={() => router.navigate({ pathname: '/chat/[id]', params: { id: c.id } })}
            accessibilityLabel={`${c.name}, ${c.role}${unread ? ', new message' : ''}`}
            style={styles.chat}
            pressedStyle={{ backgroundColor: colors.tealRow }}>
            <Badge
              icon={CHAT_ICON[c.id]}
              tone={c.bot ? 'purple' : c.id === 'supervisor' ? 'blue' : 'teal'}
              dot={unread}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.chatTop}>
                <Text weight="bold" size={type.body} color={colors.text} style={{ flex: 1 }} numberOfLines={1}>
                  {c.name}
                </Text>
                <Text size={type.label} color={colors.secondary}>
                  {last?.at}
                </Text>
              </View>
              <Text
                weight={unread ? 'semibold' : 'regular'}
                size={type.helper}
                color={unread ? colors.text : colors.secondary}
                numberOfLines={1}>
                {last ? `${last.mine ? 'You: ' : ''}${last.text}` : c.role}
              </Text>
            </View>
          </Tap>
        );
      })}

      <SectionLabel>Company announcements</SectionLabel>
      <Group>
        {announcementsFor(me.line).map((n) => (
          <ListRow
            key={n.id}
            left={<Badge icon={Megaphone} tone="purple" dot={!readMessages.includes(n.id)} />}
            title={n.title}
            line={`${n.pinned ? 'Pinned · ' : ''}${n.when} · to ${n.audience}`}
            right={n.ack && !acknowledged.includes(n.id) ? <StatusTag label="Confirm" tone="amber" /> : undefined}
            label={`Announcement: ${n.title}${readMessages.includes(n.id) ? '' : '. Unread'}`}
            onPress={() => {
              readMessage(n.id);
              setNews(n);
            }}
          />
        ))}
      </Group>

      <SectionLabel>Ask or tell your agency</SectionLabel>
      <Group>
        <ListRow
          left={<Badge icon={Siren} tone="red" />}
          title="Report an incident"
          line={incidents.length ? `${incidents.length} sent` : 'A fall, an injury, a medication error…'}
          onPress={() => router.navigate('/incident')}
        />
        {/* Each report sent, with where it stands in the office's review. */}
        {incidents.map((r) => (
          <ListRow
            key={r.id}
            left={<Badge icon={FileClock} tone={incidentStatusTone[r.status]} />}
            title={`${r.id} · ${r.kind}, ${r.client.split(' ')[0]}`}
            line={incidentStatusLabel[r.status]}
            onPress={() => router.navigate({ pathname: '/incident-report/[id]', params: { id: r.id } })}
          />
        ))}
        <ListRow
          left={<Badge icon={MessageSquareWarning} tone="amber" />}
          title="Report an issue"
          line={issues.length ? `${issues.length} sent` : 'Something is wrong or not working'}
          onPress={() => router.navigate('/report-issue')}
        />
        <ListRow
          left={<Badge icon={CalendarSync} tone="blue" />}
          title="Request a schedule change"
          line={changeRequests.length ? `${changeRequests.length} waiting` : 'A different time, day or caregiver'}
          onPress={() => router.navigate('/schedule-change')}
        />
      </Group>

      <SectionLabel>Notifications</SectionLabel>
      <Group>
        <ListRow
          left={<Badge icon={BellRing} tone="amber" />}
          title="All my notifications"
          line="Reminders, schedule changes, follow-ups"
          onPress={() => router.navigate('/alerts')}
        />
        <ListRow
          left={<Badge icon={BellRing} tone="red" />}
          title="Push and text message settings"
          line={ways ? `${ways}, as well as in the app` : 'In the app only'}
          onPress={() => setPanel('alerts')}
        />
      </Group>

      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: no agency is connected. Chats answer with set replies, and nothing is really sent.
      </Text>

      <Sheet
        open={panel === 'emergency'}
        onClose={() => setPanel(null)}
        title="Emergency contacts"
        line="If someone is in danger, call 911 first"
        icon={Siren}
        tone="red">
        {emergencyContacts.map((e) => (
          <Tap
            key={e.name}
            onPress={() => callNumber(e.phone)}
            accessibilityLabel={`Call ${e.name}, ${e.phone}`}
            style={[styles.call, e.urgent && styles.callUrgent]}
            pressedStyle={{ opacity: 0.85 }}>
            <View style={{ flex: 1, gap: 1 }}>
              <Text weight="bold" size={type.body} color={e.urgent ? colors.white : colors.text}>
                {e.name}
              </Text>
              <Text size={type.helper} color={e.urgent ? 'rgba(255,255,255,0.85)' : colors.secondary}>
                {e.line}
                {e.urgent ? '' : ` · ${e.phone}`}
              </Text>
            </View>
            <View style={[styles.callIcon, e.urgent && { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
              <Phone size={17} color={e.urgent ? colors.white : colors.tealDark} strokeWidth={2.3} />
            </View>
          </Tap>
        ))}
        <Text size={type.label} color={colors.empty} style={styles.center}>
          Demo: the numbers are made up, except 911.
        </Text>
      </Sheet>

      <Sheet
        open={panel === 'alerts'}
        onClose={() => setPanel(null)}
        title="Notifications"
        line="How they reach you, and which ones"
        icon={BellRing}
        tone="red">
        <View style={styles.card}>
          <Toggle
            title="Push notifications"
            line="A banner on this phone"
            on={notify.push}
            onChange={(push) => setNotify({ ...notify, push })}
          />
          <View style={styles.rule} />
          <Toggle
            title="Text message (SMS)"
            line="For critical updates, to your mobile number"
            on={notify.sms}
            onChange={(sms) => setNotify({ ...notify, sms })}
          />
        </View>
        <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
          What counts as critical
        </Text>
        <View style={styles.card}>
          {criticalAlerts.map((a) => (
            <View key={a} style={styles.point}>
              <View style={styles.pointDot} />
              <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
                {a}
              </Text>
            </View>
          ))}
        </View>
        <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
          What I am told about
        </Text>
        <View style={styles.card}>
          {notifyTopics.map((t, i) => (
            <View key={t.key}>
              {i > 0 ? <View style={styles.rule} /> : null}
              <Toggle
                title={t.title}
                line={t.line}
                on={!mutedTopics.includes(t.key)}
                onChange={() => toggleTopic(t.key)}
              />
            </View>
          ))}
        </View>
        <Text size={type.label} color={colors.empty} style={styles.center}>
          Demo: your choices are kept, but no push notification or text message is sent yet.
        </Text>
      </Sheet>

      <Sheet
        open={!!news}
        onClose={() => setNews(null)}
        title={news?.title ?? ''}
        line={news ? `${news.from} · ${news.when}` : undefined}
        icon={Megaphone}
        tone="purple">
        <Text size={type.body} color={colors.text} style={{ lineHeight: 19 }}>
          {news?.body}
        </Text>
        <Text size={type.label} color={colors.secondary}>
          Sent to: {news?.audience}
        </Text>
        {news?.ack && !acknowledged.includes(news.id) ? (
          <Button label="I have read this" icon={Check} onPress={() => acknowledge(news.id)} />
        ) : null}
        {news?.ack && acknowledged.includes(news.id) ? (
          <Text weight="semibold" size={type.helper} color={colors.tealDark}>
            Acknowledged. Your office can see that you have read it.
          </Text>
        ) : null}
      </Sheet>
    </Screen>
  );
}

function Toggle({
  title,
  line,
  on,
  onChange,
}: {
  title: string;
  line: string;
  on: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <View style={styles.toggle}>
      <View style={{ flex: 1, gap: 1 }}>
        <Text weight="semibold" size={type.body} color={colors.text}>
          {title}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {line}
        </Text>
      </View>
      <Switch
        value={on}
        onValueChange={onChange}
        accessibilityLabel={title}
        trackColor={{ false: colors.empty, true: colors.teal }}
        thumbColor={colors.white}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  caps: { textTransform: 'uppercase', letterSpacing: 1.1 },
  tiles: { marginTop: 14 },
  urgent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 18,
    backgroundColor: tones.red.bg,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  chat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  chatTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  callUrgent: { backgroundColor: '#DC2626', borderColor: '#DC2626' },
  callIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  card: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  pointDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.teal },
});
