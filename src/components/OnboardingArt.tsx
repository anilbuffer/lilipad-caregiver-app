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
export type SceneName = 'day' | 'morning' | 'voice' | 'time' | 'clock' | 'care' | 'team';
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

// The four welcome pictures that follow a caregiver's day. Each is one wide scene, lit like a film
// still: a sky and a light source in the back layer, and the ground and the subject in the front
// layer, so the two slide at different speeds and the picture has depth. The shapes run far past
// the left and right edges, so the scene fills any phone.

const night = '#072628';
const far = '#0F514D';
const near = '#0A3A3A';

/** A round pool of light. */
function Glow({
  id,
  x,
  y,
  r,
  color,
  strength = 0.5,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  color: string;
  strength?: number;
}) {
  return (
    <>
      <Defs>
        <RadialGradient id={id} cx={x} cy={y} r={r} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={color} stopOpacity={strength} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
    </>
  );
}

/** A few faint stars high in the sky. */
function Stars({ points }: { points: [number, number, number][] }) {
  return (
    <>
      {points.map(([x, y, r]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={white} opacity={0.5} />
      ))}
    </>
  );
}

/** Thin beams of light fanning out from one point, from angle `from` to `to` in degrees. They fade to nothing at their far end. */
function Beams({
  id,
  x,
  y,
  from,
  to,
  count,
  length,
  color = white,
  opacity = 0.06,
}: {
  id: string;
  x: number;
  y: number;
  from: number;
  to: number;
  count: number;
  length: number;
  color?: string;
  opacity?: number;
}) {
  const step = (to - from) / (count - 1);
  return (
    <>
      <Defs>
        <RadialGradient id={id} cx={x} cy={y} r={length} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={color} stopOpacity={opacity * 2.4} />
          <Stop offset="0.55" stopColor={color} stopOpacity={opacity} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {Array.from({ length: count }, (_, i) => {
        const a = ((from + i * step) * Math.PI) / 180;
        const w = (step * 0.28 * Math.PI) / 180;
        const p = (t: number) => `${x + length * Math.cos(t)} ${y + length * Math.sin(t)}`;
        return <Path key={i} d={`M${x} ${y} L${p(a - w)} L${p(a + w)} Z`} fill={`url(#${id})`} />;
      })}
    </>
  );
}

/** A glossy map pin whose tip stands on x, y. `s` scales it, so far pins are small. */
function Pin({
  id,
  x,
  y,
  s,
  from,
  to,
  tick,
}: {
  id: string;
  x: number;
  y: number;
  s: number;
  from: string;
  to: string;
  tick?: boolean;
}) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Defs>
        <LinearGradient id={id} x1="0.2" y1="0" x2="0.8" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Ellipse cx={0} cy={0} rx={22} ry={5} fill={from} opacity={0.45} />
      <Path d="M0 0 C0 0 -21 -24 -21 -45 A21 21 0 1 1 21 -45 C21 -24 0 0 0 0 Z" fill={`url(#${id})`} />
      <Path
        d="M0 0 C0 0 -21 -24 -21 -45 A21 21 0 1 1 21 -45 C21 -24 0 0 0 0 Z"
        stroke={white}
        strokeOpacity={0.55}
        strokeWidth={1.2}
        fill="none"
      />
      <Circle cx={0} cy={-45} r={10} fill={white} />
      {tick ? (
        <Path
          d="M-5 -45 l3.6 3.6 l6.6 -7.6"
          stroke={colors.teal}
          strokeWidth={2.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ) : null}
    </G>
  );
}

/** A pine tree in silhouette, standing on x, y. */
function Pine({ x, y, h, fill = '#093433' }: { x: number; y: number; h: number; fill?: string }) {
  return (
    <>
      <Path d={`M${x} ${y - h} L${x + h * 0.3} ${y - h * 0.3} L${x - h * 0.3} ${y - h * 0.3} Z`} fill={fill} />
      <Path d={`M${x} ${y - h * 0.72} L${x + h * 0.38} ${y} L${x - h * 0.38} ${y} Z`} fill={fill} />
    </>
  );
}

/** A tiny home far away, with one lit window. */
function Hut({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-12 -10 L0 -21 L12 -10 Z" fill="#0C4544" />
      <Rect x={-9} y={-10} width={18} height={10} fill="#093433" />
      <Rect x={-2} y={-7} width={4.5} height={4.5} rx={0.8} fill="#FFD58A" />
    </G>
  );
}

/** A soft cloud catching the light. */
function Cloud({
  x,
  y,
  s,
  color = '#FFE2B0',
  opacity = 0.16,
}: {
  x: number;
  y: number;
  s: number;
  color?: string;
  opacity?: number;
}) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <Ellipse cx={0} cy={0} rx={34} ry={9} fill={color} />
      <Ellipse cx={-12} cy={-7} rx={15} ry={9} fill={color} />
      <Ellipse cx={10} cy={-10} rx={18} ry={11} fill={color} />
    </G>
  );
}

/** A small point of warm light with a halo, like a firefly or a far lamp. */
function Spark({ x, y, r = 1.8, color = '#FFD58A' }: { x: number; y: number; r?: number; color?: string }) {
  return (
    <>
      <Circle cx={x} cy={y} r={r * 4} fill={color} opacity={0.16} />
      <Circle cx={x} cy={y} r={r} fill={color} />
    </>
  );
}

