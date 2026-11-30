// Named colour palette + harmony helpers.

export type ColorClass = 'neutral' | 'quasi' | 'accent' | 'metal';

export interface NamedColor {
  id: string;
  de: string;
  en: string;
  hex: string;
  cls: ColorClass;
  earth?: boolean;
  cool?: boolean;
  light: number; // 0 dark .. 1 light
}

export const COLORS: NamedColor[] = [
  { id: 'black', de: 'Schwarz', en: 'Black', hex: '#141414', cls: 'neutral', light: 0.05 },
  { id: 'anthracite', de: 'Anthrazit', en: 'Charcoal', hex: '#3a3b3e', cls: 'neutral', light: 0.22 },
  { id: 'grey', de: 'Grau', en: 'Grey', hex: '#8f8f8d', cls: 'neutral', light: 0.55 },
  { id: 'lightgrey', de: 'Hellgrau', en: 'Light grey', hex: '#c8c7c3', cls: 'neutral', light: 0.78 },
  { id: 'white', de: 'Weiss', en: 'White', hex: '#f8f8f6', cls: 'neutral', light: 0.98 },
  { id: 'offwhite', de: 'Off-White', en: 'Off-white', hex: '#efeae0', cls: 'neutral', light: 0.93 },
  { id: 'cream', de: 'Creme', en: 'Cream', hex: '#e8dcc3', cls: 'neutral', earth: true, light: 0.86 },
  { id: 'beige', de: 'Beige', en: 'Beige', hex: '#d3bf9c', cls: 'quasi', earth: true, light: 0.74 },
  { id: 'taupe', de: 'Taupe', en: 'Taupe', hex: '#8b7b69', cls: 'quasi', earth: true, light: 0.5 },
  { id: 'camel', de: 'Camel', en: 'Camel', hex: '#b5864f', cls: 'quasi', earth: true, light: 0.55 },
  { id: 'brown', de: 'Braun', en: 'Brown', hex: '#5a3f2e', cls: 'quasi', earth: true, light: 0.25 },
  { id: 'khaki', de: 'Khaki', en: 'Khaki', hex: '#a89a72', cls: 'quasi', earth: true, light: 0.6 },
  { id: 'navy', de: 'Dunkelblau', en: 'Navy', hex: '#1e2940', cls: 'quasi', cool: true, light: 0.14 },
  { id: 'denim', de: 'Denim', en: 'Denim', hex: '#4b6585', cls: 'quasi', cool: true, light: 0.4 },
  { id: 'lightblue', de: 'Hellblau', en: 'Light blue', hex: '#aac2dd', cls: 'quasi', cool: true, light: 0.77 },
  { id: 'olive', de: 'Olivgrün', en: 'Olive', hex: '#5b5d3a', cls: 'accent', earth: true, light: 0.33 },
  { id: 'green', de: 'Grün', en: 'Green', hex: '#2f5a45', cls: 'accent', light: 0.3 },
  { id: 'sage', de: 'Salbei', en: 'Sage', hex: '#9fae96', cls: 'accent', earth: true, light: 0.66 },
  { id: 'blue', de: 'Blau', en: 'Blue', hex: '#3b5fa3', cls: 'accent', cool: true, light: 0.38 },
  { id: 'burgundy', de: 'Bordeaux', en: 'Burgundy', hex: '#62202a', cls: 'accent', light: 0.2 },
  { id: 'red', de: 'Rot', en: 'Red', hex: '#b0292f', cls: 'accent', light: 0.38 },
  { id: 'pink', de: 'Rosa', en: 'Pink', hex: '#e0a7b3', cls: 'accent', light: 0.72 },
  { id: 'yellow', de: 'Gelb', en: 'Yellow', hex: '#dfbe45', cls: 'accent', light: 0.72 },
  { id: 'orange', de: 'Orange', en: 'Orange', hex: '#d4742b', cls: 'accent', light: 0.52 },
  { id: 'purple', de: 'Violett', en: 'Purple', hex: '#5a3a6e', cls: 'accent', light: 0.27 },
  { id: 'silver', de: 'Silber', en: 'Silver', hex: '#c3c6ca', cls: 'metal', light: 0.78 },
  { id: 'gold', de: 'Gold', en: 'Gold', hex: '#c7a24c', cls: 'metal', light: 0.62 },
];

