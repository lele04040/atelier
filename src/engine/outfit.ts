// Complete Look Engine: generates and scores full looks from the REAL inventory only.
import type { Item, Learned, Profile, Slot } from '../lib/types';
import { SUB, USABLE, materialWarmth } from '../lib/taxonomy';
import { COLOR, harmony, isNeutralish, pairKey } from '../lib/colors';
import type { WeatherCtx } from '../lib/weather';
import { OCC, STYLE, type Occasion, type StyleMode, type Variant } from './occasions';
import { recommendFragrance } from './fragrance';
import { recommendDeo } from './deo';

export const CLOTHING_SLOTS: Slot[] = ['base', 'mid', 'jacket', 'coat', 'bottom', 'shoes'];
export const ACC_SLOTS: Slot[] = ['neck', 'wrist', 'belt', 'scarf', 'head', 'eyes', 'gloves', 'bag', 'ring'];
export const SLOT_ORDER: Slot[] = ['coat', 'jacket', 'mid', 'base', 'bottom', 'shoes', 'neck', 'wrist', 'ring', 'belt', 'scarf', 'head', 'eyes', 'gloves', 'bag', 'fragrance', 'deo'];
export const SLOT_LABEL: Partial<Record<Slot, string>> = {
  base: 'Oberteil', mid: 'Strick / Layer', jacket: 'Jacke', coat: 'Mantel', bottom: 'Hose', shoes: 'Schuhe',
  neck: 'Kette', wrist: 'Linkes Handgelenk', ring: 'Ring', belt: 'Gürtel', scarf: 'Schal', head: 'Kopf', eyes: 'Brille',
  gloves: 'Handschuhe', bag: 'Tasche', fragrance: 'Parfüm', deo: 'Deo',
};

export type Crit =
  | 'color' | 'elegance' | 'style' | 'occasion' | 'weather' | 'silhouette' | 'material'
  | 'accessories' | 'fragrance' | 'deo' | 'versatility' | 'prefs';
export const CRIT_LABEL: Record<Crit, string> = {
  color: 'Farbharmonie', elegance: 'Eleganz', style: 'Stilkonformität', occasion: 'Anlass', weather: 'Wetter',
  silhouette: 'Silhouette', material: 'Material', accessories: 'Accessoires', fragrance: 'Parfüm', deo: 'Deo',
  versatility: 'Vielseitigkeit', prefs: 'Deine Vorlieben',
};
const WEIGHTS: Record<Crit, number> = {
  color: 0.16, occasion: 0.14, weather: 0.14, style: 0.12, elegance: 0.08, silhouette: 0.07, accessories: 0.07,
  material: 0.06, fragrance: 0.05, prefs: 0.05, deo: 0.03, versatility: 0.03,
};

export interface EngineCtx {
  items: Item[];
  profile: Profile;
  learned: Learned;
  occasion: string;
  style?: string;
  weather?: WeatherCtx | null;
  pinned?: string[];
  exclude?: string[];
  variant?: Variant;
  seed?: number;
  recent?: Record<string, number>; // item id -> days since worn (0 today, 1 yesterday)
  count?: number;
  favoriteCombos?: { name: string; ids: string[] }[]; // saved favourite combinations
  effect?: string;
}

export interface Look {
  slots: Partial<Record<Slot, string>>;
  score: number;
  breakdown: Partial<Record<Crit, number>>;
  reasons: string[];
  improvements: string[];
  warnings: string[];
  effect: string;
  title: string;
  occasion: string;
  style?: string;
  variant?: Variant;
  necklace?: { visible: boolean; note: string };
  wrist?: { kind: 'watch' | 'bracelet' | 'none'; note: string };
  scent?: { id: string; sprays: number; placement: string; reasons: string[]; score: number };
  deoPick?: { id: string; reason: string; score: number };
  grooming: string[];
  weatherNote?: string;
}

// ---------- helpers ----------
export function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const seedFrom = (s: string) => [...s].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261);

const slotOf = (it: Item): Slot => SUB[it.sub]?.slot ?? 'none';
export const formOf = (it: Item) => {
  let f = it.formality ?? SUB[it.sub]?.formality ?? 3;
  if (it.formality === undefined && /kaschmir|cashmere|seide|silk/i.test(it.material || '')) f += 0.2;
  if (it.formality === undefined && it.hasLogo) f -= 0.3;
  return f;
};
export const warmOf = (it?: Item | null) => (it ? it.warmth ?? Math.max(0, (SUB[it.sub]?.warmth ?? 0) + (['mid', 'coat', 'jacket', 'base', 'bottom'].includes(slotOf(it)) ? materialWarmth(it.material) : 0)) : 0);
const tagsOf = (it: Item) => {
  const t = new Set([...(SUB[it.sub]?.tags || []), ...(it.tags || [])]);
  if (/kaschmir|cashmere|merino|seide|silk/i.test(it.material || '')) { t.add('quiet_luxury'); t.add('old_money'); }
  if (it.hasLogo) { t.delete('quiet_luxury'); t.delete('old_money'); }
  return t;
};
const colorOf = (it?: Item | null) => it?.colors?.[0];
const isSuede = (it: Item) => it.sub === 'suede_jacket' || /wildleder|suede|velours/i.test(it.material || '');
const isWhiteSneaker = (it?: Item | null) => !!it && SUB[it.sub]?.shape === 'sneaker' && ['white', 'offwhite', 'cream'].includes(colorOf(it) || '');
const HIDES_BASE = new Set(['crewneck', 'turtleneck', 'mockneck', 'vneck_knit', 'halfzip', 'quarterzip', 'sweatshirt', 'hoodie']);
const TAILORED = new Set(['blazer', 'sport_coat']);
const DRESSY_COATS = new Set(['wool_coat', 'chesterfield', 'trench', 'winter_coat']);
const TEE_LIKE = new Set(['tee', 'tee_muscle', 'tee_oversized', 'tee_vneck', 'longsleeve', 'thermal', 'henley', 'sport_tee']);
const NECK_KNITS = new Set(['turtleneck', 'mockneck', 'hoodie', 'zip_hoodie', 'sweatshirt']);
const SHORT_TOPS = new Set(['polo', 'polo_knit', 'shirt_short']);
const OPEN_MIDS = new Set(['cardigan', 'overshirt', 'fullzip', 'waistcoat']);
const WOOLLY = /kaschmir|cashmere|merino|wolle|wool|tweed|flanell/i;
const OPEN_NECK = new Set(['tee', 'tee_muscle', 'tee_oversized', 'tee_vneck', 'henley', 'polo', 'polo_knit', 'shirt_linen', 'shirt_short', 'shirt_casual', 'shirt_oxford', 'tank', 'longsleeve', 'sport_tee']);

