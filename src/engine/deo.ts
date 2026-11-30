import type { Character, Item } from '../lib/types';
import { intensity } from './fragrance';

const FAMILIES: Record<string, Character[]> = {
  fresh: ['frisch', 'zitrisch', 'aquatisch', 'grün', 'clean', 'seifig', 'tropisch'],
  woody: ['holzig', 'aromatisch', 'moschus', 'pudrig', 'ledrig', 'rauchig', 'oud', 'elegant'],
  sweet: ['süss', 'gourmand', 'amber', 'warm', 'cremig', 'würzig', 'dunkel'],
  floral: ['blumig', 'fruchtig'],
};
function famOf(chars: Character[] = []) {
  const counts = Object.entries(FAMILIES).map(([k, v]) => [k, chars.filter((c) => v.includes(c)).length] as const);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] ? counts[0][0] : 'neutral';
}
const CLASH: Record<string, string[]> = { fresh: ['sweet'], sweet: ['fresh', 'floral'], floral: ['sweet'], woody: [] };

export interface DeoMatch {
  item: Item;
  score: number;
  reason: string;
}

const norm = (s?: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

export function deoCompat(deo: Item, perfume: Item | null | undefined, ctx: { occasion?: string; hot?: boolean } = {}): DeoMatch {
  const d = deo.deo || {};
  const kind = d.antiperspirant || deo.sub === 'antiperspirant' ? 'Antitranspirant' : deo.sub === 'body_spray' ? 'Body Spray' : 'Deodorant';
  let score: number, reason: string;
  if (!perfume) {
    score = d.scent === 'strong' ? 60 : 80;
    reason = `${kind}, heute ohne Parfüm.`;
  } else if (d.scent === 'neutral') {
    score = 100;
    reason = 'Duftneutral, konkurriert nicht mit dem Parfüm.';
  } else if (d.line && (norm(perfume.name).includes(norm(d.line)) || norm(d.line).includes(norm(perfume.name)))) {
    score = 100;
    reason = 'Gleiche Duftlinie, verstärkt das Parfüm sauber.';
  } else {
    const a = famOf(d.characters), b = famOf(perfume.fragrance?.characters);
    const strongBoth = (d.scent === 'strong' || deo.sub === 'body_spray') && intensity(perfume) >= 3;
    if (strongBoth) { score = 20; reason = 'Zwei intensive Düfte überlagern sich.'; }
    else if (a === b || a === 'neutral') { score = 85; reason = 'Ähnliche Duftfamilie, harmoniert.'; }
    else if (CLASH[a]?.includes(b)) { score = 35; reason = 'Gegensätzliche Duftrichtung, lieber duftneutral.'; }
    else { score = 70; reason = 'Verschieden, aber verträglich, wenn das Deo dezent ist.'; }
    if (d.scent === 'light') score = Math.min(100, score + 5);
  }
  if (ctx.hot || ctx.occasion === 'gym') {
    if (d.antiperspirant || deo.sub === 'antiperspirant') { score = Math.min(100, score + 8); reason += ' Bei Hitze oder Sport hilft ein Antitranspirant gegen Schweiss.'; }
  }
  if (ctx.occasion && ['office', 'banking', 'business_formal'].includes(ctx.occasion) && d.scent === 'neutral') score = Math.min(100, score + 3);
  if ((d.remainingPct ?? 100) <= 5) score -= 30;
  return { item: deo, score: Math.max(0, Math.round(score)), reason };
}

export function recommendDeo(deos: Item[], perfume: Item | null | undefined, ctx: { occasion?: string; hot?: boolean } = {}) {
  return deos.filter((d) => d.group === 'deo').map((d) => deoCompat(d, perfume, ctx)).sort((a, b) => b.score - a.score);
}