export const COLOR: Record<string, NamedColor> = Object.fromEntries(COLORS.map((c) => [c.id, c]));
export const colorHex = (id?: string) => (id && COLOR[id]?.hex) || '#b9b4aa';
export const colorName = (id?: string, lang: 'de' | 'en' = 'de') => (id && COLOR[id]?.[lang]) || '';

// ---------- colour science ----------
function srgbToLinear(c: number) {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const R = srgbToLinear(r), G = srgbToLinear(g), B = srgbToLinear(b);
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  let z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  x = f(x); y = f(y); z = f(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
const LAB_CACHE = new Map<string, [number, number, number]>();
function labOf(c: NamedColor) {
  let v = LAB_CACHE.get(c.id);
  if (!v) { v = rgbToLab(...hexToRgb(c.hex)); LAB_CACHE.set(c.id, v); }
  return v;
}
export function deltaE(a: [number, number, number], b: [number, number, number]) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
/** Nearest named colour for a measured RGB value (metals excluded). */
export function nearestColor(r: number, g: number, b: number): NamedColor {
  const lab = rgbToLab(r, g, b);
  let best = COLORS[0], bd = Infinity;
  for (const c of COLORS) {
    if (c.cls === 'metal') continue;
    const d = deltaE(lab, labOf(c));
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
export function rgbToHex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}

// ---------- harmony ----------
const GOOD_PAIRS: [string, string, number][] = [
  ['navy', 'beige', 5], ['navy', 'camel', 5], ['navy', 'white', 4], ['navy', 'grey', 4], ['navy', 'cream', 4],
  ['navy', 'offwhite', 4], ['navy', 'lightblue', 3],
  ['black', 'white', 5], ['black', 'offwhite', 4], ['black', 'grey', 3], ['black', 'anthracite', 3], ['black', 'cream', 3],
  ['brown', 'cream', 4], ['brown', 'beige', 4], ['brown', 'olive', 3], ['brown', 'offwhite', 3], ['brown', 'navy', 3],
  ['olive', 'beige', 3], ['olive', 'cream', 3], ['olive', 'white', 3], ['olive', 'black', 2],
  ['camel', 'black', 4], ['camel', 'white', 3], ['camel', 'grey', 3], ['camel', 'cream', 3],
  ['grey', 'white', 3], ['anthracite', 'white', 3], ['anthracite', 'offwhite', 3], ['grey', 'lightblue', 3],
  ['denim', 'white', 3], ['denim', 'grey', 2], ['denim', 'camel', 3], ['denim', 'navy', 1],
  ['burgundy', 'navy', 2], ['burgundy', 'grey', 2], ['sage', 'cream', 3], ['sage', 'white', 2],
];
const CLASH_PAIRS: [string, string, number, string][] = [
  ['navy', 'black', -4, 'Navy und Schwarz liegen nah beieinander, das wirkt schnell zufällig.'],
  ['brown', 'black', -3, 'Braun und Schwarz brauchen Absicht, sonst wirkt es unruhig.'],
  ['red', 'pink', -8, 'Rot und Rosa konkurrieren.'],
  ['green', 'red', -10, 'Grün und Rot sind ein harter Kontrast.'],
  ['orange', 'purple', -8, 'Orange und Violett konkurrieren.'],
  ['yellow', 'purple', -8, 'Gelb und Violett konkurrieren.'],
  ['olive', 'green', -4, 'Oliv und Grün sind zu ähnlich und doch verschieden.'],
];
const pairKey = (a: string, b: string) => [a, b].sort().join('|');
const GOOD = new Map(GOOD_PAIRS.map(([a, b, v]) => [pairKey(a, b), v]));
const CLASH = new Map(CLASH_PAIRS.map(([a, b, v, why]) => [pairKey(a, b), { v, why }]));

export interface HarmonyResult {
  score: number;
  notes: string[];
  issues: string[];
  palette: 'monochrome' | 'tonal' | 'contrast' | 'mixed';
}

/** colours: primary colour of each visible clothing piece (top to shoes). */
export function harmony(colors: string[], learned: Record<string, number> = {}): HarmonyResult {
  const uniq = [...new Set(colors.filter(Boolean))];
  const defs = uniq.map((id) => COLOR[id]).filter(Boolean);
  const notes: string[] = [], issues: string[] = [];
  let s = 74;
  let pairBonus = 0;
  const accents = defs.filter((c) => c.cls === 'accent');
  if (accents.length === 0) { s += 6; }
  else if (accents.length === 1) { s += 4; notes.push(`${accents[0].de} setzt einen ruhigen Akzent.`); }
  else if (accents.length === 2) {
    if (accents.every((c) => c.earth)) s += 0;
    else { s -= 12; issues.push(`Zwei Akzentfarben (${accents.map((c) => c.de).join(', ')}) konkurrieren.`); }
  } else { s -= 25; issues.push('Zu viele Akzentfarben.'); }

  const allNeutral = defs.every((c) => c.cls === 'neutral');
  const allEarth = defs.every((c) => c.earth || c.id === 'white' || c.id === 'offwhite');
  const lights = defs.map((c) => c.light);
  const spread = lights.length ? Math.max(...lights) - Math.min(...lights) : 0;
  let palette: HarmonyResult['palette'] = 'mixed';
  if (defs.length && defs.every((c) => ['black', 'anthracite'].includes(c.id))) {
    s += 8; palette = 'monochrome'; notes.push('Komplett dunkel und monochrom: ruhig, stark, modern.');
  } else if (allNeutral && defs.length) {
    s += 6; palette = spread > 0.6 ? 'contrast' : 'monochrome';
    notes.push(spread > 0.6 ? 'Neutrale Palette mit klarem Hell-Dunkel-Kontrast.' : 'Monochrome, neutrale Palette.');
  } else if (allEarth && defs.length > 1) {
    s += 6; palette = 'tonal'; notes.push('Ton-in-Ton in warmen Erdtönen wirkt hochwertig und entspannt.');
  }
  if (defs.length > 1 && spread < 0.12 && palette !== 'monochrome') { s -= 3; issues.push('Wenig Hell-Dunkel-Kontrast.'); }

  for (let i = 0; i < uniq.length; i++)
    for (let j = i + 1; j < uniq.length; j++) {
      const k = pairKey(uniq[i], uniq[j]);
      const g = GOOD.get(k);
      if (g) { pairBonus += g; if (g >= 4 && !notes.some((n) => n.includes('klassisches Paar'))) notes.push(`${COLOR[uniq[i]]?.de} und ${COLOR[uniq[j]]?.de} sind ein klassisches Paar.`); }
      const c = CLASH.get(k);
      if (c) { s += c.v; issues.push(c.why); }
      const l = learned[k];
      if (l) s += Math.max(-10, Math.min(10, l));
    }
  s += Math.min(9, pairBonus);
  if (defs.filter((c) => c.cool).length && defs.filter((c) => c.earth && c.cls !== 'neutral').length >= 2 && accents.length) s -= 3;
  return { score: Math.max(0, Math.min(100, Math.round(s))), notes: [...new Set(notes)].slice(0, 3), issues, palette };
}

export const isNeutralish = (id?: string) => !!id && ['neutral', 'quasi'].includes(COLOR[id]?.cls ?? '');
export { pairKey };
