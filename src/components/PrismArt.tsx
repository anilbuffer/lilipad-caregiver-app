import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

// The surface behind the language and sign-in screens, cut like a prism: flat facets, each one a
// slightly different shade of the same mint.

type Point = [number, number];
const at = (points: Point[]) => points.map((p) => p.join(',')).join(' ');

const W = 360;
const H = 780;
const COLS = 4;
const ROWS = 8;
/** A fixed "random" number from 0 to 1, so the facets are the same on every phone and every visit. */
const chance = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const mix = (from: number[], to: number[], t: number) =>
  `rgb(${from.map((c, i) => Math.round(c + (to[i] - c) * t)).join(',')})`;

// Mint at the top, almost white from the form down, so the words always sit on a calm surface.
const facets = (() => {
  const corner = (c: number, r: number): Point => [
    (c / COLS) * W + (c === 0 || c === COLS ? 0 : (chance(c, r) - 0.5) * 62),
    (r / ROWS) * H + (r === 0 || r === ROWS ? 0 : (chance(r + 9, c) - 0.5) * 62),
  ];
  const list: { points: string; fill: string }[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const [a, b, d, e] = [corner(c, r), corner(c + 1, r), corner(c + 1, r + 1), corner(c, r + 1)];
      const halves: Point[][] = (r + c) % 2 ? [[a, b, d], [a, d, e]] : [[a, b, e], [b, d, e]]; // prettier-ignore
      halves.forEach((h, i) => {
        const y = (h[0][1] + h[1][1] + h[2][1]) / 3 / H;
        const depth = Math.min(1, y / 0.52);
        const shift = (chance(c * 3 + i, r * 5 + 2) - 0.5) * (0.42 - 0.3 * depth);
        const t = Math.max(0, Math.min(1, depth + shift));
        list.push({ points: at(h), fill: mix([184, 233, 217], [249, 253, 251], t) });
      });
    }
  }
  return list;
})();

/**
 * The faceted surface behind a whole screen. `formTop` is where the words and boxes start: from a
 * little above it a soft white mist comes in over the facets, slowly, so there is never a line
 * between the picture and the form.
 */
export function PrismSurface({ formTop }: { formTop: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        {/* The thin line in its own color closes the hairline gaps between neighbors. */}
        {facets.map((f) => (
          <Polygon key={f.points} points={f.points} fill={f.fill} stroke={f.fill} strokeWidth={0.7} />
        ))}
      </Svg>
      <LinearGradient
        colors={[
          'rgba(255,255,255,0)',
          'rgba(255,255,255,0.12)',
          'rgba(255,255,255,0.4)',
          'rgba(255,255,255,0.68)',
          'rgba(255,255,255,0.8)',
        ]}
        locations={[0, 0.25, 0.5, 0.75, 1]}
        style={[styles.mist, { top: formTop - 150 }]}
      />
      <View style={[styles.mistRest, { top: formTop + 90 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  mist: { position: 'absolute', left: 0, right: 0, height: 240 },
  // The mist, at the strength the gradient ended with, down to the bottom of the screen.
  mistRest: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.8)' },
});
