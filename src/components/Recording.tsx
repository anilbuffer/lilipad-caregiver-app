import { Check, Video } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { Group } from '@/components/List';
import { ChoiceRow } from '@/components/Panels';
import { prefersReducedMotion, Tap, Text } from '@/components/ui';
import { Avatar } from '@/components/visit';
import { colors, type } from '@/theme';

const native = Platform.OS !== 'web';

/**
 * The camera picture. In this demo no camera is opened: the caregiver's own picture stands in for
 * it, and the label says so.
 */
export function CameraPreview({
  name,
  height = 150,
  off,
  bare,
}: {
  name: string;
  height?: number;
  off?: boolean;
  /** A saved still: no "preview" label on it. */
  bare?: boolean;
}) {
  return (
    <View style={[styles.camera, { height }]} accessibilityLabel="Camera preview">
      <View style={[styles.face, off && { opacity: 0.45 }]}>
        <Avatar name={name} size={Math.min(96, height - (bare ? 30 : 54))} />
      </View>
      {bare ? null : (
        <View style={styles.cameraTag}>
          <Video size={12} color={colors.white} />
          <Text weight="semibold" size={type.label} color={colors.white}>
            {off ? 'Paused' : 'Camera preview · demo'}
          </Text>
        </View>
      )}
    </View>
  );
}

const BARS = [0.5, 0.9, 0.65, 1, 0.55, 0.8, 0.45, 0.95, 0.6, 0.85, 0.5, 0.75];

/** The microphone level: a row of bars that move while it is listening. */
export function MicLevel({ on = true, light }: { on?: boolean; light?: boolean }) {
  const [wave] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!on || prefersReducedMotion()) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(wave, {
          toValue: 1,
          duration: 420,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: native,
        }),
        Animated.timing(wave, {
          toValue: 0,
          duration: 420,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: native,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [on, wave]);

  return (
    <View style={styles.mic} accessibilityLabel={on ? 'Microphone is picking up sound' : 'Microphone paused'}>
      {BARS.map((peak, i) => (
        <Animated.View
          key={i}
          style={[
            styles.micBar,
            {
              backgroundColor: on
                ? light
                  ? colors.mint
                  : colors.teal
                : light
                  ? 'rgba(255,255,255,0.3)'
                  : colors.border,
            },
            {
              transform: [
                {
                  scaleY: on
                    ? wave.interpolate({
                        inputRange: [0, 1],
                        outputRange: i % 2 ? [peak, 0.25] : [0.25, peak],
                      })
                    : 0.2,
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

/** A tick box with its sentence. The whole line can be tapped. */
export function TickLine({
  checked,
  onPress,
  children,
  disabled,
}: {
  checked: boolean;
  onPress: () => void;
  children: string;
  disabled?: boolean;
}) {
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      accessibilityLabel={children}
      style={styles.tick}>
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked ? <Check size={14} color={colors.white} strokeWidth={3.2} /> : null}
      </View>
      <Text size={type.helper} color={colors.body} style={{ flex: 1, lineHeight: 17 }}>
        {children}
      </Text>
    </Tap>
  );
}

/** The people something can be shared with, one row each with their picture. Several may be on. */
export function PeoplePicker({
  people,
  chosen,
  onToggle,
  label,
}: {
  people: { name: string; line?: string }[];
  chosen: string[];
  onToggle: (name: string) => void;
  /** Read before each name by a screen reader, for example "Share with". */
  label: string;
}) {
  return (
    <Group>
      {people.map((p) => (
        <ChoiceRow
          key={p.name}
          many
          left={<Avatar name={p.name} size={36} />}
          title={p.name}
          line={p.line}
          on={chosen.includes(p.name)}
          label={`${label}: ${p.name}`}
          onPress={() => onToggle(p.name)}
        />
      ))}
    </Group>
  );
}

/** Small pills to pick one or several from. */
export function Chips({
  options,
  chosen,
  onToggle,
  label,
}: {
  options: string[];
  chosen: string[];
  onToggle: (option: string) => void;
  /** Read before each option by a screen reader, for example "Who is there". */
  label: string;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const on = chosen.includes(o);
        return (
          <Tap
            key={o}
            onPress={() => onToggle(o)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${label}: ${o}`}
            hitSlop={4}
            style={[styles.chip, on && styles.chipOn]}>
            {on ? <Check size={12} color={colors.white} strokeWidth={3} /> : null}
            <Text weight={on ? 'semibold' : 'medium'} size={type.helper} color={on ? colors.white : colors.body}>
              {o}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  camera: {
    borderRadius: 18,
    backgroundColor: '#0E2526',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  face: { padding: 4, borderRadius: 999, borderWidth: 2, borderColor: 'rgba(94,224,181,0.6)' },
  cameraTag: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  mic: { flex: 1, height: 22, flexDirection: 'row', alignItems: 'center', gap: 3 },
  micBar: { flex: 1, maxWidth: 6, height: 22, borderRadius: 3 },
  tick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    padding: 10,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 11,
    borderRadius: 17,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.header, borderColor: colors.header },
});
