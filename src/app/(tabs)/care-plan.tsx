import { useRouter } from 'expo-router';
import {
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  Heart,
  Phone,
  Pill,
  ShieldAlert,
  Target,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button, Card, FadeIn, IconSquare, Message, Screen, Tap, Text } from '@/components/ui';
import { Avatar, callNumber, initials } from '@/components/visit';
import { carePlans, medsFor } from '@/data/carePlans';
import { formatDay, formatRange, type Visit } from '@/data/mock';
import { services, type ServiceLine, type Waiver } from '@/data/services';
import { useStore } from '@/store';
import { colors, space, type, type Tone } from '@/theme';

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
  const [line, setLine] = useState<ServiceLine | null>(null);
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
  const shownLine = line && client.lines.includes(line) ? line : client.lines[0];
  const info = services[shownLine];
  const givesMeds = client.lines.some((l) => services[l].meds);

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
              setLine(null);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`Care plan for ${c.name}`}
            style={[styles.person, on && styles.personOn]}>
            <View style={[styles.personMark, on && { backgroundColor: colors.teal }]}>
              <Text weight="bold" size={11} color={colors.white}>
                {initials(c.name)}
              </Text>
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
      hero={hero}>
      <FadeIn key={client.name} soft style={styles.stack}>
        {/* Who this plan is for */}
        <Card style={styles.card}>
          <View style={styles.who}>
            <Avatar name={client.name} size={52} />
            <View style={{ flex: 1 }}>
              <Text weight="bold" size={17} color={colors.text} numberOfLines={1}>
                {client.name}
              </Text>
              <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
                {client.address}
              </Text>
            </View>
          </View>
          <View style={styles.tags}>
            {client.lines.map((l) => (
              <View key={l} style={styles.lineTag}>
                <Text weight="bold" size={type.label} color={colors.white}>
                  {services[l].short}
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
          {plan ? (
            <>
              <Text size={type.body} color={colors.body}>
                {plan.summary}
              </Text>
              <Text size={type.label} color={colors.secondary}>
                Reviewed {plan.reviewed} · next review {plan.nextReview}
              </Text>
            </>
          ) : (
            <Text size={type.body} color={colors.secondary}>
              No written plan has been shared for this person yet. Ask your agency.
            </Text>
          )}
        </Card>

        {plan ? (
          <>
            <Block icon={ShieldAlert} tone="amber" title="Be careful about">
              {plan.precautions.map((p) => (
                <Line key={p} dot={colors.coral} text={p} />
              ))}
            </Block>

            <Block icon={Target} tone="purple" title="Goals">
              {plan.goals.map((g) => (
                <Line key={g} dot={colors.teal} text={g} />
              ))}
            </Block>
          </>
        ) : null}

        {/* The tasks, for one service at a time when the person has more than one */}
        <Block icon={ClipboardCheck} tone="green" title="Care tasks" line={`${info.name} · ${info.role}`}>
          {client.lines.length > 1 ? (
            <View style={styles.tags} accessibilityRole="tablist">
              {client.lines.map((l) => {
                const on = l === shownLine;
                return (
                  <Tap
                    key={l}
                    onPress={() => setLine(l)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`${services[l].name} tasks`}
                    style={[styles.pickLine, on && styles.pickLineOn]}>
                    <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.body}>
                      {services[l].short}
                    </Text>
                  </Tap>
                );
              })}
            </View>
          ) : null}
          <FadeIn key={shownLine} soft style={styles.groups}>
            {info.groups.map((group) => (
              <View key={group.title} style={styles.group}>
                <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
                  {group.title}
                </Text>
                <View style={styles.tags}>
                  {group.tasks.map((task) => (
                    <View key={task} style={styles.task}>
                      <Text size={type.helper} color={colors.body}>
                        {task}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </FadeIn>
        </Block>

        {givesMeds ? (
          <Block icon={Pill} tone="blue" title="Medications" line="Given and recorded on the visit">
            {medsFor(client.name).map((m) => (
              <Line key={m} dot={colors.teal} text={m} />
            ))}
          </Block>
        ) : null}

        {plan ? (
          <>
            <Block icon={Heart} tone="red" title="How they like things">
              {plan.preferences.map((p) => (
                <Line key={p} dot={colors.coral} text={p} />
              ))}
            </Block>

            <Block icon={UserRound} tone="teal" title="Who to call">
              {plan.contacts.map((c, i) => (
                <View key={c.name}>
                  {i > 0 ? <View style={styles.rule} /> : null}
                  <View style={styles.contact}>
                    <View style={{ flex: 1 }}>
                      <Text weight="semibold" size={type.body} color={colors.text}>
                        {c.name}
                      </Text>
                      <Text size={type.helper} color={colors.secondary}>
                        {c.role}
                      </Text>
                    </View>
                    <Tap onPress={() => callNumber(c.phone)} accessibilityLabel={`Call ${c.name}`} style={styles.call}>
                      <Phone size={16} color={colors.tealDark} />
                      <Text weight="semibold" size={type.helper} color={colors.tealDark}>
                        Call
                      </Text>
                    </Tap>
                  </View>
                </View>
              ))}
            </Block>
          </>
        ) : null}

        {client.next ? (
          <Card style={styles.card}>
            <View style={styles.who}>
              <IconSquare icon={CalendarDays} tone="teal" />
              <View style={{ flex: 1 }}>
                <Text weight="bold" size={type.cardTitle} color={colors.text}>
                  Next visit
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {formatDay(client.next.day)} · {formatRange(client.next)}
                </Text>
              </View>
            </View>
            <Button
              label="Open visit"
              iconAfter={ArrowRight}
              onPress={() => router.navigate({ pathname: '/visit/[id]', params: { id: client.next!.id } })}
            />
          </Card>
        ) : null}

        <Text size={type.label} color={colors.secondary} style={styles.center}>
          Demo plan. The goals, precautions, medications and contacts are made up.
        </Text>
      </FadeIn>
    </Screen>
  );
}

/** One part of the plan: an icon, a title, and its lines. */
function Block({
  icon,
  tone,
  title,
  line,
  children,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  line?: string;
  children: ReactNode;
}) {
  return (
    <Card style={styles.card}>
      <View style={styles.who}>
        <IconSquare icon={icon} tone={tone} />
        <View style={{ flex: 1 }}>
          <Text weight="bold" size={type.cardTitle} color={colors.text}>
            {title}
          </Text>
          {line ? (
            <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
              {line}
            </Text>
          ) : null}
        </View>
      </View>
      {children}
    </Card>
  );
}

function Line({ dot, text }: { dot: string; text: string }) {
  return (
    <View style={styles.line}>
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <Text size={type.body} color={colors.body} style={{ flex: 1 }}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.gap },
  center: { textAlign: 'center' },
  caps: { textTransform: 'uppercase', letterSpacing: 1 },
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
  personMark: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },

  card: { padding: space.card, gap: 12 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  lineTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.header },
  waiverTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  dot: { width: 7, height: 7, borderRadius: 4, marginTop: 7 },
  pickLine: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickLineOn: { backgroundColor: colors.header, borderColor: colors.header },
  groups: { gap: 12 },
  group: { gap: 8 },
  task: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginBottom: 12 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.24)',
  },
});
