import * as DocumentPicker from 'expo-document-picker';
import { BellRing, FileCheck, FileClock, FilePen, FileText, FolderOpen, PenLine, Upload } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Badge, FLOAT, Group, LinkChip, ListRow, SectionLabel, Sheet } from '@/components/List';
import { Button, GlassTile, Screen, Stats, StatusTag, Text } from '@/components/ui';
import { formatShortDay } from '@/data/mock';
import { docReport, signReminder, type WorkDoc } from '@/data/work';
import { services } from '@/data/services';
import { useStore } from '@/store';
import { colors, fonts, noOutline, tones, type } from '@/theme';

const dated = (d: Date) => `${formatShortDay(d)}, ${d.getFullYear()}`;

/**
 * The caregiver's papers with the agency: what still needs a signature first, then everything on
 * file, and a way to send in a new document.
 */
export default function Documents() {
  const { documents, signDocument, submitDocument, sentDocuments, sendDocument, me } = useStore();
  const { docOpened, openDocument, today } = useStore();
  const [report, setReport] = useState(false);
  const [open, setOpen] = useState<WorkDoc | null>(null);
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');

  // Pending: forms to sign and papers the agency asked for. Submitted: what the caregiver has done.
  const toSign = documents.filter((d) => d.status === 'to_sign' || d.status === 'requested');
  const done = documents.filter((d) => d.status === 'signed' || d.status === 'submitted');
  const kept = documents.filter((d) => d.status === 'on_file');
  const signed = done.length;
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
      if (!picked.canceled) sendDocument(picked.assets[0]?.name ?? 'Document');
    } catch {
      setProblem('Your files could not be opened on this device.');
    }
  };

  const hero = (
    <Stats style={styles.tiles}>
      <GlassTile
        label="Pending"
        value={String(toSign.length)}
        line={toSign.length ? 'Needs you' : 'Nothing due'}
        icon={FilePen}
        color={toSign.length ? '#FFD9A0' : colors.mint}
      />
      <GlassTile label="Submitted" value={String(signed)} line="By you" icon={FileCheck} />
      <GlassTile label="On file" value={String(documents.length)} line="In all" icon={FolderOpen} />
    </Stats>
  );

  return (
    <Screen back eyebrow="My record" title="Documents" art="bloom" hero={hero}>
      <View style={styles.say}>
        <Text weight="bold" size={15} color={colors.text} style={styles.sayLine}>
          {toSign.length
            ? `${toSign.length} ${toSign.length === 1 ? 'form is' : 'forms are'} waiting for you.`
            : 'Your documents are all in order.'}
        </Text>
        <Text size={type.helper} color={colors.secondary}>
          {toSign.length ? 'Sign the forms and upload what your agency asked for.' : 'Nothing is waiting for you.'}
        </Text>
      </View>

      {toSign.map((d) => (
        <View key={d.id} style={styles.due}>
          <View style={styles.dueTop}>
            <Badge icon={d.status === 'requested' ? Upload : FilePen} tone="amber" />
            <View style={{ flex: 1, gap: 2 }}>
              <Text weight="bold" size={13} color={colors.text} numberOfLines={2}>
                {d.name}
              </Text>
              <Text size={type.helper} color={colors.secondary}>
                {d.about}
              </Text>
            </View>
          </View>
          {signReminder(d, today) ? (
            <View style={styles.remind}>
              <BellRing size={14} color={tones.amber.fg} />
              <Text size={type.label} color={colors.body} style={{ flex: 1 }}>
                {signReminder(d, today)?.line}
              </Text>
            </View>
          ) : null}
          <View style={styles.dueFoot}>
            <StatusTag
              label={`${d.status === 'requested' ? 'Upload' : 'Sign'} by ${formatShortDay(d.date)}`}
              tone="amber"
            />
            <View style={{ flex: 1 }} />
            {d.status === 'requested' ? (
              <LinkChip label="Upload" onPress={() => upload(d)} />
            ) : (
              <LinkChip label="Read and sign" onPress={() => show(d)} />
            )}
          </View>
        </View>
      ))}

      {done.length ? <SectionLabel>Submitted forms</SectionLabel> : null}
      {done.length ? (
        <Group>
          {done.map((d) => (
            <ListRow
              key={d.id}
              left={<Badge icon={FileCheck} tone="green" />}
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
      ) : null}

      <SectionLabel>Employment documents on file</SectionLabel>
      <Group>
        {kept.map((d) => (
          <ListRow
            key={d.id}
            left={
              <Badge
                icon={d.status === 'signed' ? FileCheck : FileText}
                tone={d.status === 'signed' ? 'green' : 'blue'}
              />
            }
            title={d.name}
            line={`${d.status === 'signed' ? 'Signed' : 'Added'} ${dated(d.date)}`}
            label={`${d.name}, ${d.status === 'signed' ? 'signed' : 'on file'}`}
            onPress={() => show(d)}
          />
        ))}
      </Group>

      <SectionLabel>Send another document</SectionLabel>
      {sentDocuments.length ? (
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
        </Group>
      ) : null}
      <Button label="Add a document" icon={Upload} kind="outline" onPress={add} />
      <Text size={type.helper} color={problem ? tones.red.fg : colors.secondary} style={styles.center}>
        {problem || 'A PDF or a photo, for example a new ID or a car insurance card.'}
      </Text>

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
            <View style={styles.paper}>
              <Text weight="bold" size={type.body} color={colors.text}>
                {doc.name}
              </Text>
              <Text size={type.body} color={colors.body} style={{ lineHeight: 19 }}>
                {doc.about}
              </Text>
              <Text size={type.helper} color={colors.secondary}>
                Demo: the full text of the document is not stored in this prototype.
              </Text>
            </View>

            {/* What the office sees for this caregiver: received, opened, acknowledged. */}
            {doc.sentOn ? (
              <View style={styles.paper}>
                <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
                  Receipt record
                </Text>
                <Step label="Received" value={dated(doc.sentOn)} done />
                <Step label="Opened" value={docOpened[doc.id] ?? 'Not yet'} done={!!docOpened[doc.id]} />
                <Step
                  label="Acknowledged"
                  value={doc.status === 'signed' ? `Signed ${dated(doc.date)}` : 'Not yet: sign below'}
                  done={doc.status === 'signed'}
                />
                <LinkChip
                  label={report ? 'Hide office report' : 'Office report · demo'}
                  onPress={() => setReport(!report)}
                />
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
              </View>
            ) : null}

            {doc.status === 'to_sign' ? (
              <>
                <Text weight="bold" size={type.label} color={colors.secondary} style={styles.caps}>
                  Type your full name to sign
                </Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder={plainName}
                  placeholderTextColor={colors.empty}
                  autoCapitalize="words"
                  autoCorrect={false}
                  accessibilityLabel="Your full name"
                  style={styles.box}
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
            ) : (
              <View style={styles.done}>
                <FileCheck size={18} color={colors.tealDark} />
                <Text weight="semibold" size={type.helper} color={colors.tealDark} style={{ flex: 1 }}>
                  {doc.status === 'submitted'
                    ? `${doc.file ?? 'Your file'} was sent on ${dated(doc.date)}. Your agency is checking it.`
                    : doc.status === 'signed'
                      ? `Signed on ${dated(doc.date)}. Your agency has a copy.`
                      : 'On file with your agency. Call the office to change it.'}
                </Text>
              </View>
            )}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

function Step({ label, value, done }: { label: string; value: string; done?: boolean }) {
  return (
    <View style={styles.step}>
      <View style={[styles.dot, done && { backgroundColor: colors.teal }]} />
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
  remind: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 12,
    backgroundColor: tones.amber.bg,
  },
  step: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.empty },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  caps: { textTransform: 'uppercase', letterSpacing: 1.1 },
  center: { textAlign: 'center' },
  tiles: { marginTop: 16 },
  say: { gap: 2, marginTop: 2 },
  sayLine: { letterSpacing: -0.4, lineHeight: 21 },
  due: {
    padding: 13,
    gap: 10,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: tones.amber.bg,
    boxShadow: FLOAT,
  },
  dueTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dueFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  paper: {
    gap: 8,
    padding: 13,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  box: {
    ...noOutline,
    minHeight: 44,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 13,
    borderRadius: 16,
    backgroundColor: colors.tealSoft,
  },
});