// 1. Your day, all lined up: sunrise over the hills, and the road ahead with today's visits on it.

function DayBack() {
  return (
    <>
      <Stars
        points={[
          [30, 20, 1.2],
          [96, -8, 1],
          [224, 6, 1.3],
          [292, 40, 1],
          [330, -14, 1.1],
          [-10, 60, 1],
        ]}
      />
      <Glow id="d-sky" x={160} y={196} r={230} color="#FFC56B" strength={0.42} />
      <Beams id="d-rays" x={160} y={200} from={-165} to={-15} count={9} length={236} color="#FFE2B0" opacity={0.07} />
      <Defs>
        <RadialGradient id="d-sun" cx="40%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#FFFBEF" />
          <Stop offset="1" stopColor="#FFC56B" />
        </RadialGradient>
      </Defs>
      <Circle cx={160} cy={198} r={62} fill="#FFE2B0" opacity={0.22} />
      <Circle cx={160} cy={198} r={46} fill="url(#d-sun)" />
      <Cloud x={52} y={152} s={1} />
      <Cloud x={280} y={126} s={0.8} />
      <Cloud x={318} y={176} s={0.5} opacity={0.12} />
      <Cloud x={-10} y={196} s={0.6} opacity={0.1} />
      {/* Birds on their way */}
      <Path
        d="M92 98 q5 -6 10 0 q5 -6 10 0"
        stroke={white}
        strokeOpacity={0.6}
        strokeWidth={1.5}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M118 82 q3.5 -4 7 0 q3.5 -4 7 0"
        stroke={white}
        strokeOpacity={0.45}
        strokeWidth={1.3}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M70 116 q3 -3.5 6 0 q3 -3.5 6 0"
        stroke={white}
        strokeOpacity={0.35}
        strokeWidth={1.2}
        strokeLinecap="round"
        fill="none"
      />
      {/* The far hills, with the sun coming up behind them */}
      <Path
        d="M-600 216 Q-180 190 -46 212 Q40 170 124 206 Q200 232 280 196 Q340 176 366 204 Q600 190 920 216 V320 H-600 Z"
        fill={far}
      />
      {/* Morning mist lying in the valley, and far trees on the ridge */}
      <Path
        d="M-600 216 Q-180 190 -46 212 Q40 170 124 206 Q200 232 280 196 Q340 176 366 204 Q600 190 920 216"
        stroke="#FFE2B0"
        strokeOpacity={0.5}
        strokeWidth={1.2}
        fill="none"
      />
      <Pine x={-18} y={208} h={12} fill="#0C4947" />
      <Pine x={-4} y={206} h={9} fill="#0C4947" />
      <Pine x={300} y={190} h={11} fill="#0C4947" />
      <Pine x={314} y={186} h={8} fill="#0C4947" />
      <Ellipse cx={160} cy={236} rx={330} ry={10} fill="#FFE2B0" opacity={0.1} />
    </>
  );
}

function DayFront() {
  return (
    <>
      <Defs>
        <LinearGradient id="d-land" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0D4744" />
          <Stop offset="1" stopColor={night} />
        </LinearGradient>
        <LinearGradient id="d-road" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE2B0" stopOpacity={0.95} />
          <Stop offset="1" stopColor={colors.mint} stopOpacity={0.15} />
        </LinearGradient>
        <LinearGradient id="d-melt" x1="0" y1="380" x2="0" y2="466" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={night} stopOpacity={0} />
          <Stop offset="0.3" stopColor={night} stopOpacity={0.2} />
          <Stop offset="0.7" stopColor={night} stopOpacity={0.8} />
          <Stop offset="1" stopColor={night} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Path
        d="M-600 250 Q-160 228 -46 246 Q60 214 160 240 Q260 262 366 230 Q560 214 920 250 V520 H-600 Z"
        fill="url(#d-land)"
      />
      <Path
        d="M-600 250 Q-160 228 -46 246 Q60 214 160 240 Q260 262 366 230 Q560 214 920 250"
        stroke="#FFE2B0"
        strokeOpacity={0.35}
        strokeWidth={1.4}
        fill="none"
      />
      {/* Trees and far homes along the way */}
      <Pine x={22} y={232} h={24} />
      <Pine x={40} y={229} h={16} />
      <Pine x={96} y={226} h={13} />
      <Pine x={296} y={246} h={26} />
      <Pine x={316} y={241} h={18} />
      <Pine x={340} y={236} h={13} />
      <Hut x={200} y={250} s={0.55} />
      <Hut x={270} y={318} s={0.95} />
      <Hut x={106} y={398} s={1.5} />
      {/* The road: wide at your feet, thin where it meets the sunrise */}
      <Path
        d="M96 470 C120 392 262 356 214 306 C190 280 146 270 164 240 L169 240 C158 268 204 276 232 304 C296 366 196 398 214 470 Z"
        fill="url(#d-road)"
      />
      <Path
        d="M154 470 C160 400 280 362 224 305 C198 278 152 272 166.5 241"
        stroke={white}
        strokeOpacity={0.7}
        strokeWidth={1.6}
        strokeDasharray="2 9"
        strokeLinecap="round"
        fill="none"
      />
      {/* The edges of the road catching the light */}
      <Path
        d="M96 470 C120 392 262 356 214 306 C190 280 146 270 164 240"
        stroke="#FFE2B0"
        strokeOpacity={0.5}
        strokeWidth={1.2}
        fill="none"
      />
      <Path
        d="M214 470 C196 398 296 366 232 304 C204 276 158 268 169 240"
        stroke="#FFE2B0"
        strokeOpacity={0.5}
        strokeWidth={1.2}
        fill="none"
      />
      <Sparkle x={250} y={270} s={4} color="#FFE2B0" opacity={0.8} />
      <Sparkle x={112} y={330} s={5} color="#FFE2B0" opacity={0.7} />
      <Sparkle x={196} y={372} s={3.5} opacity={0.6} />
      {/* Today's visits, one after another */}
      <Pin id="d-p3" x={170} y={246} s={0.42} from="#B4F7E0" to="#0B8F73" />
      <Pin id="d-p2" x={236} y={316} s={0.72} from="#B4F7E0" to="#0B8F73" />
      {/* Dark grass at your feet frames the view */}
      <Path d="M-600 470 V404 Q-30 374 62 452 L70 470 Z" fill="#041B1C" opacity={0.6} />
      <Path d="M920 470 V398 Q340 380 262 454 L254 470 Z" fill="#041B1C" opacity={0.6} />
      {[-30, -14, 4, 20, 300, 318, 336, 352].map((x, i) => (
        <Path
          key={x}
          d={`M${x} 420 q${i % 2 ? 4 : -4} -14 ${i % 2 ? 9 : -9} -20`}
          stroke="#0D4744"
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
      ))}
      {/* The road and the grass end at 470. On a tall phone that is above the screen's own fade, so
          they melt into the page color here, before their cut edge can show. */}
      <Rect x={-600} y={380} width={1520} height={1200} fill="url(#d-melt)" />
      <Pin id="d-p1" x={150} y={398} s={1.12} from="#FFD3C2" to={colors.coral} tick />
    </>
  );
}

