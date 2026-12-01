import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll } from 'vitest';
import { db } from '../src/lib/db';
import { loadDemo } from '../src/lib/demo';
import type { Item, Profile } from '../src/lib/types';
import { DEFAULT_LEARNED, DEFAULT_PROFILE } from '../src/lib/settings';
import { generate, evaluate, alternatives, type EngineCtx } from '../src/engine/outfit';
import { recommendFragrance, sprayCount } from '../src/engine/fragrance';
import { deoCompat } from '../src/engine/deo';
import { buildRoutines, detectActives } from '../src/engine/grooming';
import { planTrip } from '../src/engine/travel';
import { answer } from '../src/engine/assistant';
import { parseText, parseShopLink } from '../src/scan/parse';
import { WEATHER_PRESETS } from '../src/lib/weather';
import { SUB } from '../src/lib/taxonomy';
import { gapAnalysis } from '../src/engine/discover';

let items: Item[] = [];
const profile: Profile = { ...DEFAULT_PROFILE, styles: ['modern_old_money', 'quiet_luxury', 'smart_casual'], colors: ['black', 'white', 'navy', 'beige', 'grey'], rules: { ...DEFAULT_PROFILE.rules, alwaysNecklace: true }, hair: { part: 'middle', natural: true, simple: true }, build: 'sportlich' };
const ctx = (over: Partial<EngineCtx> = {}): EngineCtx => ({ items, profile, learned: DEFAULT_LEARNED, occasion: 'daily', weather: WEATHER_PRESETS.autumn, seed: 7, count: 3, ...over });
const byId = (id?: string) => items.find((i) => i.id === id)!;
const slotIds = (l: { slots: Record<string, string | undefined> }) => Object.values(l.slots).filter(Boolean) as string[];

beforeAll(async () => {
  await db.items.clear();
  await loadDemo();
  items = await db.items.toArray();
});