export function upperTarget(t: number) {
  return Math.max(1, Math.min(8.5, 1 + (24 - t) * 0.28));
}

function effTemp(ctx: EngineCtx) {
  return (ctx.weather?.feels ?? 17) - (ctx.learned?.warmthOffset ?? 0);
}

/** Hard rules for a single clothing item; returns reason when invalid. */
export function hardBlock(it: Item, ctx: EngineCtx, occ: Occasion, style?: StyleMode): string | null {
  const T = effTemp(ctx);
  const w = ctx.weather;
  const s = it.sub;
  const slot = slotOf(it);
  if (['wool_coat', 'chesterfield', 'winter_coat'].includes(s) && T > 18) return 'zu warm für einen Mantel';
  if (s === 'down_jacket' && T > 12) return 'zu warm für Daunen';
  if (s === 'trench' && T > 24) return 'zu warm';
  if (['leather_jacket', 'suede_jacket', 'bomber', 'harrington', 'jean_jacket', 'transitional'].includes(s) && T > 25) return 'zu warm für eine Jacke';
  if (slot === 'mid' && !['sweater_vest', 'waistcoat', 'overshirt'].includes(s) && T > 24) return 'zu warm für Strick';
  if (s === 'turtleneck' && T > 20) return 'zu warm für Rollkragen';
  if (s === 'shorts' && T < 17) return 'zu kalt für Shorts';
  if (s === 'swim' && occ.id !== 'beach') return 'nur für den Strand';
  if (s === 'sandals' && T < 18) return 'zu kalt für Sandalen';
  if (s === 'thermal' && T > 15) return 'zu warm';
  if (s === 'tank' && !['gym', 'beach'].includes(occ.id) && T < 27) return 'nur für Sport oder Hitze';
  if (w?.rain && isSuede(it)) return 'Wildleder bei Regen';
  if (s === 'slippers') return 'Hausschuhe';
  // formality window
  const target = occ.formality + (style?.formalityShift ?? 0) + (ctx.learned?.formality?.[occ.id] ?? 0);
  const f = formOf(it);
  const tol = occ.tolerance + 0.5;
  const highLow = occ.highLowOk && slot === 'shoes' && ['sneaker_minimal', 'sneaker_leather'].includes(s) && target <= 4.2;
  if (!highLow && Math.abs(f - target) > tol) return f > target ? 'zu formell für den Anlass' : 'zu leger für den Anlass';
  // palette constraints
  if (style?.palette && ['base', 'mid', 'jacket', 'coat', 'bottom', 'shoes'].includes(slot)) {
    const c = colorOf(it) || '';
    if (style.palette === 'all_black' && !['black', 'anthracite'].includes(c)) return 'nicht schwarz';
    if (style.palette === 'black_white' && !['black', 'anthracite', 'white', 'offwhite', 'grey', 'lightgrey'].includes(c)) return 'nicht schwarz-weiss';
  }
  return null;
}

function seasonOk(it: Item, T: number) {
  if (!it.seasons?.length) return true;
  const season = T >= 22 ? 'summer' : T >= 13 ? ['spring', 'autumn'] : 'winter';
  return Array.isArray(season) ? season.some((x) => it.seasons!.includes(x as any)) : it.seasons.includes(season as any);
}

// ---------- evaluation ----------
interface Parts {
  base?: Item | null; mid?: Item | null; jacket?: Item | null; coat?: Item | null; bottom?: Item | null; shoes?: Item | null;
}

function visibleClothing(p: Parts): Item[] {
  const out: Item[] = [];
  if (p.coat) out.push(p.coat);
  if (p.jacket) out.push(p.jacket);
  if (p.mid) out.push(p.mid);
  if (p.base && !(p.mid && HIDES_BASE.has(p.mid.sub))) out.push(p.base);
  if (p.bottom) out.push(p.bottom);
  if (p.shoes) out.push(p.shoes);
  return out;
}

interface ClothingEval {
  crit: Partial<Record<Crit, number>>;
  reasons: string[];
  issues: string[];
  weatherNote?: string;
  valid: boolean;
}

