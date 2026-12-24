import type { ReactElement, ReactNode } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { colors } from '@/theme';

/**
 * The three welcome pictures. Each one is drawn in two layers, back and front, so the screen can
 * move them at different speeds. The back is light: soft glows, a field of dots and two orbits.
 * The front is one glossy object on a lit floor with a few glass cards floating around it.
 * Both layers are drawn in a 320 x 320 area, scaled to fit whole; the frame is a little taller
 * than that, which keeps the main shapes clear of the fade at the bottom.
 */
export type SceneName = 'morning' | 'voice' | 'time';
export type SceneLayer = 'back' | 'front';

const ink = colors.header;
const gold = '#FFD9A0';
const shade = '#041B1C';
const white = colors.white;

export function Scene({ name, layer }: { name: SceneName; layer: SceneLayer }) {
  const Layer = scenes[name][layer];
  return (
    // The drawing is 320 by 372. The frame is wider and taller than that, so the drawing sits in the
    // middle with room around it and the soft glows behind it fade out before they reach the edge.
    <Svg width="100%" height="100%" viewBox="-46 -40 412 480" preserveAspectRatio="xMidYMid meet">
      <Layer />
    </Svg>
  );
}

/** A four-point sparkle centered on x, y. */
function Sparkle({
  x,
  y,
  s,
  color = white,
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

// A 13 x 13 grid of points; each scene shows the ones near its center, fading with distance.
const grid = Array.from({ length: 169 }, (_, i) => ({ x: 16 + (i % 13) * 24, y: 16 + Math.floor(i / 13) * 24 }));

/** The light behind a scene: three glows, a fading field of dots, two tilted orbits with a bead each. */
function Backdrop({ id, cx, cy, warm }: { id: string; cx: number; cy: number; warm: { x: number; y: number } }) {
  // A point on a tilted ellipse, for the bead that rides the orbit.
  const bead = (rx: number, ry: number, tilt: number, at: number) => {
    const t = (tilt * Math.PI) / 180;
    const x = rx * Math.cos(at);
    const y = ry * Math.sin(at);
    return { x: cx + x * Math.cos(t) - y * Math.sin(t), y: cy + x * Math.sin(t) + y * Math.cos(t) };
  };
  const b1 = bead(134, 50, -18, -0.5);
  const b2 = bead(108, 40, 24, 2.6);
  return (
    <>
      <Defs>
        <RadialGradient id={`${id}-a`} cx={cx} cy={cy} r={170} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.mint} stopOpacity={0.4} />
          <Stop offset="0.55" stopColor={colors.mint} stopOpacity={0.12} />
          <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={`${id}-b`} cx={warm.x} cy={warm.y} r={110} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.coral} stopOpacity={0.36} />
          <Stop offset="1" stopColor={colors.coral} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={`${id}-c`} cx={320 - warm.x} cy={300} r={130} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#2FB896" stopOpacity={0.3} />
          <Stop offset="1" stopColor="#2FB896" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={320 - warm.x} cy={300} r={130} fill={`url(#${id}-c)`} />
      <Circle cx={warm.x} cy={warm.y} r={110} fill={`url(#${id}-b)`} />
      <Circle cx={cx} cy={cy} r={170} fill={`url(#${id}-a)`} />
      {grid.map((p) => {
        const d = Math.hypot(p.x - cx, p.y - cy);
        return d < 165 ? (
          <Circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={1.1} fill={white} opacity={0.24 * (1 - d / 165)} />
        ) : null;
      })}
      <Ellipse
        cx={cx}
        cy={cy}
        rx={134}
        ry={50}
        transform={`rotate(-18 ${cx} ${cy})`}
        stroke={white}
        strokeOpacity={0.16}
        strokeWidth={1}
        fill="none"
      />
      <Ellipse
        cx={cx}
        cy={cy}
        rx={108}
        ry={40}
        transform={`rotate(24 ${cx} ${cy})`}
        stroke={colors.mint}
        strokeOpacity={0.3}
        strokeWidth={1}
        strokeDasharray="2 7"
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx={b1.x} cy={b1.y} r={7} fill={colors.mint} opacity={0.25} />
      <Circle cx={b1.x} cy={b1.y} r={3} fill={colors.mint} />
      <Circle cx={b2.x} cy={b2.y} r={6} fill={gold} opacity={0.25} />
      <Circle cx={b2.x} cy={b2.y} r={2.5} fill={gold} />
    </>
  );
}

