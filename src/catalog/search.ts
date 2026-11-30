import type { Item } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { PERFUMES } from './perfumes';
import { CARE, CLOTHING } from './products';
import { detectActives } from '../engine/grooming';

export type Draft = Partial<Item> & { _label: string; _source: string; _imageUrl?: string };

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9% ]/g, ' ').replace(/\s+/g, ' ').trim();

function score(hay: string, q: string) {
  const h = norm(hay), words = norm(q).split(' ').filter(Boolean);
  if (!words.length) return 0;
  let s = 0;
  for (const w of words) { if (h.includes(w)) s += w.length >= 3 ? 2 : 1; else return 0; }
  if (h.startsWith(words[0])) s += 1;
  return s;
}

export function perfumeDraft(p: (typeof PERFUMES)[number]): Draft {
  return {
    _label: `${p.brand} ${p.name} ${p.conc}`, _source: 'Katalog',
    group: 'fragrance', sub: 'perfume', name: `${p.name} ${p.conc}`.trim(), brand: p.brand, colors: [], source: 'catalog',
    seasons: p.seasons,
    fragrance: { concentration: p.conc, family: p.family, top: p.top, heart: p.heart, base: p.base, characters: p.ch, effects: p.effects, notesSource: 'catalog' },
    unconfirmed: ['fragrance.notes'],
  };
}

export function careDraft(c: (typeof CARE)[number]): Draft {
  const g = SUB[c.sub]?.group ?? 'face';
  const d: Draft = { _label: `${c.brand} ${c.name}`, _source: 'Katalog', group: g, sub: c.sub, name: c.name, brand: c.brand, colors: [], source: 'catalog' };
  if (g === 'deo') d.deo = { scent: c.scent, antiperspirant: c.antiperspirant || c.sub === 'antiperspirant', line: c.line, deoType: c.sub === 'deo_spray' ? 'spray' : c.sub === 'roll_on' ? 'roll-on' : c.sub === 'deo_stick' ? 'stick' : c.sub === 'body_spray' ? 'body-spray' : undefined };
  else d.careInfo = { actives: c.actives ?? detectActives(c.name), when: c.when, usage: c.usage, volumeMl: c.ml };
  return d;
}

export function clothingDraft(c: (typeof CLOTHING)[number]): Draft {
  return { _label: `${c.brand} ${c.name}`, _source: 'Katalog', group: SUB[c.sub].group, sub: c.sub, name: c.name, brand: c.brand, colors: [c.color], material: c.material, fit: (c.fit as any) || undefined, source: 'catalog', unconfirmed: ['colors'] };
}

export function searchCatalog(q: string, limit = 12): Draft[] {
  if (norm(q).length < 2) return [];
  const res: [number, Draft][] = [];
  for (const p of PERFUMES) { const s = score(`${p.brand} ${p.name} ${p.conc} ${p.conc === 'EdP' ? 'eau de parfum' : p.conc === 'EdT' ? 'eau de toilette' : ''}`, q); if (s) res.push([s + 1, perfumeDraft(p)]); }
  for (const c of CARE) { const s = score(`${c.brand} ${c.name} ${SUB[c.sub]?.de}`, q); if (s) res.push([s, careDraft(c)]); }
  for (const c of CLOTHING) { const s = score(`${c.brand} ${c.name} ${SUB[c.sub]?.de}`, q); if (s) res.push([s, clothingDraft(c)]); }
  return res.sort((a, b) => b[0] - a[0]).slice(0, limit).map(([, d]) => d);
}
