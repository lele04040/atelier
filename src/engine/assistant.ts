// Rule-based personal stylist (works offline, no LLM). Uses ONLY the real inventory.
import type { Item, Slot } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { COLOR, COLORS } from '../lib/colors';
import { OCCASIONS, STYLES } from './occasions';
import { generate, evaluate, type EngineCtx, type Look, grade } from './outfit';
import { recommendFragrance } from './fragrance';
import { recommendDeo } from './deo';
import { duplicates, gapAnalysis } from './discover';

export interface Reply {
  text: string;
  bullets?: string[];
  looks?: Look[];
  items?: Item[];
  route?: { label: string; href: string };
  askClaude?: boolean;
}

const has = (q: string, ...words: (string | RegExp)[]) => words.some((w) => (typeof w === 'string' ? q.includes(w) : w.test(q)));
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Find inventory items mentioned in free text (brand, name, colour + type). */
export function mentionedItems(text: string, items: Item[]): Item[] {
  const q = norm(text);
  const found: Item[] = [];
  for (const it of items) {
    const name = norm(it.name);
    const words = name.split(/\s+/).filter((w) => w.length >= 4);
    const brand = norm(it.brand || '');
    const subDe = norm(SUB[it.sub]?.de || '');
    const colDe = norm(COLOR[it.colors[0]]?.de || '');
    let hit = false;
    if (name.length >= 4 && q.includes(name)) hit = true;
    else if (words.length && words.filter((w) => q.includes(w)).length >= Math.min(2, words.length)) hit = true;
    else if (brand.length >= 3 && q.includes(brand) && words.some((w) => q.includes(w))) hit = true;
    else if (subDe && q.includes(subDe.split(/[-\s]/)[0].slice(0, 6)) && colDe && q.includes(colDe.slice(0, 5))) hit = true;
    if (hit) found.push(it);
  }
  // one per slot
  const bySlot = new Map<string, Item>();
  for (const f of found) { const s = SUB[f.sub]?.slot ?? f.id; if (!bySlot.has(s)) bySlot.set(s, f); }
  return [...bySlot.values()];
}

function detectOccasion(q: string): string | null {
  const map: [RegExp, string][] = [
    [/date|romant|freundin/, 'date'], [/buro|office|arbeit/, 'office'], [/bank/, 'banking'], [/business formal|anzug|meeting mit kunden/, 'business_formal'],
    [/business/, 'business_casual'], [/restaurant|dinner|essen gehen/, 'restaurant'], [/cafe|kaffee/, 'cafe'], [/hochzeit|wedding/, 'wedding'],
    [/gala/, 'gala'], [/event|veranstaltung|party|club/, 'evening'], [/gym|training|fitness/, 'gym'], [/flughafen|flug|airport/, 'airport'],
    [/strand|beach/, 'beach'], [/wochenende|weekend/, 'weekend'], [/freizeit|casual|chill/, 'leisure'],
  ];
  for (const [re, id] of map) if (re.test(q)) return id;
  return null;
}

function detectStyle(q: string): string | undefined {
  for (const s of STYLES) if (q.includes(norm(s.de))) return s.id;
  if (/all black|ganz schwarz/.test(q)) return 'all_black';
  if (/old money/.test(q)) return 'modern_old_money';
  return undefined;
}

