import { BadgeCheck, CalendarClock, TriangleAlert } from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Card, Glass, GlassTile, Screen, softWhite, StatusTag, Text, useCountUp } from '@/components/ui';
import { buildCredentials, inService } from '@/data/mock';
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
        <GlassTile label="On file" value={String(credentials.length)} line="Credentials" />
        <GlassTile label="Valid" value={String(valid)} line="Up to date" />
        <GlassTile
          label="To renew"
          value={String(toRenew)}
          line={toRenew ? 'Renew soon' : 'Nothing due'}
          color={toRenew ? gold : colors.mint}
        />
      </View>
    </>
  );

  return (
    <Screen back eyebrow="My record" title="Training & credentials" hero={hero}>
      <Text weight="bold" size={type.label} color={colors.secondary} style={[styles.caps, styles.section]}>
        My credentials
      </Text>

      {/* One card per credential: green when valid, amber when it needs renewing. */}
      {credentials.map((c) => {
        const ok = c.tone === 'green';
        const Icon = ok ? BadgeCheck : TriangleAlert;
        return (
          <Card
            key={c.id}
            style={[styles.row, !ok && { borderColor: tones[c.tone].edge, borderWidth: 1.5, padding: 15.5 }]}>
            <View style={[styles.icon, { backgroundColor: tones[c.tone].bg }]}>
              <Icon size={22} color={tones[c.tone].fg} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text weight="bold" size={type.cardTitle} color={colors.text}>
                {c.name}
              </Text>
              <View style={styles.line}>
                <CalendarClock size={14} color={colors.secondary} />
                <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
                  {c.detail}
                </Text>
              </View>
            </View>
            <StatusTag label={c.status} tone={c.tone} />
          </Card>
        );
      })}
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
  tiles: { flexDirection: 'row', gap: 8, marginTop: 8 },

  section: { paddingHorizontal: 4, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, minHeight: 80, borderRadius: 24 },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
