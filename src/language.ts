import 'expo-sqlite/localStorage/install';

const KEY = 'lilipad.language';

export type LanguageCode = 'en' | 'es' | 'fr' | 'de' | 'ar' | 'pt';

/** Each language is shown under its own name, so a caregiver can find it without reading English. */
export const languages: { code: LanguageCode; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'ar', name: 'العربية' },
  { code: 'pt', name: 'Português' },
];

/** The language picked on this phone. English until one is picked. */
export function getLanguage(): LanguageCode {
  try {
    const saved = globalThis.localStorage.getItem(KEY);
    return languages.find((l) => l.code === saved)?.code ?? 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(code: LanguageCode) {
  try {
    globalThis.localStorage.setItem(KEY, code);
  } catch {
    // Not saved: the picker will show English again next time.
  }
}
