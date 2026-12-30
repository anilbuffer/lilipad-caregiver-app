import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Ambulance,
  Bandage,
  Brain,
  Check,
  CircleDot,
  FileText,
  Footprints,
  House,
  ImagePlus,
  MapPinOff,
  Mic,
  Minus,
  Phone,
  Pill,
  Plus,
  ShieldAlert,
  Siren,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Image, StyleSheet, Switch, TextInput, View, type TextInputProps } from 'react-native';

import { FLOAT, SectionLabel } from '@/components/List';
import { Button, Screen, StatusTag, Tap, Text, type ScrollRef } from '@/components/ui';
import { callNumber, Rise } from '@/components/visit';
import { MicButton, VoiceSheet } from '@/components/Voice';
import { hearIncident, incidentSpeech } from '@/data/assistant';
import {
  asVisitSeverity,
  caseManager,
  doerChoices,
  dueChoices,
  incidentKinds,
  incidentPlaces,
  officeChoices,
  seriousness,
  toldChoices,
  type IncidentKind,
  type IncidentReport,
  type Seriousness,
} from '@/data/incident';
import { formatDay, formatTime, type Attachment } from '@/data/mock';
import { useStore } from '@/store';
import { colors, fonts, noOutline, tones, type } from '@/theme';

const kindIcons: Record<IncidentKind, LucideIcon> = {
  Fall: Footprints,
  Injury: Bandage,
  'Medication error': Pill,
  'Hospital or ER visit': Ambulance,
  'Skin sore': CircleDot,
  Behavior: Brain,
  'Went missing': MapPinOff,
  'Abuse or neglect concern': ShieldAlert,
  'Property damage': House,
  Other: FileText,
};

const steps = ['What happened', 'When and where', 'The details', 'Who knows, what next'];

/**
 * Reporting an incident with a client, in four short steps so each screen asks for one thing:
 * what kind and how serious, when and where, the details, then who is told and what happens next.
 * It can be opened from a visit, which fills in the client, or on its own.
 */