function evalClothing(p: Parts, ctx: EngineCtx, occ: Occasion, style: StyleMode | undefined, variant: Variant): ClothingEval {
  const reasons: string[] = [], issues: string[] = [];
  const T = effTemp(ctx);
  const w = ctx.weather;
  const top = p.mid ?? p.base;
  // layering rules
  if (p.jacket && p.coat && !(TAILORED.has(p.jacket.sub) && DRESSY_COATS.has(p.coat.sub))) return { crit: {}, reasons, issues: ['Zwei Hauptjacken'], valid: false };
  if (!top || !p.bottom || !p.shoes) return { crit: {}, reasons, issues: ['unvollständig'], valid: false };
  if (p.base?.sub === 'tank' && p.mid) return { crit: {}, reasons, issues: ['Tanktop unter Strick'], valid: false };
  if (p.mid && p.base && NECK_KNITS.has(p.mid.sub) && !TEE_LIKE.has(p.base.sub)) return { crit: {}, reasons, issues: ['Kragen unter Rollkragen'], valid: false };
  if (p.mid && p.base && SHORT_TOPS.has(p.base.sub) && !OPEN_MIDS.has(p.mid.sub)) return { crit: {}, reasons, issues: ['Polo oder Kurzarm unter Pullover'], valid: false };

  const vis = visibleClothing(p);
  // colour
  const learnedPairs = ctx.learned?.colorPairs || {};
  const h = harmony(vis.map((i) => colorOf(i) || ''), learnedPairs);
  let color = h.score;
  reasons.push(...h.notes);
  issues.push(...h.issues);
  if (style?.palette === 'monochrome') {
    const fams = new Set(vis.map((i) => COLOR[colorOf(i) || '']?.cls === 'neutral' ? 'n' : colorOf(i)));
    if (fams.size > 2) color -= 15;
  }
  if (variant === 'minimal') color -= Math.max(0, new Set(vis.map(colorOf)).size - 2) * 6;

  // occasion / formality
  const shift = (style?.formalityShift ?? 0) + (ctx.learned?.formality?.[occ.id] ?? 0) + (variant === 'elegant' ? 0.45 : 0);
  const target = Math.min(5, occ.formality + shift);
  const outer = p.jacket ?? p.coat;
  const parts: [Item | null | undefined, number][] = [[top, 0.3], [outer, 0.15], [p.bottom, 0.3], [p.shoes, 0.25]];
  const wsum = parts.filter(([i]) => i).reduce((a, [, wt]) => a + wt, 0);
  const avgForm = parts.filter(([i]) => i).reduce((a, [i, wt]) => a + formOf(i!) * wt, 0) / wsum;
  let occScore = 100 - Math.abs(avgForm - target) * 22;
  const highLow = occ.highLowOk && p.bottom && formOf(p.bottom) >= 3.8 && isWhiteSneaker(p.shoes);
  if (highLow) {
    occScore += variant === 'modern' ? 10 : 6;
    reasons.push('Die weissen Sneakers brechen die elegante Hose bewusst: modern, nicht overdressed.');
  }
  if (Math.abs(avgForm - target) <= 0.35) reasons.push(`Die Formalität trifft ${occ.de} genau.`);
  else if (avgForm - target > 0.8) issues.push(`Etwas zu formell für ${occ.de}.`);
  else if (target - avgForm > 0.8) issues.push(`Etwas zu leger für ${occ.de}.`);

  // weather
  const U = upperTarget(T);
  const upper = warmOf(p.base) + warmOf(p.mid) + warmOf(p.jacket) + warmOf(p.coat);
  const diff = upper - U;
  let wx = 100 - (diff > 0 ? diff * 9 : -diff * 17);
  let weatherNote: string | undefined;
  if (w) {
    const layers = [p.coat, p.jacket, p.mid].filter(Boolean).map((i) => SUB[i!.sub]?.de);
    if (diff < -1.2) issues.push('Für diese Temperatur fehlt eine wärmende Schicht.');
    else if (diff > 1.8) issues.push('Wärmer als nötig. Jacke lässt sich ausziehen.');
    else if (layers.length) weatherNote = `${layers.join(' und ')} passen zu gefühlt ${Math.round(w.feels)} °C.`;
    else weatherNote = `Leicht angezogen für gefühlt ${Math.round(w.feels)} °C.`;
    if (w.rain) {
      if (p.shoes && (isWhiteSneaker(p.shoes) || /canvas|stoff/i.test(p.shoes.material || '') || isSuede(p.shoes))) { wx -= 9; issues.push('Bei Regen leiden helle oder Stoff-Sneakers, Leder oder Boots wären besser.'); }
      if (p.shoes && ['chelsea', 'boots', 'desert_boot'].includes(p.shoes.sub) && !isSuede(p.shoes)) wx += 5;
      if (outer && ['trench', 'rain_jacket'].includes(outer.sub)) { wx += 6; reasons.push('Der Trench hält den Regen ab und bleibt elegant.'); }
      if (!outer && T < 20) wx -= 10;
    }
    if (w.wind >= 35 && T < 12 && !p.coat && !p.jacket) wx -= 6;
  }
  if (p.bottom?.sub === 'shorts' && T < 22) wx -= 6;
  if (p.bottom?.sub === 'linen_trousers' && T < 14) wx -= 10;
  if (p.bottom && ['suit_trousers', 'trousers'].includes(p.bottom.sub) && /wolle|wool|flanell/i.test(p.bottom.material || '') && T >= 27) wx -= 6;
  if (p.base && /leinen|linen/i.test(p.base.material || p.base.sub) && T < 15) wx -= p.mid ? 10 : 8;
  if (p.shoes && ['chelsea', 'boots', 'desert_boot'].includes(p.shoes.sub) && T >= 23) { wx -= 12; issues.push('Boots sind bei dieser Wärme zu schwer, Loafer oder Sneakers wären leichter.'); }
  if (p.bottom.sub === 'jeans' && T >= 28) { wx -= 9; issues.push('Jeans werden bei dieser Hitze warm, Leinen oder Shorts wären luftiger.'); }
  if (T >= 27 && (w?.uv ?? 0) >= 8 && vis.filter((i) => (COLOR[colorOf(i) || '']?.light ?? 0.5) < 0.25).length >= 2) wx -= 4;
  for (const it of vis) if (!seasonOk(it, T)) wx -= 5;

  // style conformity
  const want = new Set<string>(style?.tags ?? profileTags(ctx.profile));
  let styleScore = 75;
  if (want.size) {
    const hit = vis.filter((i) => [...tagsOf(i)].some((t) => want.has(t))).length / vis.length;
    styleScore = 38 + 54 * hit;
    const pal = style?.colors ?? (ctx.profile.colors?.length ? ctx.profile.colors : null);
    if (pal) styleScore += (vis.filter((i) => pal.includes(colorOf(i) || '')).length / vis.length - 0.5) * 14;
  }
  if (variant === 'modern' && vis.some((i) => tagsOf(i).has('minimal'))) styleScore += 4;

  // elegance
  const premium = vis.filter((i) => /kaschmir|cashmere|merino|wolle|wool|leinen|linen|leder|leather|wildleder|suede|seide|silk/i.test(i.material || '')).length;
  let elegance = 50 + (avgForm - 2.5) * 13 + premium * 4 - vis.filter((i) => i.hasLogo).length * 7;
  if (top?.fit === 'oversized') elegance -= 4;
  if (variant === 'elegant') elegance += 4;

  // silhouette
  let sil = 78;
  const tf = top.fit || '', bf = p.bottom.fit || '';
  const street = want.has('streetwear');
  if (['oversized', 'relaxed'].includes(tf) && ['wide', 'relaxed'].includes(bf)) { sil -= street ? 3 : 12; if (!street) issues.push('Weit oben und weit unten verschluckt die Figur.'); }
  if (['muscle', 'slim'].includes(tf) && ['straight', 'regular', 'wide', ''].includes(bf)) {
    sil += 8;
    if (/sport|athlet/i.test(ctx.profile.build || '')) reasons.push('Das taillierte Oberteil betont den sportlichen Körperbau.');
  }
  if (tf === 'oversized' && ['slim', 'straight'].includes(bf)) sil += street ? 6 : 2;
  if (p.coat && ['wide', 'relaxed'].includes(bf) && p.coat.fit === 'oversized') sil -= 4;

  // material
  let mat = 80;
  const linenAny = [p.base, p.bottom].some((i) => i && /leinen|linen/i.test(i.material || i.sub));
  if (linenAny && (p.coat?.sub === 'wool_coat' || (p.mid && (WOOLLY.test(p.mid.material || '') || SUB[p.mid.sub]?.group === 'knit')))) { mat -= 14; issues.push('Leinen und Strick gehören in verschiedene Jahreszeiten.'); }
  if (p.mid && ['hoodie', 'zip_hoodie', 'sweatshirt'].includes(p.mid.sub) && ['suit_trousers', 'trousers'].includes(p.bottom.sub)) mat -= street ? 0 : 7;
  if (p.bottom.sub === 'joggers' && p.coat && DRESSY_COATS.has(p.coat.sub)) mat -= 8;
  if (p.bottom.sub === 'shorts' && (p.coat || (p.jacket && !['overshirt'].includes(p.jacket.sub)))) mat -= 6;
  if (p.jacket?.sub === 'leather_jacket' && ['suit_trousers', 'trousers'].includes(p.bottom.sub)) { mat += 5; reasons.push('Die Lederjacke gibt der eleganten Hose eine moderne Kante.'); }
  if (p.jacket?.sub === 'jean_jacket' && p.bottom.sub === 'jeans') mat -= 5;
  if (p.coat && p.mid && ['turtleneck', 'mockneck'].includes(p.mid.sub)) { mat += 6; reasons.push('Rollkragen unter dem Mantel: die klassische Wintersilhouette.'); }
  else if (p.coat && p.mid && SUB[p.mid.sub]?.group === 'knit' && T < 10) mat += 4;
  if (linenAny && p.shoes && ['chelsea', 'boots'].includes(p.shoes.sub)) mat -= 6;

  // versatility
  const vers = 50 + 50 * (vis.filter((i) => isNeutralish(colorOf(i))).length / vis.length);

  // preferences
  let prefs = 62;
  const L = ctx.learned || ({} as Learned);
  for (const it of vis) {
    prefs += (L.items?.[it.id] ?? 0) * 3 + (L.subs?.[it.sub] ?? 0) * 2;
    if (it.favorite) prefs += 4;
    if (it.rating) prefs += (it.rating - 3) * 2;
    if (ctx.profile.colors?.includes(colorOf(it) || '')) prefs += 3;
    if (ctx.profile.avoidColors?.includes(colorOf(it) || '')) prefs -= 14;
  }

  const clamp = (x: number) => Math.max(0, Math.min(100, Math.round(x)));
  return {
    crit: {
      color: clamp(color), occasion: clamp(occScore), weather: clamp(wx), style: clamp(styleScore), elegance: clamp(elegance),
      silhouette: clamp(sil), material: clamp(mat), versatility: clamp(vers), prefs: clamp(prefs),
    },
    reasons, issues, weatherNote, valid: true,
  };
}