// 2. Clock in at the door: night, the client's home with the door open and warm light spilling out,
// the caregiver arriving in it, and the ring on the ground that marks "you are here".

function ClockBack() {
  return (
    <>
      <Stars
        points={[
          [20, 10, 1.2],
          [80, 48, 1],
          [130, -10, 1.1],
          [250, 30, 1.3],
          [306, -6, 1],
          [344, 70, 1.1],
          [-20, 96, 1],
        ]}
      />
      <Glow id="c-sky" x={160} y={190} r={220} color={colors.mint} strength={0.26} />
      {/* A thin moon */}
      <Glow id="c-moon" x={50} y={60} r={54} color="#FFF6E2" strength={0.3} />
      <Path d="M52 42 A19 19 0 1 0 71 68 A15 15 0 1 1 52 42 Z" fill="#FFF6E2" />
      <Cloud x={292} y={96} s={0.8} color={white} opacity={0.07} />
      <Cloud x={96} y={132} s={0.6} color={white} opacity={0.06} />
      {/* The beam above the home: this is the place */}
      <Defs>
        <LinearGradient id="c-beam" x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0" stopColor={colors.mint} stopOpacity={0.55} />
          <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d="M152 120 L168 120 L196 -60 L124 -60 Z" fill="url(#c-beam)" />
      <Path
        d="M-600 262 Q-100 238 -46 250 Q30 226 90 246 Q230 236 300 244 Q350 232 366 250 Q600 240 920 262 V340 H-600 Z"
        fill={far}
        opacity={0.8}
      />
    </>
  );
}

