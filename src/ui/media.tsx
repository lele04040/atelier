import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import type { Item, LayoutPos, Slot } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { Garment } from './garments';
import { cx } from './kit';
import { colorName } from '../lib/colors';
import { weatherProfile } from '../engine/fragrance';
import { Heart } from 'lucide-react';

export function useImageUrl(id?: string) {
  const blob = useLiveQuery(() => (id ? db.images.get(id).then((r) => r?.blob) : undefined), [id]);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) { setUrl(undefined); return; }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

export function ItemImage({ item, className, prefer = 'cutout', fit = 'contain' }: { item?: Item | null; className?: string; prefer?: 'cutout' | 'thumb' | 'original'; fit?: 'contain' | 'cover' }) {
  const id = item ? (prefer === 'original' ? item.imageId ?? item.thumbId : prefer === 'thumb' ? item.thumbId ?? item.cutoutId ?? item.imageId : item.cutoutId ?? item.thumbId ?? item.imageId) : undefined;
  const url = useImageUrl(id);
  if (!item) return <div className={cx('rounded-2xl bg-photo', className)} />;
  // real photos without cut-out fill the tile (like product shots); cut-outs float with padding
  const isPhoto = !!url && id !== item.cutoutId && prefer !== 'original';
  if (url) return <img src={url} alt={item.name} className={cx(fit === 'cover' || isPhoto ? 'object-cover' : 'object-contain', className)} style={isPhoto ? { padding: 0 } : undefined} draggable={false} loading="lazy" />;
  const shape = SUB[item.sub]?.shape ?? 'tee';
  const scentTint = item.group === 'fragrance' ? ({ hot: 'lightblue', all: 'anthracite', cold: 'camel' } as const)[weatherProfile(item)] : undefined;
  return <Garment shape={shape} color={item.colors[0] || (item.group === 'jewelry' || item.group === 'watch' ? 'silver' : scentTint ?? 'offwhite')} cross={item.sub === 'cross_necklace'} className={className} />;
}

export function ItemTile({ item, onClick, sub, badge }: { item: Item; onClick?: () => void; sub?: string; badge?: React.ReactNode }) {
  const toggleFav = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await db.items.update(item.id, { favorite: !item.favorite, updatedAt: Date.now() });
  };
  return (
    <div role="button" tabIndex={0} onClick={onClick} onKeyDown={(e) => e.key === 'Enter' && onClick?.()} className="press group block w-full cursor-pointer text-left">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] border border-line bg-photo">
        <ItemImage item={item} className="absolute inset-0 h-full w-full p-4" />
        {badge && <div className="absolute left-2 top-2">{badge}</div>}
        {item.demo && <div className="absolute right-2 top-2 rounded-full bg-white/80 px-2 py-0.5 text-[0.62rem] tracking-wider text-[#625e57]">DEMO</div>}
        {(item.quantity ?? 1) > 1 && <div className="absolute bottom-2 left-2 rounded-full bg-[#161514] px-2 py-0.5 text-[0.7rem] font-medium text-white">×{item.quantity}</div>}
        <button onClick={toggleFav} aria-label={item.favorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten'} className="absolute bottom-2 right-2 grid h-9 w-9 place-items-center rounded-full bg-white/80 text-[#161514] backdrop-blur">
          <Heart size={16} className={item.favorite ? 'fill-[#7d6544] text-[#7d6544]' : ''} />
        </button>
      </div>
      <div className="mt-2 px-1">
        <div className="truncate text-[0.86rem] font-medium">{item.name}</div>
        <div className="truncate t-small text-muted">{sub ?? [item.brand, SUB[item.sub]?.de].filter(Boolean).join(' · ')}</div>
      </div>
    </div>
  );
}

// ---------- collage ----------
export const LAYOUTS = [
  { id: 'grid', de: 'Raster' },
  { id: 'flatlay', de: 'Flat Lay' },
  { id: 'editorial', de: 'Editorial' },
  { id: 'moodboard', de: 'Moodboard' },
  { id: 'magazine', de: 'Magazin' },
  { id: 'capsule', de: 'Capsule' },
] as const;
export type LayoutId = (typeof LAYOUTS)[number]['id'] | 'free';

