// Personal learning: feedback and wear log adjust transparent, editable preferences.
import type { FeedbackTag, Item, Slot } from '../lib/types';
import { db, today, uid, setSetting, getSetting } from '../lib/db';
import { updateLearned } from '../lib/settings';
import { pairKey } from '../lib/colors';
import { SUB } from '../lib/taxonomy';

export const FEEDBACK: { id: FeedbackTag; de: string; tone: 'pos' | 'neg' | 'info' }[] = [
  { id: 'like', de: 'Gefällt mir', tone: 'pos' },
  { id: 'dislike', de: 'Gefällt mir nicht', tone: 'neg' },
  { id: 'would_wear', de: 'Würde ich tragen', tone: 'pos' },
  { id: 'too_loud', de: 'Zu auffällig', tone: 'neg' },
  { id: 'too_boring', de: 'Zu langweilig', tone: 'neg' },
  { id: 'too_formal', de: 'Zu formell', tone: 'neg' },
  { id: 'too_sporty', de: 'Zu sportlich', tone: 'neg' },
  { id: 'too_warm', de: 'Zu warm', tone: 'neg' },
  { id: 'too_cold', de: 'Zu kalt', tone: 'neg' },
  { id: 'uncomfortable', de: 'Unbequem', tone: 'neg' },
  { id: 'bad_fit', de: 'Falsche Passform', tone: 'neg' },
  { id: 'bad_colors', de: 'Farben passen nicht', tone: 'neg' },
  { id: 'bad_fragrance', de: 'Parfüm unpassend', tone: 'neg' },
  { id: 'bad_jewelry', de: 'Schmuck unpassend', tone: 'neg' },
  { id: 'scent_strong', de: 'Duft zu intensiv', tone: 'neg' },
  { id: 'scent_weak', de: 'Duft zu schwach', tone: 'neg' },
];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export async function giveFeedback(slots: Partial<Record<Slot, string>>, tags: FeedbackTag[], occasion: string, items: Item[]) {
  const ids = Object.values(slots).filter(Boolean) as string[];
  await db.feedback.put({ id: uid(), date: today(), itemIds: ids, occasion, tags, createdAt: Date.now() });
  const byId = new Map(items.map((i) => [i.id, i]));
  const clothing = (['base', 'mid', 'jacket', 'coat', 'bottom', 'shoes'] as Slot[]).map((s) => slots[s]).filter(Boolean).map((id) => byId.get(id!)).filter(Boolean) as Item[];
  await updateLearned((l) => {
    const bump = (id: string | undefined, d: number) => { if (id) l.items[id] = clamp((l.items[id] ?? 0) + d, -5, 5); };
    for (const t of tags) {
      if (t === 'like' || t === 'would_wear') clothing.forEach((i) => bump(i.id, 0.5));
      if (t === 'dislike') clothing.forEach((i) => bump(i.id, -0.5));
      if (t === 'too_warm') l.warmthOffset = clamp(l.warmthOffset - 1, -6, 6);
      if (t === 'too_cold') l.warmthOffset = clamp(l.warmthOffset + 1, -6, 6);
      if (t === 'too_formal') l.formality[occasion] = clamp((l.formality[occasion] ?? 0) - 0.3, -1.5, 1.5);
      if (t === 'too_sporty') l.formality[occasion] = clamp((l.formality[occasion] ?? 0) + 0.3, -1.5, 1.5);
      if (t === 'scent_strong') l.sprayOffset = clamp(l.sprayOffset - 1, -2, 2);
      if (t === 'scent_weak') l.sprayOffset = clamp(l.sprayOffset + 1, -2, 2);
      if (t === 'bad_fragrance') bump(slots.fragrance, -1);
      if (t === 'bad_jewelry') { bump(slots.wrist, -0.5); }
      if (t === 'uncomfortable' || t === 'bad_fit') clothing.forEach((i) => { l.subs[i.sub] = clamp((l.subs[i.sub] ?? 0) - 0.2, -3, 3); });
      if (t === 'bad_colors' || t === 'like' || t === 'too_loud') {
        const d = t === 'like' ? 1 : -1.5;
        const cols = [...new Set(clothing.map((i) => i.colors[0]).filter(Boolean))];
        for (let a = 0; a < cols.length; a++) for (let b = a + 1; b < cols.length; b++) {
          const k = pairKey(cols[a], cols[b]);
          l.colorPairs[k] = clamp((l.colorPairs[k] ?? 0) + d, -10, 10);
        }
      }
    }
  });
}

/** Log a worn look: wear count, last worn, wear diary, status stays available. */
export async function markWorn(slots: Partial<Record<Slot, string>>, opts: { occasion?: string; score?: number; date?: string; weather?: { t?: number; code?: number; place?: string }; photoId?: string; outfitId?: string } = {}) {
  const date = opts.date ?? today();
  const ids = [...new Set(Object.values(slots).filter(Boolean) as string[])];
  await db.transaction('rw', db.items, db.wear, db.settings, async () => {
    for (const id of ids) {
      const it = await db.items.get(id);
      if (!it) continue;
      it.wearCount = (it.wearCount ?? 0) + 1;
      if (!it.lastWorn || it.lastWorn < date) it.lastWorn = date;
      it.updatedAt = Date.now();
      await db.items.put(it);
    }
    await db.wear.put({ id: uid(), date, itemIds: ids, occasion: opts.occasion, score: opts.score, weather: opts.weather, photoId: opts.photoId, outfitId: opts.outfitId, createdAt: Date.now() });
    await setSetting('dirtySince', (await getSetting<number | null>('dirtySince', null)) ?? Date.now());
  });
}

export function learnedSummary(l: { warmthOffset: number; sprayOffset: number; formality: Record<string, number>; items: Record<string, number>; colorPairs: Record<string, number>; subs: Record<string, number> }, items: Item[]) {
  const out: { key: string; text: string }[] = [];
  if (l.warmthOffset) out.push({ key: 'warmthOffset', text: l.warmthOffset > 0 ? `Du frierst schneller: ${l.warmthOffset} °C wärmer anziehen.` : `Dir wird schnell warm: ${-l.warmthOffset} °C leichter anziehen.` });
  if (l.sprayOffset) out.push({ key: 'sprayOffset', text: `Sprühstösse ${l.sprayOffset > 0 ? '+' : ''}${l.sprayOffset}.` });
  for (const [o, v] of Object.entries(l.formality)) if (v) out.push({ key: `formality.${o}`, text: `${o}: ${v > 0 ? 'etwas formeller' : 'etwas lässiger'} (${v.toFixed(1)}).` });
  const byId = new Map(items.map((i) => [i.id, i]));
  for (const [id, v] of Object.entries(l.items)) if (Math.abs(v) >= 1 && byId.get(id)) out.push({ key: `items.${id}`, text: `${byId.get(id)!.name}: ${v > 0 ? 'magst du' : 'eher nicht'} (${v > 0 ? '+' : ''}${v.toFixed(1)}).` });
  for (const [k, v] of Object.entries(l.colorPairs)) if (Math.abs(v) >= 1) out.push({ key: `colorPairs.${k}`, text: `Farbpaar ${k.replace('|', ' + ')}: ${v > 0 ? 'gern' : 'lieber nicht'}.` });
  for (const [k, v] of Object.entries(l.subs)) if (Math.abs(v) >= 0.4) out.push({ key: `subs.${k}`, text: `${SUB[k]?.de ?? k}: ${v > 0 ? 'bevorzugt' : 'seltener vorschlagen'}.` });
  return out;
}
