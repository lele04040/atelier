// Routine builder with ingredient-conflict rules. No medical claims: product instructions come first.
import type { Item } from '../lib/types';

export const ACTIVES: { id: string; de: string; kind: 'retinoid' | 'acid' | 'vitc' | 'copper' | 'bp' | 'calm' | 'hydrate' | 'spf' | 'other'; pmOnly?: boolean; amOnly?: boolean; strong?: boolean }[] = [
  { id: 'retinol', de: 'Retinol', kind: 'retinoid', pmOnly: true, strong: true },
  { id: 'retinal', de: 'Retinal', kind: 'retinoid', pmOnly: true, strong: true },
  { id: 'granactive', de: 'Granactive Retinoid', kind: 'retinoid', pmOnly: true },
  { id: 'aha', de: 'AHA (Glykol-, Milch-, Mandelsäure)', kind: 'acid', pmOnly: true, strong: true },
  { id: 'bha', de: 'BHA (Salicylsäure)', kind: 'acid', pmOnly: true },
  { id: 'vitc', de: 'Vitamin C (L-Ascorbinsäure)', kind: 'vitc' },
  { id: 'vitc_deriv', de: 'Vitamin-C-Derivat', kind: 'vitc' },
  { id: 'copper', de: 'Kupferpeptide', kind: 'copper' },
  { id: 'bp', de: 'Benzoylperoxid', kind: 'bp', strong: true },
  { id: 'niacinamide', de: 'Niacinamid', kind: 'calm' },
  { id: 'zinc', de: 'Zink', kind: 'calm' },
  { id: 'azelaic', de: 'Azelainsäure', kind: 'calm' },
  { id: 'hyaluronic', de: 'Hyaluronsäure', kind: 'hydrate' },
  { id: 'ceramides', de: 'Ceramide', kind: 'hydrate' },
  { id: 'peptides', de: 'Peptide', kind: 'hydrate' },
  { id: 'squalane', de: 'Squalan', kind: 'hydrate' },
  { id: 'caffeine', de: 'Koffein', kind: 'other' },
  { id: 'arbutin', de: 'Alpha-Arbutin', kind: 'other' },
  { id: 'spf', de: 'UV-Filter', kind: 'spf', amOnly: true },
];
const ACT = Object.fromEntries(ACTIVES.map((a) => [a.id, a]));

/** Pairs that should not share one routine. Sources: The Ordinary regimen guidance (vit C vs niacinamide) and common product instructions. */
export const CONFLICTS: { a: string; b: string; why: string }[] = [
  { a: 'retinoid', b: 'acid', why: 'Retinoide und direkte Säuren nicht am selben Abend, abwechseln.' },
  { a: 'retinoid', b: 'vitc', why: 'Retinoid abends, Vitamin C morgens oder an anderen Abenden.' },
  { a: 'retinoid', b: 'bp', why: 'Benzoylperoxid und Retinoide getrennt verwenden.' },
  { a: 'copper', b: 'acid', why: 'Kupferpeptide nicht mit direkten Säuren kombinieren.' },
  { a: 'copper', b: 'vitc', why: 'Kupferpeptide nicht mit reinem Vitamin C kombinieren.' },
  { a: 'copper', b: 'retinoid', why: 'Kupferpeptide getrennt von Retinoiden verwenden.' },
  { a: 'vitc', b: 'calm', why: 'Vitamin C und Niacinamid laut The Ordinary nicht in derselben Routine.' },
  { a: 'vitc', b: 'acid', why: 'Vitamin C und Säuren zusammen können reizen.' },
];

const kindsOf = (it: Item) => new Set((it.careInfo?.actives || []).map((a) => ACT[a]?.kind).filter(Boolean) as string[]);
const hasActive = (it: Item, id: string) => (it.careInfo?.actives || []).includes(id);

const STEP: Record<string, number> = {
  cleanser: 1, toner: 2, peeling: 2, serum: 3, eye: 4, moisturizer: 5, spf: 7, lip: 8, mask: 2.5,
  shampoo: 1, conditioner: 2, hair_mask: 2.5, leave_in: 3, hair_oil: 4, hair_serum: 3, dandruff: 1,
  sea_salt: 1, styling_cream: 2, clay: 3, pomade: 3, wax: 3, powder: 3, hairspray: 4, gel: 3,
  shower_gel: 0, body_lotion: 6, body_cream: 6, body_oil: 6, shaving: 0.5, beard: 6,
};
const stepOf = (it: Item) => it.careInfo?.step ?? STEP[it.sub] ?? 5;
// thinnest first inside "serum" step: water-based before oils/emulsions
const texture = (it: Item) => (/squalane|öl|oil|emulsion|in squalane/i.test(it.name) ? 1 : 0);

export interface RoutineStep { item: Item; note: string }
export interface BuiltRoutine { id: string; de: string; steps: RoutineStep[]; warnings: string[]; tips: string[] }

