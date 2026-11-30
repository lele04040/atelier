import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Heart, Sparkles, Copy, Trash2, ExternalLink } from 'lucide-react';
import { db, putItem, deleteItem, uid } from '../lib/db';
import type { Item } from '../lib/types';
import { SUB, statusDef } from '../lib/taxonomy';
import { colorName } from '../lib/colors';
import { fmtMoney, fmtDate } from '../lib/i18n';
import { Badge, Button, Card, Empty, Page, Section, toast } from '../ui/kit';
import { ItemImage } from '../ui/media';
import { ItemEditor } from '../ui/ItemEditor';
import { go, back } from '../lib/router';
import { newCombos } from '../engine/discover';
import { useItems } from '../lib/hooks';

export default function ItemDetail({ id }: { id: string }) {
  const stored = useLiveQuery(() => db.items.get(id), [id]);
  const all = useItems();
  const [draft, setDraft] = useState<Item | null>(null);
  useEffect(() => { if (stored && (!draft || draft.id !== stored.id)) setDraft(stored); }, [stored]);
  if (stored === undefined) return <Page backBtn><div className="t-small text-muted loading">Lädt</div></Page>;
  if (!stored || !draft) return <Page backBtn title="Nicht gefunden"><Empty title="Dieses Teil gibt es nicht mehr" /></Page>;
  const dirty = JSON.stringify(draft) !== JSON.stringify(stored);
  const cpw = stored.price && stored.wearCount ? stored.price / stored.wearCount : undefined;
  const isWear = ['tops', 'shirts', 'knit', 'bottoms', 'outer', 'shoes', 'acc', 'jewelry', 'watch'].includes(stored.group);
  const combos = stored.status === 'wishlist' ? newCombos(stored, all) : null;

  return (
    <Page backBtn kicker={SUB[stored.sub]?.de} title={stored.name || 'Ohne Namen'}>
      <div className="card relative overflow-hidden">
        <div className="aspect-[4/5] bg-photo"><ItemImage item={stored} className="h-full w-full p-8" /></div>
        <button onClick={() => putItem({ ...stored, favorite: !stored.favorite })} className="press absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-surface/80 backdrop-blur" aria-label="Favorit">
          <Heart size={18} className={stored.favorite ? 'fill-accent text-accent' : ''} />
        </button>
        {stored.demo && <div className="absolute left-3 top-3"><Badge>DEMO</Badge></div>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone="accent">{statusDef(stored.status).de}</Badge>
        {stored.brand && <Badge>{stored.brand}</Badge>}
        {stored.colors.map((c) => <Badge key={c}>{colorName(c)}</Badge>)}
        {stored.material && <Badge>{stored.material}</Badge>}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <Card className="p-3"><div className="t-label text-muted">Getragen</div><div className="font-serif text-2xl">{stored.wearCount}×</div></Card>
        <Card className="p-3"><div className="t-label text-muted">Zuletzt</div><div className="mt-1 text-[0.9rem]">{stored.lastWorn ? fmtDate(stored.lastWorn) : 'noch nie'}</div></Card>
        <Card className="p-3"><div className="t-label text-muted">Pro Tragen</div><div className="mt-1 text-[0.9rem]">{cpw ? fmtMoney(cpw, stored.currency) : '–'}</div></Card>
      </div>
      {combos !== null && <p className="t-body mt-3">Dieses Teil würde <b>{combos}</b> neue gute Kombinationen ermöglichen.</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        {isWear && <Button size="sm" icon={<Sparkles size={15} />} onClick={() => go(`/stylist?pin=${stored.id}`)}>Outfit damit</Button>}
        {stored.url && <Button size="sm" variant="secondary" icon={<ExternalLink size={15} />} onClick={() => window.open(stored.url, '_blank', 'noopener')}>Shop</Button>}
        <Button size="sm" variant="secondary" icon={<Copy size={15} />} onClick={async () => { const n = { ...stored, id: uid(), name: `${stored.name} (Kopie)`, wearCount: 0, lastWorn: undefined, createdAt: Date.now() }; await putItem(n); go(`/item/${n.id}`); }}>Duplizieren</Button>
        <Button size="sm" variant="danger" icon={<Trash2 size={15} />} onClick={async () => { if (confirm(`„${stored.name}“ endgültig löschen?`)) { await deleteItem(stored.id); toast('Gelöscht'); back(); } }}>Löschen</Button>
      </div>

      <Section title="Bearbeiten">
        <ItemEditor value={draft} onChange={setDraft} />
      </Section>
      {dirty && (
        <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+84px)] z-40 mx-auto flex max-w-xl gap-2 px-4">
          <Button variant="secondary" className="flex-1" onClick={() => setDraft(stored)}>Verwerfen</Button>
          <Button className="flex-1" onClick={async () => { await putItem(draft); toast('Gespeichert'); }}>Speichern</Button>
        </div>
      )}
    </Page>
  );
}