/** The lit floor under the main object: a pool of light, two rings and the object's shadow. */
function Floor({ id, cx, y }: { id: string; cx: number; y: number }) {
  return (
    <>
      <Defs>
        <RadialGradient id={`${id}-floor`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colors.mint} stopOpacity={0.5} />
          <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={cx} cy={y} rx={96} ry={20} fill={`url(#${id}-floor)`} />
      <Ellipse cx={cx} cy={y} rx={78} ry={15} stroke={colors.mint} strokeOpacity={0.4} strokeWidth={1} fill="none" />
      <Ellipse cx={cx} cy={y} rx={112} ry={23} stroke={colors.mint} strokeOpacity={0.16} strokeWidth={1} fill="none" />
      <Ellipse cx={cx} cy={y} rx={30} ry={6} fill={shade} opacity={0.45} />
    </>
  );
}

/** A floating pane of frosted glass with a soft shadow and a bright top edge. */
function GlassCard({
  x,
  y,
  w,
  h,
  r = 16,
  tilt = 0,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  tilt?: number;
  children?: ReactNode;
}) {
  return (
    <G transform={`rotate(${tilt} ${x + w / 2} ${y + h / 2})`}>
      <Rect x={x + 4} y={y + 8} width={w} height={h} rx={r} fill={shade} opacity={0.28} />
      <Rect x={x} y={y} width={w} height={h} rx={r} fill="#15524F" />
      <Rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
        fill={white}
        fillOpacity={0.16}
        stroke={white}
        strokeOpacity={0.42}
        strokeWidth={1}
      />
      <Rect x={x + r} y={y + 0.6} width={w - 2 * r} height={1.2} rx={0.6} fill={white} opacity={0.7} />
      {children}
    </G>
  );
}

/** A small glossy ball, used as an accent. */
function Bead({ id, x, y, r, from, to }: { id: string; x: number; y: number; r: number; from: string; to: string }) {
  return (
    <>
      <Defs>
        <RadialGradient id={id} cx="35%" cy="30%" r="75%">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </RadialGradient>
      </Defs>
      <Circle cx={x} cy={y} r={r * 1.9} fill={to} opacity={0.18} />
      <Circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
    </>
  );
}

// 1. Before the visit: a glossy pin for the client's home, the visit time and the week.

function MorningBack() {
  return (
    <>
      <Backdrop id="m" cx={160} cy={150} warm={{ x: 262, y: 70 }} />
      <Sparkle x={52} y={70} s={7} color={gold} opacity={0.9} />
      <Sparkle x={286} y={182} s={5} opacity={0.5} />
      <Sparkle x={44} y={266} s={4} opacity={0.4} />
    </>
  );
}

function MorningFront() {
  return (
    <>
      <Defs>
        <LinearGradient id="m-pin" x1="0.2" y1="0" x2="0.8" y2="1">
          <Stop offset="0" stopColor="#A6F5DA" />
          <Stop offset="0.45" stopColor="#2FCFA8" />
          <Stop offset="1" stopColor="#0B8F73" />
        </LinearGradient>
      </Defs>
      <Floor id="m" cx={160} y={262} />

      {/* The pin, with the client's home in it */}
      <Path d="M160 246 C160 246 110 190 110 138 A50 50 0 1 1 210 138 C210 190 160 246 160 246 Z" fill="url(#m-pin)" />
      <Path
        d="M160 246 C160 246 110 190 110 138 A50 50 0 1 1 210 138 C210 190 160 246 160 246 Z"
        stroke={white}
        strokeOpacity={0.5}
        strokeWidth={1.2}
        fill="none"
      />
      <Ellipse cx={138} cy={112} rx={11} ry={22} transform="rotate(32 138 112)" fill={white} opacity={0.3} />
      <Circle cx={160} cy={138} r={30} fill={white} />
      <Path
        d="M144 139 L160 124 L176 139 V153 H165 V143 H155 V153 H144 Z"
        fill={ink}
        stroke={ink}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Circle cx={160} cy={134} r={2.2} fill={colors.mint} />

      {/* Visit time */}
      <GlassCard x={206} y={66} w={96} h={46} tilt={7}>
        <Circle cx={228} cy={89} r={10} stroke={colors.mint} strokeWidth={2.4} fill="none" />
        <Path
          d="M228 83.5 V89 L232 91.5"
          stroke={colors.mint}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Rect x={246} y={80} width={42} height={7} rx={3.5} fill={white} opacity={0.95} />
        <Rect x={246} y={93} width={28} height={5} rx={2.5} fill={white} opacity={0.5} />
      </GlassCard>

      {/* The week, with today lit */}
      <GlassCard x={18} y={176} w={104} h={56} tilt={-7}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Rect
            key={i}
            x={30 + i * 17}
            y={190}
            width={12}
            height={28}
            rx={6}
            fill={i === 2 ? colors.mint : white}
            opacity={i === 2 ? 1 : 0.28}
          />
        ))}
      </GlassCard>

      <Bead id="m-bead" x={250} y={206} r={9} from="#FFC9B5" to={colors.coral} />
    </>
  );
}