export function profileTags(p: Profile): string[] {
  const t = new Set<string>();
  for (const s of p.styles || []) for (const x of STYLE[s]?.tags || []) t.add(x);
  return [...t];
}

function weighted(crit: Partial<Record<Crit, number>>, variant: Variant) {
  let sum = 0, wsum = 0;
  for (const [k, v] of Object.entries(crit) as [Crit, number][]) {
    if (v === undefined || Number.isNaN(v)) continue;
    let w = WEIGHTS[k];
    if (variant === 'elegant' && k === 'elegance') w *= 1.5;
    sum += v * w; wsum += w;
  }
  return wsum ? sum / wsum : 0;
}

// ---------- accessories ----------
function pickAccessories(p: Parts, pool: Item[], ctx: EngineCtx, occ: Occasion, variant: Variant, pinned: Set<string>) {
  const slots: Partial<Record<Slot, string>> = {};
  const notes: string[] = [], issues: string[] = [];
  let acc = 72;
  const T = effTemp(ctx);
  const w = ctx.weather;
  const rules = ctx.profile.rules;
  const top = p.mid ?? p.base!;
  const by = (s: Slot) => pool.filter((i) => slotOf(i) === s);
  const pin = (s: Slot) => by(s).find((i) => pinned.has(i.id));
  const target = occ.formality + (variant === 'elegant' ? 0.45 : 0);
  let necklace: Look['necklace'];
  let wrist: Look['wrist'] = { kind: 'none', note: '' };

  // necklace
  const necks = by('neck');
  const neck = pin('neck') ?? (rules.necklaceId ? necks.find((n) => n.id === rules.necklaceId) : undefined) ?? necks.find((n) => n.sub === 'cross_necklace') ?? (rules.alwaysNecklace ? necks[0] : undefined);
  if (neck && (rules.alwaysNecklace || pinned.has(neck.id) || (OPEN_NECK.has(top.sub) && target <= 4))) {
    slots.neck = neck.id;
    const openTop = OPEN_NECK.has(top.sub) && !(p.mid && HIDES_BASE.has(p.mid.sub));
    let visible = occ.necklaceVisible === 'yes' ? openTop : occ.necklaceVisible === 'no' ? false : openTop && target <= 4;
    if (['turtleneck', 'mockneck'].includes(top.sub)) visible = false;
    let note = visible ? 'Sichtbar über dem Oberteil, dein Erkennungszeichen.' : 'Unter dem Oberteil tragen, der Look bleibt ruhig.';
    if (occ.id === 'beach' && neck.jewelry?.saltwater !== 'yes') note = 'Vor dem Meer ablegen: Salzwasserbeständigkeit unbestätigt.';
    if (occ.id === 'gym') note = 'Unter dem Shirt tragen oder fürs Training ablegen.';
    necklace = { visible, note };
    acc += 8;
  } else if (rules.alwaysNecklace && !neck) {
    issues.push('Deine Kreuzkette ist nicht erfasst oder nicht verfügbar.');
  }

  // left wrist: watch XOR bracelet (rule)
  const watches = by('wrist').filter((i) => i.group === 'watch');
  const bracelets = by('wrist').filter((i) => i.group === 'jewelry');
  const pinnedWrist = pin('wrist');
  let want: 'watch' | 'bracelet' | 'none' = occ.wrist === 'either' ? (target >= 3.6 || variant === 'elegant' ? 'watch' : 'bracelet') : occ.wrist;
  if (pinnedWrist) want = pinnedWrist.group === 'watch' ? 'watch' : 'bracelet';
  const wet = occ.id === 'beach' || !!w?.rain;
  const metalOk = (i: Item) => {
    const m = i.watch?.metal || i.jewelry?.metal || (i.colors.includes('gold') ? 'gold' : 'silver');
    return !rules.silver || ['silver', 'steel', 'titanium', 'black', ''].includes(m);
  };
  const rankWatch = (i: Item) => -Math.abs(formOf(i) - target) + (metalOk(i) ? 0.6 : -1.5) + (wet && i.watch?.strapMaterial === 'leather' ? -2 : 0) + (i.favorite ? 0.3 : 0) - (i.watch?.smart && target >= 3.5 ? 3 : 0);
  const rankBr = (i: Item) => -Math.abs(formOf(i) - target) + (metalOk(i) ? 0.6 : -1.5) + (wet && i.jewelry?.water !== 'yes' ? -2 : 0) + (i.sub === 'tennis_bracelet' && (occ.evening || target >= 3.3) ? 0.8 : 0) + (i.favorite ? 0.3 : 0);
  let chosen: Item | undefined = pinnedWrist;
  if (!chosen && want === 'watch') chosen = [...watches].sort((a, b) => rankWatch(b) - rankWatch(a))[0] ?? [...bracelets].sort((a, b) => rankBr(b) - rankBr(a))[0];
  if (!chosen && want === 'bracelet') chosen = [...bracelets].sort((a, b) => rankBr(b) - rankBr(a))[0] ?? [...watches].sort((a, b) => rankWatch(b) - rankWatch(a))[0];
  if (!chosen && want === 'none' && occ.id === 'gym') chosen = watches.find((i) => ['sport_watch', 'smartwatch'].includes(i.sub));
  if (chosen) {
    slots.wrist = chosen.id;
    const kind = chosen.group === 'watch' ? 'watch' : 'bracelet';
    const other = kind === 'watch' ? 'Armband' : 'Uhr';
    wrist = { kind, note: `Links ${kind === 'watch' ? 'die Uhr' : 'das Armband'}${rules.rightWristFree ? ', rechts frei' : ''}. ${rules.oneOnLeftWrist ? `Heute ohne ${other}.` : ''}`.trim() };
    if ((kind === 'watch') === (want === 'watch') || occ.wrist === 'either') acc += 8;
    if (!metalOk(chosen)) { acc -= 10; issues.push('Metallfarbe passt nicht zu deinem Silberschmuck.'); }
    else if (neck && slots.neck) acc += 5;
  } else if (want === 'none') {
    wrist = { kind: 'none', note: occ.id === 'beach' ? 'Handgelenke frei, Schmuck schützen.' : 'Handgelenke frei.' };
    acc += 6;
  }

  // belt
  const belts = by('belt');
  const needsBelt = occ.belt || (p.bottom && ['suit_trousers', 'trousers', 'chinos'].includes(p.bottom.sub) && p.base && ['shirt_business', 'shirt_dress', 'shirt_oxford', 'polo', 'polo_knit'].includes(p.base.sub));
  if (belts.length && (needsBelt || pin('belt'))) {
    const shoeC = colorOf(p.shoes) || 'black';
    const want = ['brown', 'camel', 'taupe'].includes(shoeC) ? ['brown', 'camel', 'taupe'] : isWhiteSneaker(p.shoes) ? [colorOf(p.bottom) === 'black' ? 'black' : 'brown', 'black'] : ['black', 'anthracite'];
    const b = pin('belt') ?? belts.find((x) => want.includes(colorOf(x) || '')) ?? belts[0];
    slots.belt = b.id;
    if (want.includes(colorOf(b) || '')) { acc += 4; notes.push('Gürtel in der Farbe der Schuhe.'); }
  } else if (needsBelt && occ.belt) issues.push('Ein Gürtel in der Schuhfarbe würde abrunden.');

  // scarf, head, gloves, eyes, bag
  const scarf = pin('scarf') ?? (T <= 8 && (p.coat || p.jacket) ? [...by('scarf')].sort((a, b) => (isNeutralish(colorOf(b)) ? 1 : 0) - (isNeutralish(colorOf(a)) ? 1 : 0))[0] : undefined);
  if (scarf) { slots.scarf = scarf.id; if (T <= 8) notes.push('Der Schal verbindet Mantel und Oberteil und hält warm.'); }
  const head = pin('head') ?? (T <= 3 && target <= 3.6 ? by('head').find((i) => i.sub === 'beanie') : (w?.uv ?? 0) >= 7 && ['beach', 'leisure', 'gym'].includes(occ.id) ? by('head').find((i) => i.sub === 'cap') : undefined);
  if (head) slots.head = head.id;
  const gloves = pin('gloves') ?? (T <= 0 ? by('gloves')[0] : undefined);
  if (gloves) slots.gloves = gloves.id;
  const sunny = (w?.uv ?? 0) >= 5 || ((w?.code ?? 3) <= 1 && T >= 15);
  const eyes = pin('eyes') ?? (sunny && variant !== 'minimal' && !occ.evening ? by('eyes')[0] : undefined);
  if (eyes) slots.eyes = eyes.id;
  const bag = pin('bag') ?? (occ.bag && variant !== 'minimal' ? [...by('bag')].sort((a, b) => -Math.abs(formOf(a) - target) + Math.abs(formOf(b) - target))[0] : undefined);
  if (bag) slots.bag = bag.id;
  const ring = pin('ring');
  if (ring) slots.ring = ring.id;

  // accessory budget
  const visibleAcc = (['wrist', 'belt', 'scarf', 'head', 'eyes', 'bag', 'ring', 'gloves'] as Slot[]).filter((s) => slots[s]).length + (necklace?.visible ? 1 : 0);
  if (visibleAcc > rules.maxAccessories) {
    for (const s of ['ring', 'bag', 'head', 'eyes'] as Slot[]) {
      if ((['wrist', 'belt', 'scarf', 'head', 'eyes', 'bag', 'ring', 'gloves'] as Slot[]).filter((x) => slots[x]).length + (necklace?.visible ? 1 : 0) <= rules.maxAccessories) break;
      if (slots[s] && !pinned.has(slots[s]!)) delete slots[s];
    }
  }
  return { slots, score: Math.max(0, Math.min(100, Math.round(acc))), notes, issues, necklace, wrist };
}

