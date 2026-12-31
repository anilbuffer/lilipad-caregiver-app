import { useRouter } from 'expo-router';
import { CalendarClock, Heart, Navigation, Phone, Search, ShieldAlert, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { useAddressGate } from '@/components/AddressGate';
import { Chevron, SectionLabel } from '@/components/List';
import { GlassTile, Message, Screen, Stats, Tap, Text } from '@/components/ui';
import { Avatar, callNumber, Rise } from '@/components/visit';
import { carePlans } from '@/data/carePlans';
import { recordFor } from '@/data/clients';
import { formatDay, formatRange, formatTime, sameDay, type Visit } from '@/data/mock';
import { listAddress } from '@/data/confidential';
import { useStore } from '@/store';
import { colors, fonts, noOutline, radius, shadow, tones, type } from '@/theme';

type Client = { name: string; address: string; phone?: string; next?: Visit };

/**
 * My clients: the people on this caregiver's schedule, and nobody else. Each row says who they
 * are, where they live, when the caregiver sees them next and how many things to be careful
 * about. Opening one shows their whole record.
 */
export default function Clients() {
  const { visits, today } = useStore();
  const [find, setFind] = useState('');

  // Only the people this caregiver has visits with.
  const clients = useMemo(() => {
    const found = new Map<string, Client>();
    for (const v of visits) {
      const c = found.get(v.client) ?? { name: v.client, address: v.address };
      if (!c.phone && v.phone) c.phone = v.phone;
      if (!c.next && v.day >= today && (v.status === 'scheduled' || v.status === 'in_progress')) c.next = v;
      found.set(v.client, c);
    }
    return [...found.values()];
  }, [visits, today]);

  const shown = clients.filter((c) => c.name.toLowerCase().includes(find.trim().toLowerCase()));
  const onToday = (c: Client) => !!c.next && sameDay(c.next.day, today);
  const groups = [
    { title: 'Today', list: shown.filter(onToday) },
    { title: 'Other days', list: shown.filter((c) => !onToday(c)) },
  ];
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
    <Screen title="My clients" art="bloom" hero={hero}>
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

      {groups.map((g) =>
        g.list.length ? (
          <View key={g.title} style={styles.stack}>
            <SectionLabel>{g.title}</SectionLabel>
            {g.list.map((c, i) => (
              <Rise key={c.name} order={i}>
                <ClientCard client={c} today={today} />
              </Rise>
            ))}
          </View>
        ) : null,
      )}

      {shown.length ? (
        <Text size={type.label} color={colors.secondary} style={{ textAlign: 'center' }}>
          Only clients assigned to you are shown.
        </Text>
      ) : null}
    </Screen>
  );
}

/**
 * One client: who they are, the first thing to be careful about, when you see them, and the two
 * things needed on the way there. The top opens the whole record.
 */
function ClientCard({ client: c, today }: { client: Client; today: Date }) {
  const router = useRouter();
  // Directions to a confidential address follow the same rule here as everywhere else.
  const place = useAddressGate(c.name, c.address);
  const care = carePlans[c.name]?.precautions ?? [];
  const next = c.next;
  const live = next?.status === 'in_progress';
  const when = !next
    ? 'No visit coming up'
    : live
      ? next.daily
        ? 'With you today'
        : `Now · until ${formatTime(next.end)}`
      : `${sameDay(next.day, today) ? 'Today' : formatDay(next.day)} · ${next.daily ? 'All day' : formatRange(next)}`;
  return (
    <View style={styles.card}>
      <Tap
        onPress={() => router.navigate({ pathname: '/client/[name]', params: { name: c.name } })}
        accessibilityLabel={`${c.name}. ${when}. ${care.length} precautions. Open record`}
        style={styles.open}
        pressedStyle={{ backgroundColor: colors.tealRow }}>
        <View style={styles.top}>
          <Avatar name={c.name} size={46} />
          <View style={{ flex: 1, gap: 1 }}>
            <Text weight="semibold" size={15} color={colors.text} numberOfLines={1}>
              {c.name}
            </Text>
            <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
              {recordFor(c.name).age} years · {listAddress(c.name, c.address).split(',')[0]}
            </Text>
          </View>
          <Chevron />
        </View>
        {care.length ? (
          <View style={styles.careful}>
            <ShieldAlert size={14} color={tones.amber.fg} strokeWidth={2.2} />
            <Text weight="medium" size={type.helper} color={colors.text} style={{ flex: 1 }} numberOfLines={1}>
              {care[0]}
            </Text>
            {care.length > 1 ? (
              <Text weight="semibold" size={type.label} color={tones.amber.fg}>
                +{care.length - 1} more
              </Text>
            ) : null}
          </View>
        ) : null}
      </Tap>
      <View style={styles.foot}>
        {live ? <View style={styles.live} /> : <CalendarClock size={15} color={colors.tealDark} strokeWidth={2.1} />}
        <Text
          weight="semibold"
          size={type.helper}
          color={next ? colors.tealDark : colors.secondary}
          style={{ flex: 1 }}
          numberOfLines={1}>
          {when}
        </Text>
        {c.phone ? (
          <Tap
            onPress={() => callNumber(c.phone!)}
            accessibilityLabel={`Call ${c.name}`}
            hitSlop={4}
            style={styles.round}
            pressedStyle={{ backgroundColor: '#CDEEE3' }}>
            <Phone size={16} color={colors.tealDark} strokeWidth={2.2} />
          </Tap>
        ) : null}
        <Tap
          onPress={place.directions}
          disabled={!place.allow.ok}
          accessibilityLabel={`Directions to ${c.name}`}
          hitSlop={4}
          style={[styles.round, !place.allow.ok && { opacity: 0.4 }]}
          pressedStyle={{ backgroundColor: '#CDEEE3' }}>
          <Navigation size={16} color={colors.tealDark} strokeWidth={2.2} />
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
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
  card: {
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  open: { gap: 10, paddingHorizontal: 13, paddingTop: 12, paddingBottom: 10 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  careful: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: tones.amber.bg,
  },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 13,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  live: { width: 8, height: 8, borderRadius: 4, marginHorizontal: 3, backgroundColor: colors.teal },
  round: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DDF3EC',
  },
});
