import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card, CardHeader, Divider, Screen, StatusTag, Text } from '@/components/ui';
import { buildCredentials, inService } from '@/data/mock';
import { useStore } from '@/store';
import { colors, space, type } from '@/theme';

export default function Training() {
  const { today } = useStore();
  const credentials = useMemo(() => buildCredentials(today), [today]);
  const left = inService.required - inService.done;

  return (
    <Screen title="Training & credentials" back>

      <Card>
        <CardHeader title="In-service hours" />
        <Divider />
        <View style={styles.hours}>
          <Text weight="bold" size={type.bigNumber} color={colors.text} style={{ fontVariant: ['tabular-nums'] }}>
            {inService.done} of {inService.required} h
          </Text>
          <View
            style={styles.track}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: inService.required, now: inService.done }}>
            <View style={[styles.bar, { width: `${(inService.done / inService.required) * 100}%` }]} />
          </View>
          <Text size={type.helper} color={colors.secondary}>
            {left} more {left === 1 ? 'hour' : 'hours'} to finish this year
          </Text>
        </View>
      </Card>

      <Card>
        <CardHeader title="My credentials" />
        {credentials.map((c) => (
          <View key={c.id}>
            <Divider />
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text weight="semibold" size={type.body} color={colors.text}>
                  {c.name}
                </Text>
                <Text size={type.helper} color={colors.secondary}>
                  {c.detail}
                </Text>
              </View>
              <StatusTag label={c.status} tone={c.tone} />
            </View>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hours: { padding: space.card, gap: 8 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.line, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.teal },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.card, paddingVertical: 12, minHeight: 60 },
});
