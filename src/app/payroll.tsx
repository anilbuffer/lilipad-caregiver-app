import { useRouter } from 'expo-router';
import {
  Banknote,
  CalendarCheck,
  Car,
  Check,
  CircleHelp,
  Clock,
  ClockAlert,
  FileQuestion,
  Hourglass,
  Landmark,
  Minus,
  Phone,
  Plus,
  Receipt,
  Send,
  TimerReset,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Badge, FLOAT, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Tabs } from '@/components/Tabs';
import { Button, Glass, Screen, softWhite, StatusTag, Tap, Text, Swap } from '@/components/ui';
import { callNumber, Rise } from '@/components/visit';
import { formatDay, formatMoney, formatShortDay, officePhone, statusLabel } from '@/data/mock';
import {
  correctionReasons,
  discrepancyKinds,
  OVERTIME_AFTER,
  payrollProvider,
  taxForms,
  type TaxForm,
  type PayQuery,
  type PayQueryStatus,
  type PayStub,
} from '@/data/work';
import { useStore } from '@/store';
import { colors, fonts, noOutline, tones, type, type Tone } from '@/theme';

const period = (p: PayStub) => `${formatShortDay(p.from)} – ${formatShortDay(p.to)}`;
const amount = (n: number, unit: 'hour' | 'day') => {
  const shown = Number.isInteger(n) ? String(n) : n.toFixed(1);
  return `${shown} ${unit === 'day' ? (n === 1 ? 'day' : 'days') : n === 1 ? 'hour' : 'hours'}`;
};
const short = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

type Part = 'pay' | 'hours' | 'statements' | 'help';
const queryTone: Record<PayQueryStatus, Tone> = { sent: 'grey', review: 'amber', answered: 'green' };
const queryLabel: Record<PayQueryStatus, string> = { sent: 'Sent', review: 'In review', answered: 'Answered' };

/**
 * Pay and earnings in four parts. Pay: what has been earned and each pay period. Hours: what was
 * recorded, what is approved, what is still waiting, and overtime. Statements: every payslip and
 * every payment. Help: say a payment is wrong, ask for hours to be corrected, and follow the
 * answer.
 */