const FLAT: Partial<Record<Slot, LayoutPos>> = {
  coat: { x: 30, y: 31, w: 50, z: 1 }, jacket: { x: 30, y: 31, w: 48, z: 2 }, mid: { x: 70, y: 27, w: 40, z: 3 }, base: { x: 72, y: 31, w: 38, z: 2 },
  bottom: { x: 37, y: 72, w: 40, z: 2 }, shoes: { x: 76, y: 86, w: 34, z: 4 }, neck: { x: 64, y: 56, w: 18, z: 5 }, wrist: { x: 88, y: 56, w: 16, z: 5 },
  belt: { x: 74, y: 66, w: 26, z: 4, r: -8 }, scarf: { x: 11, y: 68, w: 18, z: 4 }, eyes: { x: 86, y: 10, w: 20, z: 5 }, bag: { x: 12, y: 90, w: 20, z: 4 },
  head: { x: 12, y: 9, w: 16, z: 5 }, gloves: { x: 10, y: 50, w: 14, z: 5 }, ring: { x: 90, y: 70, w: 10, z: 6 }, fragrance: { x: 91, y: 73, w: 14, z: 6 }, deo: { x: 9, y: 44, w: 11, z: 6 },
};

export function flatPositions(slots: Partial<Record<Slot, string>>): Record<string, LayoutPos> {
  const out: Record<string, LayoutPos> = {};
  const hasOuter = !!(slots.coat || slots.jacket);
  for (const [s, id] of Object.entries(slots) as [Slot, string][]) {
    if (!id || !FLAT[s]) continue;
    let p = { ...FLAT[s]! };
    if (!hasOuter && (s === 'mid' || s === 'base')) p = s === 'mid' ? { x: 34, y: 30, w: 50, z: 3 } : { x: slots.mid ? 76 : 34, y: slots.mid ? 34 : 30, w: slots.mid ? 34 : 48, z: 2 };
    if (hasOuter && s === 'base' && slots.mid) p = { x: 80, y: 47, w: 28, z: 1 };
    if (slots.coat && slots.jacket && s === 'jacket') p = { x: 58, y: 40, w: 36, z: 2 };
    out[id] = p;
  }
  return out;
}

export function Collage({ slots, items, layout = 'grid', positions, editable, onMove, title, className }: {
  slots: Partial<Record<Slot, string>>; items: Item[]; layout?: LayoutId; positions?: Record<string, LayoutPos>; editable?: boolean;
  onMove?: (id: string, p: LayoutPos) => void; title?: string; className?: string;
}) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const order: Slot[] = ['coat', 'jacket', 'mid', 'base', 'bottom', 'shoes', 'neck', 'wrist', 'belt', 'scarf', 'eyes', 'head', 'bag', 'gloves', 'ring', 'fragrance', 'deo'];
  const list = order.map((s) => [s, slots[s] ? byId.get(slots[s]!) : undefined] as const).filter(([, i]) => i) as [Slot, Item][];
  if (layout === 'grid' || layout === 'capsule') {
    const show = layout === 'grid' ? list.filter(([s]) => !['fragrance', 'deo'].includes(s)) : list;
    return (
      <div className={cx('grid grid-cols-3 gap-2.5', className)}>
        {show.map(([s, it]) => (
          <div key={s} className="min-w-0">
            <div className="aspect-square overflow-hidden rounded-[18px] border border-line bg-photo"><ItemImage item={it} className="h-full w-full p-3" /></div>
            <div className="mt-1.5 truncate px-0.5 text-[0.75rem] text-muted">{it.name}</div>
          </div>
        ))}
      </div>
    );
  }
  const pos = layout === 'free' && positions ? { ...flatPositions(slots), ...positions } : flatPositions(slots);
  const bg = layout === 'moodboard' ? 'bg-[#141312]' : layout === 'editorial' ? 'bg-[#efebe4]' : layout === 'magazine' ? 'bg-[#f4f1ea]' : 'bg-[#ece8e1]';
  return (
    <FreeCanvas className={cx('relative aspect-[4/5] overflow-hidden rounded-[22px]', bg, className)} editable={editable} onMove={onMove} pos={pos}>
      {layout === 'magazine' && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 p-4 text-[#161514]">
          <div className="wordmark text-[0.7rem]">Atelier</div>
          <div className="font-serif text-3xl italic leading-none">{title || 'The Edit'}</div>
        </div>
      )}
      {layout === 'editorial' && title && <div className="pointer-events-none absolute bottom-3 left-4 z-10 font-serif text-2xl italic text-[#161514]">{title}</div>}
      {list.map(([s, it]) => {
        const p = pos[it.id];
        if (!p) return null;
        return (
          <div key={it.id} data-id={it.id} className={cx('absolute', editable && 'cursor-grab touch-none')} style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, transform: `translate(-50%,-50%) rotate(${p.r ?? 0}deg)`, zIndex: p.z ?? 1, filter: layout === 'moodboard' ? 'drop-shadow(0 8px 14px rgba(0,0,0,.5))' : 'drop-shadow(0 6px 10px rgba(40,30,20,.16))' }}>
            <ItemImage item={it} className="pointer-events-none aspect-square w-full" />
          </div>
        );
      })}
    </FreeCanvas>
  );
}

