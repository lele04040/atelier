// Style discovery & shopping intelligence. Never invents prices; links are searches.
import type { Item } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { COLOR, harmony } from '../lib/colors';
import { formOf } from './outfit';

export interface Shop { id: string; name: string; domain: string; kind: ('wear' | 'scent' | 'care' | 'jewel')[]; ch?: boolean }
export const SHOPS: Shop[] = [
  { id: 'galaxus', name: 'Galaxus', domain: 'galaxus.ch', kind: ['wear', 'scent', 'care', 'jewel'], ch: true },
  { id: 'zalando', name: 'Zalando', domain: 'zalando.ch', kind: ['wear'], ch: true },
  { id: 'globus', name: 'Globus', domain: 'globus.ch', kind: ['wear', 'scent', 'care'], ch: true },
  { id: 'cos', name: 'COS', domain: 'cos.com', kind: ['wear'] },
  { id: 'arket', name: 'Arket', domain: 'arket.com', kind: ['wear'] },
  { id: 'massimo', name: 'Massimo Dutti', domain: 'massimodutti.com', kind: ['wear'] },
  { id: 'uniqlo', name: 'Uniqlo', domain: 'uniqlo.com', kind: ['wear'] },
  { id: 'mrporter', name: 'Mr Porter', domain: 'mrporter.com', kind: ['wear', 'jewel'] },
  { id: 'mytheresa', name: 'Mytheresa', domain: 'mytheresa.com', kind: ['wear'] },
  { id: 'notino', name: 'Notino', domain: 'notino.ch', kind: ['scent', 'care'], ch: true },
  { id: 'douglas', name: 'Douglas', domain: 'douglas.ch', kind: ['scent', 'care'], ch: true },
  { id: 'theordinary', name: 'The Ordinary', domain: 'theordinary.com', kind: ['care'] },
];

export const shopSearch = (shop: Shop, q: string) => `https://www.google.com/search?q=${encodeURIComponent(`site:${shop.domain} ${q}`)}`;
export const shoppingSearch = (q: string) => `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}`;
export const pinterest = (q: string) => `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`;
export const instagramTag = (tag: string) => `https://www.instagram.com/explore/tags/${encodeURIComponent(tag.replace(/[^a-z0-9]/gi, '').toLowerCase())}/`;
export const fragranticaSearch = (q: string) => `https://www.google.com/search?q=${encodeURIComponent(`site:fragrantica.com ${q}`)}`;

export function shopsFor(kind: Shop['kind'][number]) {
  return SHOPS.filter((s) => s.kind.includes(kind));
}

