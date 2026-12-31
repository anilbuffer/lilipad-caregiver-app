import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CalendarClock,
  Check,
  Clock,
  DoorOpen,
  FileBadge,
  Lock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Stethoscope,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Group, ListRow, PASTEL, SectionLabel, Sheet } from '@/components/List';
import { HeroWho, heroRing } from '@/components/HeroWho';
import { Lead, Panel, Points } from '@/components/Panels';
import { PlanBody } from '@/components/PlanBody';
import { GlassTabs } from '@/components/Tabs';
import { Message, Screen, Tap, Text, Swap } from '@/components/ui';
import { Avatar, callNumber, Rise } from '@/components/visit';
import { carePlans } from '@/data/carePlans';
import { chatContacts } from '@/data/chat';
import { readsMedical, recordFor, type Person } from '@/data/clients';
import { medDay, medList, medRole, type Medication } from '@/data/medications';
import { formatDay, formatRange, formatTime } from '@/data/mock';
import { services, type ServiceLine, type Waiver } from '@/data/services';
import { AddressReveal, useAddressGate } from '@/components/AddressGate';
import { useStore } from '@/store';
import { colors, radius, shadow, tones, type, type Tone } from '@/theme';

type Part = 'about' | 'plan' | 'health' | 'team';
const parts: { key: Part; label: string }[] = [
  { key: 'about', label: 'About' },
  { key: 'plan', label: 'Care plan' },
  { key: 'health', label: 'Health' },
  { key: 'team', label: 'Care team' },
];

/**
 * One client's record, for the caregiver assigned to them: who they are and how to reach them,
 * where the care happens and how to get in, who to call in an emergency, the care plan, what is
 * authorized, the health details this caregiver's role may read, special instructions, and the
 * rest of the care team.
 */
