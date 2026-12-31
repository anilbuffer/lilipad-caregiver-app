import type { ReactNode } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Rect } from 'react-native-svg';

import type { LanguageCode } from '@/language';

/** A simple round flag for the language list. Drawn here because flag emoji do not show on every device. */
export function Flag({ code, size = 36 }: { code: LanguageCode; size?: number }) {
  const clip = `flag-${code}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        <ClipPath id={clip}>
          <Circle cx={18} cy={18} r={18} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clip})`}>{art[code]}</G>
      <Circle cx={18} cy={18} r={17.5} stroke="rgba(15,23,42,0.1)" strokeWidth={1} fill="none" />
    </Svg>
  );
}

const stripes = Array.from({ length: 7 }, (_, i) => i);

const art: Record<LanguageCode, ReactNode> = {
  en: (
    <>
      <Rect width={36} height={36} fill="#FFFFFF" />
      {stripes.map((i) => (
        <Rect key={i} y={(i * 2 * 36) / 13} width={36} height={36 / 13} fill="#B22234" />
      ))}
      <Rect width={18} height={(7 * 36) / 13} fill="#3C3B6E" />
      {[5, 10, 15].map((y) => [4, 9, 14].map((x) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.1} fill="#FFFFFF" />))}
    </>
  ),
  es: (
    <>
      <Rect width={36} height={36} fill="#C60B1E" />
      <Rect y={9} width={36} height={18} fill="#FFC400" />
    </>
  ),
};