/** Essentials for a refined menswear wardrobe (sub, colour, why). */
export const ESSENTIALS: { sub: string; color: string; de: string; why: string; q: string }[] = [
  { sub: 'tee', color: 'white', de: 'Weisses Basic-T-Shirt', why: 'Basis für Lederjacke, Anzugshose und Sneakers.', q: 'weisses t-shirt herren heavyweight' },
  { sub: 'tee_muscle', color: 'black', de: 'Schwarzes Muscle-Fit-Shirt', why: 'Betont den sportlichen Körperbau zu eleganten Hosen.', q: 'schwarzes muscle fit t-shirt herren' },
  { sub: 'crewneck', color: 'navy', de: 'Navy Crewneck aus Merino', why: 'Der vielseitigste Pullover zu Beige, Grau und Weiss.', q: 'merino crewneck navy herren' },
  { sub: 'turtleneck', color: 'black', de: 'Schwarzer Rollkragen', why: 'Winteruniform unter Mantel und Blazer.', q: 'rollkragenpullover schwarz merino herren' },
  { sub: 'mockneck', color: 'cream', de: 'Creme Mock Neck', why: 'Weicher Kontrast zu Schwarz und Anthrazit.', q: 'mock neck pullover creme herren' },
  { sub: 'polo_knit', color: 'cream', de: 'Strick-Polo in Creme', why: 'Old-Money-Signatur für warme Abende.', q: 'strick polo herren creme' },
  { sub: 'shirt_oxford', color: 'lightblue', de: 'Hellblaues Oxford-Hemd', why: 'Zwischen Büro und Wochenende.', q: 'oxford hemd hellblau herren' },
  { sub: 'shirt_linen', color: 'white', de: 'Weisses Leinenhemd', why: 'Sommer, Riviera, Brasilien.', q: 'leinenhemd weiss herren' },
  { sub: 'suit_trousers', color: 'black', de: 'Schwarze gerade Anzugshose', why: 'Dein Kernstück für High-Low-Looks.', q: 'anzugshose schwarz straight fit herren' },
  { sub: 'trousers', color: 'beige', de: 'Beige Stoffhose', why: 'Öffnet Navy-, Braun- und Weiss-Kombinationen.', q: 'beige stoffhose herren straight' },
  { sub: 'trousers', color: 'grey', de: 'Graue Wollhose', why: 'Klassisch zu Navy und Schwarz.', q: 'graue wollhose herren' },
  { sub: 'linen_trousers', color: 'cream', de: 'Leinenhose in Creme', why: 'Leichte Eleganz bei Hitze.', q: 'leinenhose creme herren' },
  { sub: 'jeans', color: 'denim', de: 'Gerade Jeans in dunklem Indigo', why: 'Smart Casual mit Strick und Loafern.', q: 'straight jeans dark indigo herren' },
  { sub: 'wool_coat', color: 'anthracite', de: 'Anthrazit Wollmantel', why: 'Zieht jedes Winteroutfit hoch.', q: 'wollmantel anthrazit herren' },
  { sub: 'wool_coat', color: 'camel', de: 'Camel Mantel', why: 'Old-Money-Klassiker zu Schwarz und Navy.', q: 'camel coat herren' },
  { sub: 'trench', color: 'beige', de: 'Beige Trenchcoat', why: 'Regen und Übergang, elegant.', q: 'trenchcoat beige herren' },
  { sub: 'leather_jacket', color: 'black', de: 'Schwarze Lederjacke', why: 'Kante für T-Shirt und Anzugshose.', q: 'lederjacke schwarz herren minimal' },
  { sub: 'suede_jacket', color: 'brown', de: 'Braune Wildlederjacke', why: 'Warm, weich, Quiet Luxury.', q: 'wildlederjacke braun herren' },
  { sub: 'blazer', color: 'navy', de: 'Navy Blazer', why: 'Für Büro, Restaurant und Hochzeit.', q: 'navy blazer herren unstrukturiert' },
  { sub: 'sneaker_minimal', color: 'white', de: 'Weisse Leder-Sneakers', why: 'Der Schuh, der zu fast allem passt.', q: 'weisse leder sneaker herren minimal' },
  { sub: 'loafer', color: 'brown', de: 'Braune Wildleder-Loafer', why: 'Sommer-Eleganz ohne Socken.', q: 'loafer wildleder braun herren' },
  { sub: 'loafer', color: 'black', de: 'Schwarze Leder-Loafer', why: 'Abend, Büro, All Black.', q: 'loafer schwarz leder herren' },
  { sub: 'chelsea', color: 'black', de: 'Schwarze Chelsea Boots', why: 'Regen und Winter, elegant.', q: 'chelsea boots schwarz leder herren' },
  { sub: 'belt', color: 'black', de: 'Schwarzer Ledergürtel', why: 'Zu schwarzen Schuhen und Anzugshosen.', q: 'ledergürtel schwarz herren silber schnalle' },
  { sub: 'belt', color: 'brown', de: 'Brauner Ledergürtel', why: 'Zu Loafern und Beige.', q: 'ledergürtel braun herren' },
  { sub: 'scarf', color: 'grey', de: 'Grauer Kaschmirschal', why: 'Verbindet Mantel und Pullover.', q: 'kaschmirschal grau herren' },
  { sub: 'sunglasses', color: 'black', de: 'Schwarze Sonnenbrille', why: 'Sommer und Reisen.', q: 'sonnenbrille schwarz acetat herren' },
  { sub: 'steel_watch', color: 'silver', de: 'Silberne Edelstahluhr (38 bis 40 mm)', why: 'Passt zu Silberschmuck und Büro.', q: 'edelstahluhr herren 39mm silber' },
];