describe('Look engine', () => {
  it('handles an empty wardrobe without inventing pieces', () => {
    const r = generate({ ...ctx(), items: [] });
    expect(r.looks).toHaveLength(0);
    expect(r.missing).toEqual(['Oberteile', 'Hosen', 'Schuhe']);
  });

  it('only uses existing, available items', () => {
    const laundry = items.find((i) => i.sub === 'suit_trousers')!;
    const withLaundry = items.map((i) => (i.id === laundry.id ? { ...i, status: 'laundry' as const } : i));
    for (const occasion of ['daily', 'office', 'date', 'leisure', 'restaurant']) {
      const r = generate({ ...ctx({ occasion }), items: withLaundry, count: 3 });
      expect(r.looks.length).toBeGreaterThan(0);
      for (const l of r.looks) for (const id of slotIds(l)) {
        const it = withLaundry.find((i) => i.id === id);
        expect(it, `unknown id ${id}`).toBeTruthy();
        expect(['available', 'wearing', 'low']).toContain(it!.status);
      }
    }
  });

  it('keeps heavy layers away in heat and adds warmth in cold', () => {
    const hot = generate(ctx({ weather: WEATHER_PRESETS.brazil })).looks;
    expect(hot.length).toBeGreaterThan(0);
    for (const l of hot) {
      expect(l.slots.coat).toBeUndefined();
      expect(l.slots.mid ? SUB[byId(l.slots.mid).sub].id : 'none').not.toMatch(/turtleneck|crewneck|mockneck/);
    }
    for (const cold of generate(ctx({ weather: WEATHER_PRESETS.winter })).looks) {
      expect(cold.slots.coat || cold.slots.jacket).toBeTruthy();
      expect(cold.breakdown.weather).toBeGreaterThan(80);
    }
    expect(generate(ctx({ weather: WEATHER_PRESETS.winter, count: 4 })).looks.some((l) => l.slots.mid)).toBe(true);
  });

  it('always adds the cross necklace and never two things on the left wrist', () => {
    for (const occasion of ['office', 'cafe', 'date', 'gala', 'leisure']) {
      const l = generate(ctx({ occasion })).looks[0];
      if (!l) continue;
      expect(byId(l.slots.neck!).sub).toBe('cross_necklace');
      const wrist = [l.slots.wrist].filter(Boolean);
      expect(wrist.length).toBeLessThanOrEqual(1);
    }
    expect(byId(generate(ctx({ occasion: 'office' })).looks[0].slots.wrist!).group).toBe('watch');
    expect(byId(generate(ctx({ occasion: 'cafe' })).looks[0].slots.wrist!).group).toBe('jewelry');
  });

  it('hides the necklace under a turtleneck and shows it with a tee', () => {
    const turtle = items.find((i) => i.sub === 'turtleneck')!;
    const l = generate(ctx({ pinned: [turtle.id], weather: WEATHER_PRESETS.winter })).looks[0];
    expect(l.necklace?.visible).toBe(false);
    const tee = items.find((i) => i.sub === 'tee')!;
    const l2 = generate(ctx({ pinned: [tee.id], weather: WEATHER_PRESETS.summer, occasion: 'cafe' })).looks[0];
    expect(l2.necklace?.visible).toBe(true);
  });

  it('never puts a collared shirt under a turtleneck', () => {
    for (const w of ['winter', 'autumn'] as const) for (const occasion of ['daily', 'office', 'date']) for (const l of generate(ctx({ occasion, weather: WEATHER_PRESETS[w], count: 4 })).looks) {
      if (l.slots.mid && ['turtleneck', 'mockneck'].includes(byId(l.slots.mid).sub) && l.slots.base) expect(byId(l.slots.base).sub).toMatch(/^tee|longsleeve|henley|thermal/);
    }
  });

  it('avoids suede in the rain', () => {
    for (const l of generate(ctx({ weather: WEATHER_PRESETS.rain, count: 4 })).looks) {
      for (const id of slotIds(l)) expect(byId(id).material ?? '').not.toMatch(/Wildleder/);
    }
  });

  it('respects pinned items and supports single-slot swaps', () => {
    const mcq = items.find((i) => i.brand === 'Alexander McQueen')!;
    const l = generate(ctx({ pinned: [mcq.id] })).looks[0];
    expect(l.slots.shoes).toBe(mcq.id);
    const alts = alternatives(l, 'bottom', ctx());
    expect(alts.length).toBeGreaterThan(0);
    for (const a of alts) { expect(a.look.slots.shoes).toBe(mcq.id); expect(a.look.slots.bottom).not.toBe(l.slots.bottom); }
  });

  it('scores between 0 and 100 with reasons and works without weather', () => {
    const l = generate(ctx({ weather: null })).looks[0];
    expect(l.score).toBeGreaterThan(50);
    expect(l.score).toBeLessThanOrEqual(100);
    expect(l.reasons.length).toBeGreaterThan(0);
    const again = evaluate(l.slots, ctx({ weather: null }));
    expect(Math.abs(again.score - l.score)).toBeLessThan(3);
  });

  it('prefers a saved favourite combination and explains it', () => {
    const trousers = items.find((i) => i.sub === 'suit_trousers')!;
    const sneakers = items.find((i) => i.brand === 'Alexander McQueen')!;
    const favoriteCombos = [{ name: 'Black Tailoring', ids: [trousers.id, sneakers.id] }];
    const looks = generate(ctx({ favoriteCombos, weather: WEATHER_PRESETS.spring, count: 3 })).looks;
    expect(looks.some((l) => l.slots.bottom === trousers.id && l.slots.shoes === sneakers.id)).toBe(true);
    const fav = looks.find((l) => l.slots.bottom === trousers.id && l.slots.shoes === sneakers.id)!;
    expect(fav.reasons[0]).toMatch(/Lieblingskombi/);
  });

  it('All Black mode only uses black or charcoal clothing', () => {
    const l = generate(ctx({ style: 'all_black', weather: WEATHER_PRESETS.autumn })).looks[0];
    if (l) for (const s of ['base', 'mid', 'jacket', 'coat', 'bottom', 'shoes'] as const) if (l.slots[s]) expect(['black', 'anthracite']).toContain(byId(l.slots[s]).colors[0]);
  });
});

