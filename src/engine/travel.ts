// Travel & capsule wardrobe: packs from the real wardrobe, plans daily looks, adds scent and care.
import type { DayWeather, Item, Slot } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { harmony, isNeutralish } from '../lib/colors';
import { ctxFromDay } from '../lib/weather';
import { evaluate, generate, type EngineCtx, warmOf } from './outfit';
import { recommendFragrance } from './fragrance';
import { recommendDeo } from './deo';

export const ACTIVITIES = [
  { id: 'beach', de: 'Strand', occ: 'beach' },
  { id: 'family', de: 'Familie', occ: 'leisure' },
  { id: 'restaurant', de: 'Restaurants', occ: 'restaurant' },
  { id: 'date', de: 'Dates', occ: 'date' },
  { id: 'gym', de: 'Gym', occ: 'gym' },
  { id: 'business', de: 'Business', occ: 'business_casual' },
  { id: 'nightlife', de: 'Nightlife', occ: 'evening' },
  { id: 'city', de: 'Sightseeing', occ: 'weekend' },
  { id: 'wedding', de: 'Hochzeit', occ: 'wedding' },
  { id: 'hiking', de: 'Wandern', occ: 'leisure' },
];

export interface TripInput {
  days: DayWeather[];
  start: string;
  end: string;
  activities: string[];
  luggage: 'carry_on' | 'checked';
  laundry: boolean;
  dresscode?: string;
}

export interface TripPlan {
  itemIds: string[];
  days: { date: string; occasion: string; slots: Partial<Record<Slot, string>>; score: number }[];
  extras: string[];
  notes: string[];
  scents: string[];
  care: string[];
}

const nDays = (a: string, b: string) => Math.max(1, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000) + 1);

