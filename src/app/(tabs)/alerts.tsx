import { useRouter } from 'expo-router';
import { Award, BellRing, CalendarPlus, Clock, Mail, PartyPopper, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useAlerts, type Alert, type AlertKind } from '@/alerts';
import { Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { FadeIn, Message, Screen, softWhite, Tap, Text } from '@/components/ui';
import { useStore } from '@/store';
import { colors, noOutline, tones, type } from '@/theme';

type Filter = 'all' | AlertKind;

const kinds: { id: AlertKind; label: string; title: string; icon: LucideIcon }[] = [
  { id: 'clock', label: 'Clock', title: 'Clock in and out', icon: Clock },
  { id: 'cert', label: 'Credentials', title: 'Certifications and evaluations', icon: Award },
  { id: 'open', label: 'Open visits', title: 'Open visits', icon: CalendarPlus },
  { id: 'message', label: 'Messages', title: 'Messages from the office', icon: Mail },
];

/**
 * Everything that needs the caregiver's attention, in four kinds: late clock times, credentials and
 * evaluations to renew, open visits, and messages from the agency's office.
 */
export default function Alerts() {
  const router = useRouter();
  const { alerts, badge } = useAlerts();
  const { readMessage } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [reading, setReading] = useState<Alert | null>(null);

  function open(a: Alert) {
    if (a.kind === 'message') {
      // Opening a message marks it as read.
      readMessage(a.id);
      return setReading(a);
    }
    if (!a.go) return;
    if (a.go.to === 'visit') router.navigate({ pathname: '/visit/[id]', params: { id: a.go.id } });
    else if (a.go.to === 'fix') router.navigate('/time-corrections');
    else if (a.go.to === 'training') router.navigate('/training');
    else router.navigate('/schedule');
  }

  // The kinds to choose from, on the dark header, each with how many it holds.
  const hero = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      <Chip label="All" count={alerts.length} on={filter === 'all'} onPress={() => setFilter('all')} />
      {kinds.map((k) => (
        <Chip
          key={k.id}
          label={k.label}
          count={alerts.filter((a) => a.kind === k.id).length}
          on={filter === k.id}
          onPress={() => setFilter(k.id)}
        />
      ))}
    </ScrollView>
  );

  const shown = kinds.filter((k) => filter === 'all' || filter === k.id);
  const empty = shown.every((k) => !alerts.some((a) => a.kind === k.id));

  return (
    <Screen
      eyebrow="Alerts"
      title={badge ? `${badge} need${badge === 1 ? 's' : ''} you` : 'All caught up'}
      intro={badge ? 'Clock times and unread messages.' : 'Nothing needs you right now.'}
      hero={hero}>
      {empty ? (
        <Message icon={PartyPopper} tone="green" title="Nothing here" line="New alerts will show up in this list." />
      ) : null}

      {shown.map((k) => {
        const list = alerts.filter((a) => a.kind === k.id);
        if (!list.length) return null;
        return (
          <FadeIn key={`${filter}-${k.id}`} soft style={{ gap: 10 }}>
            <SectionLabel>{k.title}</SectionLabel>
            <Group>
              {list.map((a) => (
                <ListRow
                  key={a.id}
                  left={
                    <View style={styles.glyph}>
                      <k.icon size={20} color={tones[a.tone].fg} strokeWidth={2.1} />
                      {a.unread ? <View style={styles.unread} /> : null}
                    </View>
                  }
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
        Demo: alerts show inside the app only. Push notifications and real office messages are not connected yet.
      </Text>

      <MessageSheet message={reading} onClose={() => setReading(null)} />
    </Screen>
  );
}

/** One message from the office, opened in a sheet. */
function MessageSheet({ message, onClose }: { message: Alert | null; onClose: () => void }) {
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
      <Text size={type.body} color={colors.text} style={{ lineHeight: 23 }}>
        {message?.body}
      </Text>
      <Text size={type.label} color={colors.empty}>
        Replies are not connected in this demo. Call the office if you need to answer.
      </Text>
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
      <Text weight="bold" size={type.label} color={on ? colors.tealDark : softWhite}>
        {count}
      </Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  chips: { gap: 8, paddingRight: 4 },
  chip: {
    ...noOutline,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  chipOn: { backgroundColor: colors.white, borderColor: colors.white },
  glyph: { width: 28, alignItems: 'center' },
  unread: {
    position: 'absolute',
    top: -3,
    right: -1,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.coral,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  from: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  foot: { textAlign: 'center', marginTop: 4 },
});
