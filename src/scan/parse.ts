// Turn OCR text, product names and shop links into editable suggestions. Never invents values.
import type { Concentration } from '../lib/types';
import { KNOWN_BRANDS } from '../catalog/products';
import { PERFUME_BRANDS } from '../catalog/perfumes';
import { COLORS } from '../lib/colors';
import { SUBS } from '../lib/taxonomy';
import { detectActives } from '../engine/grooming';

const BRANDS = [...new Set([...KNOWN_BRANDS, ...PERFUME_BRANDS])].sort((a, b) => b.length - a.length);

export interface Parsed {
  brand?: string;
  name?: string;
  ml?: number;
  concentration?: Concentration;
  actives: string[];
  materials: { name: string; pct: number }[];
  articleNo?: string;
  size?: string;
  price?: { value: number; currency: string };
  color?: string;
  sub?: string;
  care: string[];
}

const MATERIAL_WORDS: [RegExp, string][] = [
  [/baumwolle|cotton|coton|algodão|algodon/i, 'Baumwolle'], [/leinen|linen|lin\b/i, 'Leinen'], [/kaschmir|cashmere/i, 'Kaschmir'],
  [/merino/i, 'Merino'], [/wolle|wool|laine/i, 'Wolle'], [/seide|silk|soie/i, 'Seide'], [/polyester/i, 'Polyester'],
  [/elasthan|elastane|spandex/i, 'Elasthan'], [/viskose|viscose/i, 'Viskose'], [/polyamid|nylon/i, 'Nylon'], [/leder|leather|cuir/i, 'Leder'],
];

export function parseText(text: string): Parsed {
  const t = text.replace(/\s+/g, ' ');
  const low = t.toLowerCase();
  const out: Parsed = { actives: detectActives(t), materials: [], care: [] };
  out.brand = BRANDS.find((b) => low.includes(b.toLowerCase()));
  const ml = low.match(/(\d{2,4}(?:[.,]\d)?)\s?ml\b/);
  if (ml) out.ml = Number(ml[1].replace(',', '.'));
  if (/extrait/.test(low)) out.concentration = 'Extrait';
  else if (/\belixir\b/.test(low)) out.concentration = 'Elixir';
  else if (/eau de parfum|\bedp\b/.test(low)) out.concentration = 'EdP';
  else if (/eau de toilette|\bedt\b/.test(low)) out.concentration = 'EdT';
  else if (/eau de cologne|\bedc\b/.test(low)) out.concentration = 'EdC';
  else if (/\bparfum\b/.test(low) && !/eau de/.test(low)) out.concentration = 'Parfum';
  const matRe = /(\d{1,3})\s?%\s?([a-zäöüéè]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = matRe.exec(t))) {
    const hit = MATERIAL_WORDS.find(([re]) => re.test(m![2]));
    if (hit && !out.materials.some((x) => x.name === hit[1])) out.materials.push({ name: hit[1], pct: Number(m[1]) });
  }
  const art = t.match(/(?:art(?:ikel)?\.?\s?-?\s?n(?:r|o)\.?|style|ref\.?|item)\s?:?\s?([A-Z0-9][A-Z0-9-]{4,})/i);
  if (art) out.articleNo = art[1];
  const size = t.match(/(?:grösse|größe|size|taille|gr\.)\s?:?\s?(XXS|XS|S|M|L|XL|XXL|3XL|\d{2}(?:\/\d{2})?)/i);
  if (size) out.size = size[1].toUpperCase();
  const price = t.match(/(CHF|EUR|€|USD|\$|BRL|R\$)\s?(\d{1,5}(?:[.,]\d{2})?)|(\d{1,5}(?:[.,]\d{2})?)\s?(CHF|EUR|€)/i);
  if (price) {
    const cur = (price[1] || price[4] || '').replace('€', 'EUR').replace('R$', 'BRL').replace('$', 'USD').toUpperCase();
    out.price = { value: Number((price[2] || price[3]).replace(',', '.')), currency: cur };
  }
  if (/30\s?°|30 grad|30c/i.test(t)) out.care.push('30 °C waschen');
  if (/40\s?°/.test(t)) out.care.push('40 °C waschen');
  if (/nicht.*trockner|do not tumble/i.test(t)) out.care.push('Nicht in den Trockner');
  if (/chemisch reinigen|dry clean/i.test(t)) out.care.push('Chemische Reinigung');
  if (/hand ?wash|handwäsche/i.test(t)) out.care.push('Handwäsche');
  out.color = guessColor(low);
  out.sub = guessSub(low);
  return out;
}

