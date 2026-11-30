import type { Character, Item } from '../lib/types';
import type { WeatherCtx } from '../lib/weather';
import { OCC, type Occasion } from './occasions';

const HOT: Character[] = ['frisch', 'zitrisch', 'aquatisch', 'grün', 'clean', 'seifig', 'tropisch'];
const ALL: Character[] = ['holzig', 'aromatisch', 'moschus', 'pudrig', 'elegant', 'blumig', 'fruchtig'];
const COLD: Character[] = ['süss', 'gourmand', 'amber', 'ledrig', 'rauchig', 'oud', 'würzig', 'warm', 'dunkel', 'cremig'];

export const CONC_INTENSITY: Record<string, number> = { EdC: 1, EdT: 2, EdP: 3, Parfum: 3.5, Elixir: 4, Extrait: 4, '': 2.5 };
const BASE_SPRAYS: Record<string, number> = { EdC: 4, EdT: 3, EdP: 2, Parfum: 1, Elixir: 1, Extrait: 1, '': 2 };

export function intensity(p: Item): number {
  const f = p.fragrance || {};
  const base = CONC_INTENSITY[f.concentration || ''] ?? 2.5;
  const heavy = (f.characters || []).filter((c) => COLD.includes(c)).length >= 2 ? 0.5 : 0;
  if (f.projection) return Math.min(5, (base + heavy + f.projection) / 2 + 0.25);
  return Math.min(5, base + heavy);
}

export function weatherProfile(p: Item): 'hot' | 'all' | 'cold' {
  const ch = p.fragrance?.characters || [];
  const h = ch.filter((c) => HOT.includes(c)).length;
  const c = ch.filter((x) => COLD.includes(x)).length;
  if (c >= 2 && c > h) return 'cold';
  if (h >= 2 && h > c) return 'hot';
  return 'all';
}

export interface ScentPick {
  item: Item;
  score: number;
  sprays: number;
  placement: string;
  reasons: string[];
}

interface ScentCtx {
  weather?: WeatherCtx | null;
  occasion: string;
  outfitMaterials?: string[];
  effect?: string; // desired effect
  recent?: Record<string, number>; // item id -> days since last use
  sprayOffset?: number;
}

export function scoreFragrance(p: Item, ctx: ScentCtx): ScentPick {
  const occ: Occasion = OCC[ctx.occasion] || OCC.daily;
  const ch = p.fragrance?.characters || [];
  const t = ctx.weather?.feels ?? 16;
  const hum = ctx.weather?.humidity ?? 60;
  const prof = weatherProfile(p);
  const inten = intensity(p);
  const reasons: string[] = [];
  let s = 60;

  // temperature fit
  if (t >= 24) {
    if (prof === 'hot') { s += 18; reasons.push('Leicht und frisch, gemacht für Wärme.'); }
    if (prof === 'cold') { s -= 28; reasons.push('Zu schwer für diese Hitze.'); }
    if (hum >= 70 && inten >= 3.5) s -= 8;
  } else if (t <= 10) {
    if (prof === 'cold') { s += 16; reasons.push('Warm und dicht, trägt sich gut in der Kälte.'); }
    if (prof === 'hot') s -= 10;
  } else {
    if (prof === 'all') { s += 10; reasons.push('Vielseitig für mildes Wetter.'); }
  }
  // occasion
  const wish = occ.scentWish;
  const hits = ch.filter((c) => wish.includes(c)).length;
  if (hits) { s += Math.min(16, hits * 6); }
  if (inten > occ.scentMax + 0.3) { s -= (inten - occ.scentMax) * 14; reasons.push(`Für ${occ.de} eher zu präsent, dosiert tragen.`); }
  else if (hits) reasons.push(`Passt zu ${occ.de}: ${ch.filter((c) => wish.includes(c)).slice(0, 2).join(', ')}.`);
  if (occ.evening && prof === 'cold' && t < 22) s += 6;
  // outfit materials
  const mats = (ctx.outfitMaterials || []).join(' ').toLowerCase();
  if (/wolle|wool|kaschmir|cashmere|leder|leather|tweed|wildleder/.test(mats) && ch.some((c) => ['holzig', 'würzig', 'amber', 'ledrig', 'warm'].includes(c))) {
    s += 6; reasons.push('Warme Noten passen zu Wolle und Leder.');
  }
  if (/leinen|linen/.test(mats) && ch.some((c) => ['zitrisch', 'aromatisch', 'frisch', 'grün'].includes(c))) {
    s += 6; reasons.push('Zitrische Frische passt zu Leinen.');
  }
  // desired effect
  if (ctx.effect && p.fragrance?.effects?.includes(ctx.effect)) s += 8;
  // rotation
  const days = ctx.recent?.[p.id];
  if (days !== undefined) {
    if (days <= 1) { s -= 14; reasons.push('Gestern getragen, heute Abwechslung.'); }
    else if (days <= 3) s -= 6;
  }
  if (p.favorite) s += 4;
  if (p.rating) s += (p.rating - 3) * 3;
  if ((p.fragrance?.remainingPct ?? 100) <= 5) s -= 20;

  const sprays = sprayCount(p, ctx, occ);
  return { item: p, score: Math.max(0, Math.min(100, Math.round(s))), sprays, placement: placement(sprays, occ), reasons: [...new Set(reasons)].slice(0, 3) };
}

