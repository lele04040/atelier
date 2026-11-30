// Central text management. German is the source language; English entries translate German keys.
// Untranslated strings fall back to German (see FEATURES.md: EN is partial, PT/FR/ES prepared).
let lang: 'de' | 'en' = 'de';
export const setLang = (l: 'de' | 'en') => { lang = l; };
export const getLang = () => lang;

const EN: Record<string, string> = {
  Heute: 'Today', Garderobe: 'Wardrobe', Scan: 'Scan', Stylist: 'Stylist', Profil: 'Profile',
  'Look des Tages': 'Look of the day', Alternativen: 'Alternatives', Getragen: 'Worn', 'Neu mischen': 'Shuffle',
  Speichern: 'Save', Abbrechen: 'Cancel', Löschen: 'Delete', Bearbeiten: 'Edit', Suchen: 'Search', Fertig: 'Done',
  'Parfüm des Tages': 'Fragrance of the day', 'Passendes Deo': 'Matching deodorant', Anlass: 'Occasion', Stil: 'Style',
  Wetter: 'Weather', Reisen: 'Travel', Kalender: 'Calendar', Entdecken: 'Discover', Statistik: 'Analytics', Wäsche: 'Laundry',
  Einstellungen: 'Settings', Anleitung: 'Guide', Pflege: 'Grooming', 'Outfit Studio': 'Outfit Studio', 'Fragrance Studio': 'Fragrance Studio',
  Sicherung: 'Backup', 'Warum es funktioniert': 'Why it works', 'Besser machen': 'Improve', Wirkung: 'Effect',
};

export function t(s: string): string {
  return lang === 'en' ? EN[s] ?? s : s;
}

export const LOCALES = { de: 'de-CH', en: 'en-GB' } as const;
export const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(iso + 'T12:00:00').toLocaleDateString(LOCALES[lang], opts);
export const fmtMoney = (v: number | undefined, cur = 'CHF') =>
  v === undefined || Number.isNaN(v) ? '' : new Intl.NumberFormat(LOCALES[lang], { style: 'currency', currency: cur, maximumFractionDigits: v % 1 ? 2 : 0 }).format(v);
export const fmtTemp = (c: number | undefined, unit: 'C' | 'F' = 'C') =>
  c === undefined || Number.isNaN(c) ? '–' : unit === 'F' ? `${Math.round(c * 1.8 + 32)}°` : `${Math.round(c)}°`;
