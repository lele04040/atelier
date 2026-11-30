import { useState } from 'react';
import { ImageOff, ChevronDown, CheckCircle2 } from 'lucide-react';
import { putItem } from '../lib/db';
import type { Item } from '../lib/types';
import { SUB, GROUPS } from '../lib/taxonomy';
import { useItems } from '../lib/hooks';
import { Card, Chip, ChipRow, Empty, Meter, Page, Section, cx } from '../ui/kit';
import { ItemImage } from '../ui/media';
import { RealImagePanel } from '../ui/RealImagePanel';

const FILTERS = [
  { id: 'all', de: 'Alle', groups: [] as string[] },
  { id: 'wear', de: 'Kleidung & Schuhe', groups: ['tops', 'shirts', 'knit', 'bottoms', 'outer', 'shoes', 'acc'] },
  { id: 'jewel', de: 'Schmuck & Uhren', groups: ['jewelry', 'watch'] },
  { id: 'scent', de: 'Parfüm & Deo', groups: ['fragrance', 'deo'] },
  { id: 'care', de: 'Pflege & Haare', groups: ['face', 'hair', 'styling', 'body'] },
];

export default function Photos() {
  const items = useItems();
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState<string | null>(null);
  const owned = items.filter((i) => !['sold', 'archived'].includes(i.status) && !i.demo);
  const withImg = owned.filter((i) => i.imageId);
  const missing = owned.filter((i) => !i.imageId && (filter === 'all' || FILTERS.find((f) => f.id === filter)!.groups.includes(i.group)));
  const pct = owned.length ? Math.round((withImg.length / owned.length) * 100) : 0;

  return (
    <Page backBtn kicker="Damit du wirklich siehst, wie es aussieht" title="Echte Bilder">
      <Card>
        <Meter label={`${withImg.length} von ${owned.length} Teilen mit echtem Bild`} value={pct} right={`${pct} %`} />
        <p className="t-small mt-2 text-muted">Looks, Collagen und Anprobe zeigen deine echten Produktbilder. Ohne Bild erscheint nur eine gezeichnete Silhouette.</p>
      </Card>
      <ChipRow className="mt-4">{FILTERS.map((f) => <Chip key={f.id} active={filter === f.id} onClick={() => setFilter(f.id)}>{f.de}</Chip>)}</ChipRow>
      <Section title={missing.length ? `${missing.length} ohne echtes Bild` : undefined}>
        {!owned.length ? <Empty title="Noch keine eigenen Teile" text="Demo-Teile zählen hier nicht. Scanne deine ersten echten Teile." /> :
          !missing.length ? <Empty icon={<CheckCircle2 size={28} />} title="Alles mit echten Bildern" text="Perfekt. Jedes Teil zeigt dein echtes Produkt." /> : (
            <div className="space-y-2">
              {missing.map((it) => (
                <div key={it.id} className="card overflow-hidden p-0">
                  <button onClick={() => setOpen(open === it.id ? null : it.id)} className="press flex w-full items-center gap-3 p-3 text-left">
                    <div className="relative h-14 w-14 shrink-0 rounded-xl bg-photo"><ItemImage item={it} className="h-full w-full p-1.5 opacity-60" /><ImageOff size={14} className="absolute right-1 top-1 text-[#8d887f]" /></div>
                    <div className="min-w-0 flex-1"><div className="truncate font-medium">{it.name}</div><div className="t-small truncate text-muted">{[it.brand, SUB[it.sub]?.de, GROUPS.find((g) => g.id === it.group)?.de].filter(Boolean).join(' · ')}</div></div>
                    <ChevronDown size={18} className={cx('text-muted transition-transform', open === it.id && 'rotate-180')} />
                  </button>
                  {open === it.id && (
                    <div className="border-t border-line p-3">
                      <RealImagePanel item={it} onChange={(next: Item) => putItem(next)} autoSearch />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
      </Section>
      <p className="t-small mt-6 text-faint">Bilder werden nur auf deinem Gerät gespeichert. Für die Suche gehen nur Produktname, Marke oder Barcode an die freie Produktdatenbank, nie deine Daten.</p>
    </Page>
  );
}
