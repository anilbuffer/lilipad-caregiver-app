import { useRouter } from 'expo-router';
import { Heart, MapPin } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Face } from '@/components/Art';
import { ListRow, SectionLabel, TextBadge } from '@/components/List';
import { FadeIn, Message, Screen, Tap, Text } from '@/components/ui';
import { PlanBody } from '@/components/PlanBody';
import { Avatar } from '@/components/visit';
import { carePlans } from '@/data/carePlans';
import { formatDay, formatRange, sameDay, type Visit } from '@/data/mock';
import { services, type ServiceLine, type Waiver } from '@/data/services';
import { useStore } from '@/store';
import { colors, shadow, space, type } from '@/theme';

type Client = { name: string; address: string; lines: ServiceLine[]; waivers: Waiver[]; next?: Visit };

/**
 * The care plan for each person this caregiver supports: what the support is for, the goals, what
 * to be careful about, the tasks for each service, medications, and who to call. It is for reading;
 * what was done on a visit is recorded on the visit itself.
 */
export default function CarePlanTab() {
  const router = useRouter();
  const { visits, today } = useStore();

  // The people on this caregiver's schedule, with the services and waivers their visits use.
  const clients = useMemo(() => {
    const found = new Map<string, Client>();
    for (const v of visits) {
      const c = found.get(v.client) ?? { name: v.client, address: v.address, lines: [], waivers: [] };
      if (!c.lines.includes(v.line)) c.lines.push(v.line);
      if (v.waiver && !c.waivers.includes(v.waiver)) c.waivers.push(v.waiver);
      if (!c.next && v.day >= today && (v.status === 'scheduled' || v.status === 'in_progress')) c.next = v;
      found.set(v.client, c);
    }
    return [...found.values()];
  }, [visits, today]);

  const [picked, setPicked] = useState(0);
  const client = clients[Math.min(picked, clients.length - 1)];

  if (!client) {
    return (
      <Screen eyebrow="Care Plan" title="No care plans yet">
        <Message
          icon={Heart}
          tone="grey"
          title="Nobody on your schedule"
          line="Care plans show up here with your visits."
        />
      </Screen>
    );
  }

  const plan = carePlans[client.name];

  // The people to choose from, on the dark header.
  const hero = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.people}>
      {clients.map((c, i) => {
        const on = i === picked;
        return (
          <Tap
            key={c.name}
            onPress={() => {
              setPicked(i);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`Care plan for ${c.name}`}
            style={[styles.person, on && styles.personOn]}>
            <View style={[styles.personMark, on && styles.personMarkOn]}>
              <Face name={c.name} size={34} />
            </View>
            <Text weight="semibold" size={type.helper} color={on ? colors.header : colors.white}>
              {c.name.split(' ')[0]}
            </Text>
          </Tap>
        );
      })}
    </ScrollView>
  );

  return (
    <Screen
      eyebrow={`${clients.length} ${clients.length === 1 ? 'person' : 'people'} you support`}
      title="Care Plan"
      art="bloom"
      hero={hero}>
      <FadeIn key={client.name} soft style={styles.stack}>
        {/* Who this plan is for, said plainly, with where they live and what pays for the care. */}
        <View style={styles.top}>
          <View style={styles.ring}>
            <Avatar name={client.name} size={56} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text weight="bold" size={21} color={colors.text} style={styles.headline} numberOfLines={1}>
              {client.name.split(' ')[0]}’s care plan
            </Text>
            <View style={styles.where}>
              <MapPin size={13} color={colors.secondary} strokeWidth={2.2} />
              <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }} numberOfLines={1}>
                {client.address}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.tags}>
          {client.lines.map((l) => (
            <View key={l} style={styles.lineTag}>
              <Text weight="bold" size={type.label} color={colors.white}>
                {services[l].short}
              </Text>
              <Text weight="medium" size={type.label} color="rgba(255,255,255,0.82)">
                {services[l].name}
              </Text>
            </View>
          ))}
          {client.waivers.map((w) => (
            <View key={w} style={styles.waiverTag}>
              <Text weight="semibold" size={type.label} color={colors.tealDark}>
                {w === 'CFC' ? 'CFC benefit' : `${w} waiver`}
              </Text>
            </View>
          ))}
        </View>

        <PlanBody
          key={client.name}
          summary
          name={client.name}
          lines={client.lines}
          lead={
            <>
              {/* The plan at a glance. */}
              {plan ? (
                <View style={styles.sum}>
                  <Sum value={plan.precautions.length} label="To be careful" />
                  <View style={styles.sumRule} />
                  <Sum value={plan.goals.length} label={plan.goals.length === 1 ? 'Goal' : 'Goals'} />
                  <View style={styles.sumRule} />
                  <Sum value={plan.contacts.length} label={plan.contacts.length === 1 ? 'Contact' : 'Contacts'} />
                </View>
              ) : null}

              {/* The next time this caregiver sees them, one tap from the plan. */}
              {client.next ? (
                <ListRow
                  left={
                    <TextBadge
                      top={String(client.next.day.getDate())}
                      bottom={WEEKDAYS[(client.next.day.getDay() + 6) % 7]}
                    />
                  }
                  title={sameDay(client.next.day, today) ? 'Next visit is today' : 'Next visit'}
                  line={`${formatDay(client.next.day)} · ${client.next.daily ? 'All day' : formatRange(client.next)}`}
                  label={`Next visit, ${formatDay(client.next.day)}. Open visit`}
                  onPress={() => router.navigate({ pathname: '/visit/[id]', params: { id: client.next!.id } })}
                />
              ) : null}

              <SectionLabel>The plan</SectionLabel>
            </>
          }
        />
      </FadeIn>
    </Screen>
  );
}

/** One number of the plan at a glance, with its label under it. */
function Sum({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.sumCell}>
      <Text weight="bold" size={20} color={colors.text} style={styles.sumValue}>
        {value}
      </Text>
      <Text weight="medium" size={type.label} color={colors.secondary}>
        {label}
      </Text>
    </View>
  );
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const styles = StyleSheet.create({
  stack: { gap: space.gap },
  people: { gap: 8, paddingTop: 16, paddingRight: 4 },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingLeft: 6,
    paddingRight: 14,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  personOn: { backgroundColor: colors.white, borderColor: colors.white },
  personMark: { borderRadius: 19, padding: 2, backgroundColor: 'rgba(255,255,255,0.18)' },
  personMarkOn: { backgroundColor: colors.mint },

  top: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 2 },
  ring: { padding: 3, borderRadius: 32, backgroundColor: colors.white, boxShadow: shadow.card },
  headline: { letterSpacing: -0.4, lineHeight: 27 },
  where: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sum: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: shadow.card,
  },
  sumCell: { flex: 1, alignItems: 'center', gap: 1 },
  sumValue: { letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  sumRule: { width: 1, height: 26, backgroundColor: colors.border },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  lineTag: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.header,
  },
  waiverTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },
});
