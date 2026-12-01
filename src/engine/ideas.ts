// "Neue Ideen": ATELIER tries combinations by itself and suggests looks you have never worn or saved.
import type { Item, Slot } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { generate, CLOTHING_SLOTS, type EngineCtx, type Look } from './outfit';

const coreKey = (ids: string[], byId: Map<string, Item>) =>
  ids.filter((id) => CLOTHING_SLOTS.includes(SUB[byId.get(id)?.sub ?? '']?.slot as Slot)).sort().join('|');

export function freshIdeas(
  ctx: Omit<EngineCtx, 'occasion'>,
  history: { itemIds: string[] }[],
  saved: { slots: Partial<Record<Slot, string>> }[],
  n = 4,
): Look[] {
  const byId = new Map(ctx.items.map((i) => [i.id, i]));
  const seen = new Set([...history.map((h) => coreKey(h.itemIds, byId)), ...saved.map((s) => coreKey(Object.values(s.slots).filter(Boolean) as string[], byId))]);
  const out: Look[] = [];
  const occasions = ['daily', 'date', 'office', 'weekend', 'restaurant', 'cafe', 'evening'];
  occasions.forEach((occasion, k) => {
    const r = generate({ ...ctx, occasion, variant: 'bold', count: 3, seed: (ctx.seed ?? 1) + k * 17 });
    for (const l of r.looks) {
      const key = coreKey(Object.values(l.slots).filter(Boolean) as string[], byId);
      if (!key || seen.has(key) || l.score < 75) continue;
      seen.add(key);
      out.push(l);
      break;
    }
  });
  return out.sort((a, b) => b.score - a.score).slice(0, n);
}
