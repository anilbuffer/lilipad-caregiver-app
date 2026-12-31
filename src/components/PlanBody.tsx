import {
  ClipboardCheck,
  Heart,
  Phone,
  Pill,
  ShieldAlert,
  Target,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Face } from '@/components/Art';
import { Badge, FLOAT } from '@/components/List';
import { CardArt } from '@/components/OnboardingArt';
import { FadeIn, softWhite, Tap, Text } from '@/components/ui';
import { callNumber } from '@/components/visit';
import { careGroups, optionalTasks } from '@/data/careConfig';
import { carePlans } from '@/data/carePlans';
import { howTaken, medList, medRole } from '@/data/medications';
import { services, type ServiceLine } from '@/data/services';
import { colors, headerGradient, shadow, space, type, type Tone } from '@/theme';

/**
 * A person's care plan, for reading: what to be careful about, the goals, the tasks for each
 * service, medications, how they like things, and who to call. The Care Plan tab and the
 * "Care plan" side of a visit both show this, so the two never disagree.
 */
export function PlanBody({
  name,
  lines,
  summary,
  lead,
}: {
  /** The client's name, as it is written on their visits. */
  name: string;
  /** The service lines to list tasks for. With more than one, the caregiver picks which to read. */
  lines: ServiceLine[];
  /** Starts with what the support is for and when the plan was last reviewed. */
  summary?: boolean;
  /** Shown above the parts of the plan, under the summary. */
  lead?: ReactNode;
}) {
  const [line, setLine] = useState<ServiceLine | null>(null);
  const plan = carePlans[name];
  const shownLine = line && lines.includes(line) ? line : lines[0];
  const info = services[shownLine];
  // Skilled care lists ADLs, unskilled care lists Tasks: what is on the list is set for this person.
  const listTitle = info.care === 'skilled' ? 'ADLs' : 'Tasks';
  const groups = careGroups(name, shownLine, '');
  const optional = optionalTasks(name, shownLine);
  const givesMeds = lines.some((l) => services[l].meds);
  const meds = medList(name);

  // The parts of the plan, as tabs. Only the parts this person has are offered.
  const parts: { key: Part; label: string; icon: LucideIcon }[] = [
    ...(plan ? [{ key: 'careful' as const, label: 'Be careful', icon: ShieldAlert }] : []),
    ...(plan ? [{ key: 'goals' as const, label: 'Goals', icon: Target }] : []),
    { key: 'tasks' as const, label: listTitle, icon: ClipboardCheck },
    ...(meds.length ? [{ key: 'meds' as const, label: 'Medications', icon: Pill }] : []),
    ...(plan ? [{ key: 'likes' as const, label: 'Likes', icon: Heart }] : []),
    ...(plan ? [{ key: 'contacts' as const, label: 'Who to call', icon: UserRound }] : []),
  ];
  const [part, setPart] = useState<Part>('careful');
  const shown = parts.some((p) => p.key === part) ? part : parts[0].key;

  return (
    <View style={styles.stack}>
      {summary ? (
        // What the support is for, on the dark brand card, with the review dates as two small tags.
        <View style={styles.about}>
          <LinearGradient {...headerGradient} style={styles.fill} pointerEvents="none" />
          <View style={[styles.fill, { opacity: 0.55 }]} pointerEvents="none">
            <CardArt />
          </View>
          <Text weight="bold" size={12} color={colors.mint} style={styles.overline}>
            Care plan
          </Text>
          {plan ? (
            <>
              <Text weight="semibold" size={13} color={colors.white} style={styles.aboutText}>
                {plan.summary}
              </Text>
              <View style={styles.tags}>
                <View style={styles.glassTag}>
                  <Text weight="medium" size={type.label} color={softWhite}>
                    Reviewed{' '}
                    <Text weight="semibold" size={type.label} color={colors.white}>
                      {plan.reviewed}
                    </Text>
                  </Text>
                </View>
                <View style={styles.glassTag}>
                  <Text weight="medium" size={type.label} color={softWhite}>
                    Next review{' '}
                    <Text weight="semibold" size={type.label} color={colors.white}>
                      {plan.nextReview}
                    </Text>
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <Text size={type.body} color={softWhite}>
              No written plan has been shared for this person yet. Ask your agency.
            </Text>
          )}
        </View>
      ) : null}

      {lead}

      {/* One part of the plan at a time: slide the tabs sideways to reach the rest. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.partsBleed}
        contentContainerStyle={styles.parts}
        accessibilityRole="tablist">
        {parts.map((p) => {
          const on = p.key === shown;
          return (
            <Tap
              key={p.key}
              onPress={() => setPart(p.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={p.label}
              style={[styles.part, on && styles.partOn]}>
              <p.icon size={16} color={on ? colors.mint : colors.tealDark} strokeWidth={2.2} />
              <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.body}>
                {p.label}
              </Text>
            </Tap>
          );
        })}
      </ScrollView>

      {plan ? (
        <>
          <Block
            on={shown === 'careful'}
            icon={ShieldAlert}
            tone="amber"
            title="Be careful about"
            line={count(plan.precautions.length, 'thing')}>
            {plan.precautions.map((p) => (
              <Line key={p} dot={colors.coral} text={p} />
            ))}
          </Block>

          <Block
            on={shown === 'goals'}
            icon={Target}
            tone="purple"
            title="Goals"
            line={count(plan.goals.length, 'goal')}>
            {plan.goals.map((g) => (
              <Line key={g} dot={colors.teal} text={g} />
            ))}
          </Block>
        </>
      ) : null}

      {/* The tasks, for one service at a time when the person has more than one */}
      <Block
        on={shown === 'tasks'}
        icon={ClipboardCheck}
        tone="green"
        title={listTitle}
        line={`${info.name} · set for ${name.split(' ')[0]}`}>
        {lines.length > 1 ? (
          <View style={styles.tags} accessibilityRole="tablist">
            {lines.map((l) => {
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
          {groups.map((group) => (
            <View key={group.title} style={styles.group}>
              <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
                {group.title}
              </Text>
              <View style={styles.tags}>
                {group.tasks.map((task) => (
                  <View key={task} style={styles.task}>
                    <Text size={type.helper} color={colors.body}>
                      {task}
                      {optional.includes(task) ? ' · optional' : ''}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </FadeIn>
      </Block>

      {meds.length ? (
        <Block on={shown === 'meds'} icon={Pill} tone="blue" title="Medications" line={medRole(givesMeds).title}>
          {meds.map((m) => (
            <Line key={m.name} dot={colors.teal} text={`${m.name} ${m.dose} · ${howTaken(m)}`} />
          ))}
        </Block>
      ) : null}

      {plan ? (
        <>
          <Block
            on={shown === 'likes'}
            icon={Heart}
            tone="red"
            title="How they like things"
            line={count(plan.preferences.length, 'preference')}>
            {plan.preferences.map((p) => (
              <Line key={p} dot={colors.coral} text={p} />
            ))}
          </Block>

          <Block
            on={shown === 'contacts'}
            icon={UserRound}
            tone="teal"
            title="Who to call"
            line={count(plan.contacts.length, 'contact')}>
            {plan.contacts.map((c, i) => (
              <View key={c.name}>
                {i > 0 ? <View style={styles.rule} /> : null}
                <View style={styles.contact}>
                  <Face name={c.name} size={42} />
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

      <Text size={type.label} color={colors.secondary} style={styles.center}>
        Demo plan. The goals, precautions, medications and contacts are made up.
      </Text>
    </View>
  );
}

/** "3 goals", "1 contact". */
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

type Part = 'careful' | 'goals' | 'tasks' | 'meds' | 'likes' | 'contacts';

/** One part of the plan: an icon, a title, and its lines. It is shown only while its tab is chosen. */
function Block({
  on,
  icon,
  tone,
  title,
  line,
  children,
}: {
  on: boolean;
  icon: LucideIcon;
  tone: Tone;
  title: string;
  line?: string;
  children: ReactNode;
}) {
  if (!on) return null;
  return (
    <FadeIn soft style={styles.card}>
      <View style={styles.who}>
        <Badge icon={icon} tone={tone} />
        <View style={{ flex: 1 }}>
          <Text weight="bold" size={13} color={colors.text} style={{ letterSpacing: -0.2 }}>
            {title}
          </Text>
          {line ? (
            <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
              {line}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.cardRule} />
      {children}
    </FadeIn>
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
  card: {
    padding: space.card,
    gap: 10,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  // The tabs run to the edges of the screen, so the next one peeks in and invites a slide.
  partsBleed: { marginHorizontal: -space.page, flexGrow: 0 },
  parts: { gap: 8, paddingHorizontal: space.page, paddingVertical: 2 },
  part: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 21,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  partOn: { backgroundColor: colors.header, borderColor: colors.header },
  cardRule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  about: {
    gap: 8,
    padding: 13,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: colors.header,
    borderWidth: 1,
    borderColor: 'rgba(94,224,181,0.22)',
    boxShadow: shadow.dark,
  },
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  overline: { textTransform: 'uppercase', letterSpacing: 1.2 },
  aboutText: { lineHeight: 20, letterSpacing: -0.2 },
  glassTag: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 4, marginTop: 7 },
  pickLine: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickLineOn: { backgroundColor: colors.header, borderColor: colors.header },
  groups: { gap: 10 },
  group: { gap: 8 },
  task: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.fill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginBottom: 10 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(14,163,131,0.4)',
  },
});