describe('Fragrance & deodorant', () => {
  it('prefers fresh scents in heat and warm scents in cold', () => {
    const perf = items.filter((i) => i.group === 'fragrance');
    const hot = recommendFragrance(perf, { weather: WEATHER_PRESETS.brazil, occasion: 'leisure' })[0];
    expect(hot.item.fragrance!.characters).toEqual(expect.arrayContaining(['aquatisch']));
    const cold = recommendFragrance(perf, { weather: WEATHER_PRESETS.winter, occasion: 'date' })[0];
    expect(cold.item.name).toMatch(/Stronger With You/);
  });
  it('keeps sprays conservative at the office and skips perfume at the gym', () => {
    const edp = items.find((i) => i.fragrance?.concentration === 'EdP')!;
    expect(sprayCount(edp, { occasion: 'office', weather: WEATHER_PRESETS.autumn })).toBeLessThanOrEqual(2);
    expect(recommendFragrance(items, { occasion: 'gym' })).toHaveLength(0);
  });
  it('rates fragrance-free deodorant as universal and two strong scents as poor', () => {
    const perf = items.find((i) => i.name.startsWith('Stronger'))!;
    const neutral = items.find((i) => i.deo?.scent === 'neutral')!;
    expect(deoCompat(neutral, perf).score).toBe(100);
    const body: Item = { ...neutral, id: 'x', sub: 'body_spray', deo: { scent: 'strong', characters: ['frisch', 'aquatisch'] } };
    expect(deoCompat(body, perf).score).toBeLessThan(40);
  });
});

describe('Grooming routines', () => {
  it('splits conflicting actives and keeps SPF in the morning', () => {
    const care = items.filter((i) => ['face', 'hair', 'styling', 'body', 'deo'].includes(i.group));
    const aha: Item = { ...care[0], id: 'aha', group: 'face', sub: 'toner', name: 'Glycolic Acid 7% Exfoliating Toner', careInfo: { actives: ['aha'], when: 'PM' } };
    const vitc: Item = { ...care[0], id: 'vitc', group: 'face', sub: 'serum', name: 'Vitamin C Suspension 23%', careInfo: { actives: ['vitc'], when: 'AM' } };
    const r = buildRoutines([...care, aha, vitc]);
    const am = r.find((x) => x.id === 'am')!, pm = r.find((x) => x.id === 'pm')!;
    const ids = (x: typeof am) => x.steps.map((s) => s.item.id);
    expect(am.steps[am.steps.length - 1].item.sub).toBe('spf');
    expect(ids(pm)).not.toContain(items.find((i) => i.sub === 'spf')!.id);
    expect(ids(pm)).toContain(items.find((i) => i.name.startsWith('Retinol'))!.id);
    expect(ids(pm)).not.toContain('aha');
    expect(r.find((x) => x.id === 'pm_acid')!.steps.map((s) => s.item.id)).toContain('aha');
    expect(ids(am)).toContain('vitc');
    expect(ids(am)).not.toContain(items.find((i) => i.name.startsWith('Niacinamide'))!.id);
  });
  it('detects actives from product text', () => {
    expect(detectActives('The Ordinary Niacinamide 10% + Zinc 1%')).toEqual(expect.arrayContaining(['niacinamide', 'zinc']));
    expect(detectActives('AHA 30% + BHA 2% Peeling Solution')).toEqual(expect.arrayContaining(['aha', 'bha']));
  });
});