function ClockFront() {
  return (
    <>
      <Defs>
        <LinearGradient id="c-door" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFBEF" />
          <Stop offset="1" stopColor="#FFC56B" />
        </LinearGradient>
        <LinearGradient id="c-spill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFD58A" stopOpacity={0.75} />
          <Stop offset="1" stopColor="#FFD58A" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id="c-land" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0B403F" />
          <Stop offset="1" stopColor={night} />
        </LinearGradient>
      </Defs>
      <Path d="M-600 286 H920 V520 H-600 Z" fill="url(#c-land)" />
      {/* The ring on the ground around the home */}
      <Ellipse cx={160} cy={318} rx={176} ry={40} fill={colors.mint} opacity={0.08} />
      <Ellipse
        cx={160}
        cy={318}
        rx={176}
        ry={40}
        stroke={colors.mint}
        strokeOpacity={0.75}
        strokeWidth={1.8}
        strokeDasharray="3 9"
        strokeLinecap="round"
        fill="none"
      />
      <Ellipse
        cx={160}
        cy={318}
        rx={128}
        ry={28}
        stroke={colors.mint}
        strokeOpacity={0.3}
        strokeWidth={1.2}
        fill="none"
      />

      {/* Trees and a fence either side of the home */}
      <Pine x={42} y={292} h={78} />
      <Pine x={70} y={292} h={50} />
      <Pine x={-14} y={292} h={60} />
      <Rect x={284} y={246} width={6} height={46} fill="#093433" />
      <Circle cx={287} cy={232} r={30} fill="#093433" />
      <Circle cx={308} cy={248} r={20} fill="#093433" />
      <Circle cx={268} cy={250} r={18} fill="#093433" />
      <Pine x={342} y={292} h={58} />
      {[-40, -26, -12, 2, 16, 30, 44, 58, 72, 246, 260, 274, 288, 302, 316, 330, 344, 358].map((x) => (
        <Path key={x} d={`M${x} 292 V276 l3 -4 l3 4 V292 Z`} fill="#0C4544" />
      ))}
      <Line x1={-46} y1={282} x2={84} y2={282} stroke="#0C4544" strokeWidth={2.4} />
      <Line x1={244} y1={282} x2={366} y2={282} stroke="#0C4544" strokeWidth={2.4} />
      {/* The home, dark against the sky */}
      <Glow id="c-warm" x={160} y={250} r={120} color="#FFC56B" strength={0.4} />
      <Rect x={200} y={120} width={16} height={40} fill={near} />
      <Path d="M70 180 L160 104 L250 180 Z" fill="#0C4544" />
      <Path
        d="M70 180 L160 104 L250 180"
        stroke={colors.mint}
        strokeOpacity={0.6}
        strokeWidth={1.6}
        strokeLinejoin="round"
        fill="none"
      />
      <Rect x={88} y={178} width={144} height={110} fill={near} />
      <Rect x={104} y={204} width={24} height={26} rx={4} fill="#FFD58A" opacity={0.9} />
      <Rect x={192} y={204} width={24} height={26} rx={4} fill="#FFD58A" opacity={0.9} />
      <Line x1={116} y1={204} x2={116} y2={230} stroke={near} strokeWidth={2} />
      <Line x1={204} y1={204} x2={204} y2={230} stroke={near} strokeWidth={2} />
      {/* Smoke from the chimney, roof lines and the porch lamp */}
      <Path
        d="M208 118 q-9 -12 2 -24 q10 -11 -1 -26"
        stroke={white}
        strokeOpacity={0.16}
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M100 166 H220 M116 152 H204 M132 138 H188"
        stroke={colors.mint}
        strokeOpacity={0.14}
        strokeWidth={1.2}
        strokeLinecap="round"
        fill="none"
      />
      <Rect x={88} y={178} width={144} height={4} fill="#041B1C" opacity={0.35} />
      <Path d="M100 200 H132 M188 200 H220" stroke="#0C4544" strokeWidth={3} strokeLinecap="round" />
      <Line x1={104} y1={217} x2={128} y2={217} stroke="#0A3A3A" strokeWidth={1.6} />
      <Line x1={192} y1={217} x2={216} y2={217} stroke="#0A3A3A" strokeWidth={1.6} />
      <Spark x={194} y={244} r={2.2} />
      <Rect x={126} y={286} width={68} height={7} rx={2} fill="#0C4544" />
      {/* The open door and its light across the ground */}
      <Path d="M140 288 V236 A20 20 0 0 1 180 236 V288 Z" fill="url(#c-door)" />
      <Path d="M140 288 H180 L262 440 H58 Z" fill="url(#c-spill)" />
      {/* The door standing open, and stepping stones in its light */}
      <Path
        d="M180 288 V236 L198 246 V294 Z"
        fill="#0C4544"
        stroke={colors.mint}
        strokeOpacity={0.35}
        strokeWidth={1}
      />
      <Circle cx={193} cy={268} r={1.8} fill="#FFD58A" />
      <Path
        d="M140 288 V236 A20 20 0 0 1 180 236 V288"
        stroke="#FFFBEF"
        strokeOpacity={0.9}
        strokeWidth={1.6}
        fill="none"
      />
      <Ellipse cx={134} cy={418} rx={17} ry={4.5} fill={white} opacity={0.16} />
      <Ellipse cx={190} cy={440} rx={20} ry={5} fill={white} opacity={0.13} />
      <Ellipse cx={206} cy={376} rx={12} ry={3.2} fill={white} opacity={0.16} />
      <Ellipse cx={118} cy={366} rx={10} ry={2.8} fill={white} opacity={0.14} />
      {/* Fireflies */}
      <Spark x={36} y={332} />
      <Spark x={292} y={316} r={1.5} />
      <Spark x={252} y={368} r={1.3} />
      <Spark x={80} y={360} r={1.4} />
      <Spark x={324} y={352} r={1.2} />
      {/* Points on the ring */}
      <Circle cx={-16} cy={318} r={3.2} fill={colors.mint} />
      <Circle cx={336} cy={318} r={3.2} fill={colors.mint} />
      <Circle cx={160} cy={358} r={3.2} fill={colors.mint} />
      {/* The caregiver, arriving */}
      <Path d="M144 392 L176 392 L204 470 L116 470 Z" fill="#041B1C" opacity={0.5} />
      <Circle cx={160} cy={330} r={10} fill="#052022" />
      <Path d="M145 392 Q144 344 160 344 Q176 344 175 392 Z" fill="#052022" />
      <Path d="M175 362 l12 16 v14 h-9 v-12 z" fill="#052022" />
      <Circle cx={167} cy={323} r={4.5} fill="#052022" />
      <Path d="M150 352 L172 372" stroke="#0B3B3C" strokeWidth={2} strokeLinecap="round" />
      {/* This is the place, and the visit is verified */}
      <Pin id="c-pin" x={160} y={110} s={0.95} from="#B4F7E0" to="#0B8F73" tick />
    </>
  );
}

// 3. Care, tick by tick: one glowing heart with a tick in it, a heartbeat running across the
// scene, and the finished tasks circling it like small moons.

