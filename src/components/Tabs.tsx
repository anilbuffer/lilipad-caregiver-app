import type { LucideIcon } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Tap, Text } from '@/components/ui';
import { colors, type } from '@/theme';

/**
 * The parts of a screen as a row of pills: the chosen one is dark, the rest are white. The row
 * scrolls sideways when the names do not fit, so nothing is ever squeezed or cut.
 */
export function Tabs<K extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { key: K; label: string; icon?: LucideIcon; count?: number }[];
  value: K;
  onChange: (key: K) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.bleed}>
      {tabs.map((t) => {
        const on = t.key === value;
        return (
          <Tap
            key={t.key}
            onPress={() => onChange(t.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.count ? `${t.label}, ${t.count}` : t.label}
            style={[styles.tab, on && styles.tabOn]}>
            {t.icon ? <t.icon size={15} color={on ? colors.white : colors.tealDark} strokeWidth={2.2} /> : null}
            <Text weight="semibold" size={type.helper} color={on ? colors.white : colors.body}>
              {t.label}
            </Text>
            {t.count ? (
              <View style={[styles.count, on && { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
                <Text weight="bold" size={type.label} color={on ? colors.white : colors.tealDark}>
                  {t.count}
                </Text>
              </View>
            ) : null}
          </Tap>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // The row runs to the edges of the screen, so a tab that does not fit slides out of sight
  // instead of stopping short of the edge.
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  row: { gap: 8, paddingHorizontal: 16, paddingVertical: 2 },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: colors.white,
    boxShadow: '0 1px 2px rgba(11,59,60,0.05)',
  },
  tabOn: { backgroundColor: colors.header },
  count: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
});
