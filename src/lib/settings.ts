import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSetting, setSetting } from './db';
import type { Learned, Profile, Currency } from './types';

// Style preferences only. Personal identifiers (height, wrist, city) never live in the code.
export const DEFAULT_PROFILE: Profile = {
  styles: ['modern_old_money', 'quiet_luxury', 'smart_casual', 'minimal_street', 'european', 'contemporary', 'business_casual', 'modern_classic', 'monochrome', 'clean'],
  colors: ['black', 'white', 'offwhite', 'grey', 'anthracite', 'beige', 'cream', 'navy', 'brown', 'olive'],
  avoidColors: [],
  rules: { alwaysNecklace: true, oneOnLeftWrist: true, rightWristFree: true, silver: true, noLogos: true, maxAccessories: 4 },
  hair: { part: 'middle', natural: true, simple: true },
  experiment: 35,
};

export const DEFAULT_LEARNED: Learned = { warmthOffset: 0, sprayOffset: 0, formality: {}, items: {}, colorPairs: {}, subs: {} };

export interface Prefs {
  theme: 'system' | 'light' | 'dark';
  lang: 'de' | 'en';
  tempUnit: 'C' | 'F';
  currency: Currency;
  autoLockMin: number;
  claudeUrl: string;
}
export const DEFAULT_PREFS: Prefs = { theme: 'system', lang: 'de', tempUnit: 'C', currency: 'CHF', autoLockMin: 3, claudeUrl: 'https://claude.ai/new' };

export function useSetting<T>(key: string, fallback: T): T {
  const v = useLiveQuery(() => db.settings.get(key).then((r) => r?.value as T | undefined), [key]);
  return (v ?? fallback) as T;
}
/** Returns undefined while loading (useful to avoid flashes). */
export function useSettingRaw<T>(key: string): T | null | undefined {
  return useLiveQuery(() => db.settings.get(key).then((r) => (r ? (r.value as T) : null)), [key]);
}

export const useProfile = () => {
  const p = useSetting<Profile>('profile', DEFAULT_PROFILE);
  return { ...DEFAULT_PROFILE, ...p, rules: { ...DEFAULT_PROFILE.rules, ...(p.rules || {}) }, hair: { ...DEFAULT_PROFILE.hair, ...(p.hair || {}) } };
};
export const usePrefs = () => ({ ...DEFAULT_PREFS, ...useSetting<Partial<Prefs>>('prefs', {}) });
export const useLearned = () => ({ ...DEFAULT_LEARNED, ...useSetting<Partial<Learned>>('learned', {}) });

export async function loadProfile(): Promise<Profile> {
  const p = await getSetting<Partial<Profile>>('profile', {});
  return { ...DEFAULT_PROFILE, ...p, rules: { ...DEFAULT_PROFILE.rules, ...(p.rules || {}) }, hair: { ...DEFAULT_PROFILE.hair, ...(p.hair || {}) } } as Profile;
}
export async function loadLearned(): Promise<Learned> {
  return { ...DEFAULT_LEARNED, ...(await getSetting<Partial<Learned>>('learned', {})) };
}
export async function updatePrefs(patch: Partial<Prefs>) {
  await setSetting('prefs', { ...(await getSetting<Partial<Prefs>>('prefs', {})), ...patch });
}
export async function updateProfile(patch: Partial<Profile>) {
  await setSetting('profile', { ...(await loadProfile()), ...patch });
}
export async function updateLearned(fn: (l: Learned) => void) {
  const l = await loadLearned();
  fn(l);
  await setSetting('learned', l);
}

/** Startprofil-Code: JSON (optionally prefixed "ATELIER-PROFIL:"), imported in onboarding / settings. */
export function parseProfileCode(text: string): { profile: Partial<Profile>; home?: { name: string; lat: number; lon: number; country?: string } } | null {
  try {
    const raw = text.trim().replace(/^ATELIER-PROFIL:\s*/i, '');
    const j = JSON.parse(raw);
    if (!j || typeof j !== 'object' || !j.profile) return null;
    return j;
  } catch {
    return null;
  }
}