// 2. During the visit: the caregiver speaks and the words become a checked note.

const bars = [16, 38, 24, 54, 32];

function VoiceBack() {
  return (
    <>
      <Backdrop id="v" cx={160} cy={176} warm={{ x: 60, y: 76 }} />
      <Sparkle x={274} y={108} s={6} color={colors.coral} opacity={0.9} />
      <Sparkle x={40} y={250} s={4} opacity={0.4} />
      <Sparkle x={280} y={282} s={5} opacity={0.45} />
    </>
  );
}

function VoiceFront() {
  return (
    <>
      <Defs>
        <RadialGradient id="v-orb" cx="36%" cy="28%" r="80%">
          <Stop offset="0" stopColor="#B4F7E0" />
          <Stop offset="0.4" stopColor="#22CFA8" />
          <Stop offset="1" stopColor="#0A7A63" />
        </RadialGradient>
        <LinearGradient id="v-bar" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#A6F5DA" />
          <Stop offset="1" stopColor={colors.teal} />
        </LinearGradient>
      </Defs>
      <Floor id="v" cx={160} y={268} />

      {/* Sound bars on both sides of the microphone */}
      {bars.map((h, i) => (
        <Rect
          key={`l${i}`}
          x={30 + i * 15}
          y={180 - h / 2}
          width={8}
          height={h}
          rx={4}
          fill="url(#v-bar)"
          opacity={0.4 + i * 0.15}
        />
      ))}
      {bars.map((h, i) => (
        <Rect
          key={`r${i}`}
          x={282 - i * 15}
          y={180 - h / 2}
          width={8}
          height={h}
          rx={4}
          fill="url(#v-bar)"
          opacity={0.4 + i * 0.15}
        />
      ))}

      {/* Microphone */}
      <Circle cx={160} cy={180} r={66} fill={white} opacity={0.08} />
      <Circle cx={160} cy={180} r={56} fill="url(#v-orb)" />
      <Circle cx={160} cy={180} r={56} stroke={white} strokeOpacity={0.5} strokeWidth={1.2} fill="none" />
      <Ellipse cx={138} cy={152} rx={11} ry={20} transform="rotate(38 138 152)" fill={white} opacity={0.3} />
      <Rect x={150} y={154} width={20} height={34} rx={10} fill={white} />
      <Path d="M142 179 a18 18 0 0 0 36 0" stroke={white} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Line x1={160} y1={197} x2={160} y2={206} stroke={white} strokeWidth={4} strokeLinecap="round" />
      <Line x1={150} y1={206} x2={170} y2={206} stroke={white} strokeWidth={4} strokeLinecap="round" />

      {/* The note the words turn into */}
      <GlassCard x={90} y={34} w={140} h={72} tilt={-5}>
        <Rect x={106} y={52} width={64} height={7} rx={3.5} fill={white} opacity={0.95} />
        <Rect x={106} y={68} width={106} height={6} rx={3} fill={white} opacity={0.5} />
        <Rect x={106} y={82} width={82} height={6} rx={3} fill={white} opacity={0.5} />
        <Circle cx={226} cy={38} r={15} fill={colors.mint} stroke={white} strokeWidth={2.5} />
        <Path
          d="M219 38 l5 5 l9 -10"
          stroke={ink}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </GlassCard>

      {/* The coach */}
      <GlassCard x={206} y={238} w={86} h={34} r={17} tilt={5}>
        <Sparkle x={224} y={255} s={7} color={gold} opacity={1} />
        <Rect x={238} y={251} width={40} height={7} rx={3.5} fill={white} opacity={0.9} />
      </GlassCard>
    </>
  );
}

