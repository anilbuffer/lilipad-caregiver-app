import 'expo-sqlite/localStorage/install';

const KEY = 'lilipad.onboardingSeen';

/** True once the caregiver has finished or skipped the welcome slides on this phone. */
export function hasSeenOnboarding() {
  try {
    return globalThis.localStorage.getItem(KEY) === '1';
  } catch {
    // If storage can't be read, show the slides again rather than fail.
    return false;
  }
}

export function markOnboardingSeen() {
  try {
    globalThis.localStorage.setItem(KEY, '1');
  } catch {
    // Not saved: the slides will show once more on the next start.
  }
}