const usable = (items: Item[]) => items.filter((i) => ['face', 'hair', 'styling', 'body', 'deo', 'fragrance'].includes(i.group) && ['available', 'low', 'wearing'].includes(i.status));

function noteFor(it: Item, am: boolean): string {
  if (it.careInfo?.usage) return it.careInfo.usage;
  if (it.sub === 'spf') return 'Als letzter Schritt, grosszügig, auch Ohren und Nacken.';
  if (it.sub === 'cleanser') return am ? 'Kurz mit lauwarmem Wasser.' : 'Gründlich, Tagesschmutz und SPF entfernen.';
  if (hasActive(it, 'aha') || hasActive(it, 'bha')) return 'Auf trockene Haut, Augenpartie aussparen.';
  if (kindsOf(it).has('retinoid')) return 'Erbsengrosse Menge, langsam steigern, morgens SPF.';
  if (it.sub === 'serum') return 'Ein paar Tropfen, einziehen lassen.';
  if (it.sub === 'moisturizer') return 'Haut versiegeln.';
  if (it.sub === 'sea_salt') return 'Ins handtuchfeuchte Haar, dann föhnen.';
  return '';
}

/** Split face products into AM / PM with conflict handling; alternate strong actives across evenings. */
export function buildRoutines(items: Item[], ctx: { uv?: number; humidity?: number } = {}): BuiltRoutine[] {
  const all = usable(items);
  const face = all.filter((i) => i.group === 'face');
  const am: Item[] = [], pm: Item[] = [], pmAlt: Item[] = [];
  const warnings = new Set<string>();

  for (const it of face) {
    const k = kindsOf(it);
    const when = it.careInfo?.when;
    const pmOnly = [...(it.careInfo?.actives || [])].some((a) => ACT[a]?.pmOnly) || when === 'PM';
    const amOnly = it.sub === 'spf' || when === 'AM';
    if (amOnly) { am.push(it); continue; }
    if (pmOnly) {
      // retinoids and acids alternate: retinoid nights vs acid nights
      if (k.has('acid')) pmAlt.push(it); else pm.push(it);
      continue;
    }
    if (k.has('vitc')) { am.push(it); continue; } // vitamin C shines in the morning
    am.push(it); pm.push(it);
  }
  // vitamin C vs niacinamide in the same AM routine -> move niacinamide to PM
  if (am.some((i) => kindsOf(i).has('vitc'))) {
    for (const it of [...am]) if (kindsOf(it).has('calm') && !kindsOf(it).has('vitc') && it.sub !== 'moisturizer') {
      am.splice(am.indexOf(it), 1);
      if (!pm.includes(it)) pm.push(it);
      warnings.add('Vitamin C morgens, Niacinamid abends (The-Ordinary-Empfehlung).');
    }
  }
  // check remaining conflicts inside each list
  const check = (list: Item[], label: string) => {
    for (const c of CONFLICTS) {
      const A = list.filter((i) => kindsOf(i).has(c.a));
      const B = list.filter((i) => kindsOf(i).has(c.b) && !A.includes(i));
      if (A.length && B.length) warnings.add(`${label}: ${c.why}`);
    }
  };
  // copper peptides: keep out of nights with retinoids/acids -> morning
  for (const it of [...pm]) if (kindsOf(it).has('copper') && (pm.some((x) => kindsOf(x).has('retinoid')) || pmAlt.length)) {
    pm.splice(pm.indexOf(it), 1);
    if (!am.some((x) => kindsOf(x).has('vitc'))) am.push(it);
  }
  check(am, 'Morgen');
  check(pm, 'Abend');
  const sort = (l: Item[]) => [...new Set(l)].sort((a, b) => stepOf(a) - stepOf(b) || texture(a) - texture(b));

  const hair = all.filter((i) => i.group === 'hair');
  const styling = all.filter((i) => i.group === 'styling');
  const body = all.filter((i) => i.group === 'body');
  const deo = all.filter((i) => i.group === 'deo');
  const perfume = all.filter((i) => i.group === 'fragrance' && i.sub === 'perfume');
  const spf = am.find((i) => i.sub === 'spf');
  const tips: string[] = [];
  if (!spf && face.length) tips.push('Morgens fehlt ein Sonnenschutz (SPF), wichtig bei Retinoiden und Säuren.');
  if (pmAlt.length && pm.some((i) => kindsOf(i).has('retinoid'))) tips.push('Säure-Abende und Retinoid-Abende abwechseln, zum Beispiel Mo, Mi, Fr Retinoid und Di, Sa Säure.');
  const hum = ctx.humidity ?? 60;
  const stylingPick = hum >= 75 ? styling.find((i) => ['styling_cream', 'leave_in'].includes(i.sub)) ?? styling[0] : styling.find((i) => i.sub === 'sea_salt') ?? styling[0];

  const mk = (id: string, de: string, list: Item[], amFlag: boolean, extraWarn: string[] = []): BuiltRoutine => ({
    id, de, steps: sort(list).map((item) => ({ item, note: noteFor(item, amFlag) })), warnings: extraWarn, tips: [],
  });
  const showerSet = [...body.filter((i) => ['shower_gel', 'shaving'].includes(i.sub)), ...hair.filter((i) => ['shampoo', 'conditioner', 'dandruff'].includes(i.sub))];
  const afterShower = body.filter((i) => ['body_lotion', 'body_cream', 'body_oil', 'beard'].includes(i.sub));
  const amWarn = [...warnings].filter((w) => w.startsWith('Morgen') || w.includes('morgens'));
  const pmWarn = [...warnings].filter((w) => !amWarn.includes(w));

  const routines: BuiltRoutine[] = [
    { ...mk('am', 'Morgen', am, true, amWarn), tips: tips.filter((t) => t.includes('SPF')) },
    { ...mk('pm', 'Abend', pm, false, pmWarn), tips: tips.filter((t) => !t.includes('SPF')) },
  ];
  if (pmAlt.length) routines.push(mk('pm_acid', 'Abend · Säure-Tag', [...pm.filter((i) => !kindsOf(i).has('retinoid')), ...pmAlt], false));
  const finish = (list: Item[]) => [...list, ...(stylingPick ? [stylingPick] : []), ...deo.slice(0, 1), ...perfume.slice(0, 1)];
  routines.push(mk('date', 'Vor dem Date', finish([...showerSet, ...face.filter((i) => ['cleanser', 'moisturizer', 'lip'].includes(i.sub)), ...afterShower]), true));
  routines.push(mk('work', 'Vor der Arbeit', finish(face.filter((i) => ['cleanser', 'moisturizer', 'spf'].includes(i.sub))), true));
  routines.push(mk('event', 'Vor einem Event', finish([...showerSet, ...face.filter((i) => ['cleanser', 'serum', 'moisturizer', 'eye'].includes(i.sub) && !kindsOf(i).has('acid') && !kindsOf(i).has('retinoid')), ...afterShower]), true));
  routines.push(mk('travel', 'Reise-Routine', [...face.filter((i) => ['cleanser', 'moisturizer', 'spf'].includes(i.sub)), ...hair.filter((i) => i.sub === 'shampoo'), ...(stylingPick ? [stylingPick] : []), ...deo.slice(0, 1)], true));
  return routines.filter((r) => r.steps.length);
}

