import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Heart, Plus, Sparkles, Trash2, Check } from 'lucide-react';
import { db, uid } from '../lib/db';
import type { Item, Slot } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { useItems } from '../lib/hooks';
import { grade } from '../engine/outfit';
import { OCC } from '../engine/occasions';
import { Button, Card, Chip, ChipRow, Empty, Input, Page, Section, Segmented, Sheet, cx, toast } from '../ui/kit';
import { Collage, ItemImage, ItemTile } from '../ui/media';
import { go, useRoute } from '../lib/router';

type Tab = 'looks' | 'combos' | 'items';
const PICK_GROUPS = [
  { id: 'tops', de: 'Oberteile', groups: ['tops', 'shirts', 'knit'] },
  { id: 'bottoms', de: 'Hosen', groups: ['bottoms'] },
  { id: 'outer', de: 'Jacken', groups: ['outer'] },
  { id: 'shoes', de: 'Schuhe', groups: ['shoes'] },
  { id: 'jewel', de: 'Schmuck & Uhr', groups: ['jewelry', 'watch'] },
  { id: 'acc', de: 'Accessoires', groups: ['acc'] },
  { id: 'scent', de: 'Duft & Deo', groups: ['fragrance', 'deo'] },
];

export default function Favorites() {
  const route = useRoute();
  const [tab, setTab] = useState<Tab>((route.query.get('tab') as Tab) || 'looks');
  const items = useItems();
  const outfits = useLiveQuery(() => db.outfits.toArray(), []) ?? [];
  const looks = outfits.filter((o) => o.favorite && o.kind !== 'combo').sort((a, b) => b.updatedAt - a.updatedAt);
  const combos = outfits.filter((o) => o.kind === 'combo').sort((a, b) => b.updatedAt - a.updatedAt);
  const favItems = items.filter((i) => i.favorite && !['sold', 'archived'].includes(i.status));
  const byId = new Map(items.map((i) => [i.id, i]));
  const [creating, setCreating] = useState(false);

  return (
    <Page backBtn kicker="Was du liebst" title="Favoriten" action={tab === 'combos' ? <Button size="sm" icon={<Plus size={15} />} onClick={() => setCreating(true)}>Kombi</Button> : undefined}>
      <Segmented value={tab} onChange={setTab} options={[{ id: 'looks', label: `Looks ${looks.length || ''}` }, { id: 'combos', label: `Kombis ${combos.length || ''}` }, { id: 'items', label: `Teile ${favItems.length || ''}` }]} />

      {tab === 'looks' && (
        <Section>
          {!looks.length ? <Empty icon={<Heart size={28} />} title="Noch keine Lieblingslooks" text="Tippe bei einem Look auf „Lieblingslook“. Er landet hier und ATELIER schlägt ähnliche Kombinationen öfter vor." action={<Button onClick={() => go('/today')}>Zum Look des Tages</Button>} /> : (
            <div className="grid grid-cols-2 gap-3">{looks.map((o) => (
              <div key={o.id} className="text-left">
                <button onClick={() => go(`/outfits/${o.id}`)} className="press block w-full"><Collage slots={o.slots} items={items} layout="flatlay" positions={o.positions} /></button>
                <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                  <div className="min-w-0"><div className="truncate font-serif text-lg">{o.name}</div><div className="t-small text-muted">{OCC[o.occasion ?? '']?.de}{o.score ? ` · ${grade(o.score)}` : ''}</div></div>
                  <button aria-label="Aus Favoriten entfernen" onClick={() => db.outfits.update(o.id, { favorite: false })} className="press grid h-8 w-8 shrink-0 place-items-center rounded-full"><Heart size={16} className="fill-accent text-accent" /></button>
                </div>
              </div>
            ))}</div>
          )}
        </Section>
      )}

      {tab === 'combos' && (
        <Section>
          {!combos.length ? <Empty icon={<Sparkles size={28} />} title="Noch keine Lieblingskombis" text="Speichere Teile, die du gern zusammen trägst, zum Beispiel schwarze Anzugshose mit weissen Sneakers. ATELIER baut sie bevorzugt in deine Looks ein." action={<Button onClick={() => setCreating(true)}>Kombi anlegen</Button>} /> : (
            <div className="space-y-3">{combos.map((c) => {
              const ids = Object.values(c.slots).filter(Boolean) as string[];
              const its = ids.map((id) => byId.get(id)).filter(Boolean) as Item[];
              return (
                <Card key={c.id} className="p-3">
                  <div className="flex items-center justify-between gap-2"><span className="font-serif text-xl">{c.name}</span>
                    <button onClick={async () => { if (confirm(`„${c.name}“ löschen?`)) await db.outfits.delete(c.id); }} className="press p-2 text-muted" aria-label="Löschen"><Trash2 size={15} /></button></div>
                  <div className="mt-2 flex gap-2 overflow-x-auto">{its.map((it) => <div key={it.id} className="w-20 shrink-0"><div className="aspect-square rounded-xl bg-photo"><ItemImage item={it} className="h-full w-full p-1.5" /></div><div className="mt-1 truncate text-[0.68rem] text-muted">{it.name}</div></div>)}</div>
                  {its.length < ids.length && <p className="t-small mt-1 text-warn">Ein Teil dieser Kombi existiert nicht mehr.</p>}
                  <Button size="sm" variant="secondary" className="mt-3" icon={<Sparkles size={14} />} onClick={() => go(`/stylist?pin=${its.filter((i) => !['fragrance', 'deo'].includes(i.group)).map((i) => i.id).join(',')}`)}>Look daraus erstellen</Button>
                </Card>
              );
            })}</div>
          )}
        </Section>
      )}

      {tab === 'items' && (
        <Section>
          {!favItems.length ? <Empty icon={<Heart size={28} />} title="Noch keine Lieblingsteile" text="Tippe in der Garderobe auf das Herz eines Teils." action={<Button onClick={() => go('/wardrobe')}>Zur Garderobe</Button>} /> : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">{favItems.map((i) => <ItemTile key={i.id} item={i} onClick={() => go(`/item/${i.id}`)} />)}</div>
          )}
        </Section>
      )}

      <ComboCreator open={creating} onClose={() => setCreating(false)} items={items} />
    </Page>
  );
}

