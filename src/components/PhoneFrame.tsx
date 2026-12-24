import { createElement, useState, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/** A browser window wider than this is a desktop or a tablet, not a phone. */
const WIDE = 520;

const onWeb = Platform.OS === 'web';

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
    createElement(
      'div',
      {
        style: {
          width: 390,
          height: 'min(844px, calc(100vh - 72px))',
          borderRadius: 46,
          padding: 9,
          boxSizing: 'content-box',
          background: '#061A1B',
          boxShadow: '0 40px 90px -20px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08)',
        },
      },
      createElement('iframe', {
        src: start,
        title: 'LiliPad OS caregiver app',
        style: { width: '100%', height: '100%', border: 0, borderRadius: 38, display: 'block', background: '#0B3B3C' },
      }),
    ),
    createElement(
      'div',
      { style: { color: 'rgba(255,255,255,0.6)', fontSize: 12, letterSpacing: 0.4 } },
      'LiliPad OS · Caregiver app · phone preview',
    ),
  );
}
