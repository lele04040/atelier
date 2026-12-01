import { useMemo, useState } from 'react';
import { Search, LayoutGrid, List, SlidersHorizontal, Heart, Plus } from 'lucide-react';
import { useItems } from '../lib/hooks';
import { GROUPS, SUB, STATUS, statusDef } from '../lib/taxonomy';
import { COLORS, colorHex } from '../lib/colors';
import type { Group, Item } from '../lib/types';
import { Badge, Chip, ChipRow, Empty, IconBtn, Page, Section, Sheet, cx } from '../ui/kit';
import { ItemImage, ItemTile } from '../ui/media';
import { go } from '../lib/router';
import { fmtMoney } from '../lib/i18n';

const FILTER_GROUPS: { id: string; de: string; groups: Group[] }[] = [
  { id: 'all', de: 'Alle', groups: [] },
  { id: 'tops', de: 'Oberteile', groups: ['tops', 'shirts'] },
  { id: 'knit', de: 'Strick', groups: ['knit'] },
  { id: 'bottoms', de: 'Hosen', groups: ['bottoms'] },
  { id: 'outer', de: 'Jacken', groups: ['outer'] },
  { id: 'shoes', de: 'Schuhe', groups: ['shoes'] },
  { id: 'jewelry', de: 'Schmuck', groups: ['jewelry'] },
  { id: 'watch', de: 'Uhren', groups: ['watch'] },
  { id: 'acc', de: 'Accessoires', groups: ['acc'] },
  { id: 'scent', de: 'Düfte', groups: ['fragrance', 'deo'] },
  { id: 'care', de: 'Pflege', groups: ['face', 'hair', 'styling', 'body'] },
];

type Sort = 'new' | 'often' | 'rare' | 'name' | 'price';