/** Count good core combos (top x bottom x shoes) an item set produces. */
export function comboCount(items: Item[]) {
  const tops = items.filter((i) => ['base', 'mid'].includes(SUB[i.sub]?.slot ?? ''));
  const bottoms = items.filter((i) => SUB[i.sub]?.slot === 'bottom');
  const shoes = items.filter((i) => SUB[i.sub]?.slot === 'shoes');
  let n = 0;
  for (const t of tops) for (const b of bottoms) for (const s of shoes) {
    const f = [formOf(t), formOf(b), formOf(s)];
    if (Math.max(...f) - Math.min(...f) > 2.3) continue;
    if (harmony([t.colors[0], b.colors[0], s.colors[0]]).score >= 82) n++;
  }
  return n;
}

const fake = (sub: string, color: string): Item => ({ id: `hyp-${sub}-${color}`, group: SUB[sub].group, sub, name: '', colors: [color], status: 'available', wearCount: 0, createdAt: 0, updatedAt: 0 });

export interface Gap { sub: string; color: string; de: string; why: string; q: string; gain: number; styleFit: boolean }

export function gapAnalysis(items: Item[], profileColors: string[] = []): Gap[] {
  const owned = items.filter((i) => ['available', 'wearing', 'laundry', 'cleaning', 'low', 'travel'].includes(i.status));
  const base = comboCount(owned);
  const has = (sub: string, color: string) => owned.some((i) => i.sub === sub && i.colors[0] === color);
  return ESSENTIALS.filter((e) => !has(e.sub, e.color)).map((e) => {
    const gain = ['base', 'mid', 'bottom', 'shoes'].includes(SUB[e.sub]?.slot ?? '') ? comboCount([...owned, fake(e.sub, e.color)]) - base : 0;
    return { ...e, gain, styleFit: !profileColors.length || profileColors.includes(e.color) };
  }).sort((a, b) => Number(b.styleFit) - Number(a.styleFit) || b.gain - a.gain);
}

export function duplicates(items: Item[]) {
  const groups = new Map<string, Item[]>();
  for (const i of items.filter((x) => ['available', 'wearing', 'laundry', 'low'].includes(x.status) && ['tops', 'shirts', 'knit', 'bottoms', 'shoes', 'outer'].includes(x.group))) {
    const k = `${i.sub}|${i.colors[0]}`;
    groups.set(k, [...(groups.get(k) || []), i]);
  }
  return [...groups.values()].filter((g) => g.length >= 3).map((g) => ({
    items: g, text: `${g.length}× ${SUB[g[0].sub]?.de} in ${COLOR[g[0].colors[0]]?.de ?? 'gleicher Farbe'}`,
  }));
}

/** Marginal value of a wishlist / candidate item. */
export function newCombos(candidate: Item, items: Item[]) {
  const owned = items.filter((i) => ['available', 'wearing', 'laundry', 'low'].includes(i.status) && i.id !== candidate.id);
  return comboCount([...owned, { ...candidate, status: 'available' }]) - comboCount(owned);
}