// 3. After the visit: the missing clock-out is put right and Compliance approves it.

const ticks = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6;
  return {
    i,
    x1: 156 + 68 * Math.cos(a),
    y1: 168 + 68 * Math.sin(a),
    x2: 156 + 75 * Math.cos(a),
    y2: 168 + 75 * Math.sin(a),
  };
});

function TimeBack() {
  return (
    <>
      <Backdrop id="t" cx={156} cy={168} warm={{ x: 266, y: 64 }} />
      <Sparkle x={48} y={118} s={6} opacity={0.5} />
      <Sparkle x={290} y={170} s={4} opacity={0.4} />
      <Sparkle x={64} y={282} s={4} opacity={0.35} />
    </>
  );
}

function TimeFront() {
  return (
    <>
      <Defs>
        <RadialGradient id="t-face" cx="36%" cy="26%" r="85%">
          <Stop offset="0" stopColor="#2A8F82" />
          <Stop offset="0.5" stopColor="#12544F" />
          <Stop offset="1" stopColor="#082C2E" />
        </RadialGradient>
        <LinearGradient id="t-arc" x1="1" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#A6F5DA" />
          <Stop offset="1" stopColor={colors.teal} />
        </LinearGradient>
        <LinearGradient id="t-badge" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5EE0B5" />
          <Stop offset="1" stopColor="#0B8F73" />
        </LinearGradient>
      </Defs>
      <Floor id="t" cx={156} y={272} />

      {/* Clock: the worked hours run from 3 to 7, and the coral dot is the clock-out that was missing */}
      <Circle cx={156} cy={168} r={96} fill={white} opacity={0.08} />
      <Circle cx={156} cy={168} r={86} fill="url(#t-face)" />
      <Circle cx={156} cy={168} r={86} stroke={white} strokeOpacity={0.45} strokeWidth={1.4} fill="none" />
      <Ellipse cx={120} cy={118} rx={14} ry={30} transform="rotate(40 120 118)" fill={white} opacity={0.14} />
      {ticks.map((t) => (
        <Line
          key={t.i}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={white}
          strokeOpacity={t.i % 3 === 0 ? 0.95 : 0.4}
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
      <Path
        d="M210 168 A54 54 0 0 1 129 214.8"
        stroke={colors.mint}
        strokeOpacity={0.3}
        strokeWidth={20}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M210 168 A54 54 0 0 1 129 214.8"
        stroke="url(#t-arc)"
        strokeWidth={10}
        strokeLinecap="round"
        fill="none"
      />
      <Line x1={156} y1={168} x2={156} y2={114} stroke={white} strokeWidth={4.5} strokeLinecap="round" />
      <Line x1={156} y1={168} x2={138.5} y2={198.3} stroke={white} strokeWidth={6} strokeLinecap="round" />
      <Circle cx={129} cy={214.8} r={8.5} fill={colors.coral} stroke={white} strokeWidth={3} />
      <Circle cx={156} cy={168} r={7} fill={colors.mint} />
      <Circle cx={156} cy={168} r={2.6} fill={ink} />

      {/* Approved */}
      <Circle cx={240} cy={238} r={38} fill={colors.mint} opacity={0.2} />
      <Circle cx={240} cy={238} r={31} fill="url(#t-badge)" stroke={white} strokeWidth={3.5} />
      <Path d="M240 220 l15 5.5 v10.5 c0 9.5 -6.5 16 -15 19 c-8.5 -3 -15 -9.5 -15 -19 v-10.5 z" fill={white} />
      <Path
        d="M233 238 l5 5 l9 -10"
        stroke={colors.teal}
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* The correction on its way */}
      <GlassCard x={16} y={40} w={98} h={46} tilt={-7}>
        <Path d="M30 66 L54 54 L46 76 L42 67 Z" fill={white} />
        <Rect x={62} y={55} width={38} height={7} rx={3.5} fill={white} opacity={0.95} />
        <Rect x={62} y={68} width={26} height={5} rx={2.5} fill={white} opacity={0.5} />
      </GlassCard>

      <Bead id="t-bead" x={266} y={84} r={8} from="#FFF1D6" to={gold} />
    </>
  );
}

const scenes: Record<SceneName, Record<SceneLayer, () => ReactElement>> = {
  morning: { back: MorningBack, front: MorningFront },
  voice: { back: VoiceBack, front: VoiceFront },
  time: { back: TimeBack, front: TimeFront },
};

/** The outline of a heart, centred on x and y. `s` is about half its width. */
const heart = (x: number, y: number, s: number) =>
  `M${x} ${y + 0.62 * s} C${x - 1.25 * s} ${y - 0.15 * s} ${x - 0.62 * s} ${y - 1.02 * s} ${x} ${y - 0.42 * s} C${x + 0.62 * s} ${y - 1.02 * s} ${x + 1.25 * s} ${y - 0.15 * s} ${x} ${y + 0.62 * s} Z`;

/** A small rounded medical cross. */
function Cross({ x, y, s, opacity = 0.3 }: { x: number; y: number; s: number; opacity?: number }) {
  return (
    <Path
      d={`M${x - s} ${y} H${x + s} M${x} ${y - s} V${y + s}`}
      stroke={colors.mint}
      strokeWidth={s * 0.6}
      strokeLinecap="round"
      opacity={opacity}
    />
  );
}

/** One ring of lotus petals opening around the logo: the brand's flower, as a faint outline. */
function Bloom({
  petals,
  length,
  width,
  turn,
  opacity,
  cx = 160,
  cy = 105,
}: {
  cx?: number;
  cy?: number;
  petals: number;
  length: number;
  width: number;
  turn: number;
  opacity: number;
}) {
  const d = `M${cx} ${cy} C${cx - width} ${cy - length * 0.45} ${cx - width * 0.6} ${cy - length * 0.85} ${cx} ${cy - length} C${cx + width * 0.6} ${cy - length * 0.85} ${cx + width} ${cy - length * 0.45} ${cx} ${cy} Z`;
  return (
    <G opacity={opacity}>
      {Array.from({ length: petals }, (_, n) => (
        <Path
          key={n}
          d={d}
          fill="none"
          stroke={colors.mint}
          strokeWidth={1}
          strokeLinejoin="round"
          transform={`rotate(${turn + (360 / petals) * n} ${cx} ${cy})`}
        />
      ))}
    </G>
  );
}

/**
 * The picture behind the logo before sign-in. It is quiet on purpose, and made of three ideas:
 *
 * 1. The brand: the logo's lotus opens behind the badge as two faint rings of petals.
 * 2. The place: soft map contour lines sweep in from two corners, like a map seen from above.
 * 3. The work: one fine line near the bottom starts at the caregiver's map pin, runs as a dotted
 *    route, beats once like a heart in the middle, and ends at the home of the person cared for.
 *
 * Everything is a thin pale line on the deep teal, and the middle stays clear for the logo.
 */
export function HeroArt() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 300" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <RadialGradient id="h-light" cx="30" cy="0" r="240" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.mint} stopOpacity={0.26} />
          <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="h-warm" cx="310" cy="270" r="150" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.coral} stopOpacity={0.14} />
          <Stop offset="1" stopColor={colors.coral} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="h-halo" cx="160" cy="105" r="120" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.mint} stopOpacity={0.22} />
          <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={-200} y={-100} width={720} height={500} fill="url(#h-light)" />
      <Rect x={-200} y={-100} width={720} height={500} fill="url(#h-warm)" />
      <Circle cx={160} cy={105} r={120} fill="url(#h-halo)" />

      {/* The place: map contour lines from the top right and the bottom left corners. */}
      {[52, 84, 116, 148].map((r, n) => (
        <Ellipse
          key={`a${r}`}
          cx={318}
          cy={6}
          rx={r}
          ry={r * 0.68}
          fill="none"
          stroke={colors.mint}
          strokeWidth={1}
          opacity={0.13 - n * 0.025}
          transform="rotate(-24 318 6)"
        />
      ))}
      {[46, 76, 106].map((r, n) => (
        <Ellipse
          key={`b${r}`}
          cx={-4}
          cy={300}
          rx={r}
          ry={r * 0.6}
          fill="none"
          stroke={colors.mint}
          strokeWidth={1}
          opacity={0.11 - n * 0.025}
          transform="rotate(-18 -4 300)"
        />
      ))}

      {/* The brand: the lotus opening behind the logo. */}
      <Bloom petals={8} length={100} width={28} turn={0} opacity={0.13} />
      <Bloom petals={8} length={76} width={22} turn={22.5} opacity={0.09} />

      {/* The work: pin, dotted route, one heartbeat, dotted route, home. */}
      <Path
        d="M44 226 H112 M214 226 H266"
        stroke={colors.mint}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeDasharray="1 6"
        opacity={0.42}
      />
      <Path
        d="M116 226 h10 l6 -6 l6 6 h10 l7 -30 l10 50 l8 -28 l5 8 h12 l6 -6 l6 6 h8"
        fill="none"
        stroke={colors.mint}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.4}
      />
      {/* The caregiver's pin, standing on the line. */}
      <Ellipse cx={34} cy={227} rx={7} ry={2.2} fill={colors.mint} opacity={0.16} />
      <Path d="M34 226 C23 213 25 199 34 199 C43 199 45 213 34 226 Z" fill={colors.mint} opacity={0.12} />
      <Path
        d="M34 226 C23 213 25 199 34 199 C43 199 45 213 34 226 Z"
        fill="none"
        stroke={colors.mint}
        strokeWidth={1.3}
        strokeLinejoin="round"
        opacity={0.5}
      />
      <Circle cx={34} cy={209.5} r={3} fill={colors.mint} opacity={0.6} />
      {/* The home, with the clock-in area as a dotted ring around it. */}
      <Circle
        cx={286}
        cy={212}
        r={30}
        fill="none"
        stroke={colors.mint}
        strokeWidth={1}
        strokeDasharray="1 5"
        strokeLinecap="round"
        opacity={0.26}
      />
      <Path
        d="M272 206 L286 193 L300 206 V222 Q300 226 296 226 H276 Q272 226 272 222 Z"
        fill={colors.mint}
        opacity={0.1}
      />
      <Path
        d="M267 209 L286 192 L305 209 M272 205 V222 Q272 226 276 226 H296 Q300 226 300 222 V205"
        fill="none"
        stroke={colors.mint}
        strokeWidth={1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.5}
      />
      <Path d={heart(286, 214, 5.2)} fill={colors.coral} opacity={0.85} />

      {/* Two small medical crosses and a speck of gold, far from the logo. */}
      <Cross x={46} y={84} s={5} opacity={0.22} />
      <Cross x={270} y={150} s={4} opacity={0.2} />
      <Circle cx={248} cy={64} r={1.8} fill={gold} opacity={0.8} />
    </Svg>
  );
}