function FreeCanvas({ children, className, editable, onMove, pos }: { children: React.ReactNode; className: string; editable?: boolean; onMove?: (id: string, p: LayoutPos) => void; pos: Record<string, LayoutPos> }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; el: HTMLElement; ox: number; oy: number } | null>(null);
  return (
    <div
      ref={ref}
      className={className}
      onPointerDown={(e) => {
        if (!editable) return;
        const el = (e.target as HTMLElement).closest('[data-id]') as HTMLElement | null;
        if (!el || !ref.current) return;
        el.setPointerCapture(e.pointerId);
        const r = ref.current.getBoundingClientRect();
        const id = el.dataset.id!;
        const p = pos[id];
        drag.current = { id, el, ox: e.clientX - (r.left + (p.x / 100) * r.width), oy: e.clientY - (r.top + (p.y / 100) * r.height) };
        el.style.zIndex = '50';
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        const x = Math.max(4, Math.min(96, ((e.clientX - d.ox - r.left) / r.width) * 100));
        const y = Math.max(4, Math.min(96, ((e.clientY - d.oy - r.top) / r.height) * 100));
        d.el.style.left = `${x}%`;
        d.el.style.top = `${y}%`;
      }}
      onPointerUp={() => {
        const d = drag.current;
        if (!d) return;
        drag.current = null;
        const x = parseFloat(d.el.style.left), y = parseFloat(d.el.style.top);
        onMove?.(d.id, { ...pos[d.id], x, y, z: 10 });
      }}
    >
      {children}
    </div>
  );
}

/** PNG export of a look (flat lay / free positions) drawn on canvas. */
export async function exportCollagePng(slots: Partial<Record<Slot, string>>, items: Item[], opts: { layout: LayoutId; positions?: Record<string, LayoutPos>; title?: string }) {
  const W = 1200, H = 1500;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = opts.layout === 'moodboard' ? '#141312' : '#efebe4';
  ctx.fillRect(0, 0, W, H);
  const pos = opts.positions ? { ...flatPositions(slots), ...opts.positions } : flatPositions(slots);
  const byId = new Map(items.map((i) => [i.id, i]));
  const entries = Object.entries(pos).sort((a, b) => (a[1].z ?? 1) - (b[1].z ?? 1));
  for (const [id, p] of entries) {
    const it = byId.get(id);
    if (!it) continue;
    const imgId = it.cutoutId ?? it.thumbId ?? it.imageId;
    let img: HTMLImageElement | null = null;
    if (imgId) {
      const rec = await db.images.get(imgId);
      if (rec) { img = new Image(); img.src = URL.createObjectURL(rec.blob); await img.decode().catch(() => null); }
    }
    if (!img) {
      // render our own silhouette to an image
      const { renderToStaticMarkup } = await import('react-dom/server');
      const svg = renderToStaticMarkup(<Garment shape={SUB[it.sub]?.shape ?? 'tee'} color={it.colors[0] || (['jewelry', 'watch'].includes(it.group) ? 'silver' : 'anthracite')} cross={it.sub === 'cross_necklace'} />)
        .replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"');
      img = new Image();
      img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      await img.decode().catch(() => null);
    }
    const size = (p.w / 100) * W;
    const cx0 = (p.x / 100) * W, cy0 = (p.y / 100) * H;
    ctx.save();
    ctx.translate(cx0, cy0);
    ctx.rotate(((p.r ?? 0) * Math.PI) / 180);
    ctx.shadowColor = 'rgba(40,30,20,0.18)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    if (img) {
      const k = Math.min(size / img.naturalWidth, size / img.naturalHeight);
      ctx.drawImage(img, (-img.naturalWidth * k) / 2, (-img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.beginPath(); ctx.roundRect(-size / 2, -size / 2, size, size, 24); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = opts.layout === 'moodboard' ? '#eee' : '#161514';
      ctx.font = '500 26px Jost, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${it.name}`.slice(0, 28), 0, 0);
      ctx.font = '400 20px Jost, sans-serif';
      ctx.fillText(colorName(it.colors[0]), 0, 30);
    }
    ctx.restore();
  }
  ctx.fillStyle = opts.layout === 'moodboard' ? '#eee' : '#161514';
  ctx.font = '300 22px Jost, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('A T E L I E R', 48, H - 48);
  if (opts.title) { ctx.font = 'italic 500 46px "Cormorant Garamond", serif'; ctx.fillText(opts.title, 48, 84); }
  return await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
}
