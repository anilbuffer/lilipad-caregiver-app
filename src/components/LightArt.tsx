import type { ReactNode } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Mask,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { colors } from '@/theme';

// The daylight pictures behind every screen before sign-in is done. Where the welcome slides are lit
// like evening film stills, these are a bright morning: a pale sky, soft hills in mint, and one
// idea each. Language is a globe with places marked on it and a letter on its way round it.
// Sign-in is the road from the caregiver to a client's home.

const hill = { far: '#C4EEDF', mid: '#A5E3CF', near: '#86D6BD' };
const tree = '#57BDA1';
const sun = '#FFC56B';

/**
 * The ground of a picture. It thins out to nothing toward the bottom, so the picture melts into
 * the surface it stands on and never ends in a line.
 */
function Melt({ id, children }: { id: string; children: ReactNode }) {
  return (
    <>
      <Defs>
        <LinearGradient id={`${id}-fade`} x1={0} y1={212} x2={0} y2={298} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={1} />
          <Stop offset="0.3" stopColor="#FFFFFF" stopOpacity={0.84} />
          <Stop offset="0.55" stopColor="#FFFFFF" stopOpacity={0.46} />
          <Stop offset="0.8" stopColor="#FFFFFF" stopOpacity={0.12} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
        <Mask id={`${id}-melt`} x={-400} y={0} width={1160} height={340} maskUnits="userSpaceOnUse">
          <Rect x={-400} y={0} width={1160} height={340} fill={`url(#${id}-fade)`} />
        </Mask>
      </Defs>
      <G mask={`url(#${id}-melt)`}>{children}</G>
    </>
  );
}

function Cloud({ x, y, s, opacity = 0.95 }: { x: number; y: number; s: number; opacity?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <Ellipse cx={0} cy={0} rx={34} ry={9} fill="#FFFFFF" />
      <Ellipse cx={-12} cy={-7} rx={15} ry={9} fill="#FFFFFF" />
      <Ellipse cx={10} cy={-10} rx={18} ry={11} fill="#FFFFFF" />
    </G>
  );
}

function Pine({ x, y, h, fill = tree }: { x: number; y: number; h: number; fill?: string }) {
  return (
    <>
      <Path d={`M${x} ${y - h} L${x + h * 0.3} ${y - h * 0.3} L${x - h * 0.3} ${y - h * 0.3} Z`} fill={fill} />
      <Path d={`M${x} ${y - h * 0.72} L${x + h * 0.38} ${y} L${x - h * 0.38} ${y} Z`} fill={fill} />
    </>
  );
}

function Sparkle({
  x,
  y,
  s,
  color = colors.teal,
  opacity = 0.7,
}: {
  x: number;
  y: number;
  s: number;
  color?: string;
  opacity?: number;
}) {
  const d = `M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z`;
  return <Path d={d} fill={color} opacity={opacity} />;
}

function Birds({ x, y }: { x: number; y: number }) {
  return (
    <>
      <Path
        d={`M${x} ${y} q5 -6 10 0 q5 -6 10 0`}
        stroke={colors.header}
        strokeOpacity={0.45}
        strokeWidth={1.5}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d={`M${x + 26} ${y - 14} q3.5 -4 7 0 q3.5 -4 7 0`}
        stroke={colors.header}
        strokeOpacity={0.32}
        strokeWidth={1.3}
        strokeLinecap="round"
        fill="none"
      />
    </>
  );
}

function Sun({ id, x, y, r }: { id: string; x: number; y: number; r: number }) {
  return (
    <>
      <Defs>
        <RadialGradient id={`${id}-glow`} cx={x} cy={y} r={r * 4.2} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={sun} stopOpacity={0.5} />
          <Stop offset="1" stopColor={sun} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={`${id}-disc`} cx="38%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#FFFBEF" />
          <Stop offset="1" stopColor={sun} />
        </RadialGradient>
      </Defs>
      <Circle cx={x} cy={y} r={r * 4.2} fill={`url(#${id}-glow)`} />
      <Circle cx={x} cy={y} r={r * 1.45} fill="#FFFFFF" opacity={0.35} />
      <Circle cx={x} cy={y} r={r} fill={`url(#${id}-disc)`} />
    </>
  );
}