const moons: [number, number, number][] = [
  [34, 166, 15],
  [282, 118, 13],
  [262, 262, 17],
];

function CareBack() {
  return (
    <>
      <Stars
        points={[
          [18, 30, 1.1],
          [70, -6, 1],
          [248, 12, 1.3],
          [320, 60, 1],
          [350, 200, 1.1],
          [-22, 230, 1],
        ]}
      />
      <Glow id="k-sky" x={160} y={176} r={230} color={colors.coral} strength={0.4} />
      <Beams id="k-rays" x={160} y={176} from={0} to={330} count={12} length={214} color="#FFD3C2" opacity={0.05} />
      {[156, 122, 92].map((r, i) => (
        <Circle
          key={r}
          cx={160}
          cy={176}
          r={r}
          stroke={white}
          strokeOpacity={0.08 + i * 0.05}
          strokeWidth={1}
          fill="none"
        />
      ))}
    </>
  );
}

function CareFront() {
  const beat = 'M-600 292 H52 l12 -22 l14 44 l14 -70 l16 82 l12 -34 H206 l10 -16 l12 30 l8 -14 H920';
  return (
    <>
      <Defs>
        <RadialGradient id="k-heart" cx="34%" cy="26%" r="90%">
          <Stop offset="0" stopColor="#FFE1D6" />
          <Stop offset="0.45" stopColor={colors.coral} />
          <Stop offset="1" stopColor="#B9503A" />
        </RadialGradient>
        <RadialGradient id="k-moon" cx="35%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#B4F7E0" />
          <Stop offset="1" stopColor="#0B8F73" />
        </RadialGradient>
      </Defs>
      {/* The path the finished tasks travel */}
      <Ellipse
        cx={160}
        cy={188}
        rx={150}
        ry={62}
        transform="rotate(-16 160 188)"
        stroke={white}
        strokeOpacity={0.3}
        strokeWidth={1.2}
        strokeDasharray="2 7"
        strokeLinecap="round"
        fill="none"
      />
      {/* Rings of light on the ground */}
      <Ellipse
        cx={160}
        cy={318}
        rx={150}
        ry={20}
        stroke={colors.coral}
        strokeOpacity={0.3}
        strokeWidth={1.2}
        fill="none"
      />
      <Ellipse
        cx={160}
        cy={318}
        rx={196}
        ry={28}
        stroke={colors.coral}
        strokeOpacity={0.14}
        strokeWidth={1}
        fill="none"
      />
      {/* The heart */}
      <Ellipse cx={160} cy={318} rx={96} ry={12} fill={colors.coral} opacity={0.16} />
      <Path d={heart(160, 180, 82)} fill={colors.coral} opacity={0.25} transform="translate(0 10)" />
      <Path d={heart(160, 176, 76)} fill="url(#k-heart)" />
      <Path d={heart(160, 176, 76)} stroke={white} strokeOpacity={0.55} strokeWidth={1.4} fill="none" />
      <Ellipse cx={118} cy={140} rx={12} ry={24} transform="rotate(-38 118 140)" fill={white} opacity={0.3} />
      <Path
        d="M130 172 l21 21 l40 -46"
        stroke={white}
        strokeWidth={13}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path d={heart(160, 177, 62)} stroke={white} strokeOpacity={0.2} strokeWidth={1.2} fill="none" />
      <Sparkle x={92} y={94} s={8} color={gold} opacity={1} />
      <Sparkle x={236} y={222} s={5} opacity={0.8} />
      <Sparkle x={216} y={98} s={4} opacity={0.6} />
      <Sparkle x={70} y={206} s={4} color="#FFD3C2" opacity={0.8} />
      <Cross x={300} y={84} s={5} opacity={0.35} />
      <Cross x={20} y={104} s={4} opacity={0.28} />
      {/* The heartbeat */}
      <Path
        d={beat}
        stroke={colors.mint}
        strokeOpacity={0.25}
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path d={beat} stroke={colors.mint} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* The beat still travelling */}
      <Circle cx={304} cy={292} r={16} fill={colors.mint} opacity={0.2} />
      <Circle cx={304} cy={292} r={4.5} fill={white} />
      {/* What the care is made of: a wash, a meal, clean clothes */}
      {[
        [70, 250],
        [226, 70],
        [312, 198],
      ].map(([x, y]) => (
        <G key={x}>
          <Circle cx={x} cy={y} r={22} fill={colors.mint} opacity={0.1} />
          <Circle cx={x} cy={y} r={15} fill="#11514E" stroke={colors.mint} strokeOpacity={0.8} strokeWidth={1.4} />
        </G>
      ))}
      <Path d="M70 242 C75 248 77 251 77 254 A7 7 0 1 1 63 254 C63 251 65 248 70 242 Z" fill={white} />
      <Path
        d="M221 62 V78 M218 62 V67 Q218 70 221 70 Q224 70 224 67 V62 M231 62 Q227 66 231 71 V78"
        stroke={white}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d="M306 191 L309 189 Q312 192 315 189 L318 191 L321 195 L318 197 L317 196 V206 H307 V196 L306 197 L303 195 Z"
        fill={white}
      />
      {/* Finished tasks */}
      {moons.map(([x, y, r]) => (
        <G key={x}>
          <Circle cx={x} cy={y} r={r * 1.7} fill={colors.mint} opacity={0.16} />
          <Circle cx={x} cy={y} r={r} fill="url(#k-moon)" stroke={white} strokeWidth={2} />
          <Path
            d={`M${x - r * 0.4} ${y} l${r * 0.3} ${r * 0.3} l${r * 0.55} ${-r * 0.62}`}
            stroke={white}
            strokeWidth={r * 0.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </G>
      ))}
    </>
  );
}

