import { Banknote, CalendarCheck, Car, Clock, Phone, Receipt } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, FLOAT, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Glass, Screen, softWhite, StatusTag, Text } from '@/components/ui';
import { callNumber } from '@/components/visit';
import { formatDay, formatMoney, formatShortDay, officePhone } from '@/data/mock';
import type { PayStub } from '@/data/work';
import { useStore } from '@/store';
import { colors, type } from '@/theme';

const period = (p: PayStub) => `${formatShortDay(p.from)} – ${formatShortDay(p.to)}`;
const worked = (p: PayStub) => `${p.units} ${p.unit === 'day' ? 'days' : 'hours'}`;

/**
 * Pay, kept plain: what this period is worth so far, when it is paid, and the stubs of the
 * periods before. A stub opens to show how the amount was worked out.
 */
export default function Payroll() {
  const { pay } = useStore();
  const [open, setOpen] = useState<PayStub | null>(null);
  const [now, ...past] = pay;
  const year = past.reduce((sum, p) => sum + p.net, 0);

  const hero = (
    <Glass style={styles.hero}>
      <Text weight="semibold" size={12} color={colors.mint} style={styles.caps}>
        This pay period · so far
      </Text>
      <Text weight="bold" size={26} color={colors.white} style={styles.big}>
        {formatMoney(now.net)}
      </Text>
      <Text size={type.helper} color={softWhite}>
        {period(now)} · {worked(now)} at {formatMoney(now.rate)} a {now.unit}
      </Text>
      <View style={styles.heroFoot}>
        <CalendarCheck size={15} color={colors.mint} />
        <Text weight="semibold" size={type.helper} color={colors.white}>
          Pay day: {formatDay(now.payDay)}
        </Text>
      </View>
    </Glass>
  );

  return (
    <Screen back eyebrow="My record" title="Payroll" art="bloom" hero={hero}>
      <View style={styles.say}>
        <Text weight="bold" size={16} color={colors.text} style={styles.sayLine}>
          You are paid on {formatDay(now.payDay)}.
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          The amount is an estimate until the period closes on {formatDay(now.to)}.
        </Text>
      </View>

      <Breakdown stub={now} />

      <SectionLabel>Pay stubs</SectionLabel>
      <Group>
        {past.map((p) => (
          <ListRow
            key={p.id}
            left={<Badge icon={Receipt} tone="green" />}
            title={period(p)}
            line={`${formatMoney(p.net)} · paid ${formatShortDay(p.payDay)}`}
            label={`Pay stub ${period(p)}, ${formatMoney(p.net)}`}
            onPress={() => setOpen(p)}
          />
        ))}
      </Group>

      <View style={styles.year}>
        <Badge icon={Banknote} tone="teal" />
        <View style={{ flex: 1, gap: 1 }}>
          <Text size={type.helper} color={colors.secondary}>
            Paid in the last 6 weeks
          </Text>
          <Text weight="bold" size={type.cardTitle} color={colors.text}>
            {formatMoney(year)}
          </Text>
        </View>
      </View>

      <SectionLabel>Something wrong?</SectionLabel>
      <ListRow
        left={<Badge icon={Phone} tone="teal" />}
        title="Ask about my pay"
        line="Call the office about hours or a stub"
        label="Call the office about my pay"
        onPress={() => callNumber(officePhone)}
      />

      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: every amount, rate and date here is made up. No payroll system is connected.
      </Text>

      <Sheet
        open={!!open}
        onClose={() => setOpen(null)}
        title={open ? period(open) : ''}
        line={open ? `Paid ${formatDay(open.payDay)}` : undefined}
        icon={Receipt}
        tone="green">
        {open ? <Breakdown stub={open} /> : null}
        <Text size={type.label} color={colors.empty} style={styles.center}>
          Demo: this stub is made up and cannot be downloaded.
        </Text>
      </Sheet>
    </Screen>
  );
}

/** How one period's pay is worked out: what was earned, what was added, what was taken off. */
function Breakdown({ stub: p }: { stub: PayStub }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Text weight="bold" size={type.cardTitle} color={colors.text} style={{ flex: 1 }}>
          {p.open ? 'So far this period' : 'How it was worked out'}
        </Text>
        <StatusTag label={p.open ? 'Estimate' : 'Paid'} tone={p.open ? 'amber' : 'green'} />
      </View>
      <Line icon={Clock} label={`${worked(p)} × ${formatMoney(p.rate)}`} value={formatMoney(p.gross)} />
      <Line icon={Car} label={`Mileage · ${p.miles} miles`} value={`+ ${formatMoney(p.mileage)}`} />
      {p.deductions.map((d) => (
        <Line key={d.label} label={d.label} value={`− ${formatMoney(d.amount)}`} quiet />
      ))}
      <View style={styles.total}>
        <Text weight="bold" size={type.body} color={colors.text} style={{ flex: 1 }}>
          {p.open ? 'Estimated take-home' : 'Take-home pay'}
        </Text>
        <Text weight="bold" size={16} color={colors.tealDark} style={styles.number}>
          {formatMoney(p.net)}
        </Text>
      </View>
    </View>
  );
}

function Line({
  icon: Icon,
  label,
  value,
  quiet,
}: {
  icon?: typeof Clock;
  label: string;
  value: string;
  quiet?: boolean;
}) {
  return (
    <View style={styles.line}>
      <View style={styles.lineIcon}>{Icon ? <Icon size={15} color={colors.tealDark} /> : null}</View>
      <Text size={type.helper} color={quiet ? colors.secondary : colors.body} style={{ flex: 1 }}>
        {label}
      </Text>
      <Text weight="semibold" size={type.helper} color={quiet ? colors.secondary : colors.text} style={styles.number}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase', letterSpacing: 1.2 },
  center: { textAlign: 'center' },
  number: { fontVariant: ['tabular-nums'] },
  hero: { padding: 16, gap: 3, marginTop: 20 },
  big: { letterSpacing: -1, lineHeight: 36, fontVariant: ['tabular-nums'] },
  heroFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.22)',
  },
  say: { gap: 2, marginTop: 2 },
  sayLine: { letterSpacing: -0.4, lineHeight: 23 },
  card: {
    padding: 16,
    gap: 10,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 2 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lineIcon: { width: 20, alignItems: 'center' },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  year: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 22,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: 'rgba(14,163,131,0.22)',
  },
});
