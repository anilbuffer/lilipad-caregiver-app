import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Cake,
  ClipboardList,
  DoorOpen,
  FileBadge,
  HeartPulse,
  Languages,
  Lock,
  Mail,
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
  UsersRound,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, FLOAT, Group, ListRow, SectionLabel, Sheet } from '@/components/List';
import { PlanBody } from '@/components/PlanBody';
import { Tabs } from '@/components/Tabs';
import { Message, Screen, softWhite, Tap, Text, Swap } from '@/components/ui';
import { Avatar, callNumber, Rise } from '@/components/visit';
import { carePlans } from '@/data/carePlans';
import { readsMedical, recordFor, type Person } from '@/data/clients';
import { medList, medRole, type Medication } from '@/data/medications';
import { formatDay, formatRange } from '@/data/mock';
import { services, type ServiceLine, type Waiver } from '@/data/services';
import { AddressReveal, useAddressGate } from '@/components/AddressGate';
import { useStore } from '@/store';
import { colors, tones, type } from '@/theme';

type Part = 'about' | 'plan' | 'health' | 'team';
const parts: { key: Part; label: string; icon: LucideIcon }[] = [
  { key: 'about', label: 'About', icon: ClipboardList },
  { key: 'plan', label: 'Care plan', icon: HeartPulse },
  { key: 'health', label: 'Health', icon: Stethoscope },
  { key: 'team', label: 'Care team', icon: UsersRound },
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
      <Screen back eyebrow="My clients" title="Not your client">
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
  const plan = carePlans[name];
  const lines = [...new Set(mine.map((v) => v.line))] as ServiceLine[];
  const waivers = [...new Set(mine.map((v) => v.waiver).filter(Boolean))] as Waiver[];
  const phone = mine.find((v) => v.phone)?.phone;
  const next = mine.find((v) => v.day >= today && (v.status === 'scheduled' || v.status === 'in_progress'));
  const medical = readsMedical(role);
  const meds = medList(name);
  const may = medRole(!!services[role].meds);

  const hero = (
    <>
      <View style={styles.who}>
        <View style={styles.ring}>
          <Avatar name={name} size={64} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text weight="bold" size={18} color={colors.white} style={{ letterSpacing: -0.4 }} numberOfLines={1}>
            {name}
          </Text>
          <Text size={type.helper} color={softWhite}>
            {record.age} years · goes by {record.goesBy}
          </Text>
          <View style={styles.tags}>
            {lines.map((l) => (
              <View key={l} style={styles.tag}>
                <Text weight="semibold" size={type.label} color={colors.header}>
                  {services[l].short}
                </Text>
              </View>
            ))}
            {waivers.map((w) => (
              <View key={w} style={[styles.tag, styles.tagGlass]}>
                <Text weight="medium" size={type.label} color={colors.white}>
                  {w === 'CFC' ? 'CFC benefit' : `${w} waiver`}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
      {/* The three things done most: call, get there, write to the office about them. */}
      <View style={styles.actions}>
        <Action icon={Phone} label="Call" off={!phone} onPress={() => phone && callNumber(phone)} />
        <Action icon={Navigation} label="Directions" off={!place.allow.ok} onPress={place.directions} />
        <Action icon={MessageCircle} label="Office" onPress={() => router.navigate('/chat/office')} />
        <Action icon={Siren} label="Incident" onPress={() => router.navigate('/incident')} />
      </View>
    </>
  );

  return (
    <Screen back eyebrow="My clients" art="bloom" hero={hero}>
      <Tabs tabs={parts} value={part} onChange={setPart} />

      {/* The part chosen above: it arrives under a soft shimmer instead of snapping in. */}
      <Swap id={part}>
        {part === 'about' ? (
          <Rise key="about" style={styles.stack}>
            {next ? (
              <ListRow
                left={<Badge icon={ClipboardList} tone="teal" />}
                title="Next visit"
                line={`${formatDay(next.day)} · ${next.daily ? 'All day' : formatRange(next)}`}
                onPress={() => router.navigate({ pathname: '/visit/[id]', params: { id: next.id } })}
              />
            ) : null}

            <SectionLabel>Profile and contact</SectionLabel>
            <Group>
              <ListRow
                left={<Badge icon={Cake} tone="purple" />}
                title="Date of birth"
                line={`${record.born} · ${record.age} years`}
              />
              <ListRow left={<Badge icon={Languages} tone="blue" />} title="Language" line={record.language} />
              <ListRow
                left={<Badge icon={Phone} tone="teal" />}
                title="Phone"
                line={phone ?? record.contactNote ?? 'Not shared with caregivers'}
                onPress={phone ? () => callNumber(phone) : undefined}
              />
              {record.email ? (
                <ListRow left={<Badge icon={Mail} tone="blue" />} title="Email" line={record.email} />
              ) : null}
            </Group>
            {phone && record.contactNote ? (
              <Text size={type.helper} color={colors.secondary}>
                {record.contactNote}
              </Text>
            ) : null}

            <SectionLabel>Service address</SectionLabel>
            <View style={styles.card}>
              <View style={styles.line}>
                <Badge icon={MapPin} tone="green" />
                <Text weight="medium" size={type.body} color={colors.text} style={{ flex: 1 }}>
                  {place.text}
                </Text>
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
              <Tap
                onPress={place.directions}
                disabled={!place.allow.ok}
                accessibilityLabel="Get directions"
                style={styles.wide}
                pressedStyle={{ backgroundColor: '#CDEEE3' }}>
                <Navigation size={16} color={colors.tealDark} strokeWidth={2.3} />
                <Text weight="semibold" size={type.body} color={colors.tealDark}>
                  Get directions
                </Text>
              </Tap>
            </View>

            <SectionLabel>Emergency contacts</SectionLabel>
            <People list={record.emergency} tone="red" />

            {record.instructions.length ? (
              <>
                <SectionLabel>Special instructions</SectionLabel>
                <View style={styles.card}>
                  {record.instructions.map((t) => (
                    <View key={t} style={styles.line}>
                      <View style={styles.dot} />
                      <Text size={type.body} color={colors.text} style={{ flex: 1 }}>
                        {t}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
          </Rise>
        ) : null}

        {part === 'plan' ? (
          <Rise key="plan" style={styles.stack}>
            <SectionLabel>Authorized services</SectionLabel>
            <View style={styles.card}>
              {lines.map((l) => (
                <View key={l} style={styles.line}>
                  <Badge icon={FileBadge} tone="teal" />
                  <View style={{ flex: 1 }}>
                    <Text weight="semibold" size={type.body} color={colors.text}>
                      {services[l].short} · {services[l].name}
                    </Text>
                    <Text size={type.helper} color={colors.secondary}>
                      {services[l].groups.map((g) => g.title).join(', ')}
                    </Text>
                  </View>
                </View>
              ))}
              <View style={styles.facts}>
                <Fact
                  label="Program"
                  value={
                    waivers.length
                      ? waivers.map((w) => (w === 'CFC' ? 'CFC benefit' : `${w} waiver`)).join(', ')
                      : record.authorization.payer
                  }
                />
                <Fact label="Authorized" value={record.authorization.hours} />
                <Fact label="From" value={record.authorization.from} />
                <Fact label="To" value={record.authorization.to} />
                <Fact label="Authorization" value={record.authorization.number} />
                <Fact label="Paid by" value={record.authorization.payer} />
              </View>
            </View>

            <SectionLabel>Assigned care plan</SectionLabel>
            <PlanBody key={name} summary name={name} lines={lines} />
          </Rise>
        ) : null}

        {part === 'health' ? (
          <Rise key="health" style={styles.stack}>
            <SectionLabel>Precautions</SectionLabel>
            <View style={[styles.card, { backgroundColor: '#FFF8E6' }]}>
              {(plan?.precautions ?? ['Nothing listed. Ask the office if you are unsure.']).map((t) => (
                <View key={t} style={styles.line}>
                  <TriangleAlert size={15} color={tones.amber.fg} />
                  <Text weight="medium" size={type.body} color={colors.text} style={{ flex: 1 }}>
                    {t}
                  </Text>
                </View>
              ))}
            </View>

            <SectionLabel>Allergies</SectionLabel>
            <View style={styles.chips}>
              {record.allergies.map((a) => (
                <View key={a} style={[styles.chip, a.startsWith('None') ? null : styles.chipRed]}>
                  <Text weight="medium" size={type.helper} color={a.startsWith('None') ? colors.body : tones.red.fg}>
                    {a}
                  </Text>
                </View>
              ))}
            </View>

            {/* Every assigned caregiver sees the medication list: reminding needs it as much as giving. */}
            <SectionLabel
              right={
                <Text weight="semibold" size={type.label} color={colors.secondary}>
                  {meds.length}
                </Text>
              }>
              Medications
            </SectionLabel>
            <View style={styles.may}>
              <Pill size={16} color={colors.tealDark} style={{ marginTop: 1 }} />
              <View style={{ flex: 1 }}>
                <Text weight="semibold" size={type.helper} color={colors.text}>
                  {may.title}
                </Text>
                <Text size={type.helper} color={colors.body}>
                  {may.line}
                </Text>
              </View>
            </View>
            {meds.length ? (
              <Group>
                {meds.map((m) => (
                  <ListRow
                    key={m.name}
                    left={<Badge icon={Pill} tone={m.times.length ? 'blue' : 'amber'} />}
                    title={`${m.name} ${m.dose}`}
                    line={`${m.purpose} · ${m.times.length ? m.times.join(', ') : 'When needed'}`}
                    label={`${m.name} ${m.dose}, ${m.purpose}. Open details`}
                    onPress={() => setMed(m)}
                  />
                ))}
              </Group>
            ) : (
              <Text size={type.body} color={colors.secondary}>
                No medications are on the care plan.
              </Text>
            )}

            <SectionLabel>Medical information</SectionLabel>
            {medical ? (
              <View style={styles.card}>
                <Text size={type.label} color={colors.secondary}>
                  Conditions
                </Text>
                {(record.diagnoses.length ? record.diagnoses : ['None on file']).map((d) => (
                  <View key={d} style={styles.line}>
                    <View style={styles.dot} />
                    <Text size={type.body} color={colors.text} style={{ flex: 1 }}>
                      {d}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.locked}>
                <Lock size={18} color={colors.secondary} />
                <View style={{ flex: 1 }}>
                  <Text weight="semibold" size={type.body} color={colors.text}>
                    Not shown for your role
                  </Text>
                  <Text size={type.helper} color={colors.secondary}>
                    As a {services[role].name} caregiver you see precautions, allergies and medications. Conditions are
                    for nurses. Ask the supervising nurse if you need to know more.
                  </Text>
                </View>
              </View>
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
            <SectionLabel>Assigned care team</SectionLabel>
            <People list={record.team} tone="teal" />
            <SectionLabel>Emergency contacts</SectionLabel>
            <People list={record.emergency} tone="red" />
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
            <View style={styles.card}>
              <View style={styles.facts}>
                <Fact label="Dose" value={med.dose} />
                <Fact label="Form" value={med.form} />
                <Fact label="How it is taken" value={med.route} />
                <Fact label="When" value={med.times.length ? med.times.join(', ') : 'Only when needed'} />
                <Fact label="Prescribed by" value={med.prescriber} />
                <Fact label="For" value={med.purpose} />
              </View>
            </View>
            {med.asNeeded ? <Note tone="amber" title="Only when needed" text={med.asNeeded} /> : null}
            {med.instructions ? <Note tone="teal" title="How" text={med.instructions} /> : null}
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

function Note({ tone, title, text }: { tone: 'amber' | 'teal' | 'red' | 'grey'; title: string; text: string }) {
  return (
    <View style={[styles.noteBox, { backgroundColor: tones[tone].bg }]}>
      <Text weight="semibold" size={type.label} color={tones[tone].fg}>
        {title}
      </Text>
      <Text size={type.body} color={colors.text}>
        {text}
      </Text>
    </View>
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
      <View style={styles.actionIcon}>
        <Icon size={18} color={colors.header} strokeWidth={2.2} />
      </View>
      <Text weight="medium" size={type.label} color={colors.white}>
        {label}
      </Text>
    </Tap>
  );
}

/** People with a call button each. */
function People({ list, tone }: { list: Person[]; tone: 'teal' | 'red' }) {
  return (
    <Group>
      {list.map((p) => (
        <ListRow
          key={`${p.role}-${p.name}`}
          left={<Avatar name={p.name} size={38} />}
          title={p.name}
          line={`${p.role} · ${p.phone}`}
          label={`Call ${p.name}, ${p.role}`}
          right={
            <View style={[styles.callDot, { backgroundColor: tones[tone].bg }]}>
              <Phone size={15} color={tones[tone].fg} strokeWidth={2.3} />
            </View>
          }
          onPress={() => callNumber(p.phone)}
        />
      ))}
    </Group>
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
  who: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 10 },
  ring: { padding: 3, borderRadius: 38, borderWidth: 2, borderColor: colors.mint },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  tag: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: colors.mint },
  tagGlass: { backgroundColor: 'rgba(255,255,255,0.16)' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  action: { flex: 1, alignItems: 'center', gap: 6 },
  actionIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    boxShadow: '0 8px 18px rgba(4,27,28,0.3)',
  },
  parts: { gap: 8, paddingRight: 4 },
  part: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: colors.white,
    boxShadow: '0 1px 2px rgba(11,59,60,0.05)',
  },
  partOn: { backgroundColor: colors.header },
  card: { padding: 13, gap: 10, borderRadius: 18, backgroundColor: colors.white, boxShadow: FLOAT },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  note: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 14, backgroundColor: colors.tealRow },
  wide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    borderRadius: 23,
    backgroundColor: '#DDF3EC',
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.teal },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  fact: { width: '50%' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.white },
  chipRed: { backgroundColor: tones.red.bg },
  may: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 16, backgroundColor: colors.tealSoft },
  noteBox: { padding: 12, gap: 3, borderRadius: 16 },
  locked: { flexDirection: 'row', gap: 10, padding: 13, borderRadius: 18, backgroundColor: '#EEF3F1' },
  callDot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