// ---------- titles & effect ----------
function titleFor(style: StyleMode | undefined, p: Parts, palette: string, occ: Occasion, seed: string) {
  if (style) return style.title[seedFrom(seed) % style.title.length];
  const has = (...subs: string[]) => [p.base, p.mid, p.jacket, p.coat, p.bottom, p.shoes].some((i) => i && subs.includes(i.sub));
  const opts: string[] = [];
  if (palette === 'monochrome' && [p.base, p.mid, p.bottom].every((i) => !i || ['black', 'anthracite'].includes(colorOf(i) || ''))) opts.push('Midnight Edit', 'All Black, Done Right');
  if (has('wool_coat', 'chesterfield') && has('turtleneck', 'mockneck')) opts.push('Winter Tailoring', 'The Modern Gentleman');
  if (has('blazer', 'sport_coat')) opts.push(occ.formality >= 3.5 ? 'Desk to Dinner' : 'Smart, Not Stiff', 'The Modern Gentleman');
  if (has('leather_jacket')) opts.push('Off-Duty Sharp', 'Clean Edge');
  if (has('shirt_linen', 'linen_trousers')) opts.push('Riviera Ease', 'Linen Hours');
  if (has('trench')) opts.push('Rain or Shine', 'European Elegance');
  if (has('polo_knit', 'loafer', 'penny_loafer')) opts.push('Old Money, Modern', 'Country Club');
  if (palette === 'tonal') opts.push('Quiet Confidence', 'Soft Power');
  if (palette === 'contrast') opts.push('Contrast Study', 'Clean Aesthetic');
  if (has('hoodie', 'sweatshirt', 'cargo', 'sneaker_retro')) opts.push('City Uniform', 'Clean Street');
  if (occ.id === 'gym') opts.push('Training Mode');
  if (occ.id === 'beach') opts.push('Sun Days');
  if (!opts.length) opts.push('Easy Elegance', 'Modern Classic', 'The Essentials');
  return opts[seedFrom(seed) % opts.length];
}

