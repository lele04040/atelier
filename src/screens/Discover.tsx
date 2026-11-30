import { useState } from 'react';
import { ExternalLink, Heart, Plus, Sparkles, Copy } from 'lucide-react';
import { useItems } from '../lib/hooks';
import { useProfile, useSetting } from '../lib/settings';
import { putItem, setSetting } from '../lib/db';
import { SUB } from '../lib/taxonomy';
import { colorHex, colorName } from '../lib/colors';
import { fmtMoney } from '../lib/i18n';
import { DIRECTIONS, directionCoverage, duplicates, gapAnalysis, newCombos, pinterest, instagramTag, shopSearch, shoppingSearch, shopsFor } from '../engine/discover';
import { Badge, Button, Card, Empty, Field, Input, Page, Section, Segmented } from '../ui/kit';
import { ItemImage } from '../ui/media';
import { blankItem } from '../ui/ItemEditor';
import { go } from '../lib/router';

export default function Discover() {
  const items = useItems();
  const profile = useProfile();
  const [tab, setTab] = useState<'gaps' | 'styles' | 'wish'>('gaps');
  const budget = useSetting<number>('budgetMonthly', 0);
  const gaps = gapAnalysis(items, profile.colors);
  const dupes = duplicates(items);
  const wish = items.filter((i) => i.status === 'wishlist');
  const month = new Date().toISOString().slice(0, 7);
  const spent = items.filter((i) => i.purchaseDate?.startsWith(month)).reduce((a, i) => a + (i.price ?? 0), 0);

  const addWish = async (sub: string, color: string, name: string) => {
    const it = { ...blankItem(SUB[sub].group, sub), name, colors: [color], status: 'wishlist' as const, priority: 2 };
    await putItem(it);
    go(`/item/${it.id}`);
  };

  return (
    <Page backBtn kicker="Neue Ideen ohne Fehlkäufe" title="Entdecken">
      <Segmented value={tab} onChange={setTab} options={[{ id: 'gaps', label: 'Lücken' }, { id: 'styles', label: 'Neue Stile' }, { id: 'wish', label: `Wunschliste${wish.length ? ` ${wish.length}` : ''}` }]} />

      {tab === 'gaps' && (
        <>
          <Section title="Was am meisten bringt">
            {!items.length ? <Empty title="Erst deine Garderobe" text="Sobald ein paar Teile drin sind, rechnet ATELIER, welches Basic die meisten neuen Looks freischaltet." /> : (
              <div className="space-y-2">{gaps.slice(0, 10).map((g) => (
                <Card key={g.sub + g.color} className="p-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-1 h-8 w-8 shrink-0 rounded-full border border-line" style={{ background: colorHex(g.color) }} />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{g.de}</div>
                      <div className="t-small text-muted">{g.why}</div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {g.gain > 0 && <Badge tone="good">+{g.gain} Kombinationen</Badge>}
                        <Badge>Idee</Badge>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {shopsFor('wear').slice(0, 4).map((s) => <a key={s.id} href={shopSearch(s, g.q)} target="_blank" rel="noopener" className="press rounded-full border border-line px-3 py-1.5 text-[0.78rem]">{s.name}</a>)}
                        <a href={shoppingSearch(g.q)} target="_blank" rel="noopener" className="press rounded-full border border-line px-3 py-1.5 text-[0.78rem]">Preise vergleichen</a>
                        <button onClick={() => addWish(g.sub, g.color, g.de)} className="press inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[0.78rem]"><Heart size={13} />Merken</button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}</div>
            )}
          </Section>
          {dupes.length > 0 && (
            <Section title="Davon hast du genug">
              <Card><ul className="t-body space-y-1">{dupes.map((d) => <li key={d.text}><Copy size={14} className="mr-2 inline text-muted" />{d.text}. Kein weiteres nötig.</li>)}</ul></Card>
            </Section>
          )}
          <Section title="Budget">
            <Card>
              <div className="flex items-baseline justify-between"><span className="t-small text-muted">Ausgaben diesen Monat</span><span className="font-serif text-2xl">{fmtMoney(spent, 'CHF')}</span></div>
              {budget > 0 && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full" style={{ width: `${Math.min(100, (spent / budget) * 100)}%`, background: spent > budget ? 'var(--bad)' : 'var(--accent)' }} /></div>}
              <Field label="Monatsbudget (CHF)" className="mt-3"><Input inputMode="numeric" value={budget || ''} onChange={(e) => setSetting('budgetMonthly', Number(e.target.value) || 0)} placeholder="optional" /></Field>
              <p className="t-small mt-2 text-faint">Aus den Kaufpreisen deiner erfassten Teile. Mehrere Währungen werden nicht umgerechnet.</p>
            </Card>
          </Section>
        </>
      )}

      {tab === 'styles' && (
        <Section>
          <div className="space-y-4">{DIRECTIONS.map((d) => {
            const cov = directionCoverage(d, items);
            const have = cov.filter((c) => c.owned).length;
            return (
              <Card key={d.id}>
                <div className="flex items-start justify-between gap-3">
                  <div><div className="t-title">{d.de}</div>{d.new && <Badge tone="accent">Neu für dich</Badge>}</div>
                  <div className="flex -space-x-1.5">{d.palette.map((c) => <span key={c} className="h-6 w-6 rounded-full border-2 border-surface" style={{ background: colorHex(c) }} />)}</div>
                </div>
                <p className="t-body mt-2 text-muted">{d.text}</p>
                <div className="mt-3 grid grid-cols-4 gap-2">{cov.map((c) => (
                  <div key={c.sub + c.color} className="text-center">
                    <div className={`aspect-square rounded-xl ${c.owned ? 'bg-surface-2' : 'border border-dashed border-line'}`}>{c.owned ? <ItemImage item={c.owned} className="h-full w-full p-1.5" /> : <ItemImage item={{ ...blankItem(SUB[c.sub].group, c.sub), colors: [c.color] }} className="h-full w-full p-1.5 opacity-40" />}</div>
                    <div className="mt-1 truncate text-[0.66rem] text-muted">{c.owned ? 'vorhanden' : `${colorName(c.color)} ${SUB[c.sub].de}`}</div>
                  </div>
                ))}</div>
                <div className="t-small mt-3">{have}/{cov.length} Schlüsselteile hast du schon.</div>
                <ul className="t-small mt-2 space-y-1 text-muted">{d.formulas.map((f) => <li key={f}>· {f}</li>)}</ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={pinterest(`${d.de} men outfit`)} target="_blank" rel="noopener" className="press inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[0.78rem]"><ExternalLink size={12} />Pinterest</a>
                  <a href={instagramTag(d.tag)} target="_blank" rel="noopener" className="press inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[0.78rem]"><ExternalLink size={12} />Instagram</a>
                  {have >= 2 && <Button size="sm" variant="secondary" icon={<Sparkles size={13} />} onClick={() => go(`/stylist?pin=${cov.find((c) => c.owned)!.owned!.id}`)}>Look daraus</Button>}
                </div>
              </Card>
            );
          })}</div>
        </Section>
      )}

      {tab === 'wish' && (
        <Section action={<Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={async () => { const it = { ...blankItem(), name: 'Neuer Wunsch', status: 'wishlist' as const, priority: 2 }; await putItem(it); go(`/item/${it.id}`); }}>Wunsch</Button>}>
          {!wish.length ? <Empty title="Wunschliste leer" text="Merke dir Lücken oder füge Shop-Links hinzu. ATELIER zeigt, wie viele neue Kombinationen ein Kauf bringt." /> : (
            <div className="space-y-2">{wish.sort((a, b) => (b.priority ?? 2) - (a.priority ?? 2)).map((w) => (
              <Card key={w.id} onClick={() => go(`/item/${w.id}`)} className="flex items-center gap-3 p-3">
                <div className="h-14 w-14 shrink-0 rounded-xl bg-photo"><ItemImage item={w} className="h-full w-full p-1.5" /></div>
                <div className="min-w-0 flex-1"><div className="truncate font-medium">{w.name}</div><div className="t-small text-muted">{[w.brand, w.price ? fmtMoney(w.price, w.currency) : null, `+${newCombos(w, items)} Kombinationen`].filter(Boolean).join(' · ')}</div></div>
                <Button size="sm" variant="secondary" onClick={async (e) => { e.stopPropagation(); await putItem({ ...w, status: 'available', purchaseDate: new Date().toISOString().slice(0, 10) }); }}>Gekauft</Button>
              </Card>
            ))}</div>
          )}
        </Section>
      )}
      <p className="t-small mt-6 text-faint">ATELIER erfindet keine Preise oder Verfügbarkeiten. Alle Shop-Links sind Suchen.</p>
    </Page>
  );
}
