import { ChevronDown, ClipboardCheck, HandHeart, Heart, Phone, Pill, ShieldAlert, Target } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Face } from '@/components/Art';
import { Badge, Group, ListRow, SectionLabel } from '@/components/List';
import { Points } from '@/components/Panels';
import { CardArt } from '@/components/OnboardingArt';
import { FadeIn, softWhite, Tap, Text } from '@/components/ui';
import { callNumber } from '@/components/visit';
import { careGroups, optionalTasks } from '@/data/careConfig';
import { carePlans } from '@/data/carePlans';
import { howTaken, medList, medRole } from '@/data/medications';
import { services, type ServiceLine } from '@/data/services';
import { colors, headerGradient, radius, shadow, space, type } from '@/theme';

/**
 * A person's care plan, for reading: what to be careful about, the tasks for each service,
 * medications, the goals, how they like things, and who to call. The Care Plan tab and the
 * "Care plan" side of a visit both show this, so the two never disagree.
 */
export function PlanBody({
  name,
  lines,
  summary,
  record,
}: {
  /** The client's name, as it is written on their visits. */
  name: string;
  /** The service lines to list tasks for. With more than one, the caregiver picks which to read. */
  lines: ServiceLine[];
  /** Starts with what the support is for and when the plan was last reviewed. */
  summary?: boolean;
  /** Inside the client's record, where medications and people have a tab of their own: left out here. */
  record?: boolean;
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

  const first = name.split(' ')[0];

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

      {/* The whole plan on one page, in the order it is needed: what to be careful about comes first. */}
      {plan ? (
        <>
          <SectionLabel>Be careful</SectionLabel>
          <Points items={plan.precautions} icon={ShieldAlert} tone="amber" />
        </>
      ) : null}

      {/* The tasks, for one service at a time when the person has more than one */}
      <SectionLabel>{`${listTitle} for ${first}`}</SectionLabel>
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
      <FadeIn key={shownLine} soft>
        <Group>
          {groups.map((group, i) => (
            <TaskFold key={group.title} title={group.title} tasks={group.tasks} optional={optional} start={i === 0} />
          ))}
        </Group>
      </FadeIn>

      {meds.length && !record ? (
        <>
          <SectionLabel>Medications</SectionLabel>
          <Group>
            <ListRow
              left={<Badge icon={HandHeart} tone="teal" />}
              title={medRole(givesMeds).title}
              line={medRole(givesMeds).line}
            />
            {meds.map((m) => (
              <ListRow
                key={m.name}
                left={<Badge icon={Pill} tone={m.times.length ? 'blue' : 'amber'} />}
                title={`${m.name} ${m.dose}`}
                line={howTaken(m)}
              />
            ))}
          </Group>
        </>
      ) : null}

      {plan ? (
        <>
          <SectionLabel>Goals</SectionLabel>
          <Points items={plan.goals} icon={Target} tone="purple" numbered />

          <SectionLabel>{`What ${first} likes`}</SectionLabel>
          <Points items={plan.preferences} icon={Heart} tone="red" />
        </>
      ) : null}

      {plan && !record ? (
        <>
          <SectionLabel>Who to call</SectionLabel>
          <Group>
            {plan.contacts.map((c) => (
              <ListRow
                key={c.name}
                left={<Face name={c.name} size={38} />}
                title={c.name}
                line={c.role}
                right={
                  <Tap
                    onPress={() => callNumber(c.phone)}
                    accessibilityLabel={`Call ${c.name}`}
                    style={styles.call}
                    pressedStyle={{ backgroundColor: '#CDEEE3' }}>
                    <Phone size={17} color={colors.tealDark} strokeWidth={2.2} />
                  </Tap>
                }
              />
            ))}
          </Group>
        </>
      ) : null}

      {record ? null : (
        <Text size={type.label} color={colors.secondary} style={styles.center}>
          Demo plan. The goals, precautions, medications and contacts are made up.
        </Text>
      )}
    </View>
  );
}

/** One group of tasks as a row that opens in place. The first starts open, so the list explains itself. */
function TaskFold({
  title,
  tasks,
  optional,
  start,
}: {
  title: string;
  tasks: string[];
  optional: string[];
  start: boolean;
}) {
  const [open, setOpen] = useState(start);
  return (
    <View>
      <Tap
        onPress={() => setOpen(!open)}
        accessibilityLabel={`${title}, ${tasks.length}`}
        accessibilityState={{ expanded: open }}
        style={styles.fold}
        pressedStyle={{ backgroundColor: colors.tealRow }}>
        <Badge icon={ClipboardCheck} tone="green" />
        <Text weight="medium" size={type.cardTitle} color={colors.text} style={{ flex: 1 }}>
          {title}
        </Text>
        <View style={styles.count}>
          <Text weight="bold" size={type.label} color={colors.tealDark}>
            {tasks.length}
          </Text>
        </View>
        <View style={open ? styles.turned : null}>
          <ChevronDown size={18} color={colors.tealDark} strokeWidth={2.2} />
        </View>
      </Tap>
      {open ? (
        <FadeIn soft style={styles.tasks}>
          {tasks.map((task) => (
            <View key={task} style={styles.task}>
              <Text weight="medium" size={type.helper} color={colors.body}>
                {task}
                {optional.includes(task) ? ' · optional' : ''}
              </Text>
            </View>
          ))}
        </FadeIn>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.gap },
  center: { textAlign: 'center' },
  about: {
    gap: 8,
    padding: 13,
    borderRadius: radius.card,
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
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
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
  fold: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 54,
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: colors.white,
  },
  turned: { transform: [{ rotate: '180deg' }] },
  count: {
    minWidth: 24,
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  // Under the name of the group, clear of its badge.
  tasks: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingLeft: 57, paddingRight: 13, paddingBottom: 13 },
  task: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.tealRow },
  call: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DDF3EC',
  },
});