function Hills() {
  return (
    <>
      <Path
        d="M-400 236 Q-60 206 60 226 Q130 196 210 222 Q290 240 360 208 Q520 196 760 236 V340 H-400 Z"
        fill={hill.far}
      />
      <Pine x={300} y={222} h={13} fill="#8FD9C2" />
      <Pine x={314} y={218} h={9} fill="#8FD9C2" />
      <Pine x={36} y={226} h={11} fill="#8FD9C2" />
      <Path
        d="M-400 262 Q-40 236 80 256 Q180 272 270 250 Q340 236 420 256 Q560 250 760 262 V340 H-400 Z"
        fill={hill.mid}
      />
    </>
  );
}

/** Language: one world, with places marked on it and a letter flying round. */
export function GlobeArt() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 300" preserveAspectRatio="xMidYMax meet">
      <Defs>
        <RadialGradient id="lg-globe" cx="34%" cy="26%" r="85%">
          <Stop offset="0" stopColor="#C9FBEA" />
          <Stop offset="0.42" stopColor="#2FCFA8" />
          <Stop offset="1" stopColor="#0A7A63" />
        </RadialGradient>
      </Defs>
      <Sun id="lg-sun" x={300} y={74} r={22} />
      <Cloud x={62} y={84} s={0.9} />
      <Cloud x={246} y={132} s={0.6} opacity={0.8} />
      <Cloud x={338} y={170} s={0.7} opacity={0.85} />
      <Birds x={96} y={128} />
      <Melt id="lg">
        <Hills />
        <Pine x={24} y={258} h={22} />
        <Pine x={42} y={255} h={15} />
        <Pine x={318} y={252} h={24} />
        <Pine x={338} y={249} h={16} />
        <Path d="M-400 286 Q60 262 180 280 Q300 296 760 272 V340 H-400 Z" fill={hill.near} />
      </Melt>

      {/* The path the letter flies, behind the globe and round to the front */}
      <Ellipse
        cx={180}
        cy={164}
        rx={118}
        ry={34}
        transform="rotate(-16 180 164)"
        stroke={colors.tealDark}
        strokeOpacity={0.4}
        strokeWidth={1.4}
        strokeDasharray="2 7"
        strokeLinecap="round"
        fill="none"
      />

      {/* The globe */}
      <Ellipse cx={180} cy={252} rx={58} ry={8} fill={colors.header} opacity={0.14} />
      <Circle cx={180} cy={164} r={76} fill="#FFFFFF" opacity={0.4} />
      <Circle cx={180} cy={164} r={66} fill="url(#lg-globe)" />
      <Path
        d="M146 124 q18 -14 38 -6 q12 6 4 18 q-14 4 -16 18 q-16 8 -28 -6 q-10 -12 2 -24 Z"
        fill="#FFFFFF"
        opacity={0.5}
      />
      <Path d="M198 172 q16 -8 26 6 q4 16 -8 28 q-14 10 -20 -6 q-6 -14 2 -28 Z" fill="#FFFFFF" opacity={0.5} />
      <Path d="M134 180 q12 -4 18 8 q2 14 -10 18 q-14 -2 -8 -26 Z" fill="#FFFFFF" opacity={0.42} />
      <Path d="M212 122 q10 -2 14 6 q-2 8 -12 8 q-8 -6 -2 -14 Z" fill="#FFFFFF" opacity={0.42} />
      <Ellipse cx={180} cy={164} rx={27} ry={66} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={1.1} fill="none" />
      <Ellipse cx={180} cy={164} rx={52} ry={66} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.1} fill="none" />
      <Path
        d="M114 164 H246 M121 136 Q180 152 239 136 M121 192 Q180 208 239 192"
        stroke="#FFFFFF"
        strokeOpacity={0.42}
        strokeWidth={1.1}
        fill="none"
      />
      <Circle cx={180} cy={164} r={66} stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={1.6} fill="none" />
      <Ellipse cx={152} cy={128} rx={11} ry={24} transform="rotate(38 152 128)" fill="#FFFFFF" opacity={0.35} />
      {/* Places on it */}
      {[
        [162, 138],
        [210, 186],
        [146, 190],
        [218, 130],
      ].map(([x, y]) => (
        <G key={x}>
          <Circle cx={x} cy={y} r={7} fill={colors.coral} opacity={0.3} />
          <Circle cx={x} cy={y} r={3.6} fill={colors.coral} stroke="#FFFFFF" strokeWidth={1.6} />
        </G>
      ))}

      {/* The front of the path, and the letter on it */}
      <Path
        d="M70 204 Q150 226 262 176"
        stroke={colors.tealDark}
        strokeOpacity={0.55}
        strokeWidth={1.6}
        strokeDasharray="2 7"
        strokeLinecap="round"
        fill="none"
      />
      <G transform="rotate(-14 276 168)">
        <Path
          d="M262 172 L296 158 L280 184 L276 174 Z"
          fill="#FFFFFF"
          stroke={colors.tealDark}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <Path d="M276 174 L296 158" stroke={colors.tealDark} strokeWidth={1.2} />
      </G>
      <Circle cx={66} cy={203} r={5} fill={colors.teal} stroke="#FFFFFF" strokeWidth={2} />

      <Sparkle x={104} y={62} s={6} color={sun} opacity={0.95} />
      <Sparkle x={268} y={232} s={5} opacity={0.5} />
      <Sparkle x={38} y={176} s={4} opacity={0.4} />
    </Svg>
  );
}

