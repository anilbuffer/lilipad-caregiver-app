import { useRouter } from 'expo-router';
import { Check, Minus, UserCog } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Group, SectionLabel } from '@/components/List';
import { ChoiceRow, Lead, Points } from '@/components/Panels';
import { Screen, Text } from '@/components/ui';
import { accessFor, caregivers, roleOrder } from '@/data/roles';
import { services } from '@/data/services';
import { useStore } from '@/store';
import { colors, type } from '@/theme';

/**
 * Demo only: sign in as the caregiver of one service line. Each role has its own people, its own
 * visits and its own tools, and never sees another role's. What the current role may do is listed
 * under the choice.
 */
export default function Role() {
  const router = useRouter();
  const { role, setRole } = useStore();
  const now = caregivers[role];
  const access = accessFor(role);
  const can = access.filter((a) => a.allowed).map((a) => a.label);
  const cannot = access.filter((a) => !a.allowed).map((a) => a.label);

  return (
    <Screen
      back
      eyebrow="Demo"
      title="My role and access"
      intro="Each role sees only its own visits, people and tools."
      art="bloom">
      <Lead icon={UserCog} title={`You are ${now.name}`} line={now.scenario} />

      <SectionLabel>Try another role</SectionLabel>
      <View accessibilityRole="radiogroup">
        <Group>
          {roleOrder.map((line) => {
            const who = caregivers[line];
            const on = line === role;
            return (
              <ChoiceRow
                key={line}
                left={
                  <View style={[styles.tag, on && styles.tagOn]}>
                    <Text weight="bold" size={type.label} color={on ? colors.white : colors.tealDark}>
                      {services[line].short}
                    </Text>
                  </View>
                }
                title={who.title}
                line={who.name}
                on={on}
                label={`${services[line].short}, ${who.title}, ${who.name}`}
                onPress={() => {
                  setRole(line);
                  if (router.canGoBack()) router.back();
                  else router.replace('/today');
                }}
              />
            );
          })}
        </Group>
      </View>

      <SectionLabel>{`What the ${services[role].short} role can do`}</SectionLabel>
      <Points icon={Check} items={can} />
      {cannot.length ? <SectionLabel>Not in this role</SectionLabel> : null}
      {cannot.length ? <Points icon={Minus} tone="grey" items={cannot} /> : null}

      <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
        Draft roles for the demo. In the real app your agency sets your role on your account.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tag: {
    width: 50,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#DDF3EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagOn: { backgroundColor: colors.header },
});