function effectFor(palette: string, occ: Occasion) {
  const pal = palette === 'monochrome' ? 'ruhig und stark' : palette === 'contrast' ? 'klar und frisch' : palette === 'tonal' ? 'warm und hochwertig' : 'lebendig';
  return `Wirkung: ${pal}, ${occ.effect}.`;
}

// ---------- public API ----------
export function usableItems(ctx: EngineCtx) {
  const ex = new Set(ctx.exclude || []);
  return ctx.items.filter((i) => USABLE.includes(i.status) && !ex.has(i.id));
}

/** Evaluate any given look (generated, swapped, manual, look-check). */
export function evaluate(slots: Partial<Record<Slot, string>>, ctx: EngineCtx, opts: { autoAccessories?: boolean; autoScent?: boolean } = {}): Look {
  const occ = OCC[ctx.occasion] || OCC.daily;
  const style = ctx.style ? STYLE[ctx.style] : undefined;
  const variant: Variant = ctx.variant || 'default';
  const byId = new Map(ctx.items.map((i) => [i.id, i]));
  const get = (s: Slot) => (slots[s] ? byId.get(slots[s]!) ?? null : null);
  const parts: Parts = { base: get('base'), mid: get('mid'), jacket: get('jacket'), coat: get('coat'), bottom: get('bottom'), shoes: get('shoes') };
  const ce = evalClothing(parts, ctx, occ, style, variant);
  const pool = usableItems(ctx);
  const pinned = new Set([...(ctx.pinned || []), ...Object.values(slots).filter(Boolean) as string[]]);
  const outSlots: Partial<Record<Slot, string>> = { ...slots };
  let necklace: Look['necklace'], wrist: Look['wrist'];
  const crit = { ...ce.crit };
  const reasons = [...ce.reasons], issues = [...ce.issues];
  const grooming: string[] = [];
  const T = effTemp(ctx);

  if (ce.valid) {
    const a = pickAccessories(parts, opts.autoAccessories === false ? pool.filter((i) => pinned.has(i.id)) : pool, ctx, occ, variant, pinned);
    Object.assign(outSlots, a.slots);
    crit.accessories = a.score;
    necklace = a.necklace; wrist = a.wrist;
    reasons.push(...a.notes);
    issues.push(...a.issues);
  }
  // scent
  let scent: Look['scent'];
  let deoPick: Look['deoPick'];
  const perfumes = pool.filter((i) => i.group === 'fragrance' && i.sub === 'perfume');
  const mats = visibleClothing(parts).map((i) => `${i.material || ''} ${i.sub}`);
  const pinnedPerfume = slots.fragrance ? byId.get(slots.fragrance) : undefined;
  if (occ.id !== 'gym' && (perfumes.length || pinnedPerfume) && opts.autoScent !== false) {
    const ranked = recommendFragrance(pinnedPerfume ? [pinnedPerfume] : perfumes, { weather: ctx.weather, occasion: occ.id, outfitMaterials: mats, recent: ctx.recent, sprayOffset: ctx.learned?.sprayOffset, effect: ctx.effect });
    const top = ranked[0];
    if (top) {
      scent = { id: top.item.id, sprays: top.sprays, placement: top.placement, reasons: top.reasons, score: top.score };
      outSlots.fragrance = top.item.id;
      crit.fragrance = top.score;
    }
  }
  const deos = pool.filter((i) => i.group === 'deo');
  if (deos.length) {
    const perf = scent ? byId.get(scent.id) : null;
    const pinnedDeo = slots.deo ? byId.get(slots.deo) : undefined;
    const d = recommendDeo(pinnedDeo ? [pinnedDeo] : deos, perf, { occasion: occ.id, hot: T >= 25 })[0];
    if (d) { deoPick = { id: d.item.id, reason: d.reason, score: d.score }; outSlots.deo = d.item.id; crit.deo = d.score; }
  }
  // grooming hints
  const styling = pool.filter((i) => i.group === 'styling');
  const hum = ctx.weather?.humidity ?? 60;
  if (ctx.profile.hair?.part === 'middle' || styling.length) {
    const cream = styling.find((i) => ['styling_cream', 'leave_in'].includes(i.sub));
    const salt = styling.find((i) => i.sub === 'sea_salt');
    const clay = styling.find((i) => ['clay', 'pomade', 'wax', 'powder'].includes(i.sub));
    const pick = hum >= 75 ? cream ?? clay ?? salt : salt ?? cream ?? clay;
    const part = ctx.profile.hair?.part === 'middle' ? 'Natürlicher Mittelscheitel' : 'Haare';
    if (pick) grooming.push(`${part}: ${pick.name}${hum >= 75 ? ', wenig Produkt gegen Frizz bei hoher Luftfeuchte' : pick.sub === 'sea_salt' ? ' ins feuchte Haar, dann föhnen' : ''}.`);
    else if (ctx.profile.hair?.part === 'middle') grooming.push(`${part}: locker föhnen, ${hum >= 75 ? 'bei hoher Luftfeuchte wenig Produkt' : 'natürliche Struktur lassen'}.`);
  }
  const uv = ctx.weather?.uv ?? 0;
  if (uv >= 3) {
    const spf = pool.find((i) => i.sub === 'spf');
    grooming.push(spf ? `UV ${Math.round(uv)}: ${spf.name} auftragen.` : `UV ${Math.round(uv)}: Sonnenschutz wäre sinnvoll.`);
  }
  if (parts.shoes && ['loafer', 'penny_loafer'].includes(parts.shoes.sub) && T >= 18) grooming.push('Unsichtbare Socken zu den Loafern.');
  if (ctx.weather?.rain) grooming.push('Regenschirm mitnehmen.');
  if (occ.id === 'date') grooming.push('Frisch rasiert oder Bart getrimmt, Lippenpflege.');

  const allIds = new Set(Object.values(outSlots).filter(Boolean) as string[]);
  const favCombo = (ctx.favoriteCombos || []).find((c) => c.ids.length >= 2 && c.ids.every((id) => allIds.has(id)));
  if (favCombo && ce.valid) { crit.prefs = Math.min(100, (crit.prefs ?? 62) + 10); reasons.unshift(`Enthält deine Lieblingskombi „${favCombo.name}“.`); }
  const score = ce.valid ? Math.round(weighted(crit, variant)) : 0;
  const palette = harmony(visibleClothing(parts).map((i) => colorOf(i) || '')).palette;
  if (scent?.reasons.length) reasons.push(`Duft: ${scent.reasons[0]}`);
  if (!perfumes.length && occ.id !== 'gym') issues.push('Füge dein Parfüm hinzu, dann wählt ATELIER den passenden Duft.');
  // improvements from the weakest criteria
  const improvements: string[] = [...new Set(issues)].slice(0, 4);
  const weakest = (Object.entries(crit) as [Crit, number][]).sort((a, b) => a[1] - b[1])[0];
  if (weakest && weakest[1] < 70 && improvements.length < 4) improvements.push(`Schwächster Punkt: ${CRIT_LABEL[weakest[0]]} (${weakest[1]}).`);

  return {
    slots: outSlots, score, breakdown: crit, reasons: [...new Set(reasons)].slice(0, 6), improvements, warnings: ce.valid ? [] : ce.issues,
    effect: effectFor(palette, occ), title: titleFor(style, parts, palette, occ, Object.values(slots).join('')), occasion: occ.id, style: ctx.style, variant,
    necklace, wrist, scent, deoPick, grooming, weatherNote: ce.weatherNote,
  };
}

