import Dexie, { type Table } from 'dexie';
import type { Feedback, Item, Outfit, Place, Plan, Routine, StoredImage, Trip, WearEntry } from './types';

export interface SettingRow {
  key: string;
  value: unknown;
}

export class AtelierDB extends Dexie {
  items!: Table<Item, string>;
  images!: Table<StoredImage, string>;
  outfits!: Table<Outfit, string>;
  wear!: Table<WearEntry, string>;
  plans!: Table<Plan, string>;
  feedback!: Table<Feedback, string>;
  places!: Table<Place, string>;
  trips!: Table<Trip, string>;
  routines!: Table<Routine, string>;
  settings!: Table<SettingRow, string>;

  constructor(name = 'atelier') {
    super(name);
    // Version 1 schema. Add new versions below with .upgrade() for migrations (see DATA_MODEL.md).
    this.version(1).stores({
      items: 'id, group, sub, status, favorite, updatedAt, lastWorn, barcode, demo, *colors',
      images: 'id, kind',
      outfits: 'id, createdAt, favorite, occasion, demo',
      wear: 'id, date, outfitId, demo',
      plans: 'id, date',
      feedback: 'id, date',
      places: 'id, name, isHome',
      trips: 'id, start',
      routines: 'id, kind',
      settings: 'key',
    });
  }
}

export const SCHEMA_VERSION = 1;
export let db = new AtelierDB();
/** Tests swap in a fresh database. */
export function useDatabase(next: AtelierDB) {
  db = next;
}

export const uid = () =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`).replace(/-/g, '').slice(0, 16);

export const today = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
export const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return today(d);
};
export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86400000);

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key);
  return (row?.value as T) ?? fallback;
}
export async function setSetting(key: string, value: unknown) {
  await db.settings.put({ key, value });
}

export async function saveImage(blob: Blob, kind: StoredImage['kind'], w?: number, h?: number) {
  const id = uid();
  await db.images.put({ id, blob, kind, w, h, createdAt: Date.now() });
  return id;
}

export async function putItem(item: Item) {
  item.updatedAt = Date.now();
  await db.items.put(item);
  await setSetting('dirtySince', (await getSetting<number | null>('dirtySince', null)) ?? Date.now());
  return item.id;
}

export async function deleteItem(id: string) {
  const it = await db.items.get(id);
  if (!it) return;
  const imgs = [it.imageId, it.cutoutId, it.thumbId].filter(Boolean) as string[];
  await db.transaction('rw', db.items, db.images, async () => {
    await db.items.delete(id);
    await db.images.bulkDelete(imgs);
  });
}

/** Ask the browser to keep our data (iOS grants heuristically, mostly for home-screen apps). */
export async function requestPersistence(): Promise<boolean | null> {
  try {
    if (!navigator.storage?.persist) return null;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}