export function planTrip(input: TripInput, ctx: Omit<EngineCtx, 'occasion'>): TripPlan {
  const n = nDays(input.start, input.end);
  const temps = input.days.map((d) => (d.feelsMax + d.feelsMin) / 2);
  const avgT = temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : 18;
  const minT = input.days.length ? Math.min(...input.days.map((d) => d.feelsMin)) : avgT - 5;
  const maxT = input.days.length ? Math.max(...input.days.map((d) => d.feelsMax)) : avgT + 5;
  const humid = input.days.reduce((a, d) => a + (d.humidity ?? 60), 0) / Math.max(1, input.days.length);
  const rainyDays = input.days.filter((d) => (d.precipProb ?? 0) >= 50 || d.precip >= 2).length;
  const cycle = input.laundry ? Math.min(n, 7) : n;
  const notes: string[] = [];

  // activities -> occasions rotation
  const acts = input.activities.length ? input.activities : ['city'];
  const occs = acts.map((a) => ACTIVITIES.find((x) => x.id === a)?.occ ?? 'weekend');
  const daytime = occs.filter((o) => !['restaurant', 'date', 'evening', 'wedding'].includes(o));
  const evening = occs.filter((o) => ['restaurant', 'date', 'evening', 'wedding'].includes(o));

  // plan days by generating against the full wardrobe, then reuse pieces (capsule effect)
  const used = new Map<string, number>();
  const days: TripPlan['days'] = [];
  const dates = Array.from({ length: n }, (_, i) => {
    const d = new Date(input.start + 'T12:00:00'); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10);
  });
  const outfitsNeeded = Math.min(n, cycle);
  for (let i = 0; i < n; i++) {
    const day = input.days.find((d) => d.date === dates[i]) ?? input.days[i % Math.max(1, input.days.length)];
    const occ = i % 2 === 1 && evening.length ? evening[(i >> 1) % evening.length] : daytime.length ? daytime[i % daytime.length] : occs[i % occs.length];
    const wx = ctxFromDay(day, ['restaurant', 'date', 'evening'].includes(occ), 'forecast');
    if (i >= outfitsNeeded) {
      // laundry cycle: repeat earlier outfit
      const prev = days[i % outfitsNeeded];
      days.push({ date: dates[i], occasion: prev.occasion, slots: prev.slots, score: prev.score });
      continue;
    }
    // prefer pieces already packed (capsule): pin a packed bottom and shoes when possible
    const packedBottoms = [...used.keys()].filter((id) => SUB[ctx.items.find((x) => x.id === id)?.sub || '']?.slot === 'bottom');
    const packedShoes = [...used.keys()].filter((id) => SUB[ctx.items.find((x) => x.id === id)?.sub || '']?.slot === 'shoes');
    const maxBottoms = Math.max(2, Math.min(5, Math.ceil(outfitsNeeded / 3)));
    const maxShoes = input.luggage === 'carry_on' ? 2 : 3;
    const pin: string[] = [];
    if (packedBottoms.length >= maxBottoms) pin.push(packedBottoms[i % packedBottoms.length]);
    if (packedShoes.length >= maxShoes) pin.push(packedShoes[i % packedShoes.length]);
    let res = generate({ ...ctx, occasion: occ, weather: wx, pinned: pin, seed: (ctx.seed ?? 3) + i * 31, count: 1, recent: Object.fromEntries([...used.entries()].map(([id, c]) => [id, c > 1 ? 1 : 3])) });
    if (!res.looks.length && pin.length) res = generate({ ...ctx, occasion: occ, weather: wx, seed: (ctx.seed ?? 3) + i * 31, count: 1 });
    const look = res.looks[0];
    if (!look) continue;
    for (const [s, id] of Object.entries(look.slots)) if (id && !['fragrance', 'deo'].includes(s)) used.set(id, (used.get(id) ?? 0) + 1);
    days.push({ date: dates[i], occasion: occ, slots: look.slots, score: look.score });
  }

  // outer layer for the coldest evening
  const items = ctx.items;
  const coldEvening = upperNeed(minT);
  const packedUpper = [...used.keys()].map((id) => items.find((x) => x.id === id)!).filter(Boolean);
  if (minT < 16 && !packedUpper.some((i) => ['jacket', 'coat'].includes(SUB[i.sub]?.slot ?? '') && warmOf(i) >= 2)) {
    const jacket = items.filter((i) => ['jacket', 'coat'].includes(SUB[i.sub]?.slot ?? '') && ['available', 'wearing'].includes(i.status))
      .sort((a, b) => Math.abs(warmOf(a) - coldEvening) - Math.abs(warmOf(b) - coldEvening))[0];
    if (jacket) { used.set(jacket.id, 1); notes.push(`Für kühle Abende (${Math.round(minT)} °C) kommt ${jacket.name} mit.`); }
  }

  // scent & deo & care
  const perfumes = items.filter((i) => i.group === 'fragrance' && i.sub === 'perfume' && ['available', 'low'].includes(i.status));
  const dayCtx = { feels: avgT, max: maxT, min: minT, rain: rainyDays > n / 2, precipProb: 0, wind: 10, humidity: humid, uv: 6, source: 'forecast' as const };
  const dayScent = recommendFragrance(perfumes, { weather: dayCtx, occasion: daytime[0] ?? 'leisure' })[0];
  const eveScent = evening.length ? recommendFragrance(perfumes.filter((p) => p.id !== dayScent?.item.id), { weather: { ...dayCtx, feels: (avgT + minT) / 2 }, occasion: evening[0] })[0] : undefined;
  const scents = [dayScent, eveScent].filter(Boolean).map((s) => s!.item.id);
  const deos = items.filter((i) => i.group === 'deo' && ['available', 'low'].includes(i.status));
  const deo = recommendDeo(deos, dayScent?.item, { hot: avgT >= 25 })[0];
  const careItems = items.filter((i) => ['face', 'hair', 'styling', 'body'].includes(i.group) && ['available', 'low'].includes(i.status));
  const careIds = [
    ...careItems.filter((i) => ['cleanser', 'moisturizer', 'spf'].includes(i.sub)),
    ...careItems.filter((i) => ['shampoo', 'conditioner'].includes(i.sub)).slice(0, 1),
    ...careItems.filter((i) => i.group === 'styling').slice(0, 1),
    ...careItems.filter((i) => ['shower_gel', 'shaving'].includes(i.sub)).slice(0, 1),
  ].map((i) => i.id);
  if (deo) careIds.push(deo.item.id);

  // extras (generic essentials not tracked as items)
  const extras = [
    `${cycle + 1}× Unterwäsche`, `${cycle + 1}× Socken`,
    ...(occs.includes('beach') ? ['Badehose', 'Strandtuch', 'Sonnenbrille'] : []),
    ...(occs.includes('gym') ? ['Trainingsshirt und Shorts', 'Sportschuhe'] : []),
    ...(rainyDays ? ['Regenschirm oder leichte Regenjacke'] : []),
    'Ladekabel und Adapter', 'Reisepass oder ID', 'Kleiner Kulturbeutel',
  ];
  if (input.luggage === 'carry_on') notes.push('Handgepäck: Flüssigkeiten in Behältern bis 100 ml in einem 1-Liter-Beutel. Zürich erlaubt an den neuen CT-Scannern seit 26.06.2026 bis 2 l, am Rückflughafen gilt evtl. wieder 100 ml.');
  const bigBottles = [...scents, ...careIds].map((id) => items.find((x) => x.id === id)).filter((i) => i && (i.fragrance?.sizeMl ?? i.careInfo?.volumeMl ?? i.deo?.volumeMl ?? 0) > 100);
  if (input.luggage === 'carry_on' && bigBottles.length) notes.push(`Über 100 ml: ${bigBottles.map((i) => i!.name).join(', ')}. Umfüllen in Reiseflakon oder Reisegrösse kaufen.`);
  if (avgT >= 26) notes.push(`Durchschnittlich ${Math.round(avgT)} °C${humid >= 70 ? ' bei hoher Luftfeuchte' : ''}: Leinen, Baumwolle, helle Farben, Antitranspirant.`);
  if (rainyDays) notes.push(`${rainyDays} von ${n} Tagen mit Regenrisiko.`);
  if (input.laundry && n > 7) notes.push('Mit Waschmöglichkeit reicht eine Woche Outfits, die Liste wiederholt sich.');

  return { itemIds: [...used.keys()], days, extras, notes, scents, care: [...new Set(careIds)] };
}

function upperNeed(t: number) {
  return Math.max(1, Math.min(8.5, 1 + (24 - t) * 0.28)) - 1;
}

/** Capsule quality: how many good combos the packed clothing creates. */
export function capsuleStats(ids: string[], items: Item[]) {
  const pack = ids.map((id) => items.find((i) => i.id === id)).filter(Boolean) as Item[];
  const tops = pack.filter((i) => ['base', 'mid'].includes(SUB[i.sub]?.slot ?? ''));
  const bottoms = pack.filter((i) => SUB[i.sub]?.slot === 'bottom');
  const shoes = pack.filter((i) => SUB[i.sub]?.slot === 'shoes');
  let combos = 0;
  for (const t of tops) for (const b of bottoms) for (const s of shoes) if (harmony([t.colors[0], b.colors[0], s.colors[0]]).score >= 80) combos++;
  const neutral = pack.filter((i) => isNeutralish(i.colors[0])).length;
  return { pieces: pack.length, combos, neutralShare: pack.length ? neutral / pack.length : 0 };
}
export { evaluate };
