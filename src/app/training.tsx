import { BadgeCheck, CalendarClock, FileBadge, Phone, TriangleAlert } from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Badge, FLOAT, Group, LinkChip, ListRow, SectionLabel } from '@/components/List';
import { Glass, GlassTile, Screen, softWhite, StatusTag, Text, useCountUp } from '@/components/ui';
import { callNumber } from '@/components/visit';
import { buildCredentials, inService, officePhone } from '@/data/mock';
import { useStore } from '@/store';
import { colors, tones, type } from '@/theme';

const gold = '#FFD9A0';
const RING = 104;
const STROKE = 10;
const R = (RING - STROKE) / 2;
const AROUND = 2 * Math.PI * R;

export default function Training() {
  const { today, role } = useStore();
  const credentials = useMemo(() => buildCredentials(today, role), [today, role]);
  const left = inService.required - inService.done;
  const share = Math.min(1, inService.done / inService.required);
  // The ring fills up to the real share when the screen opens.
  const filled = useCountUp(share, 1000);
  const valid = credentials.filter((c) => c.tone === 'green').length;
  const toRenew = credentials.length - valid;
  const due = credentials.filter((c) => c.tone !== 'green');
  const ok = credentials.filter((c) => c.tone === 'green');

  // In-service hours as a ring, and the credentials counted, on the dark teal picture.
  const hero = (
    <>
      <Glass style={styles.hours}>
        <View
          style={styles.ring}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: inService.required, now: inService.done }}>
          <Svg width={RING} height={RING}>
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              r={R}
              stroke="rgba(255,255,255,0.16)"
              strokeWidth={STROKE}
              fill="none"
            />
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              r={R}
              stroke={colors.mint}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${AROUND * filled} ${AROUND}`}
              transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
              fill="none"
            />
          </Svg>
          <View style={styles.ringText}>
            <Text weight="bold" size={23} color={colors.white} style={styles.number}>
              {Math.round(filled * 100)}%
            </Text>
          </View>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text weight="semibold" size={11} color={softWhite} style={styles.caps}>
            In-service hours
          </Text>
          <Text weight="bold" size={24} color={colors.white} style={styles.number}>
            {inService.done} of {inService.required} h
          </Text>
          <Text weight="semibold" size={type.helper} color={left ? gold : colors.mint}>
            {left ? `${left} more ${left === 1 ? 'hour' : 'hours'} to finish this year` : 'Finished for this year'}
          </Text>
        </View>
      </Glass>

      <View style={styles.tiles}>
        <GlassTile label="On file" value={String(credentials.length)} line="Credentials" icon={FileBadge} />
        <GlassTile label="Valid" value={String(valid)} line="Up to date" icon={BadgeCheck} />
        <GlassTile
          label="To renew"
          value={String(toRenew)}
          line={toRenew ? 'Renew soon' : 'Nothing due'}
          icon={TriangleAlert}
          color={toRenew ? gold : colors.mint}
        />
      </View>
    </>
  );

  return (
    <Screen back eyebrow="My record" title="Training & credentials" art="bloom" hero={hero}>
      {/* How the record stands, in one sentence. */}
      <View style={styles.say}>
        <Text weight="bold" size={21} color={colors.text} style={styles.sayLine}>
          {toRenew
            ? `${toRenew} ${toRenew === 1 ? 'credential needs' : 'credentials need'} renewing.`
            : 'Everything is up to date.'}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {toRenew ? 'Renew these first so you can keep taking visits.' : 'Nothing is due right now.'}
        </Text>
      </View>

      {/* What is due comes first, each with its date and one thing to do. */}
      {due.map((c) => (
        <View key={c.id} style={[styles.due, { borderColor: tones[c.tone].bg }]}>
          <View style={styles.dueTop}>
            <Badge icon={TriangleAlert} tone={c.tone} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text weight="bold" size={16} color={colors.text} numberOfLines={2}>
                {c.name}
              </Text>
              <View style={styles.line}>
                <CalendarClock size={14} color={colors.secondary} />
                <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
                  {c.detail}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.dueFoot}>
            <StatusTag label={c.status} tone={c.tone} />
            <View style={{ flex: 1 }} />
            <LinkChip label="Call the office" onPress={() => callNumber(officePhone)} />
          </View>
        </View>
      ))}

      {ok.length ? <SectionLabel>Up to date</SectionLabel> : null}
      {ok.length ? (
        <Group>
          {ok.map((c) => (
            <ListRow
              key={c.id}
              left={<Badge icon={BadgeCheck} tone="green" />}
              title={c.name}
              line={c.detail}
              right={<StatusTag label={c.status} tone={c.tone} />}
            />
          ))}
        </Group>
      ) : null}

      <SectionLabel>In-service training</SectionLabel>
      <ListRow
        left={<Badge icon={Phone} tone="teal" />}
        title={left ? `${left} more ${left === 1 ? 'hour' : 'hours'} this year` : 'Finished for this year'}
        line="Ask the office about the next class"
        label="Call the office about in-service training"
        onPress={() => callNumber(officePhone)}
      />

      <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
        Demo: the credentials, dates and office number are made up.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },
  number: { fontVariant: ['tabular-nums'] },
  hours: { flexDirection: 'row', alignItems: 'center', gap: 18, padding: 18, marginTop: 20 },
  ring: { width: RING, height: RING },
  ringText: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 10 },

  say: { gap: 2, marginTop: 2 },
  sayLine: { letterSpacing: -0.4, lineHeight: 27 },
  due: { padding: 14, gap: 12, borderRadius: 24, backgroundColor: colors.white, borderWidth: 1.5, boxShadow: FLOAT },
  dueTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dueFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