function ComboCreator({ open, onClose, items }: { open: boolean; onClose: () => void; items: Item[] }) {
  const [sel, setSel] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [group, setGroup] = useState('tops');
  const pool = items.filter((i) => PICK_GROUPS.find((g) => g.id === group)!.groups.includes(i.group) && !['sold', 'archived', 'wishlist'].includes(i.status) && !['none', 'care'].includes(SUB[i.sub]?.slot ?? 'none'));
  const slotOf = (i: Item): Slot => SUB[i.sub]?.slot ?? 'none';
  const toggle = (i: Item) => {
    if (sel.includes(i.id)) return setSel(sel.filter((x) => x !== i.id));
    // one item per slot
    setSel([...sel.filter((x) => slotOf(items.find((y) => y.id === x)!) !== slotOf(i)), i.id]);
  };
  const save = async () => {
    const chosen = sel.map((id) => items.find((i) => i.id === id)!).filter(Boolean);
    const slots: Partial<Record<Slot, string>> = {};
    chosen.forEach((i) => { slots[slotOf(i)] = i.id; });
    const now = Date.now();
    await db.outfits.put({ id: uid(), name: name.trim() || chosen.slice(0, 2).map((i) => i.name).join(' + '), slots, kind: 'combo', favorite: true, source: 'manual', createdAt: now, updatedAt: now });
    toast('Lieblingskombi gespeichert');
    setSel([]); setName(''); onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Neue Lieblingskombi">
      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, z. B. Black Tailoring + McQueens" />
      <div className="mt-3 flex min-h-12 gap-2 overflow-x-auto">{sel.map((id) => { const it = items.find((i) => i.id === id); return it ? <button key={id} onClick={() => toggle(it)} className="w-14 shrink-0"><div className="aspect-square rounded-xl border border-ink bg-photo"><ItemImage item={it} className="h-full w-full p-1" /></div></button> : null; })}{!sel.length && <span className="t-small self-center text-muted">Wähle 2 oder mehr Teile.</span>}</div>
      <ChipRow className="mt-3">{PICK_GROUPS.map((g) => <Chip key={g.id} active={group === g.id} onClick={() => setGroup(g.id)}>{g.de}</Chip>)}</ChipRow>
      <div className="mt-3 grid grid-cols-3 gap-2">{pool.map((i) => (
        <button key={i.id} onClick={() => toggle(i)} className={cx('press relative rounded-2xl border p-2 text-left', sel.includes(i.id) ? 'border-ink' : 'border-line')}>
          <div className="aspect-square rounded-xl bg-photo"><ItemImage item={i} className="h-full w-full p-1" /></div>
          <div className="mt-1 truncate text-[0.72rem]">{i.name}</div>
          {sel.includes(i.id) && <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-ink text-on-ink"><Check size={13} /></span>}
        </button>
      ))}</div>
      <Button block className="sticky bottom-0 mt-4" disabled={sel.length < 2} onClick={save}>Kombi speichern ({sel.length})</Button>
    </Sheet>
  );
}
