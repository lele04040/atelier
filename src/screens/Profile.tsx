import { Heart, Image as ImageIcon, Droplet, Sparkles, LayoutGrid, CalendarDays, Plane, Compass, BarChart3, WashingMachine, Settings, BookOpen, RotateCcw } from 'lucide-react';
import { useItems } from '../lib/hooks';
import { useLearned, useProfile } from '../lib/settings';
import { updateProfile, updateLearned } from '../lib/settings';
import { COLORS, colorHex } from '../lib/colors';
import { STYLES } from '../engine/occasions';
import { learnedSummary } from '../engine/learning';
import { Card, Chip, Field, Input, Page, Section, Select, Toggle, cx } from '../ui/kit';
import { go } from '../lib/router';

const STUDIO = [
  { href: '/favorites', de: 'Favoriten', sub: 'Looks, Kombis, Teile', I: Heart },
  { href: '/photos', de: 'Echte Bilder', sub: 'Fotos ergänzen', I: ImageIcon },
  { href: '/fragrance', de: 'Fragrance Studio', sub: 'Düfte, Deo, Rotation', I: Droplet },
  { href: '/grooming', de: 'Grooming', sub: 'Routinen, Pflege', I: Sparkles },
  { href: '/outfits', de: 'Outfit Studio', sub: 'Collagen, Export', I: LayoutGrid },
  { href: '/calendar', de: 'Kalender', sub: 'Geplant, getragen', I: CalendarDays },
  { href: '/travel', de: 'Reisen', sub: 'Packliste, Wetter', I: Plane },
  { href: '/discover', de: 'Entdecken', sub: 'Stile, Lücken, Wunsch', I: Compass },
  { href: '/analytics', de: 'Statistik', sub: 'Werte, Nutzung', I: BarChart3 },
  { href: '/laundry', de: 'Wäsche', sub: 'Korb, Reinigung', I: WashingMachine },
  { href: '/settings', de: 'Einstellungen', sub: 'Sicherung, Sperre', I: Settings },
  { href: '/guide', de: 'Anleitung', sub: 'So nutzt du ATELIER', I: BookOpen },
];