const COLOR_WORDS: [RegExp, string][] = [
  [/schwarz|black|noir|preto/, 'black'], [/anthrazit|charcoal/, 'anthracite'], [/off[- ]?white|ecru|ivory|elfenbein/, 'offwhite'],
  [/weiss|weiß|white|blanc|branco/, 'white'], [/creme|cream/, 'cream'], [/beige|sand|stone/, 'beige'], [/camel/, 'camel'],
  [/taupe/, 'taupe'], [/braun|brown|marron|chocolate|cognac/, 'brown'], [/khaki/, 'khaki'], [/navy|dunkelblau|marine/, 'navy'],
  [/hellblau|light blue|sky/, 'lightblue'], [/denim|indigo/, 'denim'], [/oliv|olive/, 'olive'], [/salbei|sage/, 'sage'],
  [/grün|gruen|green/, 'green'], [/bordeaux|burgundy|weinrot/, 'burgundy'], [/rot\b|red\b/, 'red'], [/rosa|pink/, 'pink'],
  [/gelb|yellow/, 'yellow'], [/orange/, 'orange'], [/lila|violett|purple/, 'purple'], [/hellgrau|light grey|light gray/, 'lightgrey'],
  [/grau|grey|gray|gris/, 'grey'], [/blau|blue|bleu/, 'blue'],
];
export function guessColor(low: string): string | undefined {
  return COLOR_WORDS.find(([re]) => re.test(low))?.[1];
}