// 4. Never on your own: the caregiver as one bright point, joined by lines of light to the
// office, a message, pay and papers, above the curve of the world.

// Lights of towns scattered just inside the lit edge of the world.
const townLights = [-17, -13, -10, -6.5, -3, 1, 4.5, 8, 11.5, 15].map((deg, i) => {
  const a = ((deg - 90) * Math.PI) / 180;
  const r = 672 - (i % 3) * 9;
  return { x: 160 + r * Math.cos(a), y: 980 + r * Math.sin(a), r: 1.1 + (i % 2) * 0.5, warm: i % 3 !== 1 };
});

const links: { x: number; y: number; bend: number }[] = [
  { x: 46, y: 86, bend: -30 },
  { x: 276, y: 70, bend: 30 },
  { x: 290, y: 226, bend: -26 },
  { x: 160, y: 30, bend: 0 },
  { x: 36, y: 240, bend: 26 },
];

function TeamBack() {
  return (
    <>
      <Stars
        points={[
          [8, 8, 1.2],
          [104, 30, 1],
          [160, -20, 1.1],
          [214, 36, 1],
          [330, 12, 1.3],
          [356, 150, 1],
          [-28, 160, 1.1],
          [120, 300, 1],
          [226, 310, 1],
        ]}
      />
      <Glow id="g-sky" x={160} y={170} r={220} color={colors.mint} strength={0.3} />
      {/* Faint far points, so the lines read as part of something larger */}
      <Path
        d="M-30 30 L46 86 L104 30 M276 70 L330 12 M290 226 L356 150 M36 240 L-28 160"
        stroke={white}
        strokeOpacity={0.14}
        strokeWidth={1}
        fill="none"
      />
      {/* The curve of the world, lit along its edge */}
      <Glow id="g-rim" x={160} y={330} r={220} color={colors.mint} strength={0.22} />
      <Circle cx={160} cy={980} r={680} fill="#0B403F" />
      <Circle cx={160} cy={980} r={680} stroke={colors.mint} strokeOpacity={0.7} strokeWidth={1.6} fill="none" />
      {/* The world below: lines of latitude, lights of towns, and something keeping watch above */}
      <Circle cx={160} cy={980} r={664} stroke={colors.mint} strokeOpacity={0.14} strokeWidth={1} fill="none" />
      <Circle cx={160} cy={980} r={644} stroke={colors.mint} strokeOpacity={0.08} strokeWidth={1} fill="none" />
      {townLights.map((t) => (
        <Spark key={t.x} x={t.x} y={t.y} r={t.r} color={t.warm ? '#FFD58A' : colors.mint} />
      ))}
      <Ellipse
        cx={160}
        cy={300}
        rx={236}
        ry={30}
        stroke={white}
        strokeOpacity={0.14}
        strokeWidth={1}
        strokeDasharray="2 7"
        fill="none"
      />
      <G transform="rotate(-12 330 286)">
        <Rect x={325} y={282} width={10} height={8} rx={2} fill={white} />
        <Rect x={311} y={283.5} width={12} height={5} rx={1} fill={colors.mint} />
        <Rect x={337} y={283.5} width={12} height={5} rx={1} fill={colors.mint} />
      </G>
    </>
  );
}

