import * as Location from 'expo-location';

/** True when the phone already lets the app see its location while the app is open. */
export async function locationAllowed() {
  try {
    return (await Location.getForegroundPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Shows the phone's own "allow location?" question and reports the answer. */
export async function askForLocation() {
  try {
    const answer = await Location.requestForegroundPermissionsAsync();
    return { granted: answer.granted, canAskAgain: answer.canAskAgain };
  } catch {
    return { granted: false, canAskAgain: true };
  }
}

/** A reading of where the phone is, or the reason there is none. */
export type Reading =
  { ok: true; latitude: number; longitude: number; accuracy: number | null } | { ok: false; why: string };

/**
 * Reads the phone's position once, for the visit record. It never throws and never hangs: with
 * location off, or no fix within a few seconds, it says why instead, so clocking out is not stuck.
 */
export async function readPlace(timeoutMs = 8000): Promise<Reading> {
  if (!(await locationAllowed())) return { ok: false, why: 'Location was off' };
  try {
    const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs));
    const fix =
      (await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }), late])) ??
      // Indoors a fresh fix can take too long: a reading from the last few minutes still counts.
      (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 }));
    if (!fix) return { ok: false, why: 'No location signal' };
    return { ok: true, latitude: fix.coords.latitude, longitude: fix.coords.longitude, accuracy: fix.coords.accuracy };
  } catch {
    return { ok: false, why: 'No location signal' };
  }
}