export default function Profile() {
  const p = useProfile();
  const learned = useLearned();
  const items = useItems();
  const necklaces = items.filter((i) => i.group === 'jewelry' && ['cross_necklace', 'necklace', 'pendant'].includes(i.sub));
  const summary = learnedSummary(learned, items);
  const toggleIn = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <Page kicker="The Art of Personal Style" title="Profil">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {STUDIO.map(({ href, de, sub, I }) => (
          <button key={href} onClick={() => go(href)} className="press card flex flex-col gap-2 p-4 text-left">
            <I size={20} strokeWidth={1.5} className="text-accent" />
            <span><span className="block font-medium">{de}</span><span className="t-small block text-muted">{sub}</span></span>
          </button>
        ))}
      </div>

      <Section title="Über dich">
        <Card className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name (optional)"><Input value={p.name ?? ''} onChange={(e) => updateProfile({ name: e.target.value || undefined })} /></Field>
            <Field label="Grösse (cm)"><Input inputMode="numeric" value={p.heightCm ?? ''} onChange={(e) => updateProfile({ heightCm: Number(e.target.value) || undefined })} /></Field>
            <Field label="Körperbau"><Input value={p.build ?? ''} onChange={(e) => updateProfile({ build: e.target.value || undefined })} placeholder="sportlich" /></Field>
            <Field label="Handgelenk (cm)" hint="Für Uhrengrösse und Armbandlänge"><Input value={p.wristCm ?? ''} onChange={(e) => updateProfile({ wristCm: e.target.value || undefined })} placeholder="18 bis 18,5" /></Field>
          </div>
          <Field label="Haare"><Select value={p.hair.part} onChange={(v) => updateProfile({ hair: { ...p.hair, part: v as any } })} options={[{ id: 'middle', label: 'Natürlicher Mittelscheitel' }, { id: 'side', label: 'Seitenscheitel' }, { id: 'none', label: 'Kein Scheitel' }]} /></Field>
        </Card>
      </Section>

      <Section title="Stilrichtungen">
        <div className="flex flex-wrap gap-2">{STYLES.map((s) => <Chip key={s.id} active={p.styles.includes(s.id)} onClick={() => updateProfile({ styles: toggleIn(p.styles, s.id) })}>{s.de}</Chip>)}</div>
      </Section>
      <Section title="Lieblingsfarben">
        <div className="flex flex-wrap gap-2">{COLORS.map((c) => (
          <button key={c.id} onClick={() => updateProfile({ colors: toggleIn(p.colors, c.id), avoidColors: p.avoidColors.filter((x) => x !== c.id) })} className={cx('press flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[0.78rem]', p.colors.includes(c.id) ? 'border-ink' : 'border-line')}>
            <span className="h-5 w-5 rounded-full border border-line" style={{ background: colorHex(c.id) }} />{c.de}
          </button>
        ))}</div>
        <div className="t-label mb-2 mt-4 text-muted">Vermeiden</div>
        <div className="flex flex-wrap gap-2">{COLORS.filter((c) => c.cls === 'accent').map((c) => <Chip key={c.id} active={p.avoidColors.includes(c.id)} onClick={() => updateProfile({ avoidColors: toggleIn(p.avoidColors, c.id), colors: p.colors.filter((x) => x !== c.id) })}>{c.de}</Chip>)}</div>
      </Section>

      <Section title="Schmuckregeln">
        <Card className="divide-y divide-line py-1">
          <Toggle checked={p.rules.alwaysNecklace} onChange={(v) => updateProfile({ rules: { ...p.rules, alwaysNecklace: v } })} label="Kette immer tragen" hint="Sichtbar oder unter der Kleidung, je nach Look" />
          {p.rules.alwaysNecklace && necklaces.length > 0 && (
            <div className="py-3"><Field label="Welche Kette"><Select value={p.rules.necklaceId ?? ''} onChange={(v) => updateProfile({ rules: { ...p.rules, necklaceId: v || undefined } })} options={[{ id: '', label: 'Automatisch (Kreuzkette)' }, ...necklaces.map((n) => ({ id: n.id, label: n.name }))]} /></Field></div>
          )}
          <Toggle checked={p.rules.oneOnLeftWrist} onChange={(v) => updateProfile({ rules: { ...p.rules, oneOnLeftWrist: v } })} label="Links Uhr oder Armband, nie beides" />
          <Toggle checked={p.rules.rightWristFree} onChange={(v) => updateProfile({ rules: { ...p.rules, rightWristFree: v } })} label="Rechtes Handgelenk frei" />
          <Toggle checked={p.rules.silver} onChange={(v) => updateProfile({ rules: { ...p.rules, silver: v } })} label="Silber bevorzugen" hint="Goldene Teile bekommen Abzug" />
          <Toggle checked={p.rules.noLogos} onChange={(v) => updateProfile({ rules: { ...p.rules, noLogos: v } })} label="Keine auffälligen Logos" />
          <div className="py-3"><Field label={`Höchstens ${p.rules.maxAccessories} sichtbare Accessoires`}><input type="range" min={2} max={7} value={p.rules.maxAccessories} onChange={(e) => updateProfile({ rules: { ...p.rules, maxAccessories: Number(e.target.value) } })} className="w-full accent-[var(--ink)]" /></Field></div>
        </Card>
      </Section>

      <Section title="Wie mutig?">
        <Card>
          <input type="range" min={0} max={100} value={p.experiment} onChange={(e) => updateProfile({ experiment: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
          <div className="t-small mt-1 flex justify-between text-muted"><span>Bewährt</span><span>Experimentell</span></div>
        </Card>
      </Section>

      <Section title="Was ATELIER gelernt hat" action={summary.length > 0 && <button className="t-small flex items-center gap-1 underline" onClick={() => updateLearned((l) => { l.warmthOffset = 0; l.sprayOffset = 0; l.formality = {}; l.items = {}; l.colorPairs = {}; l.subs = {}; })}><RotateCcw size={13} />Alles zurücksetzen</button>}>
        {!summary.length ? <p className="t-small text-muted">Noch nichts. Gib Feedback zu Looks, dann passt ATELIER Wärme, Formalität, Farben und Duftmenge an.</p> : (
          <Card className="divide-y divide-line p-0">{summary.map((s) => (
            <div key={s.key} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="t-small">{s.text}</span>
              <button className="t-small text-muted underline" onClick={() => updateLearned((l) => { const [k, sub] = s.key.split('.'); if (!sub) (l as any)[k] = 0; else delete (l as any)[k][s.key.slice(k.length + 1)]; })}>zurücksetzen</button>
            </div>
          ))}</Card>
        )}
      </Section>
    </Page>
  );
}
