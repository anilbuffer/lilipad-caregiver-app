import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors } from '@/theme';

/** A person on the dark header, beside the back arrow: their picture in a mint ring, and their name. */
export function HeroWho({ picture, name }: { picture: ReactNode; name: string }) {
  return (
    <View style={styles.who}>
      {picture}
      <Text
        weight="bold"
        size={18}
        color={colors.white}
        style={{ flex: 1, letterSpacing: -0.4 }}
        numberOfLines={1}
        accessibilityRole="header">
        {name}
      </Text>
    </View>
  );
}

/** The mint ring round the picture. */
export const heroRing = { padding: 2, borderRadius: 30, borderWidth: 2, borderColor: colors.mint } as const;

const styles = StyleSheet.create({
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, marginLeft: 2 },
});