export default function Wardrobe() {
  const items = useItems();
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [sort, setSort] = useState<Sort>('new');
  const [color, setColor] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('owned');
  const [fav, setFav] = useState(false);
  const [filters, setFilters] = useState(false);

  const list = useMemo(() => {
    const g = FILTER_GROUPS.find((f) => f.id === cat)!.groups;
    const ql = q.toLowerCase().trim();
    let l = items.filter((i) => (!g.length || g.includes(i.group)) &&
      (status === 'all' ? true : status === 'owned' ? !['sold', 'archived', 'wishlist'].includes(i.status) : i.status === status) &&
      (!color || i.colors.includes(color)) && (!fav || i.favorite) &&
      (!ql || `${i.name} ${i.brand ?? ''} ${SUB[i.sub]?.de} ${i.material ?? ''} ${i.notes ?? ''}`.toLowerCase().includes(ql)));
    const by: Record<Sort, (a: Item, b: Item) => number> = {
      new: (a, b) => b.createdAt - a.createdAt, often: (a, b) => b.wearCount - a.wearCount, rare: (a, b) => a.wearCount - b.wearCount,
      name: (a, b) => a.name.localeCompare(b.name), price: (a, b) => (b.price ?? 0) - (a.price ?? 0),
    };
    return l.sort(by[sort]);
  }, [items, cat, q, sort, color, status, fav]);

  const owned = items.filter((i) => !['sold', 'archived', 'wishlist'].includes(i.status));
  return (
    <Page kicker={`${owned.reduce((a, i) => a + (i.quantity ?? 1), 0)} Teile`} title="Garderobe" action={<IconBtn label="Hinzufügen" onClick={() => go('/scan')}><Plus size={18} /></IconBtn>}>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-3.5 text-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Suchen: Name, Marke, Material" className="h-11 w-full rounded-full border border-line bg-surface pl-10 pr-4 outline-none focus:border-ink" />
        </div>
        <IconBtn label="Filter" onClick={() => setFilters(true)} className={cx((color || fav || status !== 'owned') && 'border-ink')}><SlidersHorizontal size={17} /></IconBtn>
        <IconBtn label="Ansicht" onClick={() => setView(view === 'grid' ? 'list' : 'grid')}>{view === 'grid' ? <List size={17} /> : <LayoutGrid size={17} />}</IconBtn>
      </div>
      {(() => { const n = items.filter((i) => !i.demo && !i.imageId && !['sold', 'archived'].includes(i.status)).length; return n > 0 ? (
        <button onClick={() => go('/photos')} className="press mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 text-left">
          <span className="t-small"><b className="font-medium">{n} {n === 1 ? 'Teil' : 'Teile'} ohne echtes Bild.</b> Jetzt ergänzen, damit Looks echt aussehen.</span><span className="t-small text-accent">Ergänzen</span>
        </button>) : null; })()}
      <ChipRow className="mt-4">
        <Chip active={fav} onClick={() => setFav(!fav)}><Heart size={14} className={fav ? 'fill-current' : ''} />Favoriten</Chip>
        {FILTER_GROUPS.map((f) => {
          const n = items.filter((i) => !['sold', 'archived', 'wishlist'].includes(i.status) && (!f.groups.length || f.groups.includes(i.group))).length;
          return <Chip key={f.id} active={cat === f.id} onClick={() => setCat(f.id)}>{f.de}{n ? <span className="opacity-60">{n}</span> : null}</Chip>;
        })}
      </ChipRow>

      <Section>
        {!list.length ? (
          <Empty title={items.length ? 'Nichts gefunden' : 'Noch leer'} text={items.length ? 'Filter oder Suche anpassen.' : 'Fotografiere, scanne oder suche deine Teile.'} />
        ) : view === 'grid' ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
            {list.map((i) => <ItemTile key={i.id} item={i} onClick={() => go(`/item/${i.id}`)} badge={i.status !== 'available' ? <Badge tone={statusDef(i.status).tone === 'warn' ? 'warn' : 'neutral'}>{statusDef(i.status).de}</Badge> : i.favorite ? <Heart size={15} className="fill-accent text-accent" /> : undefined} />)}
          </div>
        ) : (
          <div className="card divide-y divide-line p-0">
            {list.map((i) => (
              <button key={i.id} onClick={() => go(`/item/${i.id}`)} className="press flex w-full items-center gap-3 px-4 py-3 text-left">
                <div className="h-14 w-14 shrink-0 rounded-xl bg-photo"><ItemImage item={i} className="h-full w-full p-1.5" /></div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{i.name}</div>
                  <div className="t-small truncate text-muted">{[i.brand, SUB[i.sub]?.de, `${i.wearCount}× getragen`].filter(Boolean).join(' · ')}</div>
                </div>
                <div className="text-right t-small text-muted">{i.price ? fmtMoney(i.price, i.currency) : ''}{i.status !== 'available' && <div><Badge>{statusDef(i.status).de}</Badge></div>}</div>
              </button>
            ))}
          </div>
        )}
      </Section>

      <Sheet open={filters} onClose={() => setFilters(false)} title="Filter & Sortierung">
        <div className="t-label mb-2 text-muted">Sortieren</div>
        <div className="flex flex-wrap gap-2">
          {([['new', 'Neueste'], ['often', 'Oft getragen'], ['rare', 'Selten getragen'], ['name', 'Name'], ['price', 'Preis']] as const).map(([id, de]) => <Chip key={id} active={sort === id} onClick={() => setSort(id)}>{de}</Chip>)}
        </div>
        <div className="t-label mb-2 mt-5 text-muted">Farbe</div>
        <div className="flex flex-wrap gap-2">
          {COLORS.filter((c) => items.some((i) => i.colors.includes(c.id))).map((c) => (
            <button key={c.id} onClick={() => setColor(color === c.id ? null : c.id)} className={cx('press flex items-center gap-2 rounded-full border px-3 py-1.5 text-[0.8rem]', color === c.id ? 'border-ink' : 'border-line')}>
              <span className="h-4 w-4 rounded-full border border-line" style={{ background: colorHex(c.id) }} />{c.de}
            </button>
          ))}
        </div>
        <div className="t-label mb-2 mt-5 text-muted">Status</div>
        <div className="flex flex-wrap gap-2">
          <Chip active={status === 'owned'} onClick={() => setStatus('owned')}>Im Besitz</Chip>
          <Chip active={status === 'all'} onClick={() => setStatus('all')}>Alle</Chip>
          {STATUS.map((s) => <Chip key={s.id} active={status === s.id} onClick={() => setStatus(s.id)}>{s.de}</Chip>)}
        </div>
        <div className="mt-5"><Chip active={fav} onClick={() => setFav(!fav)}><Heart size={14} /> Nur Favoriten</Chip></div>
        <div className="t-small mt-6 text-muted">{GROUPS.length} Kategorien, frei erweiterbar über Tags.</div>
      </Sheet>
    </Page>
  );
}