/**
 * The same picture, arranged for the top of Home. There the left side holds the date and the
 * greeting, so the art keeps to the right and the top edge: the lotus opens from the top right
 * corner behind the caregiver's initials, contour lines sweep in from the bottom left, and the
 * pin, route, heartbeat and home run along the top between the date and the initials.
 */
/** `route` is the line along the top. A screen with a long line of text up there leaves it out. */
export function HomeArt({ route = true }: { route?: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMaxYMin slice">
      <Defs>
        <RadialGradient id="ha-halo" cx="286" cy="20" r="150" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.mint} stopOpacity={0.3} />
          <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={286} cy={20} r={150} fill="url(#ha-halo)" />

      {/* The brand: the lotus, opening from the top right corner. */}
      <Bloom cx={286} cy={22} petals={10} length={118} width={30} turn={0} opacity={0.2} />
      <Bloom cx={286} cy={22} petals={10} length={86} width={24} turn={18} opacity={0.13} />

      {/* The place: map contour lines from the bottom left corner. */}
      {[44, 74, 104, 134].map((r, n) => (
        <Ellipse
          key={r}
          cx={-6}
          cy={226}
          rx={r}
          ry={r * 0.6}
          fill="none"
          stroke={colors.mint}
          strokeWidth={1}
          opacity={0.14 - n * 0.025}
          transform="rotate(-18 -6 226)"
        />
      ))}

      {route ? (
        <>
          {/* The work: pin, dotted route, one heartbeat, dotted route, home. */}
          <Path
            d="M136 30 H160 M214 30 H236"
            stroke={colors.mint}
            strokeWidth={1.3}
            strokeLinecap="round"
            strokeDasharray="1 5"
            opacity={0.5}
          />
          <Path
            d="M163 30 h6 l5 -11 l7 20 l6 -13 l4 4 h20"
            fill="none"
            stroke={colors.mint}
            strokeWidth={1.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.5}
          />
          <Path d="M126 31 C118.500 22 120 12 126 12 C132 12 133.500 22 126 31 Z" fill={colors.mint} opacity={0.14} />
          <Path
            d="M126 31 C118.500 22 120 12 126 12 C132 12 133.500 22 126 31 Z"
            fill="none"
            stroke={colors.mint}
            strokeWidth={1.2}
            strokeLinejoin="round"
            opacity={0.55}
          />
          <Circle cx={126} cy={19.5} r={2.1} fill={colors.mint} opacity={0.65} />
          <Path
            d="M239 20 L250 10 L261 20 M242 18 V28 Q242 31 245 31 H255 Q258 31 258 28 V18"
            fill="none"
            stroke={colors.mint}
            strokeWidth={1.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.55}
          />
          <Path d={heart(250, 23.5, 3.2)} fill={colors.coral} opacity={0.9} />
        </>
      ) : null}

      <Cross x={22} y={120} s={4} opacity={0.16} />
      <Circle cx={196} cy={74} r={1.6} fill={gold} opacity={0.7} />
    </Svg>
  );
}