export function answer(question: string, ctx: Omit<EngineCtx, 'occasion'> & { occasion?: string }, extras: { wearCounts?: Record<string, number> } = {}): Reply {
  const q = norm(question);
  const items = ctx.items.filter((i) => !['sold', 'archived', 'wishlist'].includes(i.status));
  const occ = detectOccasion(q) ?? ctx.occasion ?? 'daily';
  const style = detectStyle(q) ?? ctx.style;
  const base: EngineCtx = { ...ctx, occasion: occ, style };
  const perfumes = items.filter((i) => i.group === 'fragrance' && i.sub === 'perfume');
  const deos = items.filter((i) => i.group === 'deo');

  if (!items.length) return { text: 'Deine Garderobe ist noch leer. Scanne zuerst ein paar Teile, dann stelle ich Looks zusammen.', route: { label: 'Zum Scanner', href: '#/scan' } };

  // temperature mentioned ("30 Grad")
  const tm = q.match(/(-?\d{1,2})\s*(grad|°|degrees)/);
  const weather = tm ? { feels: Number(tm[1]), max: Number(tm[1]) + 2, min: Number(tm[1]) - 4, rain: /regen/.test(q), precipProb: /regen/.test(q) ? 80 : 10, wind: 10, humidity: Number(tm[1]) >= 26 ? 70 : 60, uv: Number(tm[1]) >= 25 ? 8 : 3, source: 'manual' as const } : ctx.weather;
  const c: EngineCtx = { ...base, weather };

  // perfume questions
  if (has(q, 'parfum', 'duft', 'fragrance', 'cologne') && !has(q, 'deo')) {
    if (!perfumes.length) return { text: 'Du hast noch kein Parfüm erfasst. Füge deine Düfte im Fragrance Studio hinzu, am schnellsten per Namenssuche.', route: { label: 'Parfüm hinzufügen', href: '#/scan?mode=search' } };
    const r = recommendFragrance(perfumes, { weather, occasion: occ, sprayOffset: ctx.learned?.sprayOffset });
    const top = r.slice(0, 3);
    return {
      text: `Für ${OCCASIONS.find((o) => o.id === occ)?.de ?? 'heute'}${weather ? ` bei gefühlt ${Math.round(weather.feels)} °C` : ''} empfehle ich ${top[0].item.name}, ${top[0].sprays} ${top[0].sprays === 1 ? 'Sprühstoss' : 'Sprühstösse'}.`,
      bullets: [...top[0].reasons, top[0].placement, ...top.slice(1).map((t) => `Alternative: ${t.item.name} (${t.score}/100)`)],
      items: top.map((t) => t.item),
    };
  }
  if (has(q, 'deo')) {
    if (!deos.length) return { text: 'Du hast noch kein Deo erfasst. Scanne den Barcode, dann prüfe ich die Verträglichkeit mit deinen Parfüms.', route: { label: 'Deo scannen', href: '#/scan?mode=barcode' } };
    const perf = mentionedItems(question, perfumes)[0] ?? recommendFragrance(perfumes, { weather, occasion: occ })[0]?.item;
    const r = recommendDeo(deos, perf, { occasion: occ, hot: (weather?.feels ?? 15) >= 25 });
    return { text: perf ? `Zu ${perf.name} passt am besten ${r[0].item.name}.` : `Am vielseitigsten ist ${r[0].item.name}.`, bullets: r.slice(0, 3).map((d) => `${d.item.name}: ${d.score}/100. ${d.reason}`), items: r.slice(0, 3).map((d) => d.item) };
  }
  // watch vs bracelet, necklace
  if (has(q, 'uhr', 'armband', 'watch', 'bracelet') && !has(q, 'kombinier')) {
    const look = generate({ ...c, count: 1 }).looks[0];
    if (!look) return { text: 'Dafür brauche ich mindestens Oberteil, Hose und Schuhe in deiner Garderobe.' };
    const w = look.slots.wrist ? items.find((i) => i.id === look.slots.wrist) : undefined;
    return { text: w ? `Heute ${w.group === 'watch' ? 'die Uhr' : 'das Armband'}: ${w.name}.` : 'Heute bleiben die Handgelenke frei.', bullets: [look.wrist?.note || '', 'Regel: links entweder Uhr oder Armband, nie beides. Rechts frei.'].filter(Boolean), looks: [look] };
  }
  if (has(q, 'kette', 'kreuz', 'necklace')) {
    const look = generate({ ...c, count: 1 }).looks[0];
    return { text: look?.necklace ? look.necklace.note : 'Erfasse deine Kreuzkette unter Schmuck, dann entscheide ich je nach Oberteil.', bullets: ['Sichtbar zu T-Shirt, Henley, Polo und offenem Hemd.', 'Darunter zu Rollkragen, Mock Neck, Krawatte und Gala.', 'Ins Salzwasser nur mit bestätigter Beständigkeit.'], looks: look ? [look] : undefined };
  }
  // travel
  if (has(q, 'brasil', 'reise', 'koffer', 'packen', 'ferien', 'urlaub', 'mitnehmen')) {
    return { text: 'Das plane ich im Reise-Modul: Ziel eingeben, Daten, Aktivitäten. Ich hole das Wetter und packe aus deiner Garderobe.', route: { label: 'Reise planen', href: '#/travel' } };
  }
  // rarely worn
  if (has(q, 'selten', 'nie getragen', 'rarely')) {
    const wear = items.filter((i) => ['tops', 'shirts', 'knit', 'bottoms', 'outer', 'shoes'].includes(i.group)).sort((a, b) => a.wearCount - b.wearCount).slice(0, 6);
    const look = generate({ ...c, pinned: wear[0] ? [wear[0].id] : [], count: 1 }).looks[0];
    return { text: 'Diese Teile trägst du am seltensten. Hier ein Look, der eines davon zurückholt.', items: wear, looks: look ? [look] : undefined };
  }
  if (has(q, 'fehlt', 'kaufen', 'shopping', 'brauche ich')) {
    const gaps = gapAnalysis(items, ctx.profile.colors).slice(0, 5);
    return { text: 'Diese Ergänzungen bringen die meisten neuen Kombinationen (Kaufideen, nicht in deinem Besitz):', bullets: gaps.map((g) => `${g.de}: +${g.gain} Kombinationen. ${g.why}`), route: { label: 'Entdecken öffnen', href: '#/discover' } };
  }
  if (has(q, 'nicht mehr kaufen', 'zu viele', 'duplikat', 'doppelt')) {
    const d = duplicates(items);
    return { text: d.length ? 'Davon hast du schon genug:' : 'Keine auffälligen Duplikate. Gut kuratiert.', bullets: d.map((x) => x.text) };
  }
  if (has(q, 'farbe', 'farben', 'color')) {
    const counts = new Map<string, number>();
    for (const i of items.filter((x) => ['tops', 'shirts', 'knit', 'bottoms', 'outer', 'shoes'].includes(x.group))) counts.set(i.colors[0], (counts.get(i.colors[0]) ?? 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => `${COLOR[id]?.de ?? id}: ${n} Teile`);
    return { text: 'Deine Garderobe lebt von diesen Farben. Für deinen Stil wirken Neutrale mit einem warmen Erdton (Camel, Braun, Oliv) besonders hochwertig.', bullets: [...top, `Profil-Farben: ${(ctx.profile.colors || []).map((c) => COLOR[c]?.de).filter(Boolean).join(', ') || 'noch keine gewählt'}`] };
  }
  if (has(q, 'passen nicht', 'nicht zusammen')) {
    return { text: 'Generell vermeide ich: zwei Akzentfarben gleichzeitig, Leinen mit schwerer Wolle, Hoodie zur Anzugshose (ausser Streetwear), Uhr und Armband zusammen, Wildleder bei Regen und zwei intensive Düfte übereinander.' };
  }
  const nMatch = q.match(/(\d{1,2})\s*(neue )?(looks|outfits)/);
  if (nMatch || has(q, 'woche', 'week')) {
    const n = Math.min(10, nMatch ? Number(nMatch[1]) : 7);
    const r = generate({ ...c, count: n, variant: 'bold' });
    return { text: r.looks.length ? `${r.looks.length} Looks nur aus deiner Garderobe, ohne Neukauf:` : 'Dafür fehlen noch Grundteile.', looks: r.looks };
  }
  if (has(q, 'elegant', 'eleganter')) {
    const r = generate({ ...c, count: 2, variant: 'elegant' });
    return { text: 'So wirkt es eine Stufe feiner, ohne overdressed zu sein:', bullets: ['Gerade Schnitte statt Skinny oder Oversized.', 'Ton-in-Ton mit einem Materialkontrast (Strick zu glattem Stoff).', 'Leder statt Canvas, Loafer oder saubere Ledersneakers.', 'Eine Uhr statt mehrerer Armbänder.', 'Parfüm dezent, 2 Stösse.'], looks: r.looks };
  }
  // combine named items
  const named = mentionedItems(question, items);
  if (named.length || has(q, 'anziehen', 'outfit', 'look', 'tragen', 'wear', 'kombinier', 'heute')) {
    const r = generate({ ...c, pinned: named.map((i) => i.id), count: 2 });
    if (!r.looks.length) return { text: `Dafür fehlen noch: ${r.missing.join(', ')}.`, route: { label: 'Teile hinzufügen', href: '#/scan' } };
    const l = r.looks[0];
    const extra = /und danach|danach|spater/.test(q) ? ['Für den Abend: Armband gegen Uhr tauschen oder umgekehrt, 1 Sprühstoss nachlegen.'] : [];
    return { text: `${named.length ? `Mit ${named.map((i) => i.name).join(' und ')}: ` : ''}${l.title}, ${grade(l.score)}/10.`, bullets: [...l.reasons.slice(0, 3), ...extra], looks: r.looks };
  }
  return {
    text: 'Das kann ich offline beantworten: Outfit für heute oder einen Anlass, Woche planen, Parfüm und Deo, Uhr oder Armband, Kette sichtbar, selten Getragenes, Lücken und Duplikate, Farben, Reise. Für Fotos und freie Fragen nutze „In Claude fragen“.',
    askClaude: true,
  };
}

export const SUGGESTIONS = [
  'Was soll ich heute anziehen?',
  'Erstelle mir sieben Outfits für nächste Woche.',
  'Ich gehe heute ins Büro und danach ins Restaurant.',
  'Was soll ich für ein Date anziehen?',
  'Welches Parfüm passt zu 30 Grad?',
  'Welches Deo passt zu diesem Parfüm?',
  'Soll ich heute mein Tennisarmband oder meine Uhr tragen?',
  'Soll ich meine Kreuzkette sichtbar tragen?',
  'Welche Kleidungsstücke trage ich zu selten?',
  'Was fehlt meiner Garderobe?',
  'Erstelle mir zehn neue Looks ohne neue Kleidung.',
  'Wie kann ich meinen Stil eleganter machen?',
];
export { evaluate, COLORS };
export type { Slot };