export function restockList(items: Item[]) {
  return items.filter((i) => ['fragrance', 'deo', 'face', 'hair', 'styling', 'body'].includes(i.group) && (i.status === 'low' || i.status === 'empty' || ((i.fragrance?.remainingPct ?? i.deo?.remainingPct ?? i.careInfo?.remainingPct ?? 100) <= 20)));
}

/** Parse actives from a product name / INCI / OCR text. */
export function detectActives(text: string): string[] {
  const t = text.toLowerCase();
  const out = new Set<string>();
  if (/retinol/.test(t)) out.add('retinol');
  if (/retinal(?!dehyd)/.test(t) || /retinaldehyde/.test(t)) out.add('retinal');
  if (/granactive|hydroxypinacolone/.test(t)) out.add('granactive');
  if (/glycolic|glykol|lactic|milchsäure|mandelic|mandel|\baha\b/.test(t)) out.add('aha');
  if (/salicylic|salicyl|\bbha\b/.test(t)) out.add('bha');
  if (/ascorbic acid|ascorbinsäure|vitamin c suspension|l-ascorbic/.test(t)) out.add('vitc');
  if (/ascorbyl|ethyl ascorbic|ascorbyl glucoside|tetrahexyldecyl/.test(t)) out.add('vitc_deriv');
  if (/copper|kupfer/.test(t)) out.add('copper');
  if (/benzoyl/.test(t)) out.add('bp');
  if (/niacinamide|niacinamid/.test(t)) out.add('niacinamide');
  if (/\bzinc\b|zink/.test(t)) out.add('zinc');
  if (/azelaic|azelain/.test(t)) out.add('azelaic');
  if (/hyaluron/.test(t)) out.add('hyaluronic');
  if (/ceramide/.test(t)) out.add('ceramides');
  if (/peptide/.test(t) && !/copper|kupfer/.test(t)) out.add('peptides');
  if (/squalane|squalan/.test(t)) out.add('squalane');
  if (/caffeine|koffein/.test(t)) out.add('caffeine');
  if (/arbutin/.test(t)) out.add('arbutin');
  if (/\bspf\b|lsf|uv filter|sunscreen|sonnenschutz/.test(t)) out.add('spf');
  return [...out];
}
export const activeName = (id: string) => ACT[id]?.de ?? id;
