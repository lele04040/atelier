import { useState } from 'react';
import { Plus, AlertTriangle, Sun, Moon, ShoppingBag } from 'lucide-react';
import { useEngineBase } from '../lib/hooks';
import { SUB } from '../lib/taxonomy';
import { buildRoutines, restockList, activeName } from '../engine/grooming';
import { shopSearch, shopsFor } from '../engine/discover';
import { Badge, Button, Card, Chip, ChipRow, Empty, Page, Section } from '../ui/kit';
import { ItemImage } from '../ui/media';
import { go } from '../lib/router';

const AREAS = [
  { id: 'all', de: 'Alle', groups: ['face', 'hair', 'styling', 'body', 'deo'] },
  { id: 'face', de: 'Gesicht', groups: ['face'] },
  { id: 'hair', de: 'Haare', groups: ['hair'] },
  { id: 'styling', de: 'Styling', groups: ['styling'] },
  { id: 'body', de: 'Körper & Bart', groups: ['body'] },
  { id: 'deo', de: 'Deo', groups: ['deo'] },
];

export default function Grooming() {
  const base = useEngineBase();
  const { items, weather } = base;
  const [area, setArea] = useState('all');
  const care = items.filter((i) => ['face', 'hair', 'styling', 'body', 'deo'].includes(i.group) && !['sold', 'archived', 'wishlist'].includes(i.status));
  const d = weather?.days[0];
  const routines = buildRoutines(care, { uv: d?.uv, humidity: weather?.humidity });
  const restock = restockList(items);
  const shown = care.filter((i) => AREAS.find((a) => a.id === area)!.groups.includes(i.group));

  return (
    <Page backBtn kicker={`${care.length} Produkte`} title="Grooming" action={<Button size="sm" icon={<Plus size={15} />} onClick={() => go('/scan')}>Produkt</Button>}>
      {!care.length ? (
        <Empty title="Noch keine Pflegeprodukte" text="Scanne den Barcode oder suche nach dem Namen, zum Beispiel „The Ordinary Niacinamide“. ATELIER erkennt Wirkstoffe und baut daraus deine Routinen." action={<div className="flex flex-wrap justify-center gap-2"><Button onClick={() => go('/scan?mode=search')}>Namen suchen</Button><Button variant="secondary" onClick={() => go('/scan?mode=barcode')}>Barcode</Button></div>} />
      ) : (
        <>
          {d?.uv !== undefined && d.uv >= 3 && <Card className="mb-4 flex items-center gap-3 p-3"><Sun size={18} className="text-warn" /><span className="t-small">UV {Math.round(d.uv)} heute: Sonnenschutz als letzter Schritt am Morgen.</span></Card>}
          <Section title="Deine Routinen">
            <div className="space-y-3">
              {routines.map((r) => (
                <Card key={r.id}>
                  <div className="mb-2 flex items-center gap-2">{r.id === 'am' ? <Sun size={16} className="text-accent" /> : r.id.startsWith('pm') ? <Moon size={16} className="text-accent" /> : null}<span className="t-title text-[1.25rem]">{r.de}</span></div>
                  <ol className="space-y-2">
                    {r.steps.map((s, i) => (
                      <li key={s.item.id + i} className="flex items-start gap-3">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-[0.72rem] tabular-nums">{i + 1}</span>
                        <div className="min-w-0">
                          <div className="text-[0.92rem]">{s.item.brand ? `${s.item.brand} ` : ''}{s.item.name}</div>
                          <div className="t-small text-muted">{[SUB[s.item.sub]?.de, s.note].filter(Boolean).join('. ')}</div>
                        </div>
                      </li>
                    ))}
                  </ol>
                  {[...r.warnings, ...r.tips].map((w, i) => <p key={i} className="t-small mt-3 flex gap-2 text-warn"><AlertTriangle size={14} className="mt-0.5 shrink-0" />{w}</p>)}
                </Card>
              ))}
            </div>
            <p className="t-small mt-3 text-faint">Reihenfolge: dünn vor dick, SPF zuletzt. Herstellerhinweise gehen vor. Neue Wirkstoffe erst an einer kleinen Stelle testen. Keine medizinische Beratung.</p>
          </Section>

          {restock.length > 0 && (
            <Section title="Nachkaufen">
              <div className="space-y-2">{restock.map((i) => (
                <Card key={i.id} className="flex items-center gap-3 p-3">
                  <div className="h-11 w-11 shrink-0 rounded-xl bg-photo p-1"><ItemImage item={i} className="h-full w-full" /></div>
                  <div className="min-w-0 flex-1"><div className="truncate font-medium">{i.name}</div><div className="t-small text-muted">{i.status === 'empty' ? 'leer' : 'fast leer'}</div></div>
                  <a href={shopSearch(shopsFor('care')[0], `${i.brand ?? ''} ${i.name}`)} target="_blank" rel="noopener" className="press grid h-9 w-9 place-items-center rounded-full border border-line" aria-label="Nachkaufen"><ShoppingBag size={15} /></a>
                </Card>
              ))}</div>
            </Section>
          )}

          <Section title="Produkte">
            <ChipRow>{AREAS.map((a) => <Chip key={a.id} active={area === a.id} onClick={() => setArea(a.id)}>{a.de}</Chip>)}</ChipRow>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {shown.map((i) => (
                <button key={i.id} onClick={() => go(`/item/${i.id}`)} className="press card p-3 text-left">
                  <div className="aspect-square rounded-xl bg-photo p-2"><ItemImage item={i} className="h-full w-full" /></div>
                  <div className="mt-2 truncate text-[0.85rem] font-medium">{i.name}</div>
                  <div className="truncate t-small text-muted">{i.brand}</div>
                  <div className="mt-1 flex flex-wrap gap-1">{(i.careInfo?.actives ?? []).slice(0, 2).map((a) => <Badge key={a}>{activeName(a)}</Badge>)}{i.careInfo?.when && i.careInfo.when !== 'both' && <Badge tone="accent">{i.careInfo.when === 'AM' ? 'Morgens' : 'Abends'}</Badge>}</div>
                </button>
              ))}
            </div>
          </Section>
        </>
      )}
    </Page>
  );
}