describe('Travel', () => {
  it('packs light for a hot destination and plans every day', () => {
    const days = Array.from({ length: 7 }, (_, i) => ({ date: `2027-03-0${i + 1}`, tMax: 31, tMin: 25, feelsMax: 35, feelsMin: 28, precip: 3, precipProb: 45, wind: 18, humidity: 80, uv: 11, code: 2 }));
    const p = planTrip({ days, start: '2027-03-01', end: '2027-03-07', activities: ['beach', 'restaurant', 'date'], luggage: 'carry_on', laundry: false }, { items, profile, learned: DEFAULT_LEARNED, seed: 3 });
    expect(p.days).toHaveLength(7);
    for (const id of p.itemIds) expect(['coat']).not.toContain(SUB[byId(id).sub].slot);
    expect(p.notes.join(' ')).toMatch(/100 ml/);
    expect(p.scents.length).toBeGreaterThan(0);
  });
});

describe('Assistant, parsing, discovery', () => {
  it('answers perfume questions with owned perfumes only', () => {
    const r = answer('Welches Parfüm passt zu 30 Grad?', { items, profile, learned: DEFAULT_LEARNED });
    expect(r.items?.length).toBeGreaterThan(0);
    for (const it of r.items!) expect(items.some((i) => i.id === it.id)).toBe(true);
  });
  it('combines named items ("Air Force mit schwarzer Anzugshose")', () => {
    const r = answer('Kombiniere meine Air Force mit meiner schwarzen Anzugshose', { items, profile, learned: DEFAULT_LEARNED, weather: WEATHER_PRESETS.spring });
    const l = r.looks![0];
    expect(byId(l.slots.shoes!).name).toMatch(/Air Force/);
    expect(byId(l.slots.bottom!).sub).toBe('suit_trousers');
  });
  it('parses labels and shop links', () => {
    const t = parseText('DIOR SAUVAGE Eau de Parfum 100 ml 3.4 FL.OZ');
    expect(t.brand).toBe('Dior'); expect(t.concentration).toBe('EdP'); expect(t.ml).toBe(100);
    const m = parseText('80% Baumwolle 20% Polyester Grösse: M');
    expect(m.materials).toEqual([{ name: 'Baumwolle', pct: 80 }, { name: 'Polyester', pct: 20 }]);
    const l = parseShopLink('https://www.zalando.ch/nike-sportswear-air-force-1-07-sneaker-low-white-ni112o0k1-a11.html')!;
    expect(l.retailer).toBe('Zalando'); expect(l.color).toBe('white'); expect(l.sub).toBe('sneaker_leather');
  });
  it('suggests gaps that are not already owned', () => {
    const g = gapAnalysis(items, profile.colors);
    for (const x of g) expect(items.some((i) => i.sub === x.sub && i.colors[0] === x.color)).toBe(false);
  });
});

describe('Real images', () => {
  it('builds a precise web image search and a CORS proxy url', async () => {
    const { webImageSearchUrl, proxied } = await import('../src/scan/images');
    const u = webImageSearchUrl({ name: 'Oversized Sneaker', brand: 'Alexander McQueen', colors: ['white'], sub: 'sneaker_minimal', group: 'shoes' });
    expect(decodeURIComponent(u)).toContain('Alexander McQueen Oversized Sneaker Weiss');
    expect(u).toContain('tbm=isch');
    expect(proxied('https://images.example.com/a b.jpg')).toContain('wsrv.nl/?url=https%3A%2F%2Fimages.example.com%2Fa%20b.jpg');
  });
});

describe('New ideas', () => {
  it('suggests only combinations that were never worn or saved', async () => {
    const { freshIdeas } = await import('../src/engine/ideas');
    const first = freshIdeas({ items, profile, learned: DEFAULT_LEARNED, weather: WEATHER_PRESETS.autumn, seed: 5 }, [], []);
    expect(first.length).toBeGreaterThan(0);
    const worn = first.map((l) => ({ itemIds: Object.values(l.slots).filter(Boolean) as string[] }));
    const second = freshIdeas({ items, profile, learned: DEFAULT_LEARNED, weather: WEATHER_PRESETS.autumn, seed: 5 }, worn, []);
    const key = (l: any) => ['base', 'mid', 'jacket', 'coat', 'bottom', 'shoes'].map((s) => l.slots[s] ?? '').join('|');
    for (const l of second) expect(first.map(key)).not.toContain(key(l));
  });
});