export interface Direction {
  id: string; de: string; text: string; palette: string[]; pieces: { sub: string; color: string }[]; formulas: string[]; tag: string; new?: boolean;
}
export const DIRECTIONS: Direction[] = [
  { id: 'modern_old_money', de: 'Modern Old Money', tag: 'oldmoneystyle', text: 'Gedeckte Farben, feine Strickware, gerade Hosen, Loafer oder saubere Sneakers. Herkunft ohne Logo.', palette: ['navy', 'cream', 'beige', 'brown', 'white'], pieces: [{ sub: 'polo_knit', color: 'cream' }, { sub: 'trousers', color: 'beige' }, { sub: 'loafer', color: 'brown' }, { sub: 'crewneck', color: 'navy' }], formulas: ['Strick-Polo creme + beige Stoffhose + braune Loafer', 'Navy Crewneck + weisses Hemd darunter + graue Hose'] },
  { id: 'quiet_luxury', de: 'Quiet Luxury', tag: 'quietluxury', text: 'Material vor Marke: Kaschmir, Wolle, Leder in Ton-in-Ton. Weniger Teile, bessere Teile.', palette: ['cream', 'camel', 'grey', 'black', 'offwhite'], pieces: [{ sub: 'mockneck', color: 'cream' }, { sub: 'wool_coat', color: 'camel' }, { sub: 'trousers', color: 'grey' }], formulas: ['Creme Mock Neck + Camel Mantel + graue Hose + weisse Sneakers'] },
  { id: 'scandi', de: 'Scandi Minimal', tag: 'scandinavianstyle', text: 'Klare Linien, Schwarz, Weiss, Grau, eine ruhige Silhouette. Funktion trifft Ruhe.', palette: ['black', 'white', 'grey', 'offwhite'], pieces: [{ sub: 'tee', color: 'white' }, { sub: 'suit_trousers', color: 'black' }, { sub: 'sneaker_minimal', color: 'white' }], formulas: ['Weisses Shirt + schwarze Anzugshose + weisse Sneakers', 'Grauer Crewneck + schwarze Hose + Chelsea Boots'] },
  { id: 'riviera', de: 'Riviera Summer', tag: 'rivierastyle', text: 'Leinen, offene Kragen, Creme und Weiss, Loafer ohne Socken, ein frischer Zitrusduft.', palette: ['white', 'cream', 'beige', 'navy', 'lightblue'], pieces: [{ sub: 'shirt_linen', color: 'white' }, { sub: 'linen_trousers', color: 'cream' }, { sub: 'loafer', color: 'brown' }], formulas: ['Weisses Leinenhemd + creme Leinenhose + braune Loafer + Kreuzkette sichtbar'], new: true },
  { id: 'parisian', de: 'Parisian Monochrome', tag: 'parisianstyle', text: 'Schwarz und Anthrazit, Rollkragen, schmale Silhouette, Lederjacke. Lässig und streng zugleich.', palette: ['black', 'anthracite', 'grey'], pieces: [{ sub: 'turtleneck', color: 'black' }, { sub: 'leather_jacket', color: 'black' }, { sub: 'chelsea', color: 'black' }], formulas: ['Schwarzer Rollkragen + Lederjacke + schwarze Hose + Chelsea Boots'] },
  { id: 'italian', de: 'Italian Sprezzatura', tag: 'sprezzatura', text: 'Unstrukturierter Blazer, offenes Hemd, Wildleder, scheinbar mühelos. Ein Detail darf locker sitzen.', palette: ['navy', 'beige', 'brown', 'lightblue', 'white'], pieces: [{ sub: 'blazer', color: 'navy' }, { sub: 'shirt_oxford', color: 'lightblue' }, { sub: 'suede_jacket', color: 'brown' }], formulas: ['Navy Blazer + hellblaues Hemd offen + beige Hose + braune Loafer'], new: true },
  { id: 'clean_street', de: 'Clean Streetwear', tag: 'minimalstreetwear', text: 'Hochwertige Basics, gerade oder weite Hosen, cleane Sneakers, wenig Farbe, gute Stoffe.', palette: ['black', 'white', 'grey', 'olive', 'offwhite'], pieces: [{ sub: 'sweatshirt', color: 'grey' }, { sub: 'cargo', color: 'olive' }, { sub: 'sneaker_minimal', color: 'white' }], formulas: ['Grauer Sweater + schwarze Hose + weisse Sneakers + Tennisarmband'] },
  { id: 'japanese', de: 'Japanese Workwear', tag: 'japaneseworkwear', text: 'Robuste Stoffe, Overshirts, Indigo und Oliv, entspannte Proportionen. Neu für dich, aber gut kombinierbar.', palette: ['navy', 'olive', 'denim', 'offwhite'], pieces: [{ sub: 'overshirt', color: 'navy' }, { sub: 'jeans', color: 'denim' }, { sub: 'desert_boot', color: 'brown' }], formulas: ['Navy Overshirt + weisses Shirt + dunkle Jeans + Desert Boots'], new: true },
];

export function directionCoverage(d: Direction, items: Item[]) {
  const owned = items.filter((i) => !['sold', 'archived', 'wishlist'].includes(i.status));
  return d.pieces.map((p) => ({ ...p, owned: owned.find((i) => i.sub === p.sub && i.colors[0] === p.color) ?? owned.find((i) => i.sub === p.sub) }));
}
