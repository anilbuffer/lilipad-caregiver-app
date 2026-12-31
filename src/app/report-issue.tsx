import { useRouter } from 'expo-router';
import {
  CalendarDays,
  Check,
  Clock,
  CircleEllipsis,
  HeartHandshake,
  MessageSquareWarning,
  PhoneCall,
  Send,
  Siren,
  Smartphone,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Group, ListRow, SectionLabel } from '@/components/List';
import { Lead, NoteBox, Panel, SwitchRow } from '@/components/Panels';
import { Button, Screen, StatusTag, Tap, Text } from '@/components/ui';
import { issueKinds } from '@/data/chat';
import { useStore } from '@/store';
import { colors, tones, type, type Tone } from '@/theme';

/** The picture for each kind of problem, so it is found by eye before it is read. */
const LOOK: Record<string, { icon: LucideIcon; tone: Tone }> = {
  'App problem': { icon: Smartphone, tone: 'purple' },
  'Clock in or out': { icon: Clock, tone: 'red' },
  Schedule: { icon: CalendarDays, tone: 'blue' },
  Pay: { icon: Wallet, tone: 'green' },
  'Client concern': { icon: HeartHandshake, tone: 'amber' },
  Other: { icon: CircleEllipsis, tone: 'grey' },
};

/**
 * Telling the agency something is wrong: what kind of problem, what happened, and whether to be
 * called back. What was sent stays listed below with its number.
 */
export default function ReportIssue() {
  const router = useRouter();
  const { issues, reportIssue } = useStore();
  const [kind, setKind] = useState('');
  const [text, setText] = useState('');
  const [callBack, setCallBack] = useState(false);
  const [sent, setSent] = useState(false);
  const ready = !!kind && text.trim().length >= 5;

  const send = () => {
    reportIssue({ kind, text: text.trim(), callBack });
    setKind('');
    setText('');
    setCallBack(false);
    setSent(true);
  };

  const footer = (
    <>
      <Text size={type.helper} color={colors.secondary} style={styles.center}>
        {ready
          ? 'Your agency gets this right away.'
          : kind
            ? 'Say what happened to send it.'
            : 'Pick what it is about and say what happened.'}
      </Text>
      <Button label="Send to my agency" icon={Send} disabled={!ready} onPress={send} />
    </>
  );

  return (
    <Screen
      back
      eyebrow="Communication"
      title="Report an issue"
      intro="For anything that is wrong or not working."
      art="bloom"
      footer={footer}>
      {sent ? (
        <Lead
          icon={Check}
          tone="green"
          title="Sent to your agency"
          line="You can follow it at the bottom of this screen."
        />
      ) : null}

      <SectionLabel>What is it about?</SectionLabel>
      <View style={styles.grid} accessibilityRole="radiogroup">
        {issueKinds.map((k) => {
          const on = k === kind;
          const { icon: Icon, tone } = LOOK[k] ?? LOOK.Other;
          return (
            <Tap
              key={k}
              onPress={() => {
                setKind(k);
                setSent(false);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`About: ${k}`}
              style={[styles.kind, on && styles.kindOn]}>
              <View style={[styles.kindIcon, { backgroundColor: on ? colors.header : tones[tone].bg }]}>
                <Icon size={19} color={on ? colors.white : tones[tone].fg} strokeWidth={2} />
              </View>
              <Text
                weight={on ? 'bold' : 'medium'}
                size={type.helper}
                color={colors.text}
                numberOfLines={2}
                style={styles.center}>
                {k}
              </Text>
            </Tap>
          );
        })}
      </View>

      <SectionLabel>What happened?</SectionLabel>
      <NoteBox
        value={text}
        onChangeText={(t) => {
          setText(t);
          setSent(false);
        }}
        multiline
        placeholder="Say what went wrong, and when"
        accessibilityLabel="What happened"
      />

      <Group>
        <SwitchRow
          left={<Badge icon={PhoneCall} tone="teal" />}
          title="Call me back"
          line="The office phones you instead"
          on={callBack}
          onChange={setCallBack}
        />
        <ListRow
          left={<Badge icon={Siren} tone="red" />}
          title="Was someone hurt?"
          line="Report an incident instead"
          onPress={() => router.navigate('/incident')}
        />
      </Group>

      {issues.length ? <SectionLabel>What I reported</SectionLabel> : null}
      {issues.map((i) => (
        <Panel key={i.id}>
          <View style={styles.sentTop}>
            <Badge icon={(LOOK[i.kind] ?? { icon: MessageSquareWarning }).icon} tone="amber" />
            <View style={{ flex: 1, gap: 1 }}>
              <Text weight="semibold" size={type.cardTitle} color={colors.text}>
                {i.kind}
              </Text>
              <Text size={type.helper} color={colors.secondary}>
                {i.id} · sent {i.sentAt}
              </Text>
            </View>
            <StatusTag label="Open" tone="amber" />
          </View>
          <Text size={type.body} color={colors.body} style={styles.quote}>
            {i.text}
          </Text>
          {i.callBack ? (
            <Text weight="semibold" size={type.helper} color={colors.tealDark}>
              You asked to be called back
            </Text>
          ) : null}
        </Panel>
      ))}

      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: no agency is connected, so a report stays on “Open”.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kind: {
    flexGrow: 1,
    flexBasis: '30%',
    minHeight: 92,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 6,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: 'rgba(11,59,60,0.06)',
  },
  kindOn: { borderColor: colors.teal, backgroundColor: colors.tealRow },
  kindIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  sentTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  quote: { lineHeight: 19 },
});