const SUB_WORDS: [RegExp, string][] = [
  [/air ?force|af1/, 'sneaker_leather'], [/mcqueen|achilles|minimal sneaker/, 'sneaker_minimal'], [/samba|dunk|550|chuck/, 'sneaker_retro'],
  [/sneaker|trainer|turnschuh/, 'sneaker_leather'], [/running|laufschuh/, 'sneaker_sport'], [/penny/, 'penny_loafer'], [/loafer|mokassin/, 'loafer'],
  [/chelsea/, 'chelsea'], [/desert/, 'desert_boot'], [/oxford shoe|oxford-schuh/, 'oxford_shoe'], [/derby/, 'derby'], [/boot|stiefel/, 'boots'],
  [/sandal/, 'sandals'], [/rollkragen|turtleneck|roll neck/, 'turtleneck'], [/mock ?neck|stehkragen/, 'mockneck'], [/half[- ]?zip|troyer/, 'halfzip'],
  [/quarter[- ]?zip/, 'quarterzip'], [/cardigan|strickjacke/, 'cardigan'], [/zip[- ]?hoodie/, 'zip_hoodie'], [/hoodie|kapuzen/, 'hoodie'],
  [/sweatshirt|sweater(?!.*knit)/, 'sweatshirt'], [/pullunder|vest knit/, 'sweater_vest'], [/v[- ]?neck.*(pullover|knit|strick)/, 'vneck_knit'],
  [/crew ?neck|rundhals.*pullover|pullover|jumper|strick/, 'crewneck'], [/polo/, 'polo'], [/henley/, 'henley'], [/muscle/, 'tee_muscle'],
  [/oversize/, 'tee_oversized'], [/t-?shirt|tee\b/, 'tee'], [/longsleeve|langarmshirt/, 'longsleeve'], [/tank/, 'tank'],
  [/oxford/, 'shirt_oxford'], [/leinenhemd|linen shirt/, 'shirt_linen'], [/overshirt|hemdjacke|shacket/, 'overshirt'], [/flanell|flannel/, 'flannel'],
  [/hemd|shirt/, 'shirt_casual'], [/anzugshose|suit trouser|pleated trouser/, 'suit_trousers'], [/chino/, 'chinos'], [/jeans|denim pant/, 'jeans'],
  [/leinenhose|linen trouser|linen pant/, 'linen_trousers'], [/cargo/, 'cargo'], [/jogger|jogginghose|sweatpant/, 'joggers'], [/badehose|swim/, 'swim'],
  [/shorts|bermuda/, 'shorts'], [/stoffhose|trousers|hose|pants/, 'trousers'], [/chesterfield/, 'chesterfield'], [/trench/, 'trench'],
  [/wollmantel|wool coat|overcoat|mantel|coat/, 'wool_coat'], [/daunen|down jacket|puffer/, 'down_jacket'], [/lederjacke|leather jacket|biker|perfecto/, 'leather_jacket'],
  [/wildleder|suede/, 'suede_jacket'], [/harrington/, 'harrington'], [/bomber/, 'bomber'], [/jeansjacke|denim jacket|trucker/, 'jean_jacket'],
  [/regenjacke|rain/, 'rain_jacket'], [/blazer/, 'blazer'], [/sakko|sport coat/, 'sport_coat'], [/weste|waistcoat|gilet/, 'waistcoat'],
  [/kreuz|cross/, 'cross_necklace'], [/tennis ?arm|tennis bracelet/, 'tennis_bracelet'], [/panzer|cuban|curb/, 'chain_bracelet'],
  [/kette|necklace|chain/, 'necklace'], [/armband|bracelet/, 'chain_bracelet'], [/siegelring|signet/, 'signet_ring'], [/ring\b/, 'ring'],
  [/uhr|watch|chronograph/, 'steel_watch'], [/schal|scarf/, 'scarf'], [/gürtel|guertel|belt/, 'belt'], [/sonnenbrille|sunglass/, 'sunglasses'],
  [/rucksack|backpack/, 'backpack'], [/tasche|bag|tote/, 'bag'], [/mütze|beanie/, 'beanie'], [/cap\b|kappe/, 'cap'], [/socke|sock/, 'socks'],
  [/eau de|parfum|perfume|cologne/, 'perfume'], [/antitranspirant|antiperspirant/, 'antiperspirant'], [/deo/, 'deo_spray'],
  [/shampoo/, 'shampoo'], [/conditioner|spülung/, 'conditioner'], [/sea salt|meersalz/, 'sea_salt'], [/clay/, 'clay'], [/pomade/, 'pomade'],
  [/serum|niacinamide|retinol/, 'serum'], [/cleanser|reinig/, 'cleanser'], [/spf|sonnenschutz|sunscreen/, 'spf'], [/creme|cream|moistur/, 'moisturizer'],
];
export function guessSub(low: string): string | undefined {
  return SUB_WORDS.find(([re]) => re.test(low))?.[1];
}

/** Parse a shop URL slug: brand, product name, colour, category. Shops block reading the page itself from a browser (CORS). */
export function parseShopLink(url: string) {
  let u: URL;
  try { u = new URL(url.trim()); } catch { return null; }
  const host = u.hostname.replace(/^www\./, '');
  const retailer = host.split('.').slice(-2, -1)[0];
  const slug = decodeURIComponent(u.pathname).split('/').filter(Boolean).sort((a, b) => b.length - a.length)[0] || '';
  const words = slug.replace(/\.(html?|aspx?)$/, '').replace(/[-_+]/g, ' ').replace(/\b[a-z]{0,3}\d[a-z0-9]{4,}\b/gi, '').replace(/\s+/g, ' ').trim();
  const p = parseText(words);
  let name = words;
  if (p.brand) name = name.replace(new RegExp(p.brand.replace(/[^a-z0-9 ]/gi, '.'), 'i'), '').trim();
  name = name.split(' ').map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
  return { retailer: retailer ? retailer[0].toUpperCase() + retailer.slice(1) : host, url: u.toString(), brand: p.brand, name: name || undefined, color: p.color, sub: p.sub };
}

export { COLORS, SUBS };