/**
 * The picture inside a dark card, such as "This week" on Home. Light comes from the top right,
 * where the lotus opens out of the corner; a warm glow sits low on the left; and two soft waves
 * roll along the bottom edge, like the week going by. All of it stays faint, so the numbers on top
 * are easy to read.
 */
export function CardArt() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 132" preserveAspectRatio="xMaxYMid slice">
      <Defs>
        <RadialGradient id="ca-mint" cx="300" cy="-6" r="170" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.mint} stopOpacity={0.34} />
          <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="ca-warm" cx="-10" cy="150" r="150" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.coral} stopOpacity={0.16} />
          <Stop offset="1" stopColor={colors.coral} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id="ca-wave" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.mint} stopOpacity={0.16} />
          <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect x={-200} y={-60} width={720} height={260} fill="url(#ca-mint)" />
      <Rect x={-200} y={-60} width={720} height={260} fill="url(#ca-warm)" />

      {/* The lotus, opening out of the top right corner. */}
      <Bloom cx={304} cy={-4} petals={12} length={112} width={26} turn={0} opacity={0.16} />
      <Bloom cx={304} cy={-4} petals={12} length={78} width={20} turn={15} opacity={0.1} />

      {/* Two soft waves along the bottom. */}
      <Path
        d="M-200 112 C-60 112 0 96 60 100 C120 104 150 122 210 116 C262 111 290 96 520 100 L520 200 L-200 200 Z"
        fill="url(#ca-wave)"
      />
      <Path
        d="M-200 112 C-60 112 0 96 60 100 C120 104 150 122 210 116 C262 111 290 96 520 100"
        fill="none"
        stroke={colors.mint}
        strokeWidth={1}
        opacity={0.22}
      />
      <Path
        d="M-200 124 C-40 124 30 114 96 118 C160 122 200 130 520 122"
        fill="none"
        stroke={colors.mint}
        strokeWidth={1}
        opacity={0.12}
      />
    </Svg>
  );
}

/** Clean light behind the top of a signed-in screen: three soft glows and nothing else, so text stays clear. */
export function HeroGlow() {
  return (
    <Svg width="100%" height="100%">
      <Defs>
        <RadialGradient id="hg-mint" cx="92%" cy="0%" r="75%">
          <Stop offset="0" stopColor={colors.mint} stopOpacity={0.42} />
          <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="hg-teal" cx="0%" cy="100%" r="70%">
          <Stop offset="0" stopColor="#2FB896" stopOpacity={0.34} />
          <Stop offset="1" stopColor="#2FB896" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="hg-coral" cx="100%" cy="82%" r="46%">
          <Stop offset="0" stopColor={colors.coral} stopOpacity={0.2} />
          <Stop offset="1" stopColor={colors.coral} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#hg-teal)" />
      <Rect width="100%" height="100%" fill="url(#hg-coral)" />
      <Rect width="100%" height="100%" fill="url(#hg-mint)" />
    </Svg>
  );
}