function TeamFront() {
  return (
    <>
      <Defs>
        <RadialGradient id="g-me" cx="36%" cy="28%" r="80%">
          <Stop offset="0" stopColor="#B4F7E0" />
          <Stop offset="0.45" stopColor="#22CFA8" />
          <Stop offset="1" stopColor="#0A7A63" />
        </RadialGradient>
      </Defs>
      {/* Lines of light */}
      {links.map((l) => {
        const d = `M160 170 Q${(160 + l.x) / 2 + l.bend} ${(170 + l.y) / 2 - l.bend} ${l.x} ${l.y}`;
        return (
          <G key={l.x}>
            <Path d={d} stroke={colors.mint} strokeOpacity={0.22} strokeWidth={7} strokeLinecap="round" fill="none" />
            <Path
              d={d}
              stroke={white}
              strokeOpacity={0.85}
              strokeWidth={1.6}
              strokeDasharray="2 8"
              strokeLinecap="round"
              fill="none"
            />
          </G>
        );
      })}
      {/* Messages on their way along each line */}
      {links.map((l) => {
        const cx = (160 + l.x) / 2 + l.bend;
        const cy = (170 + l.y) / 2 - l.bend;
        return (
          <G key={`b${l.x}${l.y}`}>
            <Circle
              cx={0.25 * 160 + 0.5 * cx + 0.25 * l.x}
              cy={0.25 * 170 + 0.5 * cy + 0.25 * l.y}
              r={8}
              fill={colors.mint}
              opacity={0.25}
            />
            <Circle
              cx={0.25 * 160 + 0.5 * cx + 0.25 * l.x}
              cy={0.25 * 170 + 0.5 * cy + 0.25 * l.y}
              r={3}
              fill={white}
            />
          </G>
        );
      })}
      {/* The four ends: office, message, pay, papers */}
      {links.map((l) => (
        <G key={`n${l.x}`}>
          <Circle cx={l.x} cy={l.y} r={40} fill={colors.mint} opacity={0.1} />
          <Circle cx={l.x} cy={l.y} r={28} fill="#11514E" stroke={colors.mint} strokeOpacity={0.8} strokeWidth={1.6} />
        </G>
      ))}
      {/* Office */}
      <Rect x={36} y={72} width={20} height={27} rx={3} fill={white} />
      {[77, 85].map((y) =>
        [40, 48].map((x) => <Rect key={`${x}${y}`} x={x} y={y} width={4.5} height={4.5} rx={1} fill={ink} />),
      )}
      <Rect x={43.5} y={92} width={5} height={7} fill={ink} />
      {/* Message */}
      <Path d="M266 80 L262 91 L276 82 Z" fill={white} />
      <Rect x={261} y={57} width={30} height={24} rx={10} fill={white} />
      {[269, 276, 283].map((x) => (
        <Circle key={x} cx={x} cy={69} r={2.2} fill={ink} />
      ))}
      {/* Pay */}
      <Circle cx={290} cy={226} r={14} fill={gold} />
      <Circle cx={290} cy={226} r={9} stroke={ink} strokeOpacity={0.45} strokeWidth={1.6} fill="none" />
      <Line x1={290} y1={220.5} x2={290} y2={231.5} stroke={ink} strokeWidth={2.4} strokeLinecap="round" />
      {/* Papers */}
      <Rect x={26} y={226} width={20} height={27} rx={4} fill={white} />
      <Path
        d="M30.5 240 l3.6 3.6 l7 -8"
        stroke={colors.teal}
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* The schedule */}
      <Rect x={149} y={19} width={22} height={21} rx={4.5} fill={white} />
      <Path d="M149 26 V23.5 A4.5 4.5 0 0 1 153.5 19 H166.5 A4.5 4.5 0 0 1 171 23.5 V26 Z" fill={colors.teal} />
      {[154, 160, 166].map((x) => (
        <Circle key={x} cx={x} cy={31} r={1.4} fill={ink} />
      ))}
      <Circle cx={154} cy={35.5} r={1.4} fill={colors.coral} />
      {/* Each one is awake and answering */}
      {links.map((l) => (
        <Circle
          key={`s${l.x}${l.y}`}
          cx={l.x + 20}
          cy={l.y - 20}
          r={5}
          fill={colors.mint}
          stroke="#072628"
          strokeWidth={2}
        />
      ))}
      <Sparkle x={228} y={150} s={5} opacity={0.7} />
      <Sparkle x={96} y={196} s={4} opacity={0.55} />
      <Sparkle x={214} y={262} s={4} color={gold} opacity={0.9} />
      <Circle
        cx={160}
        cy={170}
        r={64}
        stroke={white}
        strokeOpacity={0.4}
        strokeWidth={1.2}
        strokeDasharray="1 7"
        strokeLinecap="round"
        fill="none"
      />
      {/* The caregiver, at the centre */}
      <Circle cx={160} cy={170} r={72} fill={colors.mint} opacity={0.1} />
      <Circle cx={160} cy={170} r={56} fill={colors.mint} opacity={0.14} />
      <Circle cx={160} cy={170} r={42} fill="url(#g-me)" />
      <Circle cx={160} cy={170} r={42} stroke={white} strokeOpacity={0.55} strokeWidth={1.4} fill="none" />
      <Ellipse cx={144} cy={150} rx={8} ry={15} transform="rotate(38 144 150)" fill={white} opacity={0.3} />
      <Circle cx={160} cy={158} r={10} fill={white} />
      <Path d="M140 192 Q140 173 160 173 Q180 173 180 192 Z" fill={white} />
    </>
  );
}

const scenes: Record<SceneName, Record<SceneLayer, () => ReactElement>> = {
  day: { back: DayBack, front: DayFront },
  morning: { back: MorningBack, front: MorningFront },
  voice: { back: VoiceBack, front: VoiceFront },
  time: { back: TimeBack, front: TimeFront },
  clock: { back: ClockBack, front: ClockFront },
  care: { back: CareBack, front: CareFront },
  team: { back: TeamBack, front: TeamFront },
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

/**
 * The picture behind the title of a signed-in screen, drawn like the welcome slides so the inside
 * of the app looks like the door into it. The left side stays almost empty, because the title
 * sits there. `schedule` is the sunrise and the road with the day's visits; `visits` is the heart
 * with its finished tasks and the heartbeat.
 */
export function HeaderScene({ name }: { name: 'schedule' | 'visits' }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 220" preserveAspectRatio="xMaxYMin slice">
      <G transform="translate(0 -16)">{name === 'schedule' ? <ScheduleScene /> : <VisitsScene />}</G>
    </Svg>
  );
}

