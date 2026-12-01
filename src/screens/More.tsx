import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Download, Copy, Trash2, Share2, Shirt, WashingMachine } from 'lucide-react';
import { db, today, uid, putItem } from '../lib/db';
import { fmtDate, fmtMoney } from '../lib/i18n';
import { GROUPS, SUB, statusDef } from '../lib/taxonomy';
import { COLOR, colorHex } from '../lib/colors';
import type { Outfit, Status } from '../lib/types';
import { useEngineBase, useItems } from '../lib/hooks';
import { evaluate, generate, seedFrom, grade } from '../engine/outfit';
import { OCC, OCCASIONS } from '../engine/occasions';
import { markWorn } from '../engine/learning';
import { deliverFile } from '../lib/backup';
import { Badge, Button, Card, Chip, ChipRow, Empty, Meter, Page, Section, Select, Sheet, cx, toast } from '../ui/kit';
import { Collage, ItemImage, LAYOUTS, exportCollagePng, type LayoutId } from '../ui/media';
import { LookCard } from '../ui/LookCard';
import { go, useRoute } from '../lib/router';

// ---------------- Calendar ----------------
export function Calendar() {
  const base = useEngineBase();
  const [month, setMonth] = useState(today().slice(0, 7));
  const [day, setDay] = useState<string | null>(null);
  const wear = useLiveQuery(() => db.wear.where('date').startsWith(month).toArray(), [month]) ?? [];
  const plans = useLiveQuery(() => db.plans.where('date').startsWith(month).toArray(), [month]) ?? [];
  const first = new Date(month + '-01T12:00:00');
  const startDow = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = [...Array(startDow).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  const shift = (n: number) => { const d = new Date(first); d.setMonth(d.getMonth() + n); setMonth(d.toISOString().slice(0, 7)); };
  const dayWear = day ? wear.filter((w) => w.date === day) : [];
  const dayPlan = day ? plans.find((p) => p.date === day) : undefined;
  const [occ, setOcc] = useState('daily');
  const planFor = async (d: string) => {
    const l = generate({ items: base.items, profile: base.profile, learned: base.learned, occasion: occ, weather: base.ctxFor(occ, d), seed: seedFrom(d + occ), recent: base.recent, count: 1 }).looks[0];
    if (!l) { toast('Kein Look möglich'); return; }
    await db.plans.where('date').equals(d).delete();
    await db.plans.put({ id: uid(), date: d, occasion: occ, slots: l.slots, createdAt: Date.now() });
    toast('Geplant');
  };
  const byId = new Map(base.items.map((i) => [i.id, i]));
  return (
    <Page backBtn kicker="Geplant und getragen" title="Kalender" action={<Button size="sm" variant="secondary" onClick={() => go('/stylist?tab=week')}>Woche planen</Button>}>
      <div className="flex items-center justify-between">
        <button onClick={() => shift(-1)} className="press grid h-10 w-10 place-items-center rounded-full border border-line" aria-label="Voriger Monat"><ChevronLeft size={18} /></button>
        <div className="t-title">{first.toLocaleDateString('de-CH', { month: 'long', year: 'numeric' })}</div>
        <button onClick={() => shift(1)} className="press grid h-10 w-10 place-items-center rounded-full border border-line" aria-label="Nächster Monat"><ChevronRight size={18} /></button>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center">
        {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => <div key={d} className="t-label py-1 text-[0.6rem] text-faint">{d}</div>)}
        {cells.map((c, i) => c ? (
          <button key={c} onClick={() => setDay(c)} className={cx('press aspect-square rounded-2xl border text-[0.85rem]', c === today() ? 'border-ink' : 'border-line bg-surface')}>
            {Number(c.slice(8))}
            <div className="mt-0.5 flex justify-center gap-0.5">{wear.some((w) => w.date === c) && <span className="h-1.5 w-1.5 rounded-full bg-good" />}{plans.some((p) => p.date === c) && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}</div>
          </button>
        ) : <div key={`e${i}`} />)}
      </div>
      <div className="t-small mt-3 flex gap-4 text-muted"><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-good" />getragen</span><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-accent" />geplant</span></div>
      <Section title="Getragen diesen Monat">
        {!wear.length ? <p className="t-small text-muted">Noch nichts notiert. Tippe beim Look auf „Getragen“.</p> : (
          <div className="space-y-2">{[...wear].sort((a, b) => b.date.localeCompare(a.date)).map((w) => (
            <Card key={w.id} className="p-3"><div className="mb-2 flex justify-between t-small"><span className="font-medium">{fmtDate(w.date)}</span><span className="text-muted">{OCC[w.occasion ?? '']?.de}{w.score ? ` · ${grade(w.score)}/10` : ''}</span></div>
              <div className="flex gap-1.5 overflow-x-auto">{w.itemIds.map((id) => byId.get(id)).filter(Boolean).map((it) => <div key={it!.id} className="h-12 w-12 shrink-0 rounded-lg bg-photo"><ItemImage item={it} className="h-full w-full p-1" /></div>)}</div></Card>
          ))}</div>
        )}
      </Section>
      <Sheet open={!!day} onClose={() => setDay(null)} title={day ? fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long' }) : ''}>
        {dayPlan && <><div className="t-label mb-2 text-muted">Geplant</div><LookCard look={evaluate(dayPlan.slots, { items: base.items, profile: base.profile, learned: base.learned, occasion: dayPlan.occasion ?? 'daily', weather: base.ctxFor(dayPlan.occasion ?? 'daily', day!) })} items={base.items} ctx={{ items: base.items, profile: base.profile, learned: base.learned, occasion: dayPlan.occasion ?? 'daily' }} compact /><div className="mt-2 flex gap-2"><Button size="sm" variant="secondary" onClick={async () => { await markWorn(dayPlan.slots, { date: day!, occasion: dayPlan.occasion }); toast('Notiert'); }}>Getragen</Button><Button size="sm" variant="danger" onClick={() => db.plans.delete(dayPlan.id)}>Plan löschen</Button></div></>}
        {dayWear.length > 0 && <p className="t-small mt-4 text-muted">{dayWear.length} getragene Looks an diesem Tag.</p>}
        {day && day >= today() && (
          <div className="mt-5"><div className="t-label mb-2 text-muted">{dayPlan ? 'Neu planen' : 'Look planen'}</div><ChipRow>{OCCASIONS.map((o) => <Chip key={o.id} active={occ === o.id} onClick={() => setOcc(o.id)}>{o.de}</Chip>)}</ChipRow><Button className="mt-3" block onClick={() => planFor(day)}>Look für diesen Tag erstellen</Button></div>
        )}
      </Sheet>
    </Page>
  );
}

// ---------------- Analytics ----------------
export function Analytics() {
  const items = useItems();
  const wear = useLiveQuery(() => db.wear.toArray(), []) ?? [];
  const outfits = useLiveQuery(() => db.outfits.count(), []) ?? 0;
  const owned = items.filter((i) => !['sold', 'archived', 'wishlist'].includes(i.status));
  const clothing = owned.filter((i) => ['tops', 'shirts', 'knit', 'bottoms', 'outer', 'shoes'].includes(i.group));
  const byGroup = GROUPS.map((g) => ({ g, n: owned.filter((i) => i.group === g.id).length })).filter((x) => x.n);
  const currencies = [...new Set(owned.map((i) => i.currency ?? 'CHF'))];
  const value = (cur: string) => owned.filter((i) => (i.currency ?? 'CHF') === cur).reduce((a, i) => a + (i.price ?? 0), 0);
  const est = (cur: string) => owned.filter((i) => (i.currency ?? 'CHF') === cur).reduce((a, i) => a + (i.currentValue ?? 0), 0);
  const colorCounts = new Map<string, number>();
  clothing.forEach((i) => i.colors[0] && colorCounts.set(i.colors[0], (colorCounts.get(i.colors[0]) ?? 0) + 1));
  const colors = [...colorCounts.entries()].sort((a, b) => b[1] - a[1]);
  const maxC = colors[0]?.[1] ?? 1;
  const most = [...clothing].sort((a, b) => b.wearCount - a.wearCount).slice(0, 5);
  const never = clothing.filter((i) => !i.wearCount);
  const priced = owned.filter((i) => i.price && i.wearCount);
  const cpw = priced.length ? priced.reduce((a, i) => a + i.price! / i.wearCount, 0) / priced.length : undefined;
  const perfumeUse = owned.filter((i) => i.group === 'fragrance').sort((a, b) => b.wearCount - a.wearCount);
  const months = Array.from({ length: 6 }, (_, k) => { const d = new Date(); d.setMonth(d.getMonth() - (5 - k)); return d.toISOString().slice(0, 7); });
  const spend = months.map((m) => owned.filter((i) => i.purchaseDate?.startsWith(m)).reduce((a, i) => a + (i.price ?? 0), 0));
  const maxS = Math.max(1, ...spend);
  return (
    <Page backBtn kicker="Deine Garderobe in Zahlen" title="Statistik">
      {!owned.length ? <Empty title="Noch keine Daten" /> : <>
        <div className="grid grid-cols-2 gap-3">
          <Tile label="Teile" value={owned.reduce((a, i) => a + (i.quantity ?? 1), 0)} />
          <Tile label="Outfits gespeichert" value={outfits} />
          <Tile label="Looks getragen" value={wear.length} />
          <Tile label="Ø Kosten pro Tragen" value={cpw !== undefined ? fmtMoney(cpw, 'CHF') : '–'} />
        </div>
        <Section title="Wert nach Währung">
          <Card className="space-y-2">{currencies.map((c) => <div key={c} className="flex justify-between"><span className="t-small text-muted">{c} Kaufpreis{est(c) ? ' · geschätzt aktuell' : ''}</span><span className="tabular-nums">{fmtMoney(value(c), c)}{est(c) ? <span className="text-muted"> · {fmtMoney(est(c), c)} (Schätzung)</span> : ''}</span></div>)}</Card>
        </Section>
        <Section title="Nach Kategorie">
          <Card>{byGroup.map(({ g, n }) => <Meter key={g.id} label={g.de} value={(n / owned.length) * 100} right={n} />)}</Card>
        </Section>
        <Section title="Farben der Kleidung">
          <Card className="space-y-2">{colors.map(([c, n]) => (
            <div key={c} className="flex items-center gap-3"><span className="h-4 w-4 shrink-0 rounded-full border border-line" style={{ background: colorHex(c) }} /><span className="w-24 t-small">{COLOR[c]?.de}</span><div className="h-2 flex-1 rounded-full bg-surface-2"><div className="h-full rounded-full bg-ink/70" style={{ width: `${(n / maxC) * 100}%` }} /></div><span className="w-6 text-right t-small tabular-nums">{n}</span></div>
          ))}</Card>
        </Section>
        <Section title="Meistgetragen">
          <Card className="divide-y divide-line p-0">{most.map((i) => <button key={i.id} onClick={() => go(`/item/${i.id}`)} className="flex w-full justify-between px-4 py-2.5 text-left"><span className="truncate">{i.name}</span><span className="t-small tabular-nums text-muted">{i.wearCount}×</span></button>)}</Card>
        </Section>
        {never.length > 0 && <Section title={`Noch nie getragen (${never.length})`}><Card><p className="t-small text-muted">{never.map((i) => i.name).join(', ')}</p><Button size="sm" variant="secondary" className="mt-3" onClick={() => go(`/stylist?pin=${never[0].id}`)}>Look mit {never[0].name}</Button></Card></Section>}
        {perfumeUse.length > 0 && <Section title="Duftrotation"><Card>{perfumeUse.map((p) => <Meter key={p.id} label={p.name} value={(p.wearCount / Math.max(1, perfumeUse[0].wearCount)) * 100} right={`${p.wearCount}×`} />)}</Card></Section>}
        <Section title="Ausgaben (6 Monate)">
          <Card><div className="flex h-28 items-end gap-2">{spend.map((s, k) => <div key={k} className="flex flex-1 flex-col items-center gap-1"><span className="t-small tabular-nums text-[0.62rem] text-muted">{s ? Math.round(s) : ''}</span><div className="w-full rounded-t-md bg-accent/70" style={{ height: `${(s / maxS) * 80 + 2}px` }} /><span className="text-[0.62rem] text-faint">{months[k].slice(5)}</span></div>)}</div><p className="t-small mt-2 text-faint">Summe aller Kaufpreise im Monat, ohne Umrechnung.</p></Card>
        </Section>
      </>}
    </Page>
  );
}
function Tile({ label, value }: { label: string; value: React.ReactNode }) {
  return <Card className="p-4"><div className="t-label text-muted">{label}</div><div className="mt-1 font-serif text-3xl tabular-nums">{value}</div></Card>;
}

// ---------------- Laundry ----------------
export function Laundry() {
  const items = useItems();
  const away: Status[] = ['laundry', 'cleaning', 'repair', 'lent', 'travel', 'wearing'];
  const groups = away.map((s) => ({ s, list: items.filter((i) => i.status === s) })).filter((g) => g.list.length);
  const [adding, setAdding] = useState(false);
  const available = items.filter((i) => i.status === 'available' && ['tops', 'shirts', 'knit', 'bottoms', 'outer', 'acc'].includes(i.group));
  return (
    <Page backBtn kicker="Wäsche, Reinigung, Reparatur" title="Wäsche" action={<Button size="sm" icon={<WashingMachine size={15} />} onClick={() => setAdding(true)}>Wäschekorb</Button>}>
      {!groups.length ? <Empty title="Alles im Schrank" text="Lege Teile in den Wäschekorb. Der Outfit-Generator lässt sie dann weg." /> : groups.map((g) => (
        <Section key={g.s} title={statusDef(g.s).de} action={<button className="t-small underline" onClick={async () => { for (const i of g.list) await putItem({ ...i, status: 'available' }); toast('Zurück im Schrank'); }}>Alle zurück</button>}>
          <div className="card divide-y divide-line p-0">{g.list.map((i) => (
            <div key={i.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="h-11 w-11 shrink-0 rounded-lg bg-photo"><ItemImage item={i} className="h-full w-full p-1" /></div>
              <div className="min-w-0 flex-1"><div className="truncate">{i.name}</div>{i.care && <div className="t-small truncate text-muted">{i.care}</div>}</div>
              <Button size="sm" variant="secondary" onClick={() => putItem({ ...i, status: 'available' })}>Zurück</Button>
            </div>
          ))}</div>
        </Section>
      ))}
      <Sheet open={adding} onClose={() => setAdding(false)} title="In den Wäschekorb">
        <div className="grid grid-cols-3 gap-2">{available.map((i) => (
          <button key={i.id} onClick={() => putItem({ ...i, status: 'laundry' })} className="press rounded-2xl border border-line p-2 text-left"><div className="aspect-square"><ItemImage item={i} className="h-full w-full" /></div><div className="mt-1 truncate text-[0.72rem]">{i.name}</div></button>
        ))}</div>
      </Sheet>
    </Page>
  );
}

// ---------------- Outfit Studio ----------------
export function Outfits() {
  const route = useRoute();
  const id = route.parts[1];
  const items = useItems();
  const outfits = useLiveQuery(() => db.outfits.orderBy('createdAt').reverse().toArray(), []) ?? [];
  if (id) return <OutfitView id={id} />;
  return (
    <Page backBtn kicker={`${outfits.length} Looks`} title="Outfit Studio" action={<Button size="sm" variant="secondary" onClick={() => go('/stylist')}>Neuer Look</Button>}>
      {!outfits.length ? <Empty title="Noch keine gespeicherten Looks" text="Speichere Looks aus Today oder dem Stylisten. Hier gestaltest du sie als Collage und exportierst sie als Bild." /> : (
        <div className="grid grid-cols-2 gap-3">{outfits.map((o) => (
          <button key={o.id} onClick={() => go(`/outfits/${o.id}`)} className="press text-left">
            <Collage slots={o.slots} items={items} layout="flatlay" positions={o.positions} />
            <div className="mt-1.5 flex items-baseline justify-between px-0.5"><span className="truncate font-serif text-lg">{o.name}</span>{o.score ? <span className="t-small text-muted">{grade(o.score)}</span> : null}</div>
          </button>
        ))}</div>
      )}
    </Page>
  );
}

function OutfitView({ id }: { id: string }) {
  const o = useLiveQuery(() => db.outfits.get(id), [id]);
  const base = useEngineBase();
  const [layout, setLayout] = useState<LayoutId>('flatlay');
  const [edit, setEdit] = useState(false);
  if (!o) return <Page backBtn><div className="loading t-small">Lädt</div></Page>;
  const ctx = { items: base.items, profile: base.profile, learned: base.learned, occasion: o.occasion ?? 'daily', weather: base.ctxFor(o.occasion ?? 'daily') };
  const look = evaluate(o.slots, ctx);
  const exportPng = async () => {
    const blob = await exportCollagePng(o.slots, base.items, { layout: edit ? 'free' : layout, positions: o.positions, title: o.name });
    await deliverFile(new Uint8Array(await blob.arrayBuffer()), `atelier-${o.name.toLowerCase().replace(/\s+/g, '-')}.png`, 'image/png');
  };
  return (
    <Page backBtn kicker={OCC[o.occasion ?? 'daily']?.de} title={o.name}>
      <ChipRow>{LAYOUTS.map((l) => <Chip key={l.id} active={!edit && layout === l.id} onClick={() => { setEdit(false); setLayout(l.id); }}>{l.de}</Chip>)}<Chip active={edit} onClick={() => setEdit(!edit)}>Frei anordnen</Chip></ChipRow>
      <div className="mt-4">
        <Collage slots={o.slots} items={base.items} layout={edit ? 'free' : layout} positions={o.positions} editable={edit} title={o.name} onMove={(iid, p) => db.outfits.update(o.id, { positions: { ...(o.positions || {}), [iid]: p }, updatedAt: Date.now() })} />
        {edit && <p className="t-small mt-2 text-muted">Teile mit dem Finger verschieben. Die Anordnung wird gespeichert.</p>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" icon={<Download size={15} />} onClick={exportPng}>PNG</Button>
        <Button size="sm" variant="secondary" icon={<Shirt size={15} />} onClick={async () => { await markWorn(o.slots, { occasion: o.occasion, score: look.score, outfitId: o.id }); toast('Als getragen notiert'); }}>Heute getragen</Button>
        <Button size="sm" variant="secondary" icon={<Copy size={15} />} onClick={async () => { const n: Outfit = { ...o, id: uid(), name: `${o.name} II`, createdAt: Date.now(), updatedAt: Date.now() }; await db.outfits.put(n); go(`/outfits/${n.id}`); }}>Duplizieren</Button>
        <Button size="sm" variant="danger" icon={<Trash2 size={15} />} onClick={async () => { if (confirm('Look löschen?')) { await db.outfits.delete(o.id); go('/outfits'); } }}>Löschen</Button>
      </div>
      <Section title="Bewertung"><LookCard look={look} items={base.items} ctx={ctx} onChange={(l) => db.outfits.update(o.id, { slots: l.slots, score: l.score, updatedAt: Date.now() })} /></Section>
      <Section title="Name">
        <input defaultValue={o.name} onBlur={(e) => db.outfits.update(o.id, { name: e.target.value || o.name })} className="h-11 w-full rounded-2xl border border-line bg-surface px-3.5 outline-none" />
      </Section>
    </Page>
  );
}

// ---------------- Guide ----------------
export function Guide() {
  const S = ({ t, children }: { t: string; children: React.ReactNode }) => <Section title={t}><Card className="t-body space-y-2">{children}</Card></Section>;
  return (
    <Page backBtn kicker="So nutzt du ATELIER" title="Anleitung">
      <S t="1 · Auf dem iPhone installieren"><p>Link in Safari öffnen, unten auf Teilen tippen, „Zum Home-Bildschirm“, dann „Hinzufügen“. ATELIER startet ab jetzt wie eine App, im Vollbild.</p><p className="text-muted">Wichtig: Erfasse deine Teile in der Home-Bildschirm-App, nicht im Safari-Tab. iOS speichert beides getrennt.</p></S>
      <S t="2 · Garderobe digitalisieren"><p><b>Foto</b>: Teil flach auf hellen Grund, Scan → Foto. ATELIER stellt frei, erkennt Farben und schlägt Namen vor.</p><p><b>Viele auf einmal</b>: Scan → Mehrere Fotos, Kategorie per Tipp, alle speichern.</p><p><b>Parfüm</b>: Scan → Namen suchen, z. B. „Bleu de Chanel“. Duftnoten, Familie und Jahreszeit kommen aus dem Katalog.</p><p><b>Pflege und Deo</b>: Scan → Barcode, oder Namen suchen, z. B. „The Ordinary Niacinamide“.</p><p><b>Etikett</b>: Scan → Etikett lesen. Liest Marke, ml, Wirkstoffe und Material.</p><p><b>Onlineshop</b>: Link einfügen oder Screenshot importieren.</p></S>
      <S t="3 · Jeden Morgen"><p>Today zeigt Wetter, Look des Tages mit Note und Begründung, Kette sichtbar oder darunter, Uhr oder Armband, Parfüm mit Sprühstössen und das passende Deo. Anlass oben wählen. Jedes Teil lässt sich mit den Pfeilen tauschen. „Getragen“ merkt sich den Look.</p></S>
      <S t="4 · Stylist"><p><b>Looks</b>: Anlass, Stil, Wetter, Richtung wählen und Teile fixieren, z. B. deine McQueens.</p><p><b>Fragen</b>: „Was soll ich für ein Date anziehen?“ oder „Welches Parfüm passt zu 30 Grad?“.</p><p><b>Look-Check</b>: Spiegelfoto, getragene Teile wählen, Note erhalten. Mit „In Claude prüfen“ kopiert ATELIER einen fertigen Text mit deiner Garderobe. In der Claude-App einfügen und das Foto anhängen, dann bekommst du eine echte Bildbewertung (über dein bestehendes Abo, ohne Zusatzkosten).</p></S>
      <S t="5 · Reisen"><p>Reisen → Neue Reise, Ort suchen, Daten und Aktivitäten. ATELIER holt das Wetter (bis 16 Tage Vorhersage, sonst Mittel der letzten Jahre), packt aus deiner Garderobe und plant jeden Tag einen Look. Abhaken beim Packen.</p></S>
      <S t="6 · Neue Ideen und Einkäufe"><p>Entdecken zeigt, welches fehlende Basic die meisten neuen Looks bringt, neue Stilrichtungen mit Pinterest- und Instagram-Inspiration und Suchlinks zu Shops. Nichts davon gilt als dein Besitz, bis du es kaufst und auf „Gekauft“ tippst.</p></S>
      <S t="7 · Deine Daten und ein neues Handy"><p>Alles liegt nur auf deinem Gerät. Niemand sonst sieht es, auch nicht über den Link.</p><p><b>Sicherung</b>: Profil → Einstellungen → Sicherung → mit Passwort exportieren → „In Dateien sichern“ → iCloud Drive.</p><p><b>Neues iPhone</b>: Link öffnen, zum Home-Bildschirm hinzufügen, ATELIER öffnen, „Sicherung wiederherstellen“, Datei aus iCloud Drive wählen, Passwort eingeben. Fertig, inklusive Fotos.</p><p className="text-muted">Sichere regelmässig. ATELIER erinnert dich nach 14 Tagen.</p></S>
      <S t="8 · Sperre"><p>Profil → Einstellungen → Sperre: PIN setzen und optional Face ID. Die App sperrt sich nach ein paar Minuten im Hintergrund.</p></S>
    </Page>
  );
}
