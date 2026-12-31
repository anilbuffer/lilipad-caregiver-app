import { LinearGradient } from 'expo-linear-gradient';
import { Check, type LucideIcon } from 'lucide-react-native';
import { Fragment, useState, type ReactNode } from 'react';
import { StyleSheet, Switch, TextInput, View, type TextInputProps } from 'react-native';

import { CareArt } from '@/components/Art';
import { FLOAT } from '@/components/List';
import { Tap, Text } from '@/components/ui';
import { colors, fonts, noOutline, tones, type, type Tone } from '@/theme';

// What sheets and detail screens are built from, so they all read the same way: a soft tinted card
// that says what this is for, then white cards for the facts, the steps and the choices.

/** The tint of a lead card, from its bright corner to the white it fades into. */
const WASH: Record<Tone, readonly [string, string]> = {
  green: ['#D3F3E2', '#F4FCF8'],
  teal: ['#D2F0E6', '#F3FBF8'],
  blue: ['#DCE8FE', '#F6F9FF'],
  amber: ['#FDEBC4', '#FFFBF1'],
  red: ['#FBD9D9', '#FFF5F5'],
  purple: ['#E6DFFE', '#FAF8FF'],
  grey: ['#E3E9EE', '#F8FAFB'],
};

/** The first thing on a sheet or a part of a screen: one bold line and one quiet line, over a wash with the icon drawn large. */
export function Lead({
  icon: Icon,
  tone = 'teal',
  title,
  line,
  children,
}: {
  icon: LucideIcon;
  tone?: Tone;
  title: string;
  line?: string;
  children?: ReactNode;
}) {
  return (
    <View style={styles.lead}>
      <LinearGradient
        colors={WASH[tone]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.1, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.leadArt} pointerEvents="none">
        <Icon size={92} color={tones[tone].fg} strokeWidth={1.3} />
      </View>
      <View style={styles.leadText}>
        <Text weight="bold" size={15} color={colors.text} style={styles.leadTitle}>
          {title}
        </Text>
        {line ? (
          <Text size={type.body} color={colors.body} style={styles.leadLine}>
            {line}
          </Text>
        ) : null}
        {children}
      </View>
    </View>
  );
}

