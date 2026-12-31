import { LinearGradient } from 'expo-linear-gradient';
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
  Phone,
  Smartphone,
  MessageSquareText,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Lead, Points, SwitchRow } from '@/components/Panels';
import { Button, Screen, StatusTag, Tap, Text } from '@/components/ui';
import { callNumber } from '@/components/visit';
import { chatContacts, criticalAlerts, emergencyContacts, type ChatId } from '@/data/chat';
import { announcementsFor, type Announcement } from '@/data/messages';
import { notifyTopics } from '@/data/work';
import { incidentStatusLabel, incidentStatusTone } from '@/data/incident';
import { useStore } from '@/store';
import { colors, type } from '@/theme';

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
  const ways = [notify.push ? 'Push' : null, notify.sms ? (notify.push ? 'text' : 'Text') : null].filter(Boolean).join(' and ');

  return (
    <Screen
      back
      eyebrow="Stay in touch"
      title="Communication"
      intro="Chats, news and requests to your agency."
      art="bloom">
      {/* In an emergency the phone comes first, so it sits above everything else. */}
      <Tap
        onPress={() => setPanel('emergency')}
        accessibilityLabel="Emergency contacts"
        style={styles.urgent}
        pressedStyle={{ opacity: 0.9 }}>
        <LinearGradient
          colors={['#E5484D', '#B91C1C']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        {/* In its own box, so it is drawn over the red and not under it. */}
        <View>
          <Siren size={24} color={colors.white} strokeWidth={2} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="bold" size={type.cardTitle} color={colors.white}>
            Emergency contacts
          </Text>
          <Text size={type.helper} color="rgba(255,255,255,0.9)">
            911, the on-call nurse, your supervisor
          </Text>
        </View>
        <View style={styles.urgentCall}>
          <Phone size={17} color="#B91C1C" strokeWidth={2.4} />
        </View>
      </Tap>

      <SectionLabel>Chats</SectionLabel>
      <Group>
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
                  <Text
                    weight={unread ? 'bold' : 'medium'}
                    size={type.cardTitle}
                    color={colors.text}
                    style={{ flex: 1 }}
                    numberOfLines={1}>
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
      </Group>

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
          left={<Badge icon={Smartphone} tone="red" />}
          title="How alerts reach me"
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
        {emergencyContacts
          .filter((e) => e.urgent)
          .map((e) => (
            <Tap
              key={e.name}
              onPress={() => callNumber(e.phone)}
              accessibilityLabel={`Call ${e.name}, ${e.phone}`}
              style={styles.big}
              pressedStyle={{ opacity: 0.9 }}>
              <LinearGradient
                colors={['#E5484D', '#B91C1C']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="bold" size={20} color={colors.white} style={{ letterSpacing: -0.4 }}>
                  {e.name}
                </Text>
                <Text size={type.body} color="rgba(255,255,255,0.92)">
                  {e.line}
                </Text>
              </View>
              <View style={styles.bigCall}>
                <Phone size={22} color="#B91C1C" strokeWidth={2.4} />
              </View>
            </Tap>
          ))}
        <SectionLabel>Then tell your agency</SectionLabel>
        <Group>
          {emergencyContacts
            .filter((e) => !e.urgent)
            .map((e) => (
              <ListRow
                key={e.name}
                left={
                  <Badge
                    icon={Phone}
                    tone={e.name === 'Office' ? 'teal' : 'blue'}
                  />
                }
                title={e.name}
                line={`${e.line}\n${e.phone}`}
                label={`Call ${e.name}, ${e.phone}`}
                onPress={() => callNumber(e.phone)}
              />
            ))}
        </Group>
        <Text size={type.label} color={colors.empty} style={styles.center}>
          Demo: the numbers are made up, except 911.
        </Text>
      </Sheet>

      <Sheet
        open={panel === 'alerts'}
        onClose={() => setPanel(null)}
        title="How alerts reach me"
        line="And which ones you get"
        icon={BellRing}
        tone="red">
        <Lead
          icon={BellRing}
          tone={ways ? 'teal' : 'amber'}
          title={ways ? `${ways}, and in the app` : 'In the app only'}
          line={
            ways
              ? 'Urgent updates find you even when the app is closed.'
              : 'Turn one on, or you may miss an urgent change.'
          }
        />
        <Group>
          <SwitchRow
            left={<Badge icon={Smartphone} tone="teal" />}
            title="Push notifications"
            line="A banner on this phone"
            on={notify.push}
            onChange={(push) => setNotify({ ...notify, push })}
          />
          <SwitchRow
            left={<Badge icon={MessageSquareText} tone="blue" />}
            title="Text message (SMS)"
            line="To your mobile number"
            on={notify.sms}
            onChange={(sms) => setNotify({ ...notify, sms })}
          />
        </Group>
        <SectionLabel>What counts as urgent</SectionLabel>
        <Points icon={Check} items={criticalAlerts} />
        <SectionLabel>What I am told about</SectionLabel>
        <Group>
          {notifyTopics.map((t) => (
            <SwitchRow
              key={t.key}
              title={t.title}
              line={t.line}
              on={!mutedTopics.includes(t.key)}
              onChange={() => toggleTopic(t.key)}
            />
          ))}
        </Group>
        <Text size={type.label} color={colors.empty} style={styles.center}>
          Demo: your choices are kept, but no push notification or text message is sent yet.
        </Text>
      </Sheet>

      <Sheet
        open={!!news}
        onClose={() => setNews(null)}
        title="Announcement"
        line={news ? `${news.from} · ${news.when}` : undefined}
        icon={Megaphone}
        tone="purple">
        {news ? (
          <>
            <Lead icon={Megaphone} tone="purple" title={news.title} line={news.body} />
            <Text size={type.helper} color={colors.secondary} style={styles.center}>
              Sent to {news.audience}
            </Text>
            {news.ack && !acknowledged.includes(news.id) ? (
              <Button label="I have read this" icon={Check} onPress={() => acknowledge(news.id)} />
            ) : null}
            {news.ack && acknowledged.includes(news.id) ? (
              <Lead icon={Check} tone="green" title="Thank you" line="Your office can see that you have read it." />
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  urgent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#C62A2F',
    boxShadow: '0 10px 22px -10px rgba(185,28,28,0.55)',
  },
  urgentCall: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  big: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 18,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#C62A2F',
    boxShadow: '0 12px 26px -10px rgba(185,28,28,0.55)',
  },
  bigCall: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  chat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
    backgroundColor: colors.white,
  },
  chatTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