function ScheduleScene() {
  return (
    <>
      <Defs>
        <LinearGradient id="hs-far" x1="0" y1="52" x2="0" y2="92" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#167068" stopOpacity={1} />
          <Stop offset="1" stopColor="#167068" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id="hs-near" x1="0" y1="62" x2="0" y2="96" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#0A3A3A" stopOpacity={1} />
          <Stop offset="1" stopColor="#0A3A3A" stopOpacity={0} />
        </LinearGradient>
        <RadialGradient id="hs-sun" cx="40%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#FFFBEF" />
          <Stop offset="1" stopColor="#FFC56B" />
        </RadialGradient>
      </Defs>
      <Stars
        points={[
          [150, 14, 1],
          [186, 30, 1.1],
          [252, 12, 1],
          [128, 44, 0.9],
        ]}
      />
      <Glow id="hs-glow" x={212} y={58} r={78} color="#FFC56B" strength={0.42} />
      <Beams id="hs-rays" x={212} y={60} from={-165} to={-15} count={8} length={74} color="#FFE2B0" opacity={0.1} />
      <Circle cx={212} cy={60} r={20} fill="#FFE2B0" opacity={0.22} />
      <Circle cx={212} cy={60} r={14} fill="url(#hs-sun)" />
      <Cloud x={254} y={40} s={0.3} opacity={0.2} />
      <Cloud x={162} y={50} s={0.24} opacity={0.14} />
      <Path
        d="M236 24 q3 -3.5 6 0 q3 -3.5 6 0"
        stroke={white}
        strokeOpacity={0.55}
        strokeWidth={1.1}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M226 34 q2 -2.5 4 0 q2 -2.5 4 0"
        stroke={white}
        strokeOpacity={0.4}
        strokeWidth={1}
        strokeLinecap="round"
        fill="none"
      />
      {/* A low ridge that fades away at both ends, so it never meets the controls below */}
      <Path d="M118 92 Q150 60 186 68 Q214 76 240 60 Q268 46 304 92 Z" fill="url(#hs-far)" />
      <Pine x={252} y={60} h={7} fill="#0E4F4B" />
      <Pine x={260} y={62} h={5} fill="#0E4F4B" />
      <Path d="M130 96 Q170 70 206 78 Q236 84 258 72 Q280 66 296 96 Z" fill="url(#hs-near)" />
      <Pin id="hs-p2" x={176} y={72} s={0.2} from="#B4F7E0" to="#0B8F73" />
      <Pin id="hs-p1" x={236} y={80} s={0.27} from="#FFD3C2" to={colors.coral} tick />
      <Sparkle x={272} y={66} s={3} color="#FFE2B0" opacity={0.8} />
    </>
  );
}

function VisitsScene() {
  const beat = 'M120 82 H178 l5 -9 l6 19 l6 -31 l7 36 l5 -15 H236 l4 -6 l5 12 l4 -6 H300';
  return (
    <>
      <Defs>
        <RadialGradient id="hv-heart" cx="34%" cy="26%" r="90%">
          <Stop offset="0" stopColor="#FFE1D6" />
          <Stop offset="0.45" stopColor={colors.coral} />
          <Stop offset="1" stopColor="#B9503A" />
        </RadialGradient>
        <RadialGradient id="hv-moon" cx="35%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#B4F7E0" />
          <Stop offset="1" stopColor="#0B8F73" />
        </RadialGradient>
        <LinearGradient id="hv-beat" x1="120" y1="0" x2="300" y2="0" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.mint} stopOpacity={0} />
          <Stop offset="0.3" stopColor={colors.mint} stopOpacity={1} />
          <Stop offset="0.75" stopColor={colors.mint} stopOpacity={1} />
          <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Stars
        points={[
          [146, 14, 1],
          [176, 34, 1.1],
          [262, 12, 1],
          [128, 50, 0.9],
        ]}
      />
      <Glow id="hv-glow" x={212} y={46} r={76} color={colors.coral} strength={0.4} />
      <Beams id="hv-rays" x={212} y={46} from={0} to={330} count={12} length={70} color="#FFD3C2" opacity={0.06} />
      <Circle cx={212} cy={46} r={36} stroke={white} strokeOpacity={0.12} strokeWidth={1} fill="none" />
      <Ellipse
        cx={212}
        cy={48}
        rx={52}
        ry={18}
        transform="rotate(-16 212 48)"
        stroke={white}
        strokeOpacity={0.32}
        strokeWidth={1}
        strokeDasharray="2 5"
        strokeLinecap="round"
        fill="none"
      />
      <Path d={heart(212, 47, 19)} fill="url(#hv-heart)" />
      <Path d={heart(212, 47, 19)} stroke={white} strokeOpacity={0.55} strokeWidth={1} fill="none" />
      <Path
        d="M204.5 46 l5.2 5.2 l9.8 -11.4"
        stroke={white}
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {(
        [
          [164, 60, 5.5],
          [258, 30, 5],
          [256, 64, 6],
        ] as const
      ).map(([x, y, r]) => (
        <G key={x}>
          <Circle cx={x} cy={y} r={r * 1.7} fill={colors.mint} opacity={0.16} />
          <Circle cx={x} cy={y} r={r} fill="url(#hv-moon)" stroke={white} strokeWidth={1.1} />
          <Path
            d={`M${x - r * 0.4} ${y} l${r * 0.3} ${r * 0.3} l${r * 0.55} ${-r * 0.62}`}
            stroke={white}
            strokeWidth={r * 0.24}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </G>
      ))}
      <Path
        d={beat}
        stroke="url(#hv-beat)"
        strokeOpacity={0.3}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d={beat}
        stroke="url(#hv-beat)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Sparkle x={178} y={22} s={4} color={gold} opacity={0.95} />
    </>
  );
}
