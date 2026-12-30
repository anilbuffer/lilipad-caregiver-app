// Colors, fonts and shapes taken from the LiliPad OS web portal design guide.

export const colors = {
  teal: '#0EA383',
  tealPressed: '#0B8F73',
  tealDark: '#0B7F67',
  tealSoft: '#E6F6F1',
  tealRow: '#F1FAF6',
  header: '#0B3B3C',
  headerActive: '#134F4F',
  mint: '#5EE0B5',
  coral: '#F28C6F',
  cream: '#F7F3EC',
  // The flat page colour behind every card.
  page: '#F7F4EE',
  white: '#FFFFFF',
  border: '#E7E3DA',
  line: '#F2EEE7',
  fill: '#FBF9F5',
  text: '#102A2B',
  body: '#36494A',
  secondary: '#667877',
  empty: '#9AA8A6',
  danger: '#DC2626',
  dangerPressed: '#B91C1C',
} as const;

export const pageGradient = {
  colors: ['#FFFFFF', '#F7F3EC', '#EDF6F0'] as const,
  locations: [0, 0.42, 1] as const,
  start: { x: 0.2, y: 0 },
  end: { x: 0.8, y: 1 },
};

export type Tone = 'green' | 'amber' | 'red' | 'blue' | 'grey' | 'teal' | 'purple';

export const tones: Record<Tone, { bg: string; fg: string; edge: string }> = {
  green: { bg: '#ECFDF5', fg: '#047857', edge: '#10B981' },
  amber: { bg: '#FFFBEB', fg: '#B45309', edge: '#F59E0B' },
  red: { bg: '#FEF2F2', fg: '#B91C1C', edge: '#EF4444' },
  blue: { bg: '#EFF6FF', fg: '#1D4ED8', edge: '#3B82F6' },
  grey: { bg: '#F1F5F9', fg: '#475569', edge: '#94A3B8' },
  teal: { bg: '#E6F6F1', fg: '#0B7F67', edge: '#0EA383' },
  purple: { bg: '#F5F3FF', fg: '#6D28D9', edge: '#8B5CF6' },
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

/** The dark teal bar at the top of every signed-in screen. */
export const headerGradient = {
  colors: ['#0F5A55', '#0B3B3C', '#082C2E'] as const,
  locations: [0, 0.55, 1] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
};

// The phone's own scale (Material body 14 / caption 12, close to iOS subhead and footnote): 14 to
// read, 12 for a second line, 11 for small print, 18 for a screen title. Kept compact so more fits on one screen. Nothing below 11.
export const type = {
  pageTitle: 18,
  cardTitle: 14,
  body: 13,
  helper: 12,
  label: 11,
  bigNumber: 18,
} as const;

export const radius = { card: 18, control: 12, tag: 999 } as const;
export const space = { gap: 12, card: 13, page: 16 } as const;
// 44 is the smallest a control may be; smaller chips reach it with a wider touch area.
export const touch = 44;

// Soft, teal-tinted shadows: a tight one for the edge and a wide one for depth.
export const shadow = {
  card: '0 1px 2px rgba(11,59,60,0.04), 0 10px 24px -10px rgba(11,59,60,0.10)',
  lift: '0 2px 6px rgba(11,59,60,0.06), 0 22px 48px rgba(11,59,60,0.14)',
  teal: '0 8px 20px rgba(14,163,131,0.32)',
  dark: '0 8px 20px rgba(11,59,60,0.28)',
} as const;

/**
 * Hides the browser's own black focus outline. A zero width alone is not enough: browsers ignore
 * the width while the outline style is their default one, so the style is set too.
 */
export const noOutline = { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent' } as const;