export function sprayCount(p: Item, ctx: ScentCtx, occ: Occasion = OCC[ctx.occasion] || OCC.daily): number {
  const conc = p.fragrance?.concentration || '';
  let n = BASE_SPRAYS[conc] ?? 2;
  const t = ctx.weather?.feels ?? 16;
  const heavy = weatherProfile(p) === 'cold' || intensity(p) >= 3.5;
  if (['office', 'banking', 'business_formal'].includes(occ.id)) n -= 1;
  if (t >= 26 && heavy) n -= 1;
  if ((p.fragrance?.projection ?? 3) >= 4) n -= 1;
  if ((p.fragrance?.projection ?? 3) <= 2) n += 1;
  if (t <= 5 && occ.outdoor) n += 1;
  if (occ.id === 'gym') n = Math.min(n, 1);
  n += ctx.sprayOffset ?? 0;
  return Math.max(1, Math.min(5, Math.round(n)));
}

function placement(n: number, occ: Occasion) {
  if (n <= 1) return 'Ein Stoss auf die Brust unter dem Shirt.';
  if (n === 2) return occ.evening ? 'Halsseiten links und rechts.' : 'Brust und eine Halsseite.';
  if (n === 3) return 'Beide Halsseiten und die Brust.';
  return 'Halsseiten, Brust und Nacken, nicht auf die Kleidung.';
}

export function recommendFragrance(perfumes: Item[], ctx: ScentCtx): ScentPick[] {
  const occ = OCC[ctx.occasion] || OCC.daily;
  const pool = perfumes.filter((p) => p.group === 'fragrance' && p.sub === 'perfume');
  if (occ.id === 'gym') return [];
  return pool.map((p) => scoreFragrance(p, ctx)).sort((a, b) => b.score - a.score);
}

export const CHARACTERS: Character[] = [
  'frisch', 'zitrisch', 'aquatisch', 'grün', 'clean', 'seifig', 'aromatisch', 'holzig', 'würzig', 'pudrig', 'blumig', 'fruchtig',
  'moschus', 'süss', 'gourmand', 'amber', 'ledrig', 'rauchig', 'oud', 'cremig', 'tropisch', 'warm', 'dunkel', 'elegant',
];
export const EFFECTS = ['Elegant', 'Professionell', 'Maskulin', 'Frisch', 'Sauber', 'Selbstbewusst', 'Romantisch', 'Geheimnisvoll', 'Luxuriös', 'Sportlich', 'Zurückhaltend', 'Sommerlich', 'Warm', 'Entspannt'];

/** Families present in the collection -> gaps. */
export const SCENT_ROLES = [
  { id: 'summer', de: 'Sommer- und Hitzeduft', need: ['zitrisch', 'aquatisch', 'frisch'], ideas: ['Acqua di Giò Profondo', 'Neroli Portofino', 'Light Blue Pour Homme'] },
  { id: 'office', de: 'Dezenter Büroduft', need: ['clean', 'pudrig', 'seifig'], ideas: ["Prada L'Homme", 'Hermès H24', 'Aqua Universalis'] },
  { id: 'signature', de: 'Vielseitiger Signature-Duft', need: ['holzig', 'aromatisch'], ideas: ['Bleu de Chanel EDP', "Terre d'Hermès", 'Santal 33'] },
  { id: 'evening', de: 'Abend- und Winterduft', need: ['amber', 'würzig', 'süss', 'gourmand', 'oud', 'ledrig', 'warm'], ideas: ['Tobacco Vanille', 'Layton', 'Oud Wood'] },
  { id: 'date', de: 'Date-Duft mit Charakter', need: ['süss', 'amber', 'würzig', 'warm'], ideas: ['Stronger With You Intensely', 'Y Eau de Parfum', 'La Nuit de L\'Homme'] },
];

export function scentGaps(perfumes: Item[]) {
  return SCENT_ROLES.map((r) => {
    const covered = perfumes.filter((p) => (p.fragrance?.characters || []).some((c) => r.need.includes(c)));
    return { ...r, covered };
  });
}