/** Generate the best `count` distinct looks. Returns [] if core pieces are missing. */
export function generate(ctx: EngineCtx): { looks: Look[]; missing: string[] } {
  const occ = OCC[ctx.occasion] || OCC.daily;
  const style = ctx.style ? STYLE[ctx.style] : undefined;
  const variant: Variant = ctx.variant || 'default';
  const rnd = mulberry32(ctx.seed ?? 1);
  const noiseAmp = variant === 'safe' ? 1 : variant === 'bold' ? 9 : 2 + (ctx.profile.experiment ?? 35) / 14;
  const T = effTemp(ctx);
  const pinned = new Set(ctx.pinned || []);
  const all = usableItems(ctx);
  const pool = all.filter((i) => pinned.has(i.id) || !hardBlock(i, ctx, occ, style));
  const bySlot = (s: Slot) => pool.filter((i) => slotOf(i) === s);
  const pinnedIn = (s: Slot) => all.find((i) => pinned.has(i.id) && slotOf(i) === s);
  const recent = ctx.recent || {};
  const target = occ.formality + (style?.formalityShift ?? 0) + (variant === 'elegant' ? 0.45 : 0);

  const pre = (i: Item) => {
    let s = -Math.abs(formOf(i) - target) * 6 + (ctx.learned?.items?.[i.id] ?? 0) * 2 + (i.favorite ? 2 : 0) + rnd() * noiseAmp;
    const d = recent[i.id];
    if (d !== undefined) s -= d <= 1 ? 12 : d <= 3 ? 6 : 0;
    if (variant === 'bold') s += i.wearCount < 3 ? 4 : 0;
    if (variant === 'safe') s += Math.min(4, i.wearCount / 3);
    return s;
  };
  const top = (s: Slot, n: number) => {
    const p = pinnedIn(s);
    if (p) return [p];
    return bySlot(s).map((i) => [i, pre(i)] as const).sort((a, b) => b[1] - a[1]).slice(0, n).map(([i]) => i);
  };

  const bases = top('base', 14), bottoms = top('bottom', 12), shoes = top('shoes', 10);
  const mids = top('mid', 7), jackets = top('jacket', 5), coats = top('coat', 4);
  const missing: string[] = [];
  if (!bases.length && !mids.length) missing.push('Oberteile');
  if (!bottoms.length) missing.push('Hosen');
  if (!shoes.length) missing.push('Schuhe');
  if (missing.length) return { looks: [], missing };

  const U = upperTarget(T);
  const recentPenalty = (ids: (Item | null | undefined)[]) => ids.reduce((a, i) => {
    if (!i) return a;
    const d = recent[i.id];
    if (d === undefined) return a;
    const w = SUB[i.sub]?.slot === 'shoes' ? 0.4 : 1;
    return a + (d <= 1 ? 12 : d <= 3 ? 6 : 0) * w;
  }, 0);

  // stage 1: core combos
  type Core = { base: Item | null; bottom: Item; shoes: Item; s: number };
  const cores: Core[] = [];
  const baseOpts: (Item | null)[] = bases.length ? bases : [null];
  for (const b of baseOpts) for (const bo of bottoms) for (const sh of shoes) {
    const h = harmony([colorOf(b), colorOf(bo), colorOf(sh)].filter(Boolean) as string[], ctx.learned?.colorPairs);
    const f = ((b ? formOf(b) : target) + formOf(bo) + formOf(sh)) / 3;
    let s = h.score - Math.abs(f - target) * 14 + pre(bo) + pre(sh) + (b ? pre(b) : 0);
    if (occ.highLowOk && formOf(bo) >= 3.8 && isWhiteSneaker(sh)) s += variant === 'modern' ? 10 : 5;
    cores.push({ base: b, bottom: bo, shoes: sh, s });
  }
  cores.sort((a, b) => b.s - a.s);
  const coreTop = cores.slice(0, 40);

  // stage 2: layers
  const forced = { mid: !!pinnedIn('mid'), jacket: !!pinnedIn('jacket'), coat: !!pinnedIn('coat') };
  const midOpts: (Item | null)[] = forced.mid ? mids : [null, ...mids];
  const jackOpts: (Item | null)[] = forced.jacket ? jackets : [null, ...jackets];
  const coatOpts: (Item | null)[] = forced.coat ? coats : [null, ...coats];
  type Cand = { parts: Parts; s: number; q: number };
  const comboClothing = (ctx.favoriteCombos || []).map((fc) => fc.ids.filter((id) => CLOTHING_SLOTS.includes(slotOf(all.find((x) => x.id === id) ?? ({ sub: '' } as Item))))).filter((ids) => ids.length >= 2);
  const cands: Cand[] = [];
  for (const c of coreTop) for (const m of midOpts) for (const j of jackOpts) for (const co of coatOpts) {
    if (!c.base && !m) continue;
    if (j && co && !(TAILORED.has(j.sub) && DRESSY_COATS.has(co.sub))) continue;
    const warm = warmOf(c.base) + warmOf(m) + warmOf(j) + warmOf(co);
    if (Math.abs(warm - U) > 3.2) continue;
    const parts: Parts = { base: c.base, mid: m, jacket: j, coat: co, bottom: c.bottom, shoes: c.shoes };
    const e = evalClothing(parts, ctx, occ, style, variant);
    if (!e.valid) continue;
    const q = weighted(e.crit, variant);
    const ids = new Set([c.base, m, j, co, c.bottom, c.shoes].filter(Boolean).map((i) => i!.id));
    const fav = comboClothing.some((fc) => fc.every((id) => ids.has(id)));
    cands.push({ parts, q, s: q - recentPenalty([c.base, m, j, co, c.bottom, c.shoes]) + rnd() * noiseAmp + (fav ? (variant === 'bold' ? 1 : 4) : 0) });
  }
  cands.sort((a, b) => b.s - a.s);

  // stage 3: diverse selection
  const want = ctx.count ?? 1;
  const chosen: Cand[] = [];
  const ids = (p: Parts) => [p.base, p.mid, p.jacket, p.coat, p.bottom, p.shoes].filter(Boolean).map((i) => i!.id);
  for (const c of cands) {
    if (chosen.length >= want) break;
    const mine = ids(c.parts);
    const tooClose = chosen.some((o) => {
      const other = new Set(ids(o.parts));
      const diffCount = mine.filter((x) => !other.has(x)).length;
      return diffCount < 2;
    });
    if (!tooClose) chosen.push(c);
  }
  if (chosen.length < want) for (const c of cands) { if (chosen.length >= want) break; if (!chosen.includes(c)) chosen.push(c); }

  const looks = chosen.map((c, k) => {
    const slots: Partial<Record<Slot, string>> = {};
    for (const s of CLOTHING_SLOTS) { const it = (c.parts as any)[s] as Item | null; if (it) slots[s] = it.id; }
    for (const id of pinned) { const it = all.find((i) => i.id === id); if (it && !CLOTHING_SLOTS.includes(slotOf(it))) slots[slotOf(it) === 'none' ? 'ring' : slotOf(it)] = id; }
    return evaluate(slots, { ...ctx, seed: (ctx.seed ?? 1) + k });
  });
  return { looks, missing: [] };
}