export default function IncidentScreen() {
  const router = useRouter();
  const { visit: visitId } = useLocalSearchParams<{ visit?: string }>();
  const { me, visits, today, reportIncident, updateVisit } = useStore();
  const from = visits.find((v) => v.id === visitId);
  const clients = [...new Set(visits.map((v) => v.client))];
  const scroll = useRef<ScrollRef>(null);

  const [step, setStep] = useState(0);
  const [sent, setSent] = useState<IncidentReport | null>(null);

  // 1. What
  const [kind, setKind] = useState<IncidentKind | null>(null);
  const [serious, setSerious] = useState<Seriousness>('moderate');
  // 2. When and where
  const [client, setClient] = useState(from?.client ?? (clients.length === 1 ? clients[0] : ''));
  const [daysAgo, setDaysAgo] = useState(0);
  const [minutes, setMinutes] = useState(() => {
    const now = new Date();
    return Math.floor((now.getHours() * 60 + now.getMinutes()) / 5) * 5;
  });
  const [where, setWhere] = useState('');
  // 3. Details
  const [what, setWhat] = useState('');
  const [injury, setInjury] = useState('');
  const [did, setDid] = useState('');
  const [photos, setPhotos] = useState<Attachment[]>([]);
  // 4. Who and next
  const [toCaseManager, setToCaseManager] = useState(true);
  const [office, setOffice] = useState(officeChoices[0]);
  const [told, setTold] = useState<string[]>([]);
  const [next, setNext] = useState('');
  const [doer, setDoer] = useState('');
  const [due, setDue] = useState('');
  // Voice: which part is being spoken, what the assistant filled in, and the last look before sending.
  const [speaking, setSpeaking] = useState<'all' | 'what' | null>(null);
  const [filled, setFilled] = useState<string[]>([]);
  const [confirmed, setConfirmed] = useState(false);

  // A spoken account is sorted into the report's fields. Only empty fields are filled, so
  // nothing the caregiver already chose is overwritten, and every filled field is marked to check.
  const hear = (words: string) => {
    if (speaking === 'what') return setWhat((t) => (t.trim() ? `${t.trim()} ${words}` : words));
    const now = new Date();
    const h = hearIncident(words, now.getHours() * 60 + now.getMinutes(), clients);
    const got: string[] = [];
    const put = (key: string, ok: unknown, set: () => void) => {
      if (!ok) return;
      set();
      got.push(key);
    };
    put('client', h.client && !client, () => setClient(h.client!));
    put('kind', h.kind && !kind, () => setKind(h.kind!));
    put('serious', h.serious, () => setSerious(h.serious!));
    put('time', h.minutes !== undefined, () => setMinutes(h.minutes!));
    put('where', h.where && !where, () => setWhere(h.where!));
    put('what', h.what && !what.trim(), () => setWhat(h.what));
    put('injury', h.injury && !injury.trim(), () => setInjury(h.injury!));
    put('did', h.did && !did.trim(), () => setDid(h.did!));
    put('told', h.told.length && !told.length, () => setTold(h.told));
    put('next', h.next && !next.trim(), () => setNext(h.next!));
    put('doer', h.doer && !doer, () => setDoer(h.doer!));
    put('due', h.due && !due, () => setDue(h.due!));
    setFilled(got);
    setConfirmed(false);
  };
  // What the assistant could not find in what was said, so the caregiver knows what is left.
  const unheard = filled.length
    ? ([
        kind ? null : 'the kind of incident',
        client ? null : 'who it happened to',
        where ? null : 'where',
        injury.trim() ? null : 'any injury',
        did.trim() ? null : 'what was done',
        next.trim() ? null : 'what happens next',
      ].filter(Boolean) as string[])
    : [];
  const ai = (...keys: string[]) => keys.some((k) => filled.includes(k));

  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo);
  const level = seriousness.find((s) => s.key === serious)!;
  const ready = [!!kind, !!client, what.trim().length >= 5, next.trim().length >= 3 && confirmed][step];
  const missing = [
    'Choose what kind of incident it was.',
    'Choose who it happened to.',
    'Write what happened, in a few words.',
    next.trim().length >= 3 ? 'Read the report, then tick the box to confirm it.' : 'Write what needs to happen next.',
  ][step];

  const go = (to: number) => {
    setStep(to);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const addPhoto = async () => {
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
      if (!picked.canceled && picked.assets[0]) {
        const a = picked.assets[0];
        setPhotos((list) => [...list, { kind: 'photo', name: a.fileName ?? 'Photo', uri: a.uri }]);
      }
    } catch {
      // Photos are optional; the report can still be sent without them.
    }
  };

  const send = () => {
    if (!kind) return;
    const report = reportIncident({
      visitId: from?.id,
      client,
      kind,
      serious,
      when: `${formatDay(day)} · ${formatTime(minutes)}`,
      where: where.trim(),
      what: what.trim(),
      injury: injury.trim(),
      did: did.trim(),
      toCaseManager,
      office,
      told,
      next: next.trim(),
      doer,
      due,
      photos,
      by: me.name,
      role: me.title,
    });
    // The visit keeps a locked copy, so the visit screen shows it was reported.
    if (from)
      updateVisit(from.id, {
        incident: {
          type: kind,
          severity: asVisitSeverity[serious],
          what: what.trim(),
          did: did.trim(),
          told: told.join(', '),
          photo: photos[0],
          sentAt: report.sentAt,
        },
      });
    setSent(report);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  if (sent) {
    const notified = [
      sent.toCaseManager ? `${caseManager.name}, case manager` : null,
      sent.office !== 'No one' ? sent.office : null,
      'Your agency office',
    ].filter(Boolean) as string[];
    return (
      <Screen
        back
        eyebrow={sent.id}
        title="Report sent"
        art="bloom"
        footer={<Button label="Done" onPress={() => router.back()} />}>
        <Rise>
          <View style={styles.done}>
            <View style={styles.doneMark}>
              <Check size={26} color={colors.white} strokeWidth={3} />
            </View>
            <Text weight="bold" size={18} color={colors.text}>
              Thank you. It is on its way.
            </Text>
            <Text size={type.body} color={colors.secondary} style={styles.center}>
              Sent at {sent.sentAt}. The report is locked and cannot be changed.
            </Text>
          </View>
        </Rise>
        <SectionLabel>Who has it</SectionLabel>
        <View style={styles.card}>
          {notified.map((n) => (
            <View key={n} style={styles.line}>
              <Check size={15} color={colors.teal} strokeWidth={3} />
              <Text weight="medium" size={type.body} color={colors.text} style={{ flex: 1 }}>
                {n}
              </Text>
            </View>
          ))}
        </View>
        <SectionLabel>What you reported</SectionLabel>
        <View style={styles.card}>
          <Fact label="Who" value={sent.client} />
          <Fact label="What kind" value={`${sent.kind} · ${seriousness.find((s) => s.key === sent.serious)?.label}`} />
          <Fact label="When and where" value={sent.where ? `${sent.when} · ${sent.where}` : sent.when} />
          <Fact label="What happened" value={sent.what} />
          {sent.injury ? <Fact label="Injury" value={sent.injury} /> : null}
          {sent.did ? <Fact label="Done right away" value={sent.did} /> : null}
          {sent.told.length ? <Fact label="Also told" value={sent.told.join(', ')} /> : null}
          <Fact
            label="Next action"
            value={[sent.next, sent.doer && `by ${sent.doer.toLowerCase()}`, sent.due.toLowerCase()]
              .filter(Boolean)
              .join(' · ')}
          />
          {sent.photos.length ? <Fact label="Photos" value={`${sent.photos.length} added`} /> : null}
        </View>
        <Text size={type.label} color={colors.empty} style={styles.center}>
          Demo: no server is connected, so nobody has really received it. Tell your supervisor by phone.
        </Text>
      </Screen>
    );
  }

  const footer = (
    <View style={{ gap: 8 }}>
      {ready ? null : (
        <Text size={type.helper} color={colors.secondary} style={styles.center}>
          {missing}
        </Text>
      )}
      {step < 3 ? (
        <Button label="Next" go disabled={!ready} onPress={() => go(step + 1)} />
      ) : (
        <Button label="Send report" kind="danger" icon={Siren} disabled={!ready} onPress={send} />
      )}
    </View>
  );

  return (
    <Screen
      back
      onBack={step ? () => go(step - 1) : undefined}
      scrollRef={scroll}
      eyebrow={`Step ${step + 1} of 4`}
      title="Report an incident"
      intro={from ? `For ${from.client}. Write what you saw, in plain words.` : 'Write what you saw, in plain words.'}
      art="bloom"
      footer={footer}>
      {/* Where you are in the four steps */}
      <View style={styles.progress} accessibilityLabel={`Step ${step + 1} of 4: ${steps[step]}`}>
        {steps.map((s, i) => (
          <View key={s} style={[styles.bar, i <= step && styles.barOn]} />
        ))}
      </View>
      <Text weight="bold" size={18} color={colors.text} style={{ letterSpacing: -0.4 }}>
        {steps[step]}
      </Text>

      {step === 0 ? (
        <>
          {/* Safety first, before any writing. */}
          <View style={styles.danger}>
            <Siren size={20} color={tones.red.fg} />
            <View style={{ flex: 1 }}>
              <Text weight="semibold" size={type.body} color={colors.text}>
                Is someone in danger right now?
              </Text>
              <Text size={type.helper} color={colors.body}>
                Make everyone safe and call 911 first.
              </Text>
            </View>
            <Tap
              onPress={() => callNumber('911')}
              accessibilityLabel="Call 911"
              style={styles.call}
              pressedStyle={{ backgroundColor: colors.dangerPressed }}>
              <Phone size={14} color={colors.white} strokeWidth={2.6} />
              <Text weight="bold" size={type.helper} color={colors.white}>
                911
              </Text>
            </Tap>
          </View>

          {/* Say it once, out loud: the assistant sorts it into the report's fields. */}
          <Tap
            onPress={() => setSpeaking('all')}
            accessibilityLabel="Tell it out loud. The assistant fills in the report for you to check"
            style={styles.voice}
            pressedStyle={{ backgroundColor: '#D6F1E8' }}>
            <View style={styles.voiceMic}>
              <Mic size={20} color={colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text weight="semibold" size={type.body} color={colors.text}>
                Tell it out loud
              </Text>
              <Text size={type.helper} color={colors.body}>
                Say what happened. The assistant fills in the report, and you check it.
              </Text>
            </View>
          </Tap>
          {filled.length ? (
            <Rise style={styles.heard}>
              <View style={styles.line}>
                <Sparkles size={15} color={tones.purple.fg} />
                <Text weight="semibold" size={type.helper} color={tones.purple.fg} style={{ flex: 1 }}>
                  Filled in {filled.length} {filled.length === 1 ? 'field' : 'fields'} from what you said
                </Text>
              </View>
              <Text size={type.helper} color={colors.body}>
                Go through each step and check them. They are marked “Filled by the assistant”.
              </Text>
              {unheard.length ? (
                <Text size={type.helper} color={tones.amber.fg}>
                  Still needed: {unheard.join(', ')}.
                </Text>
              ) : null}
            </Rise>
          ) : null}

          <SectionLabel right={ai('kind') ? <AiMark /> : undefined}>What kind of incident?</SectionLabel>
          <View style={styles.grid} accessibilityRole="radiogroup">
            {incidentKinds.map((k, i) => {
              const on = kind === k;
              const Icon = kindIcons[k];
              return (
                <Rise key={k} order={i * 0.4} style={styles.cell}>
                  <Tap
                    onPress={() => setKind(k)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={k}
                    style={[styles.kind, on && styles.kindOn]}>
                    <View style={[styles.kindIcon, on && styles.kindIconOn]}>
                      <Icon size={19} color={on ? colors.white : colors.tealDark} strokeWidth={2} />
                    </View>
                    <Text
                      weight={on ? 'semibold' : 'medium'}
                      size={type.helper}
                      color={colors.text}
                      style={{ flex: 1 }}>
                      {k}
                    </Text>
                  </Tap>
                </Rise>
              );
            })}
          </View>

          <SectionLabel right={ai('serious') ? <AiMark /> : undefined}>How serious?</SectionLabel>
          <View style={styles.segment} accessibilityRole="radiogroup">
            {seriousness.map((s) => {
              const on = serious === s.key;
              return (
                <Tap
                  key={s.key}
                  onPress={() => setSerious(s.key)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${s.label}. ${s.line}`}
                  hitSlop={0}
                  style={[styles.seg, on && { backgroundColor: tones[s.tone].edge }]}>
                  <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.body}>
                    {s.label}
                  </Text>
                </Tap>
              );
            })}
          </View>
          <Text size={type.helper} color={tones[level.tone].fg}>
            {level.line}
          </Text>
        </>
      ) : null}

      {step === 1 ? (
        <>
          <SectionLabel right={ai('client') ? <AiMark /> : undefined}>Who did it happen to?</SectionLabel>
          <Chips options={clients} value={client} onPick={setClient} name="Client" />

          <SectionLabel>Which day?</SectionLabel>
          <Chips
            options={['Today', 'Yesterday', '2 days ago', '3 days ago']}
            value={['Today', 'Yesterday', '2 days ago', '3 days ago'][daysAgo]}
            onPick={(d) => setDaysAgo(['Today', 'Yesterday', '2 days ago', '3 days ago'].indexOf(d))}
            name="Day"
          />
          <Text size={type.helper} color={colors.secondary}>
            {formatDay(day)}
          </Text>

          <SectionLabel right={ai('time') ? <AiMark /> : undefined}>About what time?</SectionLabel>
          <View style={styles.time}>
            <Tap
              onPress={() => setMinutes((m) => (m + 1440 - 15) % 1440)}
              accessibilityLabel="15 minutes earlier"
              style={styles.step}>
              <Minus size={18} color={colors.tealDark} strokeWidth={2.4} />
            </Tap>
            <Text weight="bold" size={22} color={colors.header} style={styles.clock}>
              {formatTime(minutes)}
            </Text>
            <Tap
              onPress={() => setMinutes((m) => (m + 15) % 1440)}
              accessibilityLabel="15 minutes later"
              style={styles.step}>
              <Plus size={18} color={colors.tealDark} strokeWidth={2.4} />
            </Tap>
          </View>

          <SectionLabel right={ai('where') ? <AiMark /> : undefined}>Where?</SectionLabel>
          <Chips options={incidentPlaces} value={where} onPick={(p) => setWhere(p === where ? '' : p)} name="Place" />
          <Field
            value={incidentPlaces.includes(where) ? '' : where}
            onChangeText={setWhere}
            placeholder="Or write the place"
            accessibilityLabel="Where it happened"
          />
        </>
      ) : null}

      {step === 2 ? (
        <>
          <SectionLabel
            right={
              <View style={styles.line}>
                {ai('what') ? <AiMark /> : null}
                <MicButton onPress={() => setSpeaking('what')} label="Say what happened" />
              </View>
            }>
            What happened?
          </SectionLabel>
          <Field
            value={what}
            onChangeText={setWhat}
            multiline
            placeholder="What you saw, step by step"
            accessibilityLabel="What happened"
          />
          <SectionLabel right={ai('injury') ? <AiMark /> : undefined}>Any injury?</SectionLabel>
          <Field
            value={injury}
            onChangeText={setInjury}
            placeholder="e.g. Bruise on the left knee, or None"
            accessibilityLabel="Any injury"
          />
          <SectionLabel right={ai('did') ? <AiMark /> : undefined}>What was done right away?</SectionLabel>
          <Field
            value={did}
            onChangeText={setDid}
            placeholder="e.g. Ice pack, called the nurse"
            accessibilityLabel="What was done right away"
          />

          <SectionLabel>Photos</SectionLabel>
          <View style={styles.photos}>
            {photos.map((p, i) => (
              <View key={`${p.uri}-${i}`} style={styles.photo}>
                <Image source={{ uri: p.uri }} style={styles.photoFill} />
                <Tap
                  onPress={() => setPhotos((list) => list.filter((_, n) => n !== i))}
                  accessibilityLabel={`Remove photo ${i + 1}`}
                  style={styles.photoX}>
                  <X size={12} color={colors.white} strokeWidth={3} />
                </Tap>
              </View>
            ))}
            {photos.length < 4 ? (
              <Tap onPress={addPhoto} accessibilityLabel="Add a photo" style={[styles.photo, styles.photoAdd]}>
                <ImagePlus size={20} color={colors.tealDark} />
                <Text weight="medium" size={type.label} color={colors.tealDark}>
                  Add
                </Text>
              </Tap>
            ) : null}
          </View>
          <Text size={type.label} color={colors.secondary}>
            Only if your agency allows photos. Never share them anywhere else.
          </Text>

          <View style={styles.by}>
            <Text size={type.label} color={colors.secondary}>
              Reported by
            </Text>
            <Text weight="semibold" size={type.body} color={colors.text}>
              {me.name} · {me.title}
            </Text>
          </View>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <SectionLabel>Who gets this report</SectionLabel>
          <View style={styles.card}>
            <View style={styles.line}>
              <View style={{ flex: 1 }}>
                <Text weight="semibold" size={type.body} color={colors.text}>
                  Case manager: {caseManager.name}
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {caseManager.board}. Sent when you report it.
                </Text>
              </View>
              <Switch
                value={toCaseManager}
                onValueChange={setToCaseManager}
                accessibilityLabel={`Send to the case manager, ${caseManager.name}`}
                trackColor={{ false: colors.empty, true: colors.teal }}
                thumbColor={colors.white}
              />
            </View>
          </View>
          <Text size={type.helper} color={colors.secondary}>
            Your agency office always gets a copy.
          </Text>

          <SectionLabel>Also tell someone in the office</SectionLabel>
          <Chips options={officeChoices} value={office} onPick={setOffice} name="Office" />

          <SectionLabel right={ai('told') ? <AiMark /> : undefined}>Who else was told?</SectionLabel>
          <Chips
            options={toldChoices}
            values={told}
            onPick={(t) => setTold((list) => (list.includes(t) ? list.filter((x) => x !== t) : [...list, t]))}
            name="Told"
          />

          <SectionLabel right={ai('next', 'doer', 'due') ? <AiMark /> : undefined}>
            What needs to happen next?
          </SectionLabel>
          <Field
            value={next}
            onChangeText={setNext}
            placeholder="e.g. Nurse to check the knee tomorrow"
            accessibilityLabel="What needs to happen next"
          />
          <SectionLabel>Who does it?</SectionLabel>
          <Chips options={doerChoices} value={doer} onPick={(d) => setDoer(d === doer ? '' : d)} name="Who does it" />
          <SectionLabel>By when?</SectionLabel>
          <Chips options={dueChoices} value={due} onPick={(d) => setDue(d === due ? '' : d)} name="By when" />

          {/* The report in one glance, before it is sent and locked. */}
          <SectionLabel>You are about to send</SectionLabel>
          <View style={styles.card}>
            <View style={styles.line}>
              <Text weight="semibold" size={type.body} color={colors.text} style={{ flex: 1 }}>
                {kind} · {client}
              </Text>
              <StatusTag label={level.label} tone={level.tone} />
            </View>
            <Text size={type.helper} color={colors.secondary}>
              {formatDay(day)} · {formatTime(minutes)}
              {where ? ` · ${where}` : ''}
            </Text>
            <Text size={type.helper} color={colors.body} numberOfLines={3}>
              {what.trim()}
            </Text>
          </View>
          {/* Nothing is sent, typed or spoken, until the caregiver says it is right. */}
          <Tap
            onPress={() => setConfirmed((c) => !c)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: confirmed }}
            accessibilityLabel="I have read this report. It is true and complete."
            style={styles.confirm}>
            <View style={[styles.box, confirmed && styles.boxOn]}>
              {confirmed ? <Check size={14} color={colors.white} strokeWidth={3.2} /> : null}
            </View>
            <Text size={type.helper} color={colors.body} style={{ flex: 1 }}>
              I have read this report. It is true and complete. Once sent, it cannot be changed.
            </Text>
          </Tap>
        </>
      ) : null}

      <VoiceSheet
        open={!!speaking}
        onClose={() => setSpeaking(null)}
        title={speaking === 'what' ? 'Say what happened' : 'Tell it out loud'}
        hint={speaking === 'what' ? 'What you saw, step by step' : 'What happened, where, any injury, what you did'}
        sample={incidentSpeech(client || (clients.length ? clients[0] : ''))}
        onUse={hear}
      />
    </Screen>
  );
}

/** A row of choices. With `values` more than one can be picked. */
function Chips({
  options,
  value,
  values,
  onPick,
  name,
}: {
  options: readonly string[];
  value?: string;
  values?: string[];
  onPick: (option: string) => void;
  name: string;
}) {
  return (
    <View style={styles.chips} accessibilityRole={values ? undefined : 'radiogroup'}>
      {options.map((o) => {
        const on = values ? values.includes(o) : value === o;
        return (
          <Tap
            key={o}
            onPress={() => onPick(o)}
            accessibilityRole={values ? 'checkbox' : 'radio'}
            accessibilityState={values ? { checked: on } : { selected: on }}
            accessibilityLabel={`${name}: ${o}`}
            style={[styles.chip, on && styles.chipOn]}>
            {on && values ? <Check size={13} color={colors.white} strokeWidth={3} /> : null}
            <Text weight={on ? 'semibold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
              {o}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

/** Marks a field the assistant filled from speech, so it gets a second look. */
function AiMark() {
  return (
    <View style={styles.aiMark}>
      <Sparkles size={11} color={tones.purple.fg} />
      <Text weight="medium" size={type.label} color={tones.purple.fg}>
        Filled by the assistant
      </Text>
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
      style={[styles.field, props.multiline && styles.fieldTall, focused && styles.fieldFocus]}
    />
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

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  progress: { flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  barOn: { backgroundColor: colors.teal },
  danger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: tones.red.bg,
  },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.danger,
  },
  voice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.tealSoft,
  },
  voiceMic: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.teal,
    boxShadow: '0 10px 18px -8px rgba(14,163,131,0.7)',
  },
  heard: { padding: 14, gap: 6, borderRadius: 18, backgroundColor: tones.purple.bg },
  aiMark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: tones.purple.bg,
  },
  confirm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.empty,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  boxOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '48%', flexGrow: 1 },
  kind: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 58,
    padding: 10,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: 'transparent',
    boxShadow: FLOAT,
  },
  kindOn: { borderColor: colors.teal, boxShadow: '0 0 0 4px rgba(14,163,131,0.12)' },
  kindIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  kindIconOn: { backgroundColor: colors.teal },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: '#E9EEEC' },
  seg: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    borderRadius: 18,
    backgroundColor: colors.white,
    boxShadow: FLOAT,
  },
  step: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  clock: { letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  field: {
    ...noOutline,
    minHeight: 50,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  fieldTall: { minHeight: 120, textAlignVertical: 'top' },
  fieldFocus: { borderColor: colors.teal, boxShadow: '0 0 0 4px rgba(14,163,131,0.12)' },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photo: { width: 72, height: 72, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.border },
  photoFill: { width: '100%', height: '100%' },
  photoX: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11,59,60,0.7)',
  },
  photoAdd: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    backgroundColor: colors.tealSoft,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(14,163,131,0.5)',
  },
  by: { padding: 14, borderRadius: 16, backgroundColor: '#EEF3F1' },
  card: { padding: 16, gap: 10, borderRadius: 18, backgroundColor: colors.white, boxShadow: FLOAT },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  done: { alignItems: 'center', gap: 6, paddingVertical: 12 },
  doneMark: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.teal,
    boxShadow: '0 12px 24px -8px rgba(14,163,131,0.6)',
  },
});
