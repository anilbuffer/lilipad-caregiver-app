import { View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

// Small, friendly pictures that make the app feel like it is about people. They are drawings, not
// photos: every face is the same simple smile, and only the colours and the hair shape change.

/** Warm, soft colour pairs: the circle behind a face, and the hair on it. */
const PAIRS = [
  { back: '#FBE4D5', hair: '#D98562' },
  { back: '#DDF0E6', hair: '#2F8F78' },
  { back: '#F7EACB', hair: '#BD8F33' },
  { back: '#DFECF6', hair: '#4D80AE' },
  { back: '#ECE4F6', hair: '#7D66B6' },
] as const;

const INK = '#0B3B3C';
const SKIN = '#FFF4E6';

/** A steady number from a name, so the same person always gets the same picture. */
function pick(name: string) {
  let n = 0;
  for (let i = 0; i < name.length; i++) n = (n * 31 + name.charCodeAt(i)) % 9973;
  return n;
}

/**
 * A friendly face for a person, in place of bare initials. The picture is decoration: the name is
 * always written beside it, so screen readers skip the face.
 */
export function Face({ name, size = 48 }: { name: string; size?: number }) {
  const n = pick(name);
  const { back, hair } = PAIRS[n % PAIRS.length];
  const style = Math.floor(n / PAIRS.length) % 4;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: back }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        {/* Shoulders, peeking in from the bottom. */}
        <Ellipse cx={24} cy={50} rx={17} ry={11} fill={hair} opacity={0.35} />
        {/* Long hair sits behind the face. */}
        {style === 1 ? <Path d="M9.5 40 C6 12 42 12 38.5 40 Z" fill={hair} /> : null}
        <Circle cx={24} cy={25} r={12} fill={SKIN} />
        {style === 0 ? <Path d="M11.6 23 C11 8 37 8 36.4 23 C32 16.5 16 16.5 11.6 23 Z" fill={hair} /> : null}
        {style === 1 ? <Path d="M11.8 24 C12 9 36 9 36.2 24 C31 18 22 15.5 11.8 24 Z" fill={hair} /> : null}
        {style === 2 ? (
          <>
            <Circle cx={24} cy={9.5} r={5} fill={hair} />
            <Path d="M11.6 23 C11 9 37 9 36.4 23 C32 17 16 17 11.6 23 Z" fill={hair} />
          </>
        ) : null}
        {style === 3 ? (
          <>
            <Circle cx={14.5} cy={18} r={5.5} fill={hair} />
            <Circle cx={24} cy={13.5} r={6.5} fill={hair} />
            <Circle cx={33.5} cy={18} r={5.5} fill={hair} />
          </>
        ) : null}
        {/* The same calm smile for everyone. */}
        <Circle cx={19.5} cy={25.5} r={1.5} fill={INK} />
        <Circle cx={28.5} cy={25.5} r={1.5} fill={INK} />
        <Circle cx={16.5} cy={29.5} r={2.2} fill="#F28C6F" opacity={0.35} />
        <Circle cx={31.5} cy={29.5} r={2.2} fill="#F28C6F" opacity={0.35} />
        <Path d="M20 30.2 Q24 33.8 28 30.2" stroke={INK} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}

/**
 * Two people side by side with a small heart between them: a caregiver and the person they
 * support. Used where the app has nothing to list, so an empty screen still feels kind.
 */
export function CareArt({ size = 96 }: { size?: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size * 0.8} viewBox="0 0 120 96">
        {/* A soft patch of ground and light behind them. */}
        <Ellipse cx={60} cy={52} rx={54} ry={40} fill="#E6F6F1" />
        <Ellipse cx={60} cy={88} rx={40} ry={5} fill="#0B3B3C" opacity={0.08} />
        {/* The caregiver, in teal. */}
        <Path d="M22 90 C22 62 30 54 43 54 C56 54 64 62 64 90 Z" fill="#0EA383" />
        <Circle cx={43} cy={38} r={13} fill={SKIN} />
        <Path d="M29.6 36 C29 20 57 20 56.4 36 C51 29 35 29 29.6 36 Z" fill="#0B3B3C" />
        <Circle cx={38.5} cy={39} r={1.5} fill={INK} />
        <Circle cx={47.5} cy={39} r={1.5} fill={INK} />
        <Path d="M39 43.5 Q43 47 47 43.5" stroke={INK} strokeWidth={1.6} strokeLinecap="round" fill="none" />
        {/* The person they support, in warm coral. */}
        <Path d="M60 90 C60 66 67 59 79 59 C91 59 98 66 98 90 Z" fill="#F2A58D" />
        <Circle cx={79} cy={45} r={12} fill={SKIN} />
        <Circle cx={70.5} cy={38.5} r={5} fill="#C9D3D2" />
        <Circle cx={79} cy={34.5} r={6} fill="#C9D3D2" />
        <Circle cx={87.5} cy={38.5} r={5} fill="#C9D3D2" />
        <Circle cx={75} cy={46} r={1.4} fill={INK} />
        <Circle cx={83} cy={46} r={1.4} fill={INK} />
        <Path d="M75.5 50 Q79 53 82.5 50" stroke={INK} strokeWidth={1.5} strokeLinecap="round" fill="none" />
        {/* A small heart above the two of them. */}
        <Path
          d="M61 21.5 C58 16.5 51.5 18.5 52.5 24 C53.2 27.8 58 30.5 61 33 C64 30.5 68.800 27.8 69.500 24 C70.500 18.500 64 16.500 61 21.500 Z"
          fill="#F28C6F"
        />
      </Svg>
    </View>
  );
}
