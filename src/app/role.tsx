import { useRouter } from 'expo-router';
import { Check, Minus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Screen, Tap, Text } from '@/components/ui';
import { accessFor, caregivers, roleOrder } from '@/data/roles';
import { services } from '@/data/services';
import { useStore } from '@/store';
import { colors, radius, shadow, type } from '@/theme';

/**
 * Demo only: sign in as the caregiver of one service line. Each role has its own people, its own
 * visits and its own tools, and never sees another role's.
 */
export default function Role() {
  const router = useRouter();
  const { role, setRole } = useStore();

  return (
    <Screen back eyebrow="Demo" title="Choose a role" intro="Each role sees only its own visits, people and tools.">
      {roleOrder.map((line) => {
        const who = caregivers[line];
        const on = line === role;
        const access = accessFor(line);
        const no = access.filter((a) => !a.allowed);
        return (
          <Tap
            key={line}
            onPress={() => {
              setRole(line);
              if (router.canGoBack()) router.back();
              else router.replace('/today');
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${services[line].short}, ${who.title}, ${who.name}`}
            style={[styles.card, on && styles.cardOn]}>
            <View style={styles.head}>
              <View style={[styles.tag, on && { backgroundColor: colors.teal }]}>
                <Text weight="bold" size={type.label} color={colors.white}>
                  {services[line].short}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text weight="bold" size={16} color={colors.text} numberOfLines={1}>
                  {who.title}
                </Text>
                <Text size={type.helper} color={colors.secondary} numberOfLines={1}>
                  {who.name} · {services[line].name}
                </Text>
              </View>
              {on ? (
                <View style={styles.tick}>
                  <Check size={13} color={colors.white} strokeWidth={3.5} />
                </View>
              ) : null}
            </View>

            <Text size={type.helper} color={colors.body} style={{ lineHeight: 19 }}>
              {who.scenario}
            </Text>

            <View style={styles.rule} />
            <View style={{ gap: 6 }}>
              {access
                .filter((a) => a.allowed)
                .map((a) => (
                  <View key={a.label} style={styles.line}>
                    <Check size={14} color={colors.teal} strokeWidth={3} style={{ marginTop: 2 }} />
                    <Text size={type.helper} color={colors.text} style={{ flex: 1 }}>
                      {a.label}
                    </Text>
                  </View>
                ))}
              {no.length ? (
                <View style={styles.line}>
                  <Minus size={14} color={colors.empty} strokeWidth={3} style={{ marginTop: 2 }} />
                  <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
                    Not in this role: {no.map((a) => a.label.toLowerCase()).join(', ')}
                  </Text>
                </View>
              ) : null}
            </View>
          </Tap>
        );
      })}
      <Text size={type.label} color={colors.empty} style={{ textAlign: 'center' }}>
        Draft roles for the demo. In the real app your agency sets your role on your account.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: 16,
    gap: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    boxShadow: shadow.card,
  },
  cardOn: { borderColor: colors.teal },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tag: {
    minWidth: 46,
    height: 30,
    paddingHorizontal: 8,
    borderRadius: 9,
    backgroundColor: colors.header,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tick: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  line: { flexDirection: 'row', gap: 8 },
});
