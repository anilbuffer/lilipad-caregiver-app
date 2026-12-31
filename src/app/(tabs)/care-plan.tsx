import { useRouter } from 'expo-router';
import { CalendarClock, ChevronRight, Heart, MapPin, Search, ShieldAlert, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { GlassTile, Message, Screen, Stats, Tap, Text } from '@/components/ui';
import { Avatar, Rise } from '@/components/visit';
import { carePlans } from '@/data/carePlans';
import { recordFor } from '@/data/clients';
import { formatDay, formatRange, sameDay, type Visit } from '@/data/mock';
import { services, type ServiceLine } from '@/data/services';
import { listAddress } from '@/data/confidential';
import { useStore } from '@/store';
import { colors, fonts, noOutline, tones, type } from '@/theme';

type Client = { name: string; address: string; lines: ServiceLine[]; next?: Visit; visits: number };

/**
 * My clients: the people on this caregiver's schedule, and nobody else. Each row says who they
 * are, where they live, when the caregiver sees them next and how many things to be careful
 * about. Opening one shows their whole record.
 */
export default function Clients() {
  const router = useRouter();
  const { visits, today } = useStore();
  const [find, setFind] = useState('');

  // Only the people this caregiver has visits with.
  const clients = useMemo(() => {
    const found = new Map<string, Client>();
    for (const v of visits) {
      const c = found.get(v.client) ?? { name: v.client, address: v.address, lines: [], visits: 0 };
      if (!c.lines.includes(v.line)) c.lines.push(v.line);
      if (!c.next && v.day >= today && (v.status === 'scheduled' || v.status === 'in_progress')) c.next = v;
      c.visits += 1;
      found.set(v.client, c);
    }
    return [...found.values()];
  }, [visits, today]);

  const shown = clients.filter((c) => c.name.toLowerCase().includes(find.trim().toLowerCase()));
  const seenToday = clients.filter((c) => c.next && sameDay(c.next.day, today)).length;
  const cautions = clients.reduce((n, c) => n + (carePlans[c.name]?.precautions.length ?? 0), 0);

  const hero = (
    <Stats style={styles.tiles}>
      <GlassTile label="Clients" value={String(clients.length)} line="Assigned to you" />
      <GlassTile label="Today" value={String(seenToday)} line={seenToday === 1 ? 'Visit' : 'Visits'} />
      <GlassTile label="Precautions" value={String(cautions)} line="To know" color="#FFD9A0" />
    </Stats>
  );

  return (
    <Screen eyebrow="People you support" title="My clients" art="bloom" hero={hero}>
      {clients.length > 3 ? (
        <View style={styles.search}>
          <Search size={17} color={colors.secondary} />
          <TextInput
            value={find}
            onChangeText={setFind}
            placeholder="Find a client"
            placeholderTextColor={colors.empty}
            accessibilityLabel="Find a client"
            style={styles.searchInput}
          />
          {find ? (
            <Tap onPress={() => setFind('')} accessibilityLabel="Clear">
              <X size={16} color={colors.secondary} />
            </Tap>
          ) : null}
        </View>
      ) : null}

      <View style={styles.say}>
        <Text weight="bold" size={15} color={colors.text} style={{ letterSpacing: -0.4 }}>
          {clients.length === 1 ? 'You support 1 person.' : `You support ${clients.length} people.`}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          Only clients assigned to you are shown. Open one to see their record.
        </Text>
      </View>

      {clients.length === 0 ? (
        <Message
          icon={Heart}
          tone="grey"
          title="Nobody on your schedule"
          line="Clients show up here with your visits."
        />
      ) : null}
      {clients.length > 0 && shown.length === 0 ? (
        <Text size={type.body} color={colors.secondary} style={{ textAlign: 'center' }}>
          No client with that name.
        </Text>
      ) : null}

      {shown.map((c, i) => {
        const record = recordFor(c.name);
        const careful = carePlans[c.name]?.precautions.length ?? 0;
        const isToday = c.next && sameDay(c.next.day, today);
        return (
          <Rise key={c.name} order={i}>
            <Tap
              onPress={() => router.navigate({ pathname: '/client/[name]', params: { name: c.name } })}
              accessibilityLabel={`${c.name}, ${c.lines.map((l) => services[l].name).join(', ')}. Open record`}
              style={styles.card}
              pressedStyle={{ backgroundColor: colors.tealRow }}>
              <View style={styles.top}>
                <View style={styles.ring}>
                  <Avatar name={c.name} size={50} />
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text weight="semibold" size={15} color={colors.text} numberOfLines={1}>
                    {c.name}
                  </Text>
                  <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
                    {record.age} years · {c.lines.map((l) => services[l].short).join(' + ')}
                  </Text>
                  <View style={styles.where}>
                    <MapPin size={12} color={colors.secondary} strokeWidth={2.2} />
                    <Text size={type.helper} color={colors.secondary} numberOfLines={1} style={{ flex: 1 }}>
                      {listAddress(c.name, c.address).split(',')[0]}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={18} color={colors.tealDark} strokeWidth={2.2} opacity={0.7} />
              </View>
              <View style={styles.foot}>
                <View style={[styles.pill, isToday ? styles.pillToday : null]}>
                  <CalendarClock size={13} color={isToday ? colors.white : colors.tealDark} strokeWidth={2.2} />
                  <Text
                    weight="semibold"
                    size={type.label}
                    color={isToday ? colors.white : colors.tealDark}
                    numberOfLines={1}>
                    {c.next
                      ? isToday
                        ? `Today · ${c.next.daily ? 'All day' : formatRange(c.next)}`
                        : `Next: ${formatDay(c.next.day)}`
                      : 'No visit coming up'}
                  </Text>
                </View>
                {careful ? (
                  <View style={[styles.pill, { backgroundColor: tones.amber.bg }]}>
                    <ShieldAlert size={13} color={tones.amber.fg} strokeWidth={2.2} />
                    <Text weight="semibold" size={type.label} color={tones.amber.fg}>
                      {careful} to be careful
                    </Text>
                  </View>
                ) : null}
              </View>
            </Tap>
          </Rise>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tiles: { marginTop: 14 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.white,
    boxShadow: '0 1px 2px rgba(11,59,60,0.04), 0 10px 22px -14px rgba(11,59,60,0.16)',
  },
  searchInput: {
    ...noOutline,
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    paddingVertical: 8,
  },
  say: { gap: 2 },
  card: {
    padding: 12,
    gap: 10,
    borderRadius: 22,
    backgroundColor: colors.white,
    boxShadow: '0 1px 2px rgba(11,59,60,0.04), 0 14px 28px -14px rgba(11,59,60,0.18)',
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ring: { padding: 2, borderRadius: 28, backgroundColor: colors.tealSoft },
  where: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  foot: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
  },
  pillToday: { backgroundColor: colors.teal },
});