export default function Payroll() {
  const router = useRouter();
  const { pay, visits, today, payQueries, timesToFix, me } = useStore();
  const [tax, setTax] = useState<TaxForm | null>(null);
  const forms = taxForms(today, me.line);
  const [part, setPart] = useState<Part>('pay');
  const [open, setOpen] = useState<PayStub | null>(null);
  const [at, setAt] = useState(0);
  const [form, setForm] = useState<'wrong' | 'hours' | null>(null);
  const [query, setQuery] = useState<PayQuery | null>(null);
  const [now, ...past] = pay;
  const unit = now.unit;

  // Hours that are recorded but not yet approved: finished visits in this period whose clock
  // times still need fixing or checking. They are paid once the office approves them.
  const held = visits.filter(
    (v) =>
      v.day >= now.from &&
      v.day <= today &&
      (v.status === 'missing_clock_out' ||
        v.status === 'no_clock_in' ||
        v.status === 'correction_pending' ||
        v.status === 'exception' ||
        v.unscheduled?.approval === 'pending'),
  );
  const pending = Math.min(
    now.units,
    Math.round(held.reduce((sum, v) => sum + (v.daily ? 1 : (v.end - v.start) / 60), 0) * 2) / 2,
  );
  const approved = now.units - pending;

  const total = {
    // Only closed periods have amounts: nothing is estimated for the period still being worked.
    gross: past.reduce((sum, p) => sum + p.gross + p.mileage, 0),
    net: past.reduce((sum, p) => sum + p.net, 0),
    units: past.reduce((sum, p) => sum + p.units, 0),
  };
  const waiting = payQueries.filter((q) => q.status !== 'answered').length;
  const shown = pay[at];

  const hero = (
    <Glass style={styles.hero}>
      <Text weight="semibold" size={type.label} color={colors.mint} style={styles.caps}>
        Paid · last {past.length} pay periods
      </Text>
      <Text weight="bold" size={24} color={colors.white} style={styles.big}>
        {formatMoney(total.gross)}
      </Text>
      <Text size={type.helper} color={softWhite}>
        {formatMoney(total.net)} take-home · {amount(total.units, unit)} worked
      </Text>
      <View style={styles.heroFoot}>
        <CalendarCheck size={15} color={colors.mint} />
        <Text weight="medium" size={type.helper} color={colors.white} style={{ flex: 1 }}>
          Next pay day: {formatDay(now.payDay)}
        </Text>
      </View>
    </Glass>
  );

  return (
    <Screen back eyebrow="My record" title="Pay and earnings" art="bloom" hero={hero}>
      <Tabs
        value={part}
        onChange={setPart}
        tabs={[
          { key: 'pay', label: 'Pay', icon: Wallet },
          { key: 'hours', label: 'Hours', icon: Clock },
          { key: 'statements', label: 'Statements', icon: Receipt },
          { key: 'help', label: 'Help', icon: CircleHelp, count: waiting },
        ]}
      />

      {/* The part chosen above: it arrives under a soft shimmer instead of snapping in. */}
      <Swap id={part}>
        {part === 'pay' ? (
          <Rise key="pay" style={styles.stack}>
            <SectionLabel>Current pay period</SectionLabel>
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text weight="bold" size={type.cardTitle} color={colors.text}>
                    {period(now)}
                  </Text>
                  <Text size={type.helper} color={colors.secondary}>
                    Closes {formatShortDay(now.to)} · paid {formatShortDay(now.payDay)}
                  </Text>
                </View>
                <StatusTag label="Open" tone="blue" />
              </View>
              <Line icon={Clock} label="Recorded so far" value={amount(now.units, unit)} />
              <Line icon={Check} label="Approved" value={amount(approved, unit)} />
              {pending ? <Line icon={Hourglass} label="Waiting for the office" value={amount(pending, unit)} /> : null}
              {now.overtime ? (
                <Line icon={TrendingUp} label="Overtime hours" value={amount(now.overtime, 'hour')} />
              ) : null}
              {now.miles ? <Line icon={Car} label="Mileage" value={`${now.miles} miles`} /> : null}
            </View>
            <Text size={type.helper} color={colors.secondary}>
              No amount is shown yet. Payroll works out your pay after the period closes, and the pay stub appears here
              on pay day.
            </Text>

            <SectionLabel>Previous pay periods</SectionLabel>
            <Group>
              {past.map((p) => (
                <ListRow
                  key={p.id}
                  left={<Badge icon={Banknote} tone="green" />}
                  title={period(p)}
                  line={`${amount(p.units, p.unit)}${p.overtime ? ` · ${short(p.overtime)} overtime` : ''} · paid ${formatShortDay(p.payDay)}`}
                  right={
                    <Text weight="semibold" size={type.body} color={colors.text} style={styles.number}>
                      {formatMoney(p.net)}
                    </Text>
                  }
                  label={`Pay period ${period(p)}, ${formatMoney(p.net)}. Open the statement`}
                  onPress={() => setOpen(p)}
                />
              ))}
            </Group>

            <View style={styles.sum}>
              <Sum label="Earned before tax" value={formatMoney(total.gross)} />
              <View style={styles.sumRule} />
              <Sum label="Take-home paid" value={formatMoney(total.net)} />
              <View style={styles.sumRule} />
              <Sum label="Next pay day" value={formatShortDay(now.payDay)} />
            </View>
          </Rise>
        ) : null}

        {part === 'hours' ? (
          <Rise key="hours" style={styles.stack}>
            <Chips
              options={pay.map((p, i) => (i === 0 ? 'This period' : period(p)))}
              value={at === 0 ? 'This period' : period(shown)}
              onPick={(label) =>
                setAt(
                  Math.max(
                    0,
                    pay.findIndex((p, i) => (i === 0 ? 'This period' : period(p)) === label),
                  ),
                )
              }
              name="Pay period"
            />

            <SectionLabel>Recorded working hours</SectionLabel>
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text weight="bold" size={20} color={colors.text} style={styles.bigDark}>
                    {amount(shown.units, shown.unit)}
                  </Text>
                  <Text size={type.helper} color={colors.secondary}>
                    {period(shown)} · from your clock times
                  </Text>
                </View>
                <StatusTag label={shown.open ? 'Open' : 'Closed'} tone={shown.open ? 'blue' : 'grey'} />
              </View>
              {shown.weeks.map((w, i) => (
                <Week key={i} label={`Week ${i + 1}`} value={w} unit={shown.unit} />
              ))}
            </View>

            <SectionLabel>Approved and pending</SectionLabel>
            <View style={styles.pair}>
              <Tile
                icon={Check}
                tone="green"
                label="Approved"
                value={short(at === 0 ? approved : shown.units)}
                line={at === 0 ? 'Will be paid' : 'Paid'}
              />
              <Tile
                icon={Hourglass}
                tone="amber"
                label="Pending"
                value={short(at === 0 ? pending : 0)}
                line={at === 0 && pending ? 'Waiting for the office' : 'Nothing waiting'}
              />
            </View>
            {at === 0 && held.length ? (
              <Group>
                {held.map((v) => (
                  <ListRow
                    key={v.id}
                    left={<Badge icon={ClockAlert} tone="amber" />}
                    title={`${v.client} · ${formatShortDay(v.day)}`}
                    line={
                      v.unscheduled?.approval === 'pending'
                        ? 'Unscheduled visit, waiting for approval'
                        : statusLabel[v.status]
                    }
                    onPress={() => router.navigate({ pathname: '/visit/[id]', params: { id: v.id } })}
                  />
                ))}
              </Group>
            ) : null}
            {at === 0 && timesToFix.length ? (
              <ListRow
                left={<Badge icon={TimerReset} tone="red" />}
                title="Fix my clock times"
                line={`${timesToFix.length} missing. Hours are not paid until they are fixed`}
                onPress={() => router.navigate('/time-corrections')}
              />
            ) : null}

            <SectionLabel>Overtime</SectionLabel>
            <View style={styles.card}>
              <View style={styles.line}>
                <Badge icon={TrendingUp} tone={shown.overtime ? 'purple' : 'grey'} />
                <View style={{ flex: 1 }}>
                  <Text weight="semibold" size={type.body} color={colors.text}>
                    {shown.unit === 'day'
                      ? 'Does not apply'
                      : shown.overtime
                        ? `${amount(shown.overtime, 'hour')} of overtime`
                        : 'No overtime this period'}
                  </Text>
                  <Text size={type.helper} color={colors.secondary}>
                    {shown.unit === 'day'
                      ? 'You are paid a daily rate, so there is no overtime.'
                      : shown.overtime
                        ? shown.open
                          ? 'Paid at time and a half.'
                          : `Paid at time and a half: + ${formatMoney(shown.overtimePay)}`
                        : `Hours over ${OVERTIME_AFTER} in one week are paid at time and a half.`}
                  </Text>
                </View>
              </View>
            </View>

            <Button label="Ask to correct my hours" kind="soft" icon={Clock} onPress={() => setForm('hours')} />
          </Rise>
        ) : null}

        {part === 'statements' ? (
          <Rise key="statements" style={styles.stack}>
            <SectionLabel>Pay stubs</SectionLabel>
            <Group>
              {past.map((p) => (
                <ListRow
                  key={p.id}
                  left={<Badge icon={Receipt} tone="teal" />}
                  title={`Pay stub ${p.statement}`}
                  line={`${period(p)} · ${formatMoney(p.net)}`}
                  label={`Pay statement ${p.statement}, ${period(p)}, ${formatMoney(p.net)}`}
                  onPress={() => setOpen(p)}
                />
              ))}
            </Group>
            <Text size={type.helper} color={colors.secondary}>
              The pay stub for this period is ready on {formatDay(now.payDay)}.
            </Text>

            {/* Year-end tax forms come from the payroll provider. */}
            <SectionLabel>Tax forms</SectionLabel>
            <Group>
              {forms.map((t) => (
                <ListRow
                  key={t.id}
                  left={<Badge icon={Landmark} tone={t.ready ? 'purple' : 'grey'} />}
                  title={`${t.form} · ${t.year}`}
                  line={t.line}
                  right={<StatusTag label={t.ready ? 'Ready' : 'Not yet'} tone={t.ready ? 'green' : 'grey'} />}
                  label={`${t.form} for ${t.year}. ${t.line}`}
                  onPress={() => setTax(t)}
                />
              ))}
            </Group>
            <Text size={type.helper} color={colors.secondary}>
              Pay stubs and tax forms are provided through {payrollProvider}.
            </Text>

            <SectionLabel>Payment history</SectionLabel>
            <View style={styles.card}>
              <Payment
                when={formatShortDay(now.payDay)}
                value="After closing"
                method={now.method}
                tag="Scheduled"
                tone="blue"
              />
              {past.map((p) => (
                <Payment
                  key={p.id}
                  when={formatShortDay(p.payDay)}
                  value={formatMoney(p.net)}
                  method={p.method}
                  tag="Paid"
                  tone="green"
                />
              ))}
            </View>
          </Rise>
        ) : null}

        {part === 'help' ? (
          <Rise key="help" style={styles.stack}>
            <SectionLabel>Something wrong?</SectionLabel>
            <Group>
              <ListRow
                left={<Badge icon={FileQuestion} tone="amber" />}
                title="My pay looks wrong"
                line="Raise a payroll discrepancy"
                onPress={() => setForm('wrong')}
              />
              <ListRow
                left={<Badge icon={Clock} tone="blue" />}
                title="My hours are wrong"
                line="Ask for working hours to be corrected"
                onPress={() => setForm('hours')}
              />
              <ListRow
                left={<Badge icon={Phone} tone="teal" />}
                title="Call payroll"
                line="Mon to Fri, 8 AM to 5 PM"
                label="Call the payroll office"
                onPress={() => callNumber(officePhone)}
              />
            </Group>

            <SectionLabel
              right={
                <Text weight="semibold" size={type.label} color={colors.secondary}>
                  {payQueries.length}
                </Text>
              }>
              My payroll questions
            </SectionLabel>
            {payQueries.map((q) => (
              <Tap
                key={q.id}
                onPress={() => setQuery(q)}
                accessibilityLabel={`${q.kind}, ${q.about}. ${queryLabel[q.status]}. Open`}
                style={styles.card}
                pressedStyle={{ backgroundColor: colors.tealRow }}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text weight="semibold" size={type.body} color={colors.text}>
                      {q.about}
                    </Text>
                    <Text size={type.helper} color={colors.secondary}>
                      {q.id} · {q.kind} · sent {q.sentOn}
                    </Text>
                  </View>
                  <StatusTag label={queryLabel[q.status]} tone={queryTone[q.status]} />
                </View>
                <Track status={q.status} />
              </Tap>
            ))}
          </Rise>
        ) : null}
      </Swap>

      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: every amount, rate, hour and date here is made up. No payroll system is connected.
      </Text>

      <Sheet
        open={!!open}
        onClose={() => setOpen(null)}
        title={open ? `Statement ${open.statement}` : ''}
        line={open ? `${period(open)} · paid ${formatDay(open.payDay)}` : undefined}
        icon={Receipt}
        tone="green">
        {open ? <Breakdown stub={open} /> : null}
        {open ? (
          <View style={styles.method}>
            <Landmark size={16} color={colors.tealDark} />
            <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
              {open.method}
            </Text>
          </View>
        ) : null}
        <Button
          label="This statement looks wrong"
          kind="outline"
          onPress={() => {
            setOpen(null);
            setForm('wrong');
          }}
        />
        <Text size={type.label} color={colors.empty} style={styles.center}>
          Demo: this statement is made up and cannot be downloaded.
        </Text>
      </Sheet>

      <AskSheet kind={form} onClose={() => setForm(null)} onSent={() => setPart('help')} />

      <Sheet
        open={!!tax}
        onClose={() => setTax(null)}
        title={tax ? `${tax.form} · ${tax.year}` : ''}
        line={tax?.line}
        icon={Landmark}
        tone="purple">
        <Text size={type.body} color={colors.body} style={{ lineHeight: 19 }}>
          {tax?.ready
            ? tax.form === 'W-2'
              ? 'Your wage and tax statement for the year. You need it to file your tax return.'
              : 'What you were paid as a contractor for the year. You need it to file your tax return.'
            : 'This form is not ready yet. You get an alert here when it is.'}
        </Text>
        {tax?.ready ? (
          <Button label={`Open in ${payrollProvider}`} icon={Landmark} onPress={() => setTax(null)} />
        ) : null}
        <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
          Demo: the link to {payrollProvider} is not connected in this prototype, so the form itself cannot be opened.
        </Text>
      </Sheet>
      <Sheet
        open={!!query}
        onClose={() => setQuery(null)}
        title={query?.about ?? ''}
        line={query ? `${query.id} · ${query.kind}` : undefined}
        icon={FileQuestion}
        tone={query ? queryTone[query.status] : 'grey'}>
        {query ? (
          <>
            <Track status={query.status} />
            <View style={styles.card}>
              <Fact label="Pay period" value={query.period} />
              {query.day ? <Fact label="Day" value={query.day} /> : null}
              {query.recorded !== undefined && query.worked !== undefined ? (
                <Fact label="Hours" value={`Recorded ${short(query.recorded)} · worked ${short(query.worked)}`} />
              ) : null}
              <Fact label="What you wrote" value={query.text || 'No details added'} />
            </View>
            <View style={[styles.answer, query.answer ? null : { backgroundColor: '#EEF3F1' }]}>
              <Text weight="semibold" size={type.label} color={query.answer ? tones.green.fg : colors.secondary}>
                {query.answer ? 'Payroll answered' : 'No answer yet'}
              </Text>
              <Text size={type.body} color={colors.text}>
                {query.answer ?? 'Payroll usually answers within two working days. You will get an alert.'}
              </Text>
            </View>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

/** Raising a pay discrepancy, or asking for hours to be corrected. Both go to payroll as a question. */
function AskSheet({
  kind,
  onClose,
  onSent,
}: {
  kind: 'wrong' | 'hours' | null;
  onClose: () => void;
  onSent: () => void;
}) {
  const { pay, askPayroll } = useStore();
  const [at, setAt] = useState(0);
  const [about, setAbout] = useState('');
  const [text, setText] = useState('');
  const [day, setDay] = useState('');
  const [recorded, setRecorded] = useState(4);
  const [worked, setWorked] = useState(4.5);
  const hours = kind === 'hours';
  const stub = pay[at];
  const days = Array.from({ length: 7 }, (_, i) =>
    formatShortDay(new Date(stub.to.getFullYear(), stub.to.getMonth(), stub.to.getDate() - i)),
  );
  const ready = !!about && (hours ? !!day && worked !== recorded : text.trim().length >= 5);

  const send = () => {
    askPayroll({
      kind: hours ? 'Hours correction' : 'Pay discrepancy',
      period: period(stub),
      about,
      text: text.trim(),
      ...(hours ? { day, recorded, worked } : null),
    });
    setAbout('');
    setText('');
    setDay('');
    onClose();
    onSent();
  };

  return (
    <Sheet
      open={!!kind}
      onClose={onClose}
      title={hours ? 'Correct my working hours' : 'My pay looks wrong'}
      line="Payroll gets this and writes back"
      icon={hours ? Clock : FileQuestion}
      tone={hours ? 'blue' : 'amber'}>
      <Text weight="semibold" size={type.helper} color={colors.secondary}>
        Which pay period?
      </Text>
      <Chips
        options={pay.map((p, i) => (i === 0 ? 'This period' : period(p)))}
        value={at === 0 ? 'This period' : period(stub)}
        onPick={(label) => {
          setAt(
            Math.max(
              0,
              pay.findIndex((p, i) => (i === 0 ? 'This period' : period(p)) === label),
            ),
          );
          setDay('');
        }}
        name="Pay period"
      />
      {hours ? (
        <>
          <Text weight="semibold" size={type.helper} color={colors.secondary}>
            Which day?
          </Text>
          <Chips options={days} value={day} onPick={setDay} name="Day" />
          <View style={styles.pair}>
            <Stepper label="Recorded" value={recorded} onChange={setRecorded} />
            <Stepper label="Really worked" value={worked} onChange={setWorked} />
          </View>
          <Text weight="semibold" size={type.helper} color={colors.secondary}>
            Why?
          </Text>
          <Chips options={correctionReasons} value={about} onPick={setAbout} name="Reason" />
        </>
      ) : (
        <>
          <Text weight="semibold" size={type.helper} color={colors.secondary}>
            What is wrong?
          </Text>
          <Chips options={discrepancyKinds} value={about} onPick={setAbout} name="What is wrong" />
        </>
      )}
      <Field
        value={text}
        onChangeText={setText}
        multiline
        placeholder={
          hours ? 'Anything payroll should know (optional)' : 'Tell payroll what you expected and what you got'
        }
        accessibilityLabel="Details"
      />
      <Button label="Send to payroll" icon={Send} disabled={!ready} onPress={send} />
      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: nothing is really sent. The question moves to “In review” by itself.
      </Text>
    </Sheet>
  );
}

/** Sent, in review, answered: where a question is. */
function Track({ status }: { status: PayQueryStatus }) {
  const order: PayQueryStatus[] = ['sent', 'review', 'answered'];
  const reached = order.indexOf(status);
  return (
    <View style={styles.track} accessibilityLabel={`Status: ${queryLabel[status]}`}>
      {order.map((s, i) => (
        <View key={s} style={styles.trackStep}>
          <View style={styles.trackTop}>
            <View style={[styles.trackDot, i <= reached && styles.trackDotOn]}>
              {i <= reached ? <Check size={10} color={colors.white} strokeWidth={3.5} /> : null}
            </View>
            {i < 2 ? <View style={[styles.trackBar, i < reached && styles.trackBarOn]} /> : null}
          </View>
          <Text
            weight={i === reached ? 'semibold' : 'regular'}
            size={type.label}
            color={i <= reached ? colors.text : colors.empty}>
            {queryLabel[s]}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** How one period's pay is worked out: what was earned, what was added, what was taken off. */
function Breakdown({ stub: p }: { stub: PayStub }) {
  const regular = p.units - p.overtime;
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={{ flex: 1 }}>
          <Text weight="bold" size={type.cardTitle} color={colors.text}>
            {period(p)}
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            Paid {formatShortDay(p.payDay)}
          </Text>
        </View>
        <StatusTag label="Paid" tone="green" />
      </View>
      <Line
        icon={Clock}
        label={`${amount(regular, p.unit)} × ${formatMoney(p.rate)}`}
        value={formatMoney(regular * p.rate)}
      />
      {p.overtime ? (
        <Line
          icon={TrendingUp}
          label={`Overtime · ${amount(p.overtime, 'hour')} × ${formatMoney(p.rate * 1.5)}`}
          value={formatMoney(p.overtime * p.rate * 1.5)}
        />
      ) : null}
      <Line icon={Car} label={`Mileage · ${p.miles} miles`} value={`+ ${formatMoney(p.mileage)}`} />
      {p.deductions.map((d) => (
        <Line key={d.label} label={d.label} value={`− ${formatMoney(d.amount)}`} quiet />
      ))}
      <View style={styles.total}>
        <Text weight="semibold" size={type.body} color={colors.text} style={{ flex: 1 }}>
          Take-home pay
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
      <Text weight="medium" size={type.helper} color={quiet ? colors.secondary : colors.text} style={styles.number}>
        {value}
      </Text>
    </View>
  );
}

/** One week's hours as a bar. The part past 40 hours is drawn in purple: that is overtime. */
function Week({ label, value, unit }: { label: string; value: number; unit: 'hour' | 'day' }) {
  const full = unit === 'day' ? 7 : 48;
  const over = unit === 'hour' ? Math.max(0, value - OVERTIME_AFTER) : 0;
  return (
    <View style={{ gap: 5 }}>
      <View style={styles.line}>
        <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
          {label}
        </Text>
        <Text weight="medium" size={type.helper} color={colors.text} style={styles.number}>
          {amount(value, unit)}
          {over ? ` · ${short(over)} overtime` : ''}
        </Text>
      </View>
      <View style={styles.bar}>
        <View style={[styles.barFill, { width: `${Math.min(100, ((value - over) / full) * 100)}%` }]} />
        {over ? <View style={[styles.barOver, { width: `${(over / full) * 100}%` }]} /> : null}
      </View>
    </View>
  );
}

function Tile({
  icon: Icon,
  tone,
  label,
  value,
  line,
}: {
  icon: typeof Clock;
  tone: Tone;
  label: string;
  value: string;
  line: string;
}) {
  return (
    <View style={[styles.tile, { backgroundColor: tones[tone].bg }]}>
      <View style={styles.line}>
        <Icon size={15} color={tones[tone].fg} strokeWidth={2.4} />
        <Text weight="semibold" size={type.label} color={tones[tone].fg}>
          {label}
        </Text>
      </View>
      <Text weight="bold" size={20} color={colors.text} style={styles.bigDark}>
        {value}
      </Text>
      <Text size={type.label} color={colors.secondary}>
        {line}
      </Text>
    </View>
  );
}

function Payment({
  when,
  value,
  method,
  tag,
  tone,
}: {
  when: string;
  value: string;
  method: string;
  tag: string;
  tone: Tone;
}) {
  return (
    <View style={styles.line}>
      <View style={{ flex: 1 }}>
        <Text weight="medium" size={type.body} color={colors.text} style={styles.number}>
          {value}
        </Text>
        <Text size={type.label} color={colors.secondary} numberOfLines={1}>
          {when} · {method}
        </Text>
      </View>
      <StatusTag label={tag} tone={tone} />
    </View>
  );
}

function Sum({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text size={type.label} color={colors.secondary} numberOfLines={1}>
        {label}
      </Text>
      <Text
        weight="semibold"
        size={type.body}
        color={colors.text}
        style={styles.number}
        numberOfLines={1}
        adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text size={type.label} color={colors.secondary}>
        {label}
      </Text>
      <Text weight="medium" size={type.body} color={colors.text}>
        {value}
      </Text>
    </View>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (next: number) => void }) {
  return (
    <View style={[styles.tile, { backgroundColor: colors.fill, alignItems: 'center' }]}>
      <Text size={type.label} color={colors.secondary}>
        {label}
      </Text>
      <View style={styles.stepper}>
        <Tap
          onPress={() => onChange(Math.max(0, value - 0.5))}
          accessibilityLabel={`${label}: half an hour less`}
          style={styles.stepBtn}>
          <Minus size={16} color={colors.tealDark} strokeWidth={2.4} />
        </Tap>
        <Text
          weight="bold"
          size={17}
          color={colors.text}
          style={[styles.number, { minWidth: 40, textAlign: 'center' }]}>
          {short(value)}
        </Text>
        <Tap
          onPress={() => onChange(Math.min(24, value + 0.5))}
          accessibilityLabel={`${label}: half an hour more`}
          style={styles.stepBtn}>
          <Plus size={16} color={colors.tealDark} strokeWidth={2.4} />
        </Tap>
      </View>
      <Text size={type.label} color={colors.secondary}>
        hours
      </Text>
    </View>
  );
}

function Chips({
  options,
  value,
  onPick,
  name,
}: {
  options: readonly string[];
  value: string;
  onPick: (o: string) => void;
  name: string;
}) {
  return (
    <View style={styles.chips} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = value === o;
        return (
          <Tap
            key={o}
            onPress={() => onPick(o)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${name}: ${o}`}
            style={[styles.chip, on && styles.chipOn]}>
            <Text weight={on ? 'semibold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
              {o}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

function Field(props: TextInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.empty}
      {...props}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[styles.field, focused && styles.fieldFocus]}
    />
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  caps: { textTransform: 'uppercase', letterSpacing: 1 },
  center: { textAlign: 'center' },
  number: { fontVariant: ['tabular-nums'] },
  hero: { padding: 13, gap: 3, marginTop: 14 },
  big: { letterSpacing: -1, lineHeight: 36, fontVariant: ['tabular-nums'] },
  bigDark: { letterSpacing: -0.6, lineHeight: 25, fontVariant: ['tabular-nums'] },
  heroFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.22)',
  },
  card: { padding: 13, gap: 10, borderRadius: 20, backgroundColor: colors.white, boxShadow: FLOAT },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lineIcon: { width: 20, alignItems: 'center' },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  sum: { flexDirection: 'row', gap: 10, padding: 13, borderRadius: 20, backgroundColor: colors.tealSoft },
  sumRule: { width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(14,163,131,0.35)' },
  pair: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, padding: 12, gap: 4, borderRadius: 18 },
  bar: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.line },
  barFill: { height: 6, backgroundColor: colors.teal },
  barOver: { height: 6, backgroundColor: tones.purple.edge },
  method: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 14,
    backgroundColor: colors.tealRow,
  },
  answer: { padding: 12, gap: 4, borderRadius: 16, backgroundColor: tones.green.bg },
  track: { flexDirection: 'row' },
  trackStep: { flex: 1, gap: 5 },
  trackTop: { flexDirection: 'row', alignItems: 'center' },
  trackDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.border,
  },
  trackDotOn: { backgroundColor: colors.teal },
  trackBar: { flex: 1, height: 2, marginHorizontal: 4, backgroundColor: colors.border },
  trackBarOn: { backgroundColor: colors.teal },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  field: {
    ...noOutline,
    minHeight: 84,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  fieldFocus: { borderColor: colors.teal, boxShadow: '0 0 0 4px rgba(14,163,131,0.12)' },
});
