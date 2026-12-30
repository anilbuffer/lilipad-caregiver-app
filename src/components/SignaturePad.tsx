import { PenLine } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { type GestureResponderEvent, Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Tap, Text } from '@/components/ui';
import type { Signature } from '@/data/mock';
import { colors, type } from '@/theme';

/** The least line that counts as a signature, so a stray touch does not. */
const MIN_INK = 60;
export const isSigned = (s?: Signature) => !!s && s.ink >= MIN_INK;

// In a browser a finger would scroll the page, or a mouse select text, instead of drawing.
const drawable = Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none' } as object) : null;

/** A box to sign in with a finger. It keeps the lines drawn, not a picture. */
export function SignaturePad({
  value,
  onChange,
}: {
  value?: Signature;
  onChange: (next: Signature | undefined) => void;
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  // The line being drawn now. It joins the signature when the finger lifts.
  const [line, setLine] = useState('');
  const stroke = useRef({ path: '', x: 0, y: 0, ink: 0 });

  const point = (e: GestureResponderEvent) => ({
    x: Math.round(Math.min(size.width, Math.max(0, e.nativeEvent.locationX)) * 10) / 10,
    y: Math.round(Math.min(size.height, Math.max(0, e.nativeEvent.locationY)) * 10) / 10,
  });
  const start = (e: GestureResponderEvent) => {
    const { x, y } = point(e);
    stroke.current = { path: `M${x} ${y}l0.1 0`, x, y, ink: 0 };
    setLine(stroke.current.path);
  };
  const move = (e: GestureResponderEvent) => {
    const { x, y } = point(e);
    const s = stroke.current;
    stroke.current = { path: `${s.path}L${x} ${y}`, x, y, ink: s.ink + Math.hypot(x - s.x, y - s.y) };
    setLine(stroke.current.path);
  };
  const end = () => {
    const { path, ink } = stroke.current;
    if (!path) return;
    stroke.current = { path: '', x: 0, y: 0, ink: 0 };
    setLine('');
    onChange({ ...size, path: (value?.path ?? '') + path, ink: (value?.ink ?? 0) + ink });
  };

  const empty = !value && !line;
  return (
    <View style={{ gap: 6 }}>
      <View
        accessible
        accessibilityLabel={empty ? 'Signature box, empty' : 'Signature box, signed'}
        onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        // The page must not take the touch over and scroll halfway through a signature.
        onResponderTerminationRequest={() => false}
        onResponderGrant={start}
        onResponderMove={move}
        onResponderRelease={end}
        onResponderTerminate={end}
        style={[styles.pad, isSigned(value) && styles.padSigned, drawable]}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={styles.baseline} />
          {empty ? (
            <View style={styles.hint}>
              <PenLine size={16} color={colors.empty} />
              <Text size={type.helper} color={colors.secondary}>
                Sign here with a finger
              </Text>
            </View>
          ) : (
            <Svg width="100%" height="100%">
              <Path
                d={(value?.path ?? '') + line}
                stroke={colors.header}
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </Svg>
          )}
        </View>
      </View>
      {value ? (
        <Tap onPress={() => onChange(undefined)} accessibilityLabel="Clear the signature" hitSlop={10} style={styles.clear}>
          <Text weight="semibold" size={type.helper} color={colors.tealDark}>
            Clear and sign again
          </Text>
        </Tap>
      ) : null}
    </View>
  );
}

/** A saved signature, to look at only. */
export function SignatureImage({ value }: { value: Signature }) {
  return (
    <View style={[styles.pad, styles.padSigned]} accessible accessibilityLabel="Saved signature">
      <Svg width="100%" height="100%" viewBox={`0 0 ${value.width} ${value.height}`}>
        <Path
          d={value.path}
          stroke={colors.header}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    height: 150,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  padSigned: { borderStyle: 'solid', borderColor: colors.teal },
  baseline: { position: 'absolute', left: 18, right: 18, bottom: 36, height: 1, backgroundColor: colors.border },
  hint: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  clear: { alignSelf: 'flex-end', paddingHorizontal: 4, paddingVertical: 4 },
});
