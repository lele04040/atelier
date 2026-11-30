import { useState, type ReactNode } from 'react';
import { Wand2, Camera, Check } from 'lucide-react';
import type { Item, Group, Status, Character, Season } from '../lib/types';
import { GROUPS, SUBS, SUB, STATUS, SEASONS, FITS, MATERIALS, subsOf } from '../lib/taxonomy';
import { COLORS, colorHex } from '../lib/colors';
import { CHARACTERS, EFFECTS } from '../engine/fragrance';
import { ACTIVES } from '../engine/grooming';
import { Button, Chip, Field, Input, Select, Stars, TextArea, Toggle, cx, toast } from './kit';
import { ItemImage } from './media';
import { prepareImage, cutoutFlood, dominantColors, aHash, loadBitmap, toCanvas } from '../lib/image';
import { saveImage, db } from '../lib/db';
import { aiRemoveBackground } from '../scan/engines';

const num = (v: string) => (v === '' ? undefined : Number(v.replace(',', '.')));
const list = (v: string) => v.split(',').map((s) => s.trim()).filter(Boolean);
const TRI = [{ id: 'unknown', label: 'Unbekannt' }, { id: 'yes', label: 'Ja' }, { id: 'no', label: 'Nein' }];

export function ItemEditor({ value, onChange }: { value: Item; onChange: (i: Item) => void }) {
  const it = value;
  const set = (patch: Partial<Item>) => onChange({ ...it, ...patch, unconfirmed: (it.unconfirmed || []).filter((f) => !Object.keys(patch).includes(f)) });
  const g = it.group;
  const kind = GROUPS.find((x) => x.id === g)?.kind;
  const [busy, setBusy] = useState<string | null>(null);

  const newPhoto = async (file: File) => {
    setBusy('Foto wird vorbereitet');
    try {
      const p = await prepareImage(file);
      const imageId = await saveImage(p.original, 'original', p.w, p.h);
      const thumbId = await saveImage(p.thumb, 'thumb');
      const cut = await cutoutFlood(p.canvas);
      const cutoutId = cut?.ok ? await saveImage(cut.blob, 'cutout') : undefined;
      const cols = await dominantColors(cut?.ok ? cut.blob : p.thumb);
      onChange({ ...it, imageId, thumbId, cutoutId, hash: await aHash(p.thumb), colors: it.colors.length ? it.colors : cols.slice(0, 2).map((c) => c.id), unconfirmed: [...new Set([...(it.unconfirmed || []), ...(it.colors.length ? [] : ['colors'])])] });
      if (!cut?.ok) toast('Hintergrund unruhig, Freistellen per KI möglich');
    } finally { setBusy(null); }
  };
  const aiCut = async () => {
    const src = it.imageId ? await db.images.get(it.imageId) : null;
    if (!src) return;
    setBusy('KI-Modell lädt (einmalig ca. 45 MB)');
    try {
      const blob = await aiRemoveBackground(src.blob);
      const c = toCanvas(await loadBitmap(blob), 1200);
      const { trim, canvasBlob } = await import('../lib/image');
      const cutoutId = await saveImage(await canvasBlob(trim(c), 'image/png'), 'cutout');
      onChange({ ...it, cutoutId });
      toast('Freigestellt');
    } catch (e) {
      toast('KI-Freistellen nicht möglich: Netz oder Speicher');
    } finally { setBusy(null); }
  };

  return (
    <div className="space-y-5">
      <div className="flex gap-3">
        <div className="relative h-36 w-28 shrink-0 overflow-hidden rounded-2xl border border-line bg-photo">
          <ItemImage item={it} className="h-full w-full p-2" />
        </div>
        <div className="flex flex-col justify-center gap-2">
          <label className="press inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[0.82rem]">
            <Camera size={15} /> {it.imageId ? 'Neues Foto' : 'Foto hinzufügen'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && newPhoto(e.target.files[0])} />
          </label>
          {it.imageId && <Button size="sm" variant="secondary" icon={<Wand2 size={15} />} onClick={aiCut}>KI-Freistellen</Button>}
          {it.cutoutId && <button className="t-small text-muted underline" onClick={() => onChange({ ...it, cutoutId: undefined })}>Originalfoto zeigen</button>}
          {busy && <span className="t-small text-muted loading">{busy}</span>}
        </div>
      </div>

      {!!it.unconfirmed?.length && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent-soft p-3">
          <span className="t-small">Automatisch erkannt, bitte prüfen: {it.unconfirmed.map((f) => ({ sub: 'Kategorie', colors: 'Farbe', 'fragrance.notes': 'Duftnoten' } as Record<string, string>)[f] ?? f).join(', ')}.</span>
          <Button size="sm" variant="secondary" icon={<Check size={14} />} onClick={() => onChange({ ...it, unconfirmed: [] })}>Stimmt</Button>
        </div>
      )}

      <Field label="Name"><Input value={it.name} onChange={(e) => set({ name: e.target.value })} placeholder="z. B. Schwarzer Rollkragen" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Marke"><Input value={it.brand ?? ''} onChange={(e) => set({ brand: e.target.value || undefined })} /></Field>
        <Field label="Bereich"><Select value={g} onChange={(v) => { const first = subsOf(v as Group)[0]; set({ group: v as Group, sub: first.id }); }} options={GROUPS.map((x) => ({ id: x.id, label: x.de }))} /></Field>
      </div>
      <Field label="Kategorie"><Select value={it.sub} onChange={(v) => set({ sub: v })} options={SUBS.filter((s) => s.group === g).map((s) => ({ id: s.id, label: s.de }))} /></Field>

      {kind !== 'care' && g !== 'fragrance' && g !== 'deo' && (
        <Field label="Farben" hint="Erste Farbe = Hauptfarbe. Antippen zum Wählen, nochmal zum Entfernen.">
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => {
              const idx = it.colors.indexOf(c.id);
              return (
                <button key={c.id} type="button" onClick={() => set({ colors: idx >= 0 ? it.colors.filter((x) => x !== c.id) : [...it.colors, c.id] })} className={cx('press flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[0.78rem]', idx >= 0 ? 'border-ink' : 'border-line')}>
                  <span className="h-5 w-5 rounded-full border border-line" style={{ background: colorHex(c.id) }} />{c.de}{idx === 0 && <span className="text-accent">·1</span>}
                </button>
              );
            })}
          </div>
        </Field>
      )}

      {kind === 'wear' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Material"><Input list="materials" value={it.material ?? ''} onChange={(e) => set({ material: e.target.value || undefined })} /></Field>
            <Field label="Schnitt"><Select value={it.fit ?? ''} onChange={(v) => set({ fit: v as any })} options={[{ id: '', label: '–' }, ...FITS.map((f) => ({ id: f.id, label: f.de }))]} /></Field>
          </div>
          <datalist id="materials">{MATERIALS.map((m) => <option key={m} value={m} />)}</datalist>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Grösse"><Input value={it.size ?? ''} onChange={(e) => set({ size: e.target.value || undefined })} /></Field>
            <Field label="Muster"><Input value={it.pattern ?? ''} onChange={(e) => set({ pattern: e.target.value || undefined })} placeholder="uni, Streifen" /></Field>
          </div>
          <Field label={`Formalität ${(it.formality ?? SUB[it.sub]?.formality ?? 3).toFixed(1)}`} hint="1 sehr leger, 5 sehr formell. Standard kommt aus der Kategorie.">
            <input type="range" min={1} max={5} step={0.1} value={it.formality ?? SUB[it.sub]?.formality ?? 3} onChange={(e) => set({ formality: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
          </Field>
          <Field label="Saisons" hint="Leer = ganzjährig nach Temperatur">
            <div className="flex flex-wrap gap-2">{SEASONS.map((s) => <Chip key={s.id} active={!!it.seasons?.includes(s.id)} onClick={() => set({ seasons: it.seasons?.includes(s.id) ? it.seasons.filter((x) => x !== s.id) : [...(it.seasons || []), s.id as Season] })}>{s.de}</Chip>)}</div>
          </Field>
          <Toggle checked={!!it.hasLogo} onChange={(v) => set({ hasLogo: v })} label="Sichtbares Logo" hint="Logos senken die Quiet-Luxury-Wertung leicht." />
        </>
      )}

      {g === 'jewelry' && (
        <Group title="Schmuck">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Metall"><Select value={it.jewelry?.metal ?? ''} onChange={(v) => set({ jewelry: { ...it.jewelry, metal: v as any } })} options={[{ id: '', label: '–' }, { id: 'silver', label: 'Silber' }, { id: 'steel', label: 'Edelstahl' }, { id: 'gold', label: 'Gold' }, { id: 'rose', label: 'Roségold' }, { id: 'black', label: 'Schwarz' }, { id: 'mixed', label: 'Gemischt' }]} /></Field>
            <Field label="Material"><Input value={it.jewelry?.material ?? ''} onChange={(e) => set({ jewelry: { ...it.jewelry, material: e.target.value } })} placeholder="Silber 925" /></Field>
            <Field label="Breite (mm)"><Input inputMode="decimal" value={it.jewelry?.widthMm ?? ''} onChange={(e) => set({ jewelry: { ...it.jewelry, widthMm: num(e.target.value) } })} /></Field>
            <Field label="Länge (cm)"><Input inputMode="decimal" value={it.jewelry?.lengthCm ?? ''} onChange={(e) => set({ jewelry: { ...it.jewelry, lengthCm: num(e.target.value) } })} /></Field>
            <Field label="Wasserfest"><Select value={it.jewelry?.water ?? 'unknown'} onChange={(v) => set({ jewelry: { ...it.jewelry, water: v as any } })} options={TRI} /></Field>
            <Field label="Duschfest"><Select value={it.jewelry?.shower ?? 'unknown'} onChange={(v) => set({ jewelry: { ...it.jewelry, shower: v as any } })} options={TRI} /></Field>
            <Field label="Salzwasser"><Select value={it.jewelry?.saltwater ?? 'unknown'} onChange={(v) => set({ jewelry: { ...it.jewelry, saltwater: v as any } })} options={TRI} /></Field>
            <Field label="Verschluss / Stein"><Input value={[it.jewelry?.clasp, it.jewelry?.stone].filter(Boolean).join(' / ')} onChange={(e) => { const [clasp, stone] = e.target.value.split('/').map((s) => s.trim()); set({ jewelry: { ...it.jewelry, clasp, stone } }); }} /></Field>
          </div>
          <Field label="Persönliche Bedeutung"><Input value={it.jewelry?.meaning ?? ''} onChange={(e) => set({ jewelry: { ...it.jewelry, meaning: e.target.value } })} /></Field>
        </Group>
      )}

      {g === 'watch' && (
        <Group title="Uhr">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Gehäuse"><Select value={it.watch?.caseShape ?? 'round'} onChange={(v) => set({ watch: { ...it.watch, caseShape: v as any } })} options={[{ id: 'round', label: 'Rund' }, { id: 'rectangular', label: 'Rechteckig' }, { id: 'square', label: 'Quadratisch' }, { id: 'tonneau', label: 'Tonneau' }]} /></Field>
            <Field label="Grösse (mm)"><Input inputMode="decimal" value={it.watch?.caseMm ?? ''} onChange={(e) => set({ watch: { ...it.watch, caseMm: num(e.target.value) } })} /></Field>
            <Field label="Zifferblatt"><Input value={it.watch?.dial ?? ''} onChange={(e) => set({ watch: { ...it.watch, dial: e.target.value } })} /></Field>
            <Field label="Armband"><Select value={it.watch?.strapMaterial ?? 'steel'} onChange={(v) => set({ watch: { ...it.watch, strapMaterial: v as any } })} options={[{ id: 'steel', label: 'Edelstahl' }, { id: 'leather', label: 'Leder' }, { id: 'rubber', label: 'Kautschuk' }, { id: 'nato', label: 'NATO' }, { id: 'titanium', label: 'Titan' }, { id: 'gold', label: 'Gold' }]} /></Field>
            <Field label="Metall"><Select value={it.watch?.metal ?? 'steel'} onChange={(v) => set({ watch: { ...it.watch, metal: v as any } })} options={[{ id: 'steel', label: 'Stahl/Silber' }, { id: 'gold', label: 'Gold' }, { id: 'rose', label: 'Roségold' }, { id: 'black', label: 'Schwarz' }, { id: 'titanium', label: 'Titan' }]} /></Field>
            <Field label="Wasserdicht (m)"><Input inputMode="numeric" value={it.watch?.waterResistanceM ?? ''} onChange={(e) => set({ watch: { ...it.watch, waterResistanceM: num(e.target.value) } })} /></Field>
          </div>
        </Group>
      )}

      {g === 'fragrance' && (
        <Group title="Duft">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Konzentration"><Select value={it.fragrance?.concentration ?? ''} onChange={(v) => set({ fragrance: { ...it.fragrance, concentration: v as any } })} options={[{ id: '', label: '–' }, ...['EdC', 'EdT', 'EdP', 'Parfum', 'Elixir', 'Extrait'].map((c) => ({ id: c, label: c }))]} /></Field>
            <Field label="Flakon (ml)"><Input inputMode="numeric" value={it.fragrance?.sizeMl ?? ''} onChange={(e) => set({ fragrance: { ...it.fragrance, sizeMl: num(e.target.value) } })} /></Field>
          </div>
          <Field label="Duftfamilie"><Input value={it.fragrance?.family ?? ''} onChange={(e) => set({ fragrance: { ...it.fragrance, family: e.target.value } })} /></Field>
          <Field label="Kopfnoten" hint="Komma-getrennt"><Input value={(it.fragrance?.top || []).join(', ')} onChange={(e) => set({ fragrance: { ...it.fragrance, top: list(e.target.value), notesSource: 'manual' } })} /></Field>
          <Field label="Herznoten"><Input value={(it.fragrance?.heart || []).join(', ')} onChange={(e) => set({ fragrance: { ...it.fragrance, heart: list(e.target.value), notesSource: 'manual' } })} /></Field>
          <Field label="Basisnoten"><Input value={(it.fragrance?.base || []).join(', ')} onChange={(e) => set({ fragrance: { ...it.fragrance, base: list(e.target.value), notesSource: 'manual' } })} /></Field>
          <Field label="Charakter"><CharPicker value={it.fragrance?.characters || []} onChange={(v) => set({ fragrance: { ...it.fragrance, characters: v } })} /></Field>
          <Field label="Gewünschte Wirkung"><div className="flex flex-wrap gap-2">{EFFECTS.map((e) => <Chip key={e} active={!!it.fragrance?.effects?.includes(e)} onClick={() => set({ fragrance: { ...it.fragrance, effects: it.fragrance?.effects?.includes(e) ? it.fragrance.effects.filter((x) => x !== e) : [...(it.fragrance?.effects || []), e] } })}>{e}</Chip>)}</div></Field>
          <Field label={`Restinhalt ${it.fragrance?.remainingPct ?? 100} %`}><input type="range" min={0} max={100} step={5} value={it.fragrance?.remainingPct ?? 100} onChange={(e) => set({ fragrance: { ...it.fragrance, remainingPct: Number(e.target.value) } })} className="w-full accent-[var(--ink)]" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Haltbarkeit (deine)"><Stars value={it.fragrance?.longevity} onChange={(v) => set({ fragrance: { ...it.fragrance, longevity: v || undefined } })} /></Field>
            <Field label="Projektion (deine)"><Stars value={it.fragrance?.projection} onChange={(v) => set({ fragrance: { ...it.fragrance, projection: v || undefined } })} /></Field>
          </div>
          {it.fragrance?.notesSource === 'catalog' && <p className="t-small text-faint">Duftnoten aus dem ATELIER-Katalog (Allgemeinwissen). Bitte mit Flakon oder Herstellerseite prüfen.</p>}
        </Group>
      )}

      {g === 'deo' && (
        <Group title="Deo">
          <Toggle checked={!!it.deo?.antiperspirant || it.sub === 'antiperspirant'} onChange={(v) => set({ deo: { ...it.deo, antiperspirant: v } })} label="Antitranspirant" hint="Reduziert Schweiss. Ein Deodorant überdeckt nur Geruch." />
          <Field label="Duft"><div className="flex flex-wrap gap-2">{[['neutral', 'Duftneutral'], ['light', 'Leicht'], ['strong', 'Intensiv']].map(([id, de]) => <Chip key={id} active={it.deo?.scent === id} onClick={() => set({ deo: { ...it.deo, scent: id as any } })}>{de}</Chip>)}</div></Field>
          {it.deo?.scent !== 'neutral' && <Field label="Duftcharakter"><CharPicker value={it.deo?.characters || []} onChange={(v) => set({ deo: { ...it.deo, characters: v } })} /></Field>}
          <Field label="Duftlinie" hint="z. B. Bleu de Chanel, wenn passend zum Parfüm"><Input value={it.deo?.line ?? ''} onChange={(e) => set({ deo: { ...it.deo, line: e.target.value || undefined } })} /></Field>
          <Field label={`Restmenge ${it.deo?.remainingPct ?? 100} %`}><input type="range" min={0} max={100} step={5} value={it.deo?.remainingPct ?? 100} onChange={(e) => set({ deo: { ...it.deo, remainingPct: Number(e.target.value) } })} className="w-full accent-[var(--ink)]" /></Field>
        </Group>
      )}

      {kind === 'care' && (
        <Group title="Pflege">
          <Field label="Wirkstoffe" hint="Bestimmen Reihenfolge und Konflikte in deinen Routinen.">
            <div className="flex flex-wrap gap-2">{ACTIVES.map((a) => <Chip key={a.id} active={!!it.careInfo?.actives?.includes(a.id)} onClick={() => set({ careInfo: { ...it.careInfo, actives: it.careInfo?.actives?.includes(a.id) ? it.careInfo.actives.filter((x) => x !== a.id) : [...(it.careInfo?.actives || []), a.id] } })}>{a.de}</Chip>)}</div>
          </Field>
          <Field label="Wann"><div className="flex gap-2">{[['AM', 'Morgens'], ['PM', 'Abends'], ['both', 'Beides']].map(([id, de]) => <Chip key={id} active={(it.careInfo?.when ?? 'both') === id} onClick={() => set({ careInfo: { ...it.careInfo, when: id as any } })}>{de}</Chip>)}</div></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Häufigkeit"><Input value={it.careInfo?.frequency ?? ''} onChange={(e) => set({ careInfo: { ...it.careInfo, frequency: e.target.value } })} placeholder="täglich" /></Field>
            <Field label="Inhalt (ml)"><Input inputMode="numeric" value={it.careInfo?.volumeMl ?? ''} onChange={(e) => set({ careInfo: { ...it.careInfo, volumeMl: num(e.target.value) } })} /></Field>
          </div>
          <Field label="Anwendung laut Hersteller"><Input value={it.careInfo?.usage ?? ''} onChange={(e) => set({ careInfo: { ...it.careInfo, usage: e.target.value } })} /></Field>
          <Field label={`Restmenge ${it.careInfo?.remainingPct ?? 100} %`}><input type="range" min={0} max={100} step={5} value={it.careInfo?.remainingPct ?? 100} onChange={(e) => set({ careInfo: { ...it.careInfo, remainingPct: Number(e.target.value) } })} className="w-full accent-[var(--ink)]" /></Field>
          <Field label="Verträglichkeit (deine Erfahrung)"><Select value={it.careInfo?.skinOk ?? 'unknown'} onChange={(v) => set({ careInfo: { ...it.careInfo, skinOk: v as any } })} options={[{ id: 'unknown', label: 'Noch unklar' }, { id: 'yes', label: 'Gut vertragen' }, { id: 'no', label: 'Nicht vertragen' }]} /></Field>
        </Group>
      )}

      <Group title="Status & Bewertung">
        <Field label="Status"><Select value={it.status} onChange={(v) => set({ status: v as Status })} options={STATUS.map((s) => ({ id: s.id, label: s.de }))} /></Field>
        <div className="flex items-center justify-between"><Toggle checked={!!it.favorite} onChange={(v) => set({ favorite: v })} label="Favorit" /></div>
        <Field label="Deine Bewertung"><Stars value={it.rating} onChange={(v) => set({ rating: v || undefined })} /></Field>
      </Group>

      <Group title="Kauf">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Preis" className="col-span-2"><Input inputMode="decimal" value={it.price ?? ''} onChange={(e) => set({ price: num(e.target.value) })} /></Field>
          <Field label="Währung"><Select value={it.currency ?? 'CHF'} onChange={(v) => set({ currency: v as any })} options={['CHF', 'EUR', 'USD', 'BRL'].map((c) => ({ id: c, label: c }))} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kaufdatum"><Input type="date" value={it.purchaseDate ?? ''} onChange={(e) => set({ purchaseDate: e.target.value || undefined })} /></Field>
          <Field label="Händler"><Input value={it.retailer ?? ''} onChange={(e) => set({ retailer: e.target.value || undefined })} /></Field>
        </div>
        <Field label="Produktlink"><Input type="url" value={it.url ?? ''} onChange={(e) => set({ url: e.target.value || undefined })} placeholder="https://" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Barcode"><Input value={it.barcode ?? ''} onChange={(e) => set({ barcode: e.target.value || undefined })} /></Field>
          <Field label="Artikelnr."><Input value={it.articleNo ?? ''} onChange={(e) => set({ articleNo: e.target.value || undefined })} /></Field>
        </div>
      </Group>

      <Group title="Notizen">
        <Field label="Pflegehinweise"><Input value={it.care ?? ''} onChange={(e) => set({ care: e.target.value || undefined })} placeholder="30 °C, nicht in den Trockner" /></Field>
        <Field label="Standort"><Input value={it.location ?? ''} onChange={(e) => set({ location: e.target.value || undefined })} placeholder="Schrank links" /></Field>
        <Field label="Tags" hint="Komma-getrennt, z. B. date, sommer, lieblingsteil"><Input value={(it.tags || []).join(', ')} onChange={(e) => set({ tags: list(e.target.value) })} /></Field>
        <Field label="Notizen"><TextArea value={it.notes ?? ''} onChange={(e) => set({ notes: e.target.value || undefined })} /></Field>
      </Group>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <div className="space-y-4 border-t border-line pt-5"><div className="t-label text-accent">{title}</div>{children}</div>;
}

function CharPicker({ value, onChange }: { value: Character[]; onChange: (v: Character[]) => void }) {
  return <div className="flex flex-wrap gap-2">{CHARACTERS.map((c) => <Chip key={c} active={value.includes(c)} onClick={() => onChange(value.includes(c) ? value.filter((x) => x !== c) : [...value, c])}>{c}</Chip>)}</div>;
}

export function blankItem(group: Group = 'tops', sub?: string): Item {
  const now = Date.now();
  return { id: crypto.randomUUID?.().replace(/-/g, '').slice(0, 16) ?? String(now), group, sub: sub ?? subsOf(group)[0].id, name: '', colors: [], status: 'available', wearCount: 0, createdAt: now, updatedAt: now, source: 'manual' };
}
