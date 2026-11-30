// "Claude-Brücke": builds a complete stylist briefing to paste into the Claude app together with a photo.
// Uses the existing Claude subscription, no API key, no cost. Nothing is sent automatically.
import type { Item, Profile } from '../lib/types';
import { SUB, statusDef } from '../lib/taxonomy';
import { COLOR } from '../lib/colors';
import { STYLE } from './occasions';
import type { Look } from './outfit';
import { OCC } from './occasions';
import type { WeatherCtx } from '../lib/weather';

const line = (i: Item) => {
  const col = i.colors.map((c) => COLOR[c]?.de).filter(Boolean).join('/');
  const bits = [SUB[i.sub]?.de, col, i.material, i.fit, i.brand].filter(Boolean).join(', ');
  return `- ${i.name} (${bits})${i.status !== 'available' ? ` [${statusDef(i.status).de}]` : ''}`;
};

export function inventoryText(items: Item[], max = 160) {
  const owned = items.filter((i) => !['sold', 'archived', 'wishlist'].includes(i.status));
  const groups = new Map<string, Item[]>();
  for (const i of owned) groups.set(i.group, [...(groups.get(i.group) || []), i]);
  const out: string[] = [];
  let n = 0;
  for (const [g, list] of groups) {
    out.push(`\n${g.toUpperCase()}`);
    for (const i of list) { if (n++ >= max) break; out.push(line(i)); }
  }
  return out.join('\n');
}

export function profileText(p: Profile) {
  return [
    p.heightCm ? `Grösse ${p.heightCm} cm` : '', p.build ? `Körperbau ${p.build}` : '', p.wristCm ? `Handgelenk ${p.wristCm} cm` : '',
    p.styles.length ? `Stile: ${p.styles.map((s) => STYLE[s]?.de ?? s).join(', ')}` : '',
    p.colors.length ? `Lieblingsfarben: ${p.colors.map((c) => COLOR[c]?.de ?? c).join(', ')}` : '',
    p.rules.alwaysNecklace ? 'Regel: silberne Kreuzkette immer (sichtbar oder darunter).' : '',
    p.rules.oneOnLeftWrist ? 'Regel: linkes Handgelenk entweder Uhr oder Armband, nie beides. Rechts frei.' : '',
    p.rules.silver ? 'Silberschmuck bevorzugt, keine Logos, nichts Protziges.' : '',
    p.hair.part === 'middle' ? 'Haare: natürlicher Mittelscheitel.' : '',
  ].filter(Boolean).join('\n');
}

export function lookText(look: Look, items: Item[]) {
  const byId = new Map(items.map((i) => [i.id, i]));
  return Object.entries(look.slots).map(([s, id]) => { const i = byId.get(id!); return i ? `- ${s}: ${i.name}` : ''; }).filter(Boolean).join('\n');
}

export function lookCheckPrompt(opts: { profile: Profile; items: Item[]; occasion: string; worn?: Item[]; look?: Look; weather?: WeatherCtx | null; note?: string }) {
  const occ = OCC[opts.occasion]?.de ?? opts.occasion;
  return `Du bist mein persönlicher Stylist (Menswear, Quiet Luxury). Ich schicke dir gleich ein Foto von mir im Outfit.

Anlass: ${occ}${opts.weather ? `, gefühlt ${Math.round(opts.weather.feels)} °C${opts.weather.rain ? ', Regen' : ''}` : ''}.
${opts.note ? `Notiz: ${opts.note}\n` : ''}
MEIN PROFIL
${profileText(opts.profile)}
${opts.worn?.length ? `\nICH TRAGE (laut meiner App)\n${opts.worn.map(line).join('\n')}` : ''}
${opts.look ? `\nREGELBASIERTE APP-NOTE: ${(opts.look.score / 10).toFixed(1)}/10` : ''}

Bitte:
1. Gib eine Note von 0 bis 10 (eine Nachkommastelle) für diesen Anlass.
2. Erkläre kurz, warum: Farben, Passform, Proportionen, Länge, Schuhe, Kreuzkette, linkes Handgelenk, Gesamtwirkung.
3. Nenne die 3 wirksamsten Verbesserungen, nur mit Teilen aus meiner Liste unten.
4. Getrennt davon höchstens 2 Kaufideen (klar als Idee markiert).
5. Kurz: Haare und Duft passend zum Look.

MEINE GARDEROBE
${inventoryText(opts.items)}`;
}

export function freeQuestionPrompt(question: string, profile: Profile, items: Item[], weather?: WeatherCtx | null) {
  return `Du bist mein persönlicher Stylist. Antworte auf Deutsch, konkret und nur mit Teilen, die ich besitze. Kaufideen getrennt und als Idee markieren.

FRAGE: ${question}
${weather ? `\nWETTER: gefühlt ${Math.round(weather.feels)} °C, Luftfeuchte ${Math.round(weather.humidity)} %${weather.rain ? ', Regen' : ''}` : ''}

MEIN PROFIL
${profileText(profile)}

MEINE GARDEROBE
${inventoryText(items)}`;
}

export async function copyAndOpen(text: string, url: string) {
  let copied = false;
  try { await navigator.clipboard.writeText(text); copied = true; } catch { copied = false; }
  window.open(url, '_blank', 'noopener');
  return copied;
}
