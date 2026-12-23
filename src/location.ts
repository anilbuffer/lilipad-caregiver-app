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
