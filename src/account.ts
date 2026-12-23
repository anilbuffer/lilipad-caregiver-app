import 'expo-sqlite/localStorage/install';

const KEY = 'lilipad.server';

/** The agency server number typed on this phone, or '' if none has been saved yet. */
export function getServer() {
  try {
    return globalThis.localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveServer(number: string) {
  try {
    globalThis.localStorage.setItem(KEY, number);
  } catch {
    // Not saved: the app will ask for the server number again next time.
  }
}

/** Usernames are the first and last name run together in small letters: "John Doe" gives "johndoe". */
export function usernameFor(fullName: string) {
  return fullName
    .split(',')[0]
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}
