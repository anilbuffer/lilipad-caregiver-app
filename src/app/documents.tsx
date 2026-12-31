import * as DocumentPicker from 'expo-document-picker';
import {
  BellRing,
  Check,
  FileCheck,
  FileClock,
  FilePen,
  FileText,
  PenLine,
  ShieldCheck,
  Upload,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Group, LinkChip, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Empty, Lead, NoteBox, Panel } from '@/components/Panels';
import { GlassTabs } from '@/components/Tabs';
import { Button, FadeIn, Screen, StatusTag, Text } from '@/components/ui';
import { formatShortDay } from '@/data/mock';
import { docReport, signReminder, type WorkDoc } from '@/data/work';
import { services } from '@/data/services';
import { useStore } from '@/store';
import { colors, tones, type } from '@/theme';

const dated = (d: Date) => `${formatShortDay(d)}, ${d.getFullYear()}`;

type Tab = 'todo' | 'sent' | 'file';

/**
 * The caregiver's papers with the agency: what still needs a signature first, then everything on
 * file, and a way to send in a new document.
 */
export default function Documents() {
  const { documents, signDocument, submitDocument, sentDocuments, sendDocument, me } = useStore();
  const { docOpened, openDocument, today } = useStore();
  const [tab, setTab] = useState<Tab>('todo');
  const [report, setReport] = useState(false);
  const [open, setOpen] = useState<WorkDoc | null>(null);
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');

  // Pending: forms to sign and papers the agency asked for. Submitted: what the caregiver has done.
  const toSign = documents.filter((d) => d.status === 'to_sign' || d.status === 'requested');
  const done = documents.filter((d) => d.status === 'signed' || d.status === 'submitted');
  const kept = documents.filter((d) => d.status === 'on_file');
  const upload = async (d: WorkDoc) => {
    setProblem('');
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'] });
      if (!picked.canceled) submitDocument(d.id, picked.assets[0]?.name ?? 'Document');
    } catch {
      setProblem('Your files could not be opened on this device.');
    }
  };
  // The open document as it is now, so the sheet changes the moment it is signed.
  const doc = open ? (documents.find((d) => d.id === open.id) ?? null) : null;
  const plainName = me.name.split(',')[0];

  const show = (d: WorkDoc) => {
    setName('');
    setReport(false);
    // Opening it is recorded: the office sees who has received, opened and acknowledged each one.
    openDocument(d.id);
    setOpen(d);
  };

  const add = async () => {
    setProblem('');
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'] });
      if (picked.canceled) return;
      sendDocument(picked.assets[0]?.name ?? 'Document');
      setTab('sent');
    } catch {
      setProblem('Your files could not be opened on this device.');
    }
  };

  const hero = (
    <GlassTabs<Tab>
      value={tab}
      onChange={setTab}
      tabs={[
        { key: 'todo', label: 'To do', count: toSign.length },
        { key: 'sent', label: 'Sent', count: done.length + sentDocuments.length },
        { key: 'file', label: 'On file', count: kept.length },
      ]}
    />
  );

  return (
    <Screen
      back
      eyebrow="My record"
      title="Documents"
      intro="Forms to sign, and your papers with the agency."
      art="bloom"
      hero={hero}>
      {tab === 'todo' ? (
        <FadeIn key="todo" style={styles.stack}>
          <Lead
            icon={toSign.length ? FilePen : FileCheck}
            tone={toSign.length ? 'amber' : 'green'}
            title={
              toSign.length
                ? `${toSign.length} ${toSign.length === 1 ? 'paper needs' : 'papers need'} you`
                : 'Your documents are all in order'
            }
            line={toSign.length ? 'Start with the one that is due first.' : 'Nothing is waiting for you.'}
          />
          {[...toSign]
            .sort((a, b) => a.date.getTime() - b.date.getTime())
            .map((d) => {
              const wanted = d.status === 'requested';
              const remind = signReminder(d, today);
              return (
                <Panel key={d.id}>
                  <View style={styles.dueTop}>
                    <Badge icon={wanted ? Upload : FilePen} tone="amber" />
                    <Text
                      weight="semibold"
                      size={type.cardTitle}
                      color={colors.text}
                      style={{ flex: 1 }}
                      numberOfLines={2}>
                      {d.name}
                    </Text>
                    <StatusTag label={`By ${formatShortDay(d.date)}`} tone="amber" />
                  </View>
                  <Text size={type.body} color={colors.body} style={styles.read}>
                    {d.about}
                  </Text>
                  <Button
                    label={wanted ? 'Upload it' : 'Read and sign'}
                    icon={wanted ? Upload : PenLine}
                    kind="soft"
                    onPress={() => (wanted ? upload(d) : show(d))}
                  />
                  {remind ? (
                    <View style={styles.remind}>
                      <BellRing size={14} color={colors.secondary} />
                      <Text size={type.label} color={colors.secondary} style={{ flex: 1 }}>
                        {remind.line}
                      </Text>
                    </View>
                  ) : null}
                </Panel>
              );
            })}
        </FadeIn>
      ) : null}

      {tab === 'sent' ? (
        <FadeIn key="sent" style={styles.stack}>
          {done.length + sentDocuments.length ? (
            <Group>
              {sentDocuments.map((n, i) => (
                <ListRow
                  key={`${n}-${i}`}
                  left={<Badge icon={FileClock} tone="blue" />}
                  title={n}
                  line="Sent to your agency"
                  right={<StatusTag label="In review" tone="blue" />}
                />
              ))}
              {done.map((d) => (
                <ListRow
                  key={d.id}
                  left={
                    <Badge
                      icon={d.status === 'submitted' ? FileClock : FileCheck}
                      tone={d.status === 'submitted' ? 'blue' : 'green'}
                    />
                  }
                  title={d.name}
                  line={
                    d.status === 'submitted' ? `${d.file ?? 'File'} · sent ${dated(d.date)}` : `Signed ${dated(d.date)}`
                  }
                  right={d.status === 'submitted' ? <StatusTag label="In review" tone="blue" /> : undefined}
                  label={`${d.name}, ${d.status === 'submitted' ? 'uploaded, in review' : 'signed'}`}
                  onPress={() => show(d)}
                />
              ))}
            </Group>
          ) : (
            <Empty title="Nothing sent yet" line="Forms you sign and papers you upload show here." />
          )}
        </FadeIn>
      ) : null}

      {tab === 'file' ? (
        <FadeIn key="file" style={styles.stack}>
          {kept.length ? (
            <Group>
              {kept.map((d) => (
                <ListRow
                  key={d.id}
                  left={<Badge icon={FileText} tone="blue" />}
                  title={d.name}
                  line={`Added ${dated(d.date)}`}
                  label={`${d.name}, on file`}
                  onPress={() => show(d)}
                />
              ))}
            </Group>
          ) : (
            <Empty title="Nothing on file yet" line="Papers your agency keeps for you show here." />
          )}
        </FadeIn>
      ) : null}

      <SectionLabel>Send another paper</SectionLabel>
      <ListRow
        left={<Badge icon={Upload} tone="teal" />}
        title="Add a document"
        line="A PDF or a photo, such as a new ID"
        onPress={add}
      />
      {problem ? (
        <Text size={type.helper} color={tones.red.fg} style={styles.center}>
          {problem}
        </Text>
      ) : null}

      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: the documents are made up. Nothing you sign or add leaves this phone.
      </Text>

      <Sheet
        open={!!doc}
        onClose={() => setOpen(null)}
        title={doc?.name ?? ''}
        line={
          doc
            ? doc.status === 'to_sign'
              ? `Sign by ${dated(doc.date)}`
              : `${doc.status === 'signed' ? 'Signed' : 'Added'} ${dated(doc.date)}`
            : undefined
        }
        icon={doc?.status === 'to_sign' ? FilePen : FileCheck}
        tone={doc?.status === 'to_sign' ? 'amber' : 'green'}>
        {doc ? (
          <>
            {doc.status === 'to_sign' ? null : (
              <Lead
                icon={doc.status === 'submitted' ? FileClock : ShieldCheck}
                tone={doc.status === 'submitted' ? 'blue' : 'green'}
                title={
                  doc.status === 'submitted'
                    ? 'Your agency is checking it'
                    : doc.status === 'signed'
                      ? 'Signed, and your agency has a copy'
                      : 'On file with your agency'
                }
                line={
                  doc.status === 'submitted'
                    ? `${doc.file ?? 'Your file'} was sent on ${dated(doc.date)}.`
                    : doc.status === 'signed'
                      ? `You signed it on ${dated(doc.date)}.`
                      : 'Call the office to change it.'
                }
              />
            )}
            {/* The paper itself: its name, what it says, and quiet lines where the full text goes. */}
            <View style={styles.paper}>
              <Text weight="bold" size={16} color={colors.header} style={{ letterSpacing: -0.3 }}>
                {doc.name}
              </Text>
              <Text size={type.body} color={colors.body} style={styles.read}>
                {doc.about}
              </Text>
              <View style={styles.lines} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {[100, 94, 97, 62].map((w) => (
                  <View key={w} style={[styles.textLine, { width: `${w}%` }]} />
                ))}
              </View>
              <Text size={type.label} color={colors.secondary}>
                Demo: the full text is not stored in this prototype.
              </Text>
            </View>

            {/* What the office sees for this caregiver: received, opened, acknowledged. */}
            {doc.sentOn ? (
              <>
                <SectionLabel>Receipt record</SectionLabel>
                <Panel>
                  <Step label="Received" value={dated(doc.sentOn)} done />
                  <Step label="Opened" value={docOpened[doc.id] ?? 'Not yet'} done={!!docOpened[doc.id]} />
                  <Step
                    label="Acknowledged"
                    value={doc.status === 'signed' ? `Signed ${dated(doc.date)}` : 'Not yet: sign below'}
                    done={doc.status === 'signed'}
                  />
                  <View style={styles.link}>
                    <LinkChip
                      label={report ? 'Hide office report' : 'Office report · demo'}
                      onPress={() => setReport(!report)}
                    />
                  </View>
                  {report
                    ? docReport(
                        doc,
                        { name: plainName, role: services[me.line].role },
                        docOpened[doc.id],
                        doc.status === 'signed' ? formatShortDay(doc.date) : undefined,
                      ).map((r) => (
                        <View key={r.who} style={styles.person}>
                          <View style={{ flex: 1 }}>
                            <Text weight="semibold" size={type.helper} color={colors.text}>
                              {r.who}
                            </Text>
                            <Text size={type.label} color={colors.secondary}>
                              {r.role} · received {r.received}
                            </Text>
                          </View>
                          <StatusTag
                            label={r.acknowledged ? 'Acknowledged' : r.opened ? 'Opened' : 'Not opened'}
                            tone={r.acknowledged ? 'green' : r.opened ? 'blue' : 'amber'}
                          />
                        </View>
                      ))
                    : null}
                </Panel>
              </>
            ) : null}

            {doc.status === 'to_sign' ? (
              <>
                <SectionLabel>Type your full name to sign</SectionLabel>
                <NoteBox
                  value={name}
                  onChangeText={setName}
                  placeholder={plainName}
                  autoCapitalize="words"
                  autoCorrect={false}
                  accessibilityLabel="Your full name"
                />
                <Button
                  label="Sign document"
                  icon={PenLine}
                  disabled={name.trim().length < 3}
                  onPress={() => signDocument(doc.id)}
                />
                <Text size={type.helper} color={colors.secondary} style={styles.center}>
                  Signing says you have read it and agree. It cannot be undone here.
                </Text>
              </>
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

function Step({ label, value, done }: { label: string; value: string; done?: boolean }) {
  return (
    <View style={styles.step}>
      <View style={[styles.dot, done && styles.dotOn]}>
        {done ? <Check size={11} color={colors.white} strokeWidth={3.4} /> : null}
      </View>
      <Text weight="semibold" size={type.helper} color={colors.text} style={{ width: 96 }}>
        {label}
      </Text>
      <Text size={type.helper} color={done ? colors.body : tones.amber.fg} style={{ flex: 1 }}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  center: { textAlign: 'center' },
  link: { alignItems: 'flex-start' },
  read: { lineHeight: 19 },
  dueTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  remind: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#C3CFCD',
  },
  dotOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  // Drawn as a sheet of paper: square-cornered and lifted, so it reads as the document itself.
  paper: {
    gap: 10,
    padding: 20,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.06)',
    boxShadow: '0 2px 4px rgba(11,59,60,0.05), 0 16px 30px -14px rgba(11,59,60,0.22)',
  },
  lines: { gap: 9, paddingVertical: 6 },
  textLine: { height: 6, borderRadius: 3, backgroundColor: '#EDF1EF' },
});
