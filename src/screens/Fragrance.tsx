import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Droplet } from 'lucide-react';
import { useEngineBase } from '../lib/hooks';
import { db } from '../lib/db';
import { fmtDate, fmtMoney } from '../lib/i18n';
import { recommendFragrance, scentGaps, intensity, weatherProfile } from '../engine/fragrance';
import { recommendDeo } from '../engine/deo';
import { OCCASIONS } from '../engine/occasions';
import { PERFUMES } from '../catalog/perfumes';
import { shopsFor, shopSearch, fragranticaSearch } from '../engine/discover';
import { Badge, Button, Card, Chip, ChipRow, Empty, Meter, Page, Section, Segmented } from '../ui/kit';
import { ItemImage } from '../ui/media';
import { go } from '../lib/router';

export default function Fragrance() {
  const base = useEngineBase();
  const { items, learned } = base;
  const [tab, setTab] = useState<'today' | 'collection' | 'deo' | 'discover'>('today');
  const [occasion, setOccasion] = useState('daily');
  const perfumes = items.filter((i) => i.group === 'fragrance' && i.sub === 'perfume' && !['sold', 'archived', 'wishlist'].includes(i.status));
  const deos = items.filter((i) => i.group === 'deo' && !['sold', 'archived'].includes(i.status));
  const wear = useLiveQuery(() => db.wear.orderBy('date').reverse().limit(60).toArray(), []) ?? [];
  const lastUse = useMemo(() => {
    const m: Record<string, string> = {};
    for (const w of wear) for (const id of w.itemIds) if (!m[id]) m[id] = w.date;
    return m;
  }, [wear]);
  const wx = base.ctxFor(occasion);
  const ranked = recommendFragrance(perfumes.filter((p) => ['available', 'low'].includes(p.status)), { weather: wx, occasion, recent: base.recent, sprayOffset: learned.sprayOffset });
  const top = ranked[0];
  const [sel, setSel] = useState<string | null>(null);
  const selected = perfumes.find((p) => p.id === (sel ?? top?.item.id));
  const gaps = scentGaps(perfumes);

  return (
    <Page backBtn kicker={`${perfumes.length} Düfte · ${deos.length} Deos`} title="Fragrance Studio" action={<Button size="sm" icon={<Plus size={15} />} onClick={() => go('/scan?mode=search')}>Duft</Button>}>
      <Segmented value={tab} onChange={setTab} options={[{ id: 'today', label: 'Heute' }, { id: 'collection', label: 'Sammlung' }, { id: 'deo', label: 'Deo' }, { id: 'discover', label: 'Entdecken' }]} />
      {!perfumes.length && tab !== 'discover' ? (
        <Section><Empty title="Noch keine Düfte" text="Suche deine Parfüms per Name. Duftnoten, Familie und Jahreszeit füllt ATELIER aus dem Katalog vor." action={<Button onClick={() => go('/scan?mode=search')}>Parfüm hinzufügen</Button>} icon={<Droplet size={28} />} /></Section>
      ) : null}

      {tab === 'today' && perfumes.length > 0 && (
        <>
          <Section title="Anlass"><ChipRow>{OCCASIONS.map((o) => <Chip key={o.id} active={occasion === o.id} onClick={() => setOccasion(o.id)}>{o.de}</Chip>)}</ChipRow></Section>
          {top ? (
            <Section title="Duft des Tages">
              <Card className="flex gap-4">
                <div className="h-32 w-24 shrink-0 rounded-2xl bg-photo p-2"><ItemImage item={top.item} className="h-full w-full" /></div>
                <div className="min-w-0">
                  <div className="t-label text-muted">{top.item.brand}</div>
                  <div className="t-title">{top.item.name}</div>
                  <div className="mt-2 font-serif text-xl">{top.sprays} {top.sprays === 1 ? 'Sprühstoss' : 'Sprühstösse'}</div>
                  <div className="t-small text-muted">{top.placement}</div>
                  <ul className="t-small mt-2 space-y-0.5">{top.reasons.map((r, i) => <li key={i}>· {r}</li>)}</ul>
                </div>
              </Card>
              <div className="mt-3 space-y-1">{ranked.slice(1, 5).map((r) => <Meter key={r.item.id} label={`${r.item.brand ?? ''} ${r.item.name}`} value={r.score} />)}</div>
              <p className="t-small mt-3 text-faint">Wirkungen von Düften sind subjektive Stilassoziationen. Dosierung bewusst zurückhaltend.</p>
            </Section>
          ) : <Section><p className="t-body text-muted">{occasion === 'gym' ? 'Fürs Training lieber kein Parfüm, nur Deo.' : 'Kein verfügbarer Duft.'}</p></Section>}
        </>
      )}

      {tab === 'collection' && perfumes.length > 0 && (
        <>
          <Section>
            <div className="grid grid-cols-3 gap-3">
              {perfumes.map((p) => (
                <button key={p.id} onClick={() => go(`/item/${p.id}`)} className="press text-left">
                  <div className="aspect-[3/4] rounded-[18px] border border-line bg-photo p-3"><ItemImage item={p} className="h-full w-full" /></div>
                  <div className="mt-1.5 truncate text-[0.8rem] font-medium">{p.name}</div>
                  <div className="truncate text-[0.7rem] text-muted">{p.brand}</div>
                  <div className="t-small text-faint">{lastUse[p.id] ? fmtDate(lastUse[p.id]) : 'nie'} · {p.fragrance?.remainingPct ?? 100}%</div>
                </button>
              ))}
            </div>
          </Section>
          <Section title="Rotation">
            <Card className="divide-y divide-line p-0">
              {[...perfumes].sort((a, b) => (lastUse[a.id] ?? '0').localeCompare(lastUse[b.id] ?? '0')).map((p) => (
                <div key={p.id} className="flex items-center justify-between px-4 py-2.5">
                  <span className="truncate">{p.name}</span>
                  <span className="t-small text-muted">{lastUse[p.id] ? `zuletzt ${fmtDate(lastUse[p.id])}` : 'lange nicht getragen'}{p.price && p.wearCount ? ` · ${fmtMoney(p.price / p.wearCount, p.currency)}/Tragen` : ''}</span>
                </div>
              ))}
            </Card>
          </Section>
          <Section title="Duftprofil">
            <div className="grid grid-cols-2 gap-3">
              {perfumes.slice(0, 8).map((p) => (
                <Card key={p.id} className="p-3">
                  <div className="truncate font-medium">{p.name}</div>
                  <div className="t-small text-muted">{p.fragrance?.family ?? 'Familie unbekannt'}</div>
                  <div className="mt-2 flex flex-wrap gap-1">{(p.fragrance?.characters ?? []).slice(0, 3).map((c) => <Badge key={c}>{c}</Badge>)}</div>
                  <div className="t-small mt-2 text-faint">Intensität {intensity(p).toFixed(1)} · {{ hot: 'Wärme', all: 'ganzjährig', cold: 'Kälte' }[weatherProfile(p)]}</div>
                </Card>
              ))}
            </div>
          </Section>
        </>
      )}

      {tab === 'deo' && perfumes.length > 0 && (
        <>
          <Section title="Parfüm wählen"><ChipRow>{perfumes.map((p) => <Chip key={p.id} active={selected?.id === p.id} onClick={() => setSel(p.id)}>{p.name}</Chip>)}</ChipRow></Section>
          <Section title={`Deos zu ${selected?.name ?? ''}`}>
            {!deos.length ? <Empty title="Noch kein Deo" text="Scanne den Barcode deines Deos." action={<Button onClick={() => go('/scan?mode=barcode')}>Deo scannen</Button>} /> :
              <div className="space-y-2">{recommendDeo(deos, selected, { occasion }).map((d) => (
                <Card key={d.item.id} className="flex items-center gap-3 p-3">
                  <div className="h-12 w-12 shrink-0 rounded-xl bg-photo p-1"><ItemImage item={d.item} className="h-full w-full" /></div>
                  <div className="min-w-0 flex-1"><div className="truncate font-medium">{d.item.name}</div><div className="t-small text-muted">{d.reason}</div></div>
                  <Badge tone={d.score >= 80 ? 'good' : d.score >= 55 ? 'neutral' : 'warn'}>{d.score}</Badge>
                </Card>
              ))}</div>}
            <p className="t-small mt-3 text-faint">Deodorant überdeckt Geruch, Antitranspirant reduziert Schweiss, Body Spray ist ein Duft. ATELIER behandelt sie getrennt.</p>
          </Section>
        </>
      )}

      {tab === 'discover' && (
        <>
          <Section title="Abdeckung deiner Sammlung">
            <div className="space-y-2">
              {gaps.map((g) => (
                <Card key={g.id} className="p-3">
                  <div className="flex items-center justify-between"><span className="font-medium">{g.de}</span>{g.covered.length ? <Badge tone="good">{g.covered.length} vorhanden</Badge> : <Badge tone="warn">Lücke</Badge>}</div>
                  {g.covered.length ? <div className="t-small mt-1 text-muted">{g.covered.map((c) => c.name).join(', ')}</div> : (
                    <div className="mt-2">
                      <div className="t-small text-muted">Ideen zum Testen (Kaufideen, nicht in deinem Besitz):</div>
                      <div className="mt-2 flex flex-wrap gap-2">{g.ideas.map((n) => { const p = PERFUMES.find((x) => x.name === n || `${x.name} ${x.conc}` === n || n.startsWith(x.name)); return <a key={n} href={shopSearch(shopsFor('scent')[0], `${p?.brand ?? ''} ${n}`)} target="_blank" rel="noopener" className="press rounded-full border border-line px-3 py-1.5 text-[0.8rem]">{p?.brand ? `${p.brand} ` : ''}{n}</a>; })}</div>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </Section>
          <Section title="Wo testen und kaufen">
            <div className="flex flex-wrap gap-2">{shopsFor('scent').map((s) => <a key={s.id} href={shopSearch(s, 'parfum herren')} target="_blank" rel="noopener" className="press rounded-full border border-line bg-surface px-3.5 py-2 text-[0.82rem]">{s.name}</a>)}<a href={fragranticaSearch('men fragrance')} target="_blank" rel="noopener" className="press rounded-full border border-line bg-surface px-3.5 py-2 text-[0.82rem]">Fragrantica (Infos)</a></div>
            <p className="t-small mt-3 text-faint">Links sind Suchen, keine Preise. Tipp: Proben oder Abfüllungen testen, bevor du einen Flakon kaufst.</p>
          </Section>
        </>
      )}
    </Page>
  );
}
