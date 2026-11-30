// Open Beauty Facts lookups (ODbL data). CORS open, verified 30.11.2026.
import type { Draft } from '../catalog/search';
import { detectActives } from '../engine/grooming';
import { parseText } from './parse';

const OBF = 'https://world.openbeautyfacts.org';
const FIELDS = 'code,product_name,product_name_de,product_name_en,brands,quantity,categories_tags,image_front_small_url,image_front_url,ingredients_text';

function subFromCategories(tags: string[] = [], name = ''): { group: any; sub: string } {
  const t = (tags.join(' ') + ' ' + name).toLowerCase();
  if (/deodorant|deo|antiperspirant|antitranspirant/.test(t)) return { group: 'deo', sub: /antiperspirant|antitranspirant/.test(t) ? 'antiperspirant' : /stick/.test(t) ? 'deo_stick' : /roll/.test(t) ? 'roll_on' : 'deo_spray' };
  if (/perfume|parfum|eau-de|eaux-de|fragrance|cologne|toilette/.test(t)) return { group: 'fragrance', sub: 'perfume' };
  if (/after-?shave/.test(t)) return { group: 'fragrance', sub: 'aftershave' };
  if (/shampoo/.test(t)) return { group: 'hair', sub: /dandruff|schuppen/.test(t) ? 'dandruff' : 'shampoo' };
  if (/conditioner|spülung/.test(t)) return { group: 'hair', sub: 'conditioner' };
  if (/hair|haar/.test(t) && /wax|clay|pomade|gel|styling|spray/.test(t)) return { group: 'styling', sub: /clay/.test(t) ? 'clay' : /pomade/.test(t) ? 'pomade' : /gel/.test(t) ? 'gel' : /salt|salz/.test(t) ? 'sea_salt' : /spray/.test(t) ? 'hairspray' : 'wax' };
  if (/sunscreen|sun-|spf|sonnen/.test(t)) return { group: 'face', sub: 'spf' };
  if (/cleans|reinig|wash|nettoy/.test(t) && !/body|shower|dusch/.test(t)) return { group: 'face', sub: 'cleanser' };
  if (/serum|solution|suspension|niacinamide|retinol|acid/.test(t)) return { group: 'face', sub: 'serum' };
  if (/toner|tonique/.test(t)) return { group: 'face', sub: 'toner' };
  if (/shower|dusch|body-wash/.test(t)) return { group: 'body', sub: 'shower_gel' };
  if (/body|lotion|körper/.test(t)) return { group: 'body', sub: 'body_lotion' };
  if (/shav|rasier/.test(t)) return { group: 'body', sub: 'shaving' };
  if (/lip|lippe/.test(t)) return { group: 'face', sub: 'lip' };
  if (/cream|creme|moistur|feuchtigkeit|face|gesicht/.test(t)) return { group: 'face', sub: 'moisturizer' };
  return { group: 'face', sub: 'moisturizer' };
}

function toDraft(p: any, source: string): Draft {
  const name = p.product_name_de || p.product_name || p.product_name_en || 'Unbenanntes Produkt';
  const brand = (p.brands || '').split(',')[0].trim() || undefined;
  const { group, sub } = subFromCategories(p.categories_tags, `${name} ${p.ingredients_text || ''}`);
  const ml = Number((p.quantity || '').match(/(\d+[.,]?\d*)\s?ml/i)?.[1]?.replace(',', '.')) || undefined;
  const d: Draft = {
    _label: [brand, name].filter(Boolean).join(' '), _source: source, _imageUrl: p.image_front_url || p.image_front_small_url,
    group, sub, name, brand, barcode: p.code, colors: [], source: 'barcode', unconfirmed: ['sub'],
  };
  if (group === 'deo') d.deo = { volumeMl: ml, antiperspirant: sub === 'antiperspirant', scent: /unscented|ohne duft|fragrance-free|parfumfrei|sans parfum/i.test(name) ? 'neutral' : undefined };
  else if (group === 'fragrance') { const parsed = parseText(name); d.fragrance = { sizeMl: ml, concentration: parsed.concentration, notesSource: 'unknown' }; }
  else d.careInfo = { volumeMl: ml, actives: detectActives(`${name} ${p.ingredients_text || ''}`) };
  return d;
}

async function get(url: string, timeoutMs = 9000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
  } finally { clearTimeout(t); }
}

/** Barcode lookup. Returns null when the product is unknown (that is normal). */
export async function lookupBarcode(code: string): Promise<Draft | null> {
  const clean = code.replace(/\D/g, '');
  if (!clean) return null;
  try {
    const r = await get(`${OBF}/api/v2/product/${clean}.json?fields=${FIELDS}`);
    const j = await r.json();
    if (j.status === 1 && j.product) return toDraft({ ...j.product, code: clean }, 'Open Beauty Facts');
  } catch { /* offline */ }
  return null;
}

export async function searchOBF(q: string): Promise<Draft[]> {
  if (q.trim().length < 3) return [];
  try {
    const r = await get(`${OBF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=12&fields=${FIELDS}`);
    const j = await r.json();
    return (j.products || []).filter((p: any) => p.product_name || p.product_name_de).map((p: any) => toDraft(p, 'Open Beauty Facts'));
  } catch {
    return [];
  }
}

/** GS1 Digital Link QR codes carry a GTIN after /01/. */
export function gtinFromUrl(text: string): string | null {
  const m = text.match(/\/01\/(\d{8,14})/);
  return m ? m[1].replace(/^0+(?=\d{8,13}$)/, '') : null;
}