/** Setting up the account: open hills on a clear morning, with room in the middle for the step's badge. */
export function HillsArt() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 300" preserveAspectRatio="xMidYMax meet">
      <Sun id="lh-sun" x={318} y={78} r={20} />
      <Cloud x={252} y={58} s={0.75} />
      <Cloud x={28} y={130} s={0.7} opacity={0.85} />
      <Cloud x={344} y={168} s={0.6} opacity={0.8} />
      <Birds x={272} y={128} />
      <Melt id="lh">
        <Hills />
        <Pine x={6} y={260} h={26} />
        <Pine x={28} y={257} h={18} />
        <Pine x={76} y={258} h={13} />
        <Pine x={296} y={252} h={18} />
        <Pine x={330} y={250} h={28} />
        <Pine x={352} y={248} h={18} />
        <Path d="M-400 288 Q60 264 180 280 Q300 296 760 274 V340 H-400 Z" fill={hill.near} />
      </Melt>
      <Ellipse cx={180} cy={240} rx={54} ry={7} fill={colors.header} opacity={0.12} />
      <Sparkle x={58} y={196} s={5} color={sun} opacity={0.95} />
      <Sparkle x={286} y={206} s={5} opacity={0.5} />
    </Svg>
  );
}

/** Sign-in: the road from the caregiver, on the left, to a client's home on the right. */
export function RoadArt() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 300" preserveAspectRatio="xMidYMax meet">
      <Defs>
        <LinearGradient id="lr-roof" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#2FCFA8" />
          <Stop offset="1" stopColor="#0B8F73" />
        </LinearGradient>
        <LinearGradient id="lr-pin" x1="0.2" y1="0" x2="0.8" y2="1">
          <Stop offset="0" stopColor="#FFD3C2" />
          <Stop offset="1" stopColor={colors.coral} />
        </LinearGradient>
        <LinearGradient id="lr-wall" x1="0" y1="0" x2="1" y2="0.6">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.6" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#CFE9E0" />
        </LinearGradient>
        <LinearGradient id="lr-pane" x1="0" y1="0" x2="0.6" y2="1">
          <Stop offset="0" stopColor="#FFE9BF" />
          <Stop offset="1" stopColor="#FFB94F" />
        </LinearGradient>
        <RadialGradient id="lr-warm" cx={293} cy={238} r={52} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={sun} stopOpacity={0.4} />
          <Stop offset="1" stopColor={sun} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id="lr-road" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.6} />
        </LinearGradient>
      </Defs>
      <Sun id="lr-sun" x={66} y={92} r={20} />
      <Cloud x={292} y={70} s={0.9} />
      <Cloud x={120} y={150} s={0.55} opacity={0.8} />
      <Cloud x={20} y={170} s={0.6} opacity={0.75} />
      <Birds x={150} y={176} />
      <Melt id="lr">
        <Hills />
        <Pine x={150} y={256} h={15} />
        <Pine x={206} y={262} h={20} />
        <Pine x={222} y={260} h={13} />
        <Path d="M-400 290 Q40 268 170 284 Q300 298 760 276 V340 H-400 Z" fill={hill.near} />
      </Melt>

      {/* The road between them, with its own soft shadow */}
      <Path
        d="M70 266 C120 290 170 236 214 260 C240 274 262 266 280 254"
        stroke={colors.tealDark}
        strokeOpacity={0.14}
        strokeWidth={12}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M70 262 C120 286 170 232 214 256 C240 270 262 262 280 250"
        stroke="url(#lr-road)"
        strokeWidth={11}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M70 262 C120 286 170 232 214 256 C240 270 262 262 280 250"
        stroke={colors.tealDark}
        strokeOpacity={0.65}
        strokeWidth={1.6}
        strokeDasharray="2 8"
        strokeLinecap="round"
        fill="none"
      />

      {/* The caregiver */}
      <Ellipse cx={66} cy={264} rx={16} ry={4} fill={colors.header} opacity={0.16} />
      <Path d="M66 262 C66 262 46 240 46 220 A20 20 0 1 1 86 220 C86 240 66 262 66 262 Z" fill="url(#lr-pin)" />
      <Path
        d="M66 262 C66 262 46 240 46 220 A20 20 0 1 1 86 220 C86 240 66 262 66 262 Z"
        stroke="#FFFFFF"
        strokeOpacity={0.9}
        strokeWidth={1.6}
        fill="none"
      />
      {/* Light along its left shoulder */}
      <Path
        d="M50.5 224 A16 16 0 0 1 60 205.5"
        stroke="#FFFFFF"
        strokeOpacity={0.75}
        strokeWidth={2.6}
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx={66} cy={220} r={10.5} fill="#FFFFFF" />
      <Circle cx={66} cy={216.5} r={3.6} fill={colors.header} />
      <Path d="M59 226 Q59 221 66 221 Q73 221 73 226 Z" fill={colors.header} />

      {/* The client's home, inside the ring where a visit can start */}
      <Ellipse cx={292} cy={252} rx={62} ry={13} fill="#FFFFFF" opacity={0.45} />
      <Ellipse
        cx={292}
        cy={252}
        rx={62}
        ry={13}
        stroke={colors.tealDark}
        strokeOpacity={0.55}
        strokeWidth={1.4}
        strokeDasharray="2 7"
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx={293} cy={238} r={52} fill="url(#lr-warm)" />
      <Rect x={310} y={184} width={10} height={22} rx={2} fill="#0B8F73" />
      <Rect x={266} y={208} width={54} height={44} rx={5} fill="url(#lr-wall)" />
      {/* The shade the roof throws on the wall */}
      <Path d="M266 212 H320 V217 L293 214.5 L266 217 Z" fill={colors.header} opacity={0.1} />
      <Path
        d="M256 212 L293 180 L330 212 Z"
        fill="url(#lr-roof)"
        stroke="#FFFFFF"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* The far half of the roof turns away from the sun */}
      <Path d="M293 181 L328 211 H293 Z" fill={colors.header} opacity={0.16} />
      <Path d="M286 252 V236 A7 7 0 0 1 300 236 V252 Z" fill={colors.header} />
      <Circle cx={297} cy={244} r={1.2} fill={sun} />
      {[270, 304].map((x) => (
        <G key={x}>
          <Rect x={x} y={220} width={12} height={12} rx={2.5} fill="url(#lr-pane)" />
          <Path d={`M${x + 6} 220 V232 M${x} 226 H${x + 12}`} stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={1.1} />
        </G>
      ))}
      <Path d="M293 201.5 C288 198 289.5 193.5 293 196 C296.5 193.5 298 198 293 201.5 Z" fill="#FFFFFF" />
      <Path
        d="M316 180 q-5 -7 1 -13 q5 -6 0 -13"
        stroke="#FFFFFF"
        strokeOpacity={0.9}
        strokeWidth={4}
        strokeLinecap="round"
        fill="none"
      />
      {/* Flowers by the door */}
      {[258, 264, 326, 333].map((x, i) => (
        <G key={x}>
          <Line x1={x} y1={252} x2={x} y2={245} stroke={tree} strokeWidth={1.4} strokeLinecap="round" />
          <Circle cx={x} cy={243.5} r={2.4} fill={i % 2 ? colors.coral : sun} />
        </G>
      ))}

      <Sparkle x={236} y={196} s={5} color={sun} opacity={0.95} />
      <Sparkle x={130} y={216} s={4} opacity={0.45} />
      <Sparkle x={342} y={130} s={4} opacity={0.4} />
    </Svg>
  );
}
