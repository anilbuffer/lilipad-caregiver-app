import { Check, MessageSquareWarning, Send } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Switch, TextInput, View } from 'react-native';

import { Badge, FLOAT, SectionLabel } from '@/components/List';
import { Button, Screen, StatusTag, Tap, Text } from '@/components/ui';
import { issueKinds } from '@/data/chat';
import { useStore } from '@/store';
import { colors, fonts, noOutline, type } from '@/theme';

/**
 * Telling the agency something is wrong: what kind of problem, what happened, and whether to be
 * called back. What was sent stays listed below with its number.
 */
export default function ReportIssue() {
  const { issues, reportIssue } = useStore();
  const [kind, setKind] = useState('');
  const [text, setText] = useState('');
  const [callBack, setCallBack] = useState(false);
  const [sent, setSent] = useState(false);
  const ready = !!kind && text.trim().length >= 5;

  return (
    <Screen
      back
      eyebrow="Communication"
      title="Report an issue"
      intro="For anything that is wrong or not working. For an incident with a client, report it from the visit."
      art="bloom">
      <SectionLabel>What is it about?</SectionLabel>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {issueKinds.map((k) => {
          const on = k === kind;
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
              style={[styles.chip, on && styles.chipOn]}>
              <Text weight={on ? 'bold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
                {k}
              </Text>
            </Tap>
          );
        })}
      </View>

      <SectionLabel>What happened?</SectionLabel>
      <TextInput
        value={text}
        onChangeText={(t) => {
          setText(t);
          setSent(false);
        }}
        placeholder="Say what went wrong, and when"
        placeholderTextColor={colors.empty}
        accessibilityLabel="What happened"
        multiline
        style={styles.box}
      />

      <View style={styles.card}>
        <View style={{ flex: 1, gap: 1 }}>
          <Text weight="semibold" size={type.body} color={colors.text}>
            Call me back
          </Text>
          <Text size={type.helper} color={colors.secondary}>
            The office phones you instead of writing
          </Text>
        </View>
        <Switch
          value={callBack}
          onValueChange={setCallBack}
          accessibilityLabel="Call me back"
          trackColor={{ false: colors.empty, true: colors.teal }}
          thumbColor={colors.white}
        />
      </View>

      <Button
        label={sent ? 'Sent' : 'Send to my agency'}
        icon={sent ? Check : Send}
        kind={sent ? 'soft' : 'main'}
        disabled={!ready && !sent}
        onPress={() => {
          if (sent) return;
          reportIssue({ kind, text: text.trim(), callBack });
          setKind('');
          setText('');
          setCallBack(false);
          setSent(true);
        }}
      />
      <Text size={type.helper} color={sent ? colors.tealDark : colors.secondary} style={styles.center}>
        {sent ? 'Your agency has it. You can follow it below.' : 'Choose what it is about and say what happened.'}
      </Text>

      {issues.length ? <SectionLabel>What I reported</SectionLabel> : null}
      {issues.map((i) => (
        <View key={i.id} style={styles.sent}>
          <View style={styles.sentTop}>
            <Badge icon={MessageSquareWarning} tone="amber" />
            <View style={{ flex: 1, gap: 1 }}>
              <Text weight="bold" size={type.body} color={colors.text}>
                {i.kind}
              </Text>
              <Text size={type.label} color={colors.secondary}>
                {i.id} · sent {i.sentAt}
                {i.callBack ? ' · call back asked' : ''}
              </Text>
            </View>
            <StatusTag label="Open" tone="amber" />
          </View>
          <Text size={type.helper} color={colors.body}>
            {i.text}
          </Text>
        </View>
      ))}

      <Text size={type.label} color={colors.empty} style={styles.center}>
        Demo: no agency is connected, so a report stays on “Open”.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.header, borderColor: colors.header },
  box: {
    ...noOutline,
    minHeight: 110,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sent: {
    padding: 16,
    gap: 10,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(11,59,60,0.05)',
    boxShadow: FLOAT,
  },
  sentTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