/** A white card for anything that is not a list of rows. */
export function Panel({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

/** Short points to read, each with the same small mark, or with its number. */
export function Points({
  items,
  icon: Icon,
  tone = 'teal',
  numbered,
}: {
  items: string[];
  icon: LucideIcon;
  tone?: Tone;
  numbered?: boolean;
}) {
  return (
    <View style={styles.card}>
      {items.map((text, i) => (
        <View key={text} style={styles.point}>
          <View style={[styles.pointMark, { backgroundColor: WASH[tone][0] }]}>
            {numbered ? (
              <Text weight="bold" size={type.helper} color={tones[tone].fg}>
                {i + 1}
              </Text>
            ) : (
              <Icon size={14} color={tones[tone].fg} strokeWidth={2.2} />
            )}
          </View>
          <Text weight="medium" size={type.body} color={colors.text} style={styles.pointText}>
            {text}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** One answer to choose from, as a row in a Group: what it is, and a ring that fills when it is picked. */
export function ChoiceRow({
  left,
  title,
  line,
  on,
  off,
  many,
  label,
  onPress,
}: {
  left?: ReactNode;
  title: string;
  line?: string;
  on: boolean;
  /** Cannot be picked yet. */
  off?: boolean;
  /** Several rows of the list may be on at once, as with a tick box. */
  many?: boolean;
  /** What a screen reader says for the row. */
  label: string;
  onPress: () => void;
}) {
  return (
    <Tap
      onPress={onPress}
      disabled={off}
      accessibilityRole={many ? 'checkbox' : 'radio'}
      accessibilityState={many ? { checked: on, disabled: !!off } : { selected: on, disabled: !!off }}
      accessibilityLabel={label}
      style={[styles.choice, on && styles.choiceOn, off && styles.choiceOff]}
      pressedStyle={{ backgroundColor: colors.tealRow }}>
      {left}
      <View style={{ flex: 1, gap: 1 }}>
        <Text weight={on ? 'semibold' : 'medium'} size={type.cardTitle} color={colors.text} numberOfLines={3}>
          {title}
        </Text>
        {line ? (
          <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
            {line}
          </Text>
        ) : null}
      </View>
      <View style={[styles.ring, on && styles.ringOn]}>
        {on ? <Check size={13} color={colors.white} strokeWidth={3.4} /> : null}
      </View>
    </Tap>
  );
}

/** A few short answers to pick one from, as pills. The picked one turns dark and gets a tick. */
export function PickChips({
  options,
  value,
  onPick,
  name,
}: {
  options: readonly string[];
  value: string;
  onPick: (option: string) => void;
  /** Read before each option by a screen reader, for example "Reason". */
  name: string;
}) {
  return (
    <View style={styles.chips} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o === value;
        return (
          <Tap
            key={o}
            onPress={() => onPick(o)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${name}: ${o}`}
            hitSlop={3}
            style={[styles.chip, on && styles.chipOn]}>
            {on ? <Check size={13} color={colors.white} strokeWidth={3} /> : null}
            <Text weight={on ? 'semibold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
              {o}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

/** A box to write in, with a teal edge while it is in use. `multiline` makes it tall enough for a few lines. */
export function NoteBox(props: TextInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.empty}
      {...props}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[styles.box, props.multiline && styles.boxTall, focused && styles.boxFocus]}
    />
  );
}

/** A setting that is on or off, as a row in a Group. */
export function SwitchRow({
  left,
  title,
  line,
  on,
  onChange,
}: {
  left?: ReactNode;
  title: string;
  line: string;
  on: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <View style={styles.choice}>
      {left}
      <View style={{ flex: 1, gap: 1 }}>
        <Text weight="medium" size={type.cardTitle} color={colors.text}>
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
        trackColor={{ false: '#C3CFCD', true: colors.teal }}
        thumbColor={colors.white}
      />
    </View>
  );
}

/** What a list shows when there is nothing in it. */
export function Empty({ title, line }: { title: string; line: string }) {
  return (
    <View style={styles.empty}>
      <CareArt size={110} />
      <Text weight="semibold" size={type.cardTitle} color={colors.text}>
        {title}
      </Text>
      <Text size={type.helper} color={colors.secondary} style={styles.emptyLine}>
        {line}
      </Text>
    </View>
  );
}

/** What happens, in order: numbers joined by a line. */
export function StepList({ steps }: { steps: { title: string; line: string }[] }) {
  return (
    <View style={styles.card}>
      {steps.map((s, i) => (
        <View key={s.title} style={styles.step}>
          <View style={styles.stepRail}>
            <View style={styles.stepDot}>
              <Text weight="bold" size={type.helper} color={colors.tealDark}>
                {i + 1}
              </Text>
            </View>
            {i < steps.length - 1 ? <View style={styles.stepLine} /> : null}
          </View>
          <View style={[styles.stepText, i < steps.length - 1 && styles.stepGap]}>
            <Text weight="semibold" size={type.cardTitle} color={colors.text}>
              {s.title}
            </Text>
            <Text size={type.helper} color={colors.secondary}>
              {s.line}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** The short steps of a form, side by side, before it is started. */
export function StepStrip({ steps }: { steps: { icon: LucideIcon; label: string }[] }) {
  return (
    <View style={[styles.card, styles.strip]}>
      {steps.map(({ icon: Icon, label }, i) => (
        <Fragment key={label}>
          {i > 0 ? <View style={styles.stripLine} /> : null}
          <View style={styles.stripStep}>
            <View style={styles.stripDot}>
              <Icon size={16} color={colors.tealDark} strokeWidth={2} />
            </View>
            <Text weight="medium" size={type.label} color={colors.body} style={styles.stripLabel} numberOfLines={2}>
              {label}
            </Text>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

/** The day of a visit at the start of a row: the weekday over the date, as a calendar page shows it. */
export function DayTile({ day, date, tone = 'teal' }: { day: string; date: number; tone?: Tone }) {
  return (
    <View style={[styles.day, { backgroundColor: tones[tone].bg }]}>
      <Text weight="semibold" size={type.label} color={tones[tone].fg} style={styles.dayName}>
        {day}
      </Text>
      <Text weight="bold" size={17} color={colors.header} style={styles.dayDate}>
        {date}
      </Text>
    </View>
  );
}

/** A time of day at the end of a row. */
export function TimePill({ time, tone = 'grey' }: { time: string; tone?: Tone }) {
  return (
    <View style={[styles.time, { backgroundColor: tones[tone].bg }]}>
      <Text weight="semibold" size={type.helper} color={tones[tone].fg} style={styles.timeText}>
        {time}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lead: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
  },
  leadArt: { position: 'absolute', right: -16, bottom: -20, opacity: 0.1, transform: [{ rotate: '-10deg' }] },
  leadText: { gap: 4, paddingVertical: 16, paddingLeft: 16, paddingRight: 56 },
  leadTitle: { letterSpacing: -0.2 },
  leadLine: { lineHeight: 19 },

  card: {
    gap: 12,
    padding: 15,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },

  point: { flexDirection: 'row', gap: 11 },
  pointMark: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  // Level with the mark on one line, and running down beside it on more.
  pointText: { flex: 1, lineHeight: 19, paddingTop: 3 },

  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minHeight: 56,
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: colors.white,
  },
  choiceOn: { backgroundColor: colors.tealRow },
  choiceOff: { opacity: 0.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    borderRadius: 19,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.12)',
  },
  chipOn: { backgroundColor: colors.header, borderColor: colors.header },
  box: {
    ...noOutline,
    minHeight: 48,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: 'rgba(11,59,60,0.12)',
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  boxTall: { minHeight: 96, textAlignVertical: 'top' },
  boxFocus: { borderColor: colors.teal, boxShadow: '0 0 0 4px rgba(14,163,131,0.12)' },
  empty: { alignItems: 'center', gap: 5, paddingVertical: 18 },
  emptyLine: { textAlign: 'center', maxWidth: 280 },
  ring: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#C3CFCD',
  },
  ringOn: { backgroundColor: colors.teal, borderColor: colors.teal },

  step: { flexDirection: 'row', gap: 12, marginBottom: -12 },
  stepRail: { alignItems: 'center', width: 28 },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DDF3EC',
  },
  stepLine: { flex: 1, width: 2, marginVertical: 3, borderRadius: 1, backgroundColor: '#DDF3EC' },
  stepText: { flex: 1, gap: 2, paddingTop: 4, paddingBottom: 12 },
  stepGap: { paddingBottom: 18 },

  strip: { flexDirection: 'row', gap: 0, paddingHorizontal: 8 },
  stripStep: { width: 66, alignItems: 'center', gap: 6 },
  stripDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DDF3EC',
  },
  stripLabel: { textAlign: 'center' },
  // Sits level with the middle of the round icons.
  stripLine: { flex: 1, height: 2, marginTop: 16, marginHorizontal: -12, borderRadius: 1, backgroundColor: '#DDF3EC' },

  day: { width: 46, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dayName: { lineHeight: 14 },
  dayDate: { lineHeight: 21, letterSpacing: -0.4 },
  time: { height: 26, paddingHorizontal: 9, borderRadius: 13, justifyContent: 'center' },
  timeText: { fontVariant: ['tabular-nums'] },
});