export default function ClientRecordScreen() {
  const router = useRouter();
  const { name } = useLocalSearchParams<{ name: string }>();
  const { visits, role, today } = useStore();
  const [part, setPart] = useState<Part>('about');
  const [med, setMed] = useState<Medication | null>(null);

  const mine = visits.filter((v) => v.client === name);
  // Masked for a client with a confidential address, until the caregiver reveals it near a visit.
  const place = useAddressGate(name ?? '', mine[0]?.address ?? '');
  if (!name || mine.length === 0) {
    return (
      <Screen back title="Not your client">
        <Message
          icon={Lock}
          tone="grey"
          title="This record is not open to you"
          line="You can only see clients who are on your schedule."
        />
      </Screen>
    );
  }

  const record = recordFor(name);
  const first = name.split(' ')[0];
  const plan = carePlans[name];
  const lines = [...new Set(mine.map((v) => v.line))] as ServiceLine[];
  const waivers = [...new Set(mine.map((v) => v.waiver).filter(Boolean))] as Waiver[];
  const phone = mine.find((v) => v.phone)?.phone;
  const next = mine.find((v) => v.day >= today && (v.status === 'scheduled' || v.status === 'in_progress'));
  const live = next?.status === 'in_progress';
  const medical = readsMedical(role);
  const meds = medList(name);
  const allergic = record.allergies.some((a) => !a.startsWith('None'));
  const may = medRole(!!services[role].meds);

  const hero = (
    <>
      {/* The things done most: call, get there, write to the office about them, report. */}
      <View style={styles.actions}>
        <Action icon={Phone} label="Call" off={!phone} onPress={() => phone && callNumber(phone)} />
        <Action icon={Navigation} label="Directions" off={!place.allow.ok} onPress={place.directions} />
        <Action icon={MessageCircle} label="Office" onPress={() => router.navigate('/chat/office')} />
        <Action icon={Siren} label="Incident" onPress={() => router.navigate('/incident')} />
      </View>
      <GlassTabs tabs={parts} value={part} onChange={setPart} />
    </>
  );

  return (
    <Screen
      back
      art="bloom"
      hero={hero}
      beside={
        <HeroWho
          picture={
            <View style={heroRing}>
              <Avatar name={name} size={44} />
            </View>
          }
          name={name}
        />
      }>
      {/* The part chosen above: it arrives under a soft shimmer instead of snapping in. */}
      <Swap id={part}>
        {part === 'about' ? (
          <Rise key="about" style={styles.stack}>
            {next ? (
              <ListRow
                left={<Badge icon={CalendarClock} tone="teal" />}
                title={live ? `You are with ${first} now` : 'Next visit'}
                line={
                  live && !next.daily
                    ? `Until ${formatTime(next.end)}`
                    : `${formatDay(next.day)} · ${next.daily ? 'All day' : formatRange(next)}`
                }
                onPress={() => router.navigate({ pathname: '/visit/[id]', params: { id: next.id } })}
              />
            ) : null}

            <SectionLabel>Getting there</SectionLabel>
            <View style={styles.card}>
              <View style={styles.line}>
                <Badge icon={MapPin} tone="green" />
                <Text weight="medium" size={type.body} color={colors.text} style={{ flex: 1 }}>
                  {place.text}
                </Text>
                <Round icon={Navigation} label="Directions" off={!place.allow.ok} onPress={place.directions} />
              </View>
              <View style={styles.note}>
                <DoorOpen size={15} color={colors.tealDark} />
                <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
                  {place.confidential && !place.shown ? 'How to get in is shown with the address.' : record.entry}
                </Text>
              </View>
              <AddressReveal gate={place} />
              {place.confidential ? (
                <Tap
                  onPress={() => router.navigate({ pathname: '/address-override/[name]', params: { name } })}
                  accessibilityRole="link"
                  accessibilityLabel="Demo: open the office view of this address"
                  style={styles.note}>
                  <ShieldCheck size={15} color={colors.tealDark} />
                  <Text weight="semibold" size={type.helper} color={colors.tealDark} style={{ flex: 1 }}>
                    Demo: open the office view (override and audit log)
                  </Text>
                </Tap>
              ) : null}
            </View>

            {record.instructions.length ? (
              <>
                <SectionLabel>Remember every visit</SectionLabel>
                <Points items={record.instructions} icon={Check} tone="teal" />
              </>
            ) : null}

            <SectionLabel>Personal details</SectionLabel>
            <Panel>
              <View style={[styles.facts, styles.factsFirst]}>
                <Fact label="Date of birth" value={`${record.born} · ${record.age} years`} />
                {record.goesBy === first ? null : <Fact label="Likes to be called" value={record.goesBy} />}
                <Fact label="Language" value={record.language} />
                <Fact label="Phone" value={phone ?? 'Not shared with you'} />
                <Fact label="Email" value={record.email ?? 'None on file'} />
              </View>
              {record.contactNote ? (
                <View style={styles.note}>
                  <Phone size={15} color={colors.tealDark} />
                  <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
                    {record.contactNote}
                  </Text>
                </View>
              ) : null}
            </Panel>
          </Rise>
        ) : null}

        {part === 'plan' ? (
          <Rise key="plan" style={styles.stack}>
            <PlanBody key={name} summary record name={name} lines={lines} />

            <SectionLabel>What is authorized</SectionLabel>
            <Panel>
              {lines.map((l) => (
                <View key={l} style={styles.line}>
                  <Badge icon={FileBadge} tone="teal" />
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text weight="semibold" size={type.cardTitle} color={colors.text}>
                      {services[l].name}
                    </Text>
                    <Text size={type.helper} color={colors.secondary}>
                      {record.authorization.hours}
                    </Text>
                  </View>
                </View>
              ))}
              <Period from={record.authorization.from} to={record.authorization.to} today={today} />
              <View style={styles.facts}>
                <Fact
                  label="Program"
                  value={
                    waivers.length
                      ? waivers.map((w) => (w === 'CFC' ? 'CFC benefit' : `${w} waiver`)).join(', ')
                      : record.authorization.payer
                  }
                />
                <Fact label="Paid by" value={record.authorization.payer} />
                <Fact label="Authorization" value={record.authorization.number} />
              </View>
            </Panel>

            <Text size={type.label} color={colors.secondary} style={styles.center}>
              Demo plan. The goals, precautions and dates are made up.
            </Text>
          </Rise>
        ) : null}

        {part === 'health' ? (
          <Rise key="health" style={styles.stack}>
            {/* What could hurt them comes first: allergies, then what to be careful about. */}
            {allergic ? (
              <Lead icon={ShieldAlert} tone="red" title="Allergies">
                <View style={styles.chips}>
                  {record.allergies.map((a) => (
                    <View key={a} style={styles.chip}>
                      <Text weight="semibold" size={type.helper} color={tones.red.fg}>
                        {a}
                      </Text>
                    </View>
                  ))}
                </View>
              </Lead>
            ) : (
              <Lead icon={ShieldCheck} tone="green" title="No known allergies" line="Nothing is on file." />
            )}

            <SectionLabel>Precautions</SectionLabel>
            <Points
              items={plan?.precautions ?? ['Nothing listed. Ask the office if you are unsure.']}
              icon={TriangleAlert}
              tone="amber"
            />

            {/* Every assigned caregiver sees the medication list: reminding needs it as much as giving. */}
            <SectionLabel>Medications</SectionLabel>
            <Lead icon={Pill} tone="blue" title={may.title} line={may.line} />
            {/* The whole day in one list, in the order the medications are taken. */}
            {meds.length ? (
              <Group>
                {medDay(name).flatMap((d) =>
                  d.meds.map((m) => (
                    <ListRow
                      key={m.name + (d.time ?? '')}
                      left={<TimeTile time={d.time} late={d.part === 'Evening'} />}
                      title={`${m.name} ${m.dose}`}
                      line={m.purpose}
                      label={`${m.name} ${m.dose}, ${d.time ?? 'when needed'}, ${m.purpose}. Open details`}
                      onPress={() => setMed(m)}
                    />
                  )),
                )}
              </Group>
            ) : null}
            {meds.length ? null : (
              <Panel>
                <Text size={type.body} color={colors.secondary}>
                  No medications are on the care plan.
                </Text>
              </Panel>
            )}

            <SectionLabel>Conditions</SectionLabel>
            {medical ? (
              <Points
                items={record.diagnoses.length ? record.diagnoses : ['None on file']}
                icon={Stethoscope}
                tone="teal"
              />
            ) : (
              <Lead
                icon={Lock}
                tone="grey"
                title="Not shown for your role"
                line="Conditions are for nurses. Ask the supervising nurse if you need to know more."
              />
            )}
            <View style={styles.line}>
              <ShieldAlert size={14} color={colors.secondary} />
              <Text size={type.label} color={colors.secondary} style={{ flex: 1 }}>
                Health details are private. Do not share them outside the care team.
              </Text>
            </View>
          </Rise>
        ) : null}

        {part === 'team' ? (
          <Rise key="team" style={styles.stack}>
            <SectionLabel>In an emergency</SectionLabel>
            <People list={record.emergency} tone="red" />
            <SectionLabel>Care team</SectionLabel>
            <People list={record.team} tone="teal" onMessage={(id) => router.navigate(`/chat/${id}`)} />
            <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
              Demo: every person and number here is made up.
            </Text>
          </Rise>
        ) : null}
      </Swap>
      <Sheet
        open={!!med}
        onClose={() => setMed(null)}
        title={med ? `${med.name} ${med.dose}` : ''}
        line={med?.purpose}
        icon={Pill}
        tone="blue">
        {med ? (
          <>
            <Lead
              icon={Clock}
              tone={med.times.length ? 'blue' : 'amber'}
              title={med.times.length ? med.times.join(' and ') : 'Only when needed'}
              line={med.asNeeded ?? med.instructions}
            />
            <Panel>
              <View style={[styles.facts, styles.factsFirst]}>
                <Fact label="Dose" value={med.dose} />
                <Fact label="Form" value={med.form} />
                <Fact label="How it is taken" value={med.route} />
                <Fact label="Prescribed by" value={med.prescriber} />
              </View>
            </Panel>
            {med.asNeeded && med.instructions ? <Note tone="teal" title="How" text={med.instructions} /> : null}
            {med.watch ? <Note tone="red" title="Tell the nurse if you see" text={med.watch} /> : null}
            <Note tone="grey" title={may.title} text={may.line} />
            <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
              Demo: this medication is made up. It is not a medical record.
            </Text>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

function Note({ tone, title, text }: { tone: 'teal' | 'red' | 'grey'; title: string; text: string }) {
  return (
    <Lead
      icon={tone === 'red' ? TriangleAlert : tone === 'teal' ? Check : Pill}
      tone={tone}
      title={title}
      line={text}
    />
  );
}

function Action({
  icon: Icon,
  label,
  onPress,
  off,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  off?: boolean;
}) {
  return (
    <Tap
      onPress={off ? undefined : onPress}
      disabled={off}
      accessibilityLabel={label}
      style={[styles.action, off && { opacity: 0.4 }]}>
      <Icon size={18} color={colors.mint} strokeWidth={2.2} />
      <Text weight="semibold" size={type.label} color={colors.white} numberOfLines={1}>
        {label}
      </Text>
    </Tap>
  );
}

/** People with a call button each, and a message button for the ones this app has a chat with. */
function People({
  list,
  tone,
  onMessage,
}: {
  list: Person[];
  tone: 'teal' | 'red';
  onMessage?: (chat: string) => void;
}) {
  return (
    <Group>
      {list.map((p) => {
        const chat = onMessage ? chatContacts.find((c) => c.name === p.name)?.id : undefined;
        return (
          <ListRow
            key={`${p.role}-${p.name}`}
            left={<Avatar name={p.name} size={38} />}
            title={p.name}
            // The number stays in one piece when the line has to wrap.
            line={`${p.role} · ${p.phone.replace(' ', '\u00A0').replace('-', '\u2011')}`}
            right={
              <View style={styles.reach}>
                {chat ? (
                  <Round icon={MessageCircle} label={`Message ${p.name}`} onPress={() => onMessage?.(chat)} />
                ) : null}
                <Round icon={Phone} label={`Call ${p.name}`} tone={tone} onPress={() => callNumber(p.phone)} />
              </View>
            }
          />
        );
      })}
    </Group>
  );
}

/** A small round button at the end of a row. */
function Round({
  icon: Icon,
  label,
  tone = 'teal',
  off,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  tone?: Tone;
  off?: boolean;
  onPress: () => void;
}) {
  return (
    <Tap
      onPress={onPress}
      disabled={off}
      accessibilityLabel={label}
      hitSlop={4}
      style={[styles.round, { backgroundColor: PASTEL[tone] }, off && { opacity: 0.4 }]}>
      <Icon size={16} color={tones[tone].fg} strokeWidth={2.2} />
    </Tap>
  );
}

/** When a medication is taken: the time over AM or PM, or "As needed". */
function TimeTile({ time, late }: { time?: string; late: boolean }) {
  const tone = !time ? 'amber' : late ? 'purple' : 'blue';
  const [clock, half] = time ? time.split(' ') : ['As', 'needed'];
  return (
    <View style={[styles.tile, { backgroundColor: PASTEL[tone] }]}>
      <Text weight="bold" size={time ? 13 : type.label} color={time ? colors.header : tones.amber.fg}>
        {clock}
      </Text>
      <Text weight="semibold" size={type.label} color={tones[tone].fg}>
        {half}
      </Text>
    </View>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Reads "Jul 1, 2026". Done by hand because phones do not all read that form of date. */
function readDate(text: string) {
  const [, month, day, year] = /(\w+) (\d+), (\d+)/.exec(text) ?? [];
  return new Date(Number(year), MONTHS.indexOf(month), Number(day));
}

/** How far through its dates an authorization is, and how long is left before it runs out. */
function Period({ from, to, today }: { from: string; to: string; today: Date }) {
  const start = readDate(from).getTime();
  const end = readDate(to).getTime();
  const share = Math.min(1, Math.max(0, (today.getTime() - start) / (end - start)));
  const left = Math.round((end - today.getTime()) / 86400000);
  const tone = left < 0 ? tones.red : left <= 30 ? tones.amber : tones.teal;
  return (
    <View style={styles.period}>
      <View style={styles.periodRow}>
        <Text weight="semibold" size={type.helper} color={colors.text} style={{ flex: 1 }}>
          Authorized until {to}
        </Text>
        <Text weight="bold" size={type.helper} color={tone.fg}>
          {left < 0 ? 'Ended' : `${left} ${left === 1 ? 'day' : 'days'} left`}
        </Text>
      </View>
      <View style={styles.periodTrack}>
        <View style={[styles.periodFill, { width: `${share * 100}%`, backgroundColor: tone.edge }]} />
      </View>
      <Text size={type.label} color={colors.secondary}>
        Started {from}
      </Text>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text size={type.label} color={colors.secondary}>
        {label}
      </Text>
      <Text weight="medium" size={type.helper} color={colors.text}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  center: { textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  action: {
    flex: 1,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  card: { padding: 13, gap: 10, borderRadius: radius.card, backgroundColor: colors.white, boxShadow: shadow.card },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  note: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 14, backgroundColor: colors.tealRow },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  fact: { width: '50%' },
  factsFirst: { paddingTop: 0, borderTopWidth: 0 },
  period: { gap: 7, padding: 12, borderRadius: 16, backgroundColor: colors.tealRow },
  periodRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  periodTrack: { height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(11,59,60,0.09)' },
  periodFill: { height: 7, borderRadius: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 0 },
  chip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999, backgroundColor: tones.red.bg },
  reach: { flexDirection: 'row', gap: 8 },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tile: { width: 50, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