/** Alternatives for one slot with the rest of the look fixed. */
export function alternatives(look: Look, slot: Slot, ctx: EngineCtx, limit = 8): { item: Item | null; look: Look }[] {
  const occ = OCC[ctx.occasion] || OCC.daily;
  const style = ctx.style ? STYLE[ctx.style] : undefined;
  const pool = usableItems(ctx).filter((i) => {
    if (slot === 'fragrance') return i.group === 'fragrance' && i.sub === 'perfume';
    if (slot === 'deo') return i.group === 'deo';
    return slotOf(i) === slot && (ACC_SLOTS.includes(slot) || !hardBlock(i, ctx, occ, style));
  });
  const base = { ...look.slots };
  const out: { item: Item | null; look: Look }[] = [];
  const fixedClothing = Object.fromEntries(Object.entries(base).filter(([s]) => CLOTHING_SLOTS.includes(s as Slot))) as Partial<Record<Slot, string>>;
  for (const it of pool) {
    if (it.id === base[slot]) continue;
    const slots = { ...fixedClothing, [slot]: it.id };
    const keepAcc = Object.fromEntries(Object.entries(base).filter(([s]) => !CLOTHING_SLOTS.includes(s as Slot) && s !== slot));
    out.push({ item: it, look: evaluate({ ...slots, ...keepAcc }, ctx) });
  }
  if (['mid', 'jacket', 'coat', 'scarf', 'belt', 'eyes', 'bag', 'head'].includes(slot) && base[slot]) {
    const slots = { ...base };
    delete slots[slot];
    out.push({ item: null, look: evaluate(slots, ctx, { autoAccessories: false }) });
  }
  return out.filter((o) => o.look.score > 0).sort((a, b) => b.look.score - a.look.score).slice(0, limit);
}

export function recentFromWear(wear: { date: string; itemIds: string[] }[], todayIso: string): Record<string, number> {
  const out: Record<string, number> = {};
  const t = new Date(todayIso + 'T12:00:00').getTime();
  for (const w of wear) {
    const d = Math.round((t - new Date(w.date + 'T12:00:00').getTime()) / 86400000);
    if (d < 0 || d > 14) continue;
    for (const id of w.itemIds) if (out[id] === undefined || d < out[id]) out[id] = d;
  }
  return out;
}

export const grade = (score: number) => (Math.round(score) / 10).toFixed(1).replace('.', ',');
export const gradeLabel = (score: number) => (score >= 90 ? 'Exzellent' : score >= 82 ? 'Sehr gut' : score >= 72 ? 'Gut' : score >= 60 ? 'Solide' : 'Ausbaufähig');
export { pairKey };
