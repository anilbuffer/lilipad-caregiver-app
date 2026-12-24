import { createElement, useState, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/** A browser window wider than this is a desktop or a tablet, not a phone. */
const WIDE = 520;

const onWeb = Platform.OS === 'web';

// The phone is always drawn at this size, and the whole of it is scaled to fit the window. Its
// shape never changes, so the app inside is never squeezed or stretched.
const PHONE_WIDTH = 390;
const PHONE_HEIGHT = 844;
/** The dark edge around the screen. */
const BEZEL = 9;
const FRAME_WIDTH = PHONE_WIDTH + BEZEL * 2;
const FRAME_HEIGHT = PHONE_HEIGHT + BEZEL * 2;
/** Room kept clear around the phone: the caption underneath, and a little air at the sides. */
const ROOM_Y = 76;
const ROOM_X = 32;

/** How much the phone is scaled to fit the window: never above 1, in steps of a thousandth. */
const fitScale = () =>
  onWeb
    ? Math.max(
        0.3,
        Math.round(
          Math.min(1, (window.innerHeight - ROOM_Y) / FRAME_HEIGHT, (window.innerWidth - ROOM_X) / FRAME_WIDTH) * 1000,
        ) / 1000,
      )
    : 1;

function subscribe(change: () => void) {
  if (!onWeb) return () => {};
  window.addEventListener('resize', change);
  return () => window.removeEventListener('resize', change);
}

/** True in a wide browser window, unless this page is already the one inside the phone frame. */
const isWide = () => onWeb && window.self === window.top && window.innerWidth > WIDE;

/**
 * Whether the app should be shown inside a phone frame: only on the web, and only in a window too
 * wide to be a phone. On a real phone, and in the phone app, this is always false.
 */
export function useWideWeb() {
  return useSyncExternalStore(subscribe, isWide, () => false);
}

/**
 * The app at phone size in the middle of a wide browser window. The app runs inside a frame of its
 * own, so the tab bar, the sheets and every screen measure a phone, exactly as they do on one.
 */
export function PhoneFrame() {
  // The page that was asked for opens inside the phone.
  const [start] = useState(() => window.location.href);
  const scale = useSyncExternalStore(subscribe, fitScale, () => 1);

  return createElement(
    'div',
    {
      style: {
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
        background: 'radial-gradient(120% 90% at 50% 0%, #14504C 0%, #0B3B3C 45%, #072324 100%)',
        fontFamily: 'Inter_500Medium, system-ui, sans-serif',
      },
    },
    // This box takes the room the scaled phone needs, so the caption sits right under it.
    createElement(
      'div',
      { style: { width: FRAME_WIDTH * scale, height: FRAME_HEIGHT * scale, flexShrink: 0 } },
      createElement(
        'div',
        {
          style: {
            width: PHONE_WIDTH,
            height: PHONE_HEIGHT,
            borderRadius: 46,
            padding: BEZEL,
            boxSizing: 'content-box',
            background: '#061A1B',
            boxShadow: '0 40px 90px -20px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08)',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          },
        },
        createElement('iframe', {
          src: start,
          title: 'LiliPad OS caregiver app',
          style: {
            width: PHONE_WIDTH,
            height: PHONE_HEIGHT,
            border: 0,
            borderRadius: 38,
            display: 'block',
            background: '#0B3B3C',
          },
        }),
      ),
    ),
    createElement(
      'div',
      { style: { color: 'rgba(255,255,255,0.6)', fontSize: 12, letterSpacing: 0.4, whiteSpace: 'nowrap' } },
      'LiliPad OS · Caregiver app · phone preview',
    ),
  );
}
