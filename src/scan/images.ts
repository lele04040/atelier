// Real product images: own photo, clipboard paste, image link, shop link preview, Open Beauty Facts.
// Images are stored locally as blobs. Only product names/URLs leave the device, never personal data.
import type { Item } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { colorName } from '../lib/colors';
import { prepareImage, cutoutFlood, dominantColors, aHash } from '../lib/image';
import { saveImage } from '../lib/db';

const OBF = 'https://world.openbeautyfacts.org';
const PROXY = 'https://wsrv.nl/';

export const proxied = (url: string, w = 1400) => `${PROXY}?url=${encodeURIComponent(url)}&w=${w}&output=jpg&q=90`;

async function timed(url: string, ms = 12000, init: RequestInit = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { ...init, signal: ctl.signal }); } finally { clearTimeout(t); }
}

/** Fetch any public image as a blob: directly if the server allows it, else through the free image proxy. */
export async function fetchImageBlob(url: string): Promise<Blob | null> {
  for (const u of [url, proxied(url)]) {
    try {
      const r = await timed(u, 15000, { mode: 'cors' });
      if (r.ok) {
        const b = await r.blob();
        if (b.type.startsWith('image/') && b.size > 1500) return b;
      }
    } catch { /* try next */ }
  }
  return null;
}

export interface ImageCandidate { url: string; label: string; source: string }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ');
const words = (s: string) => norm(s).split(/\s+/).filter((w) => w.length >= 3);

/** Search real product photos (Open Beauty Facts) for scent and care products. */
export async function findProductImages(item: Pick<Item, 'name' | 'brand' | 'barcode' | 'group'>): Promise<ImageCandidate[]> {
  const out: ImageCandidate[] = [];
  const push = (p: any, source: string) => {
    const url = p.image_front_url || p.image_url;
    if (url && !out.some((c) => c.url === url)) out.push({ url, label: [p.brands?.split(',')[0], p.product_name].filter(Boolean).join(' '), source });
  };
  const fields = 'product_name,brands,image_front_url,image_url';
  try {
    if (item.barcode) {
      const r = await timed(`${OBF}/api/v2/product/${item.barcode.replace(/\D/g, '')}.json?fields=${fields}`);
      const j = await r.json();
      if (j.status === 1) push(j.product, 'Barcode');
    }
  } catch { /* offline */ }
  const q = [item.brand, item.name].filter(Boolean).join(' ').trim();
  if (q.length >= 3) {
    try {
      const r = await timed(`${OBF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=12&fields=${fields}`);
      const j = await r.json();
      (j.products || []).forEach((p: any) => push(p, 'Open Beauty Facts'));
    } catch { /* offline */ }
    if (item.brand && out.length < 3) {
      // brand listing, filtered by name words (full-text search misses some brands, e.g. The Ordinary)
      try {
        const tag = norm(item.brand).trim().replace(/\s+/g, '-');
        const r = await timed(`${OBF}/api/v2/search?brands_tags=${encodeURIComponent(tag)}&page_size=100&fields=${fields}`);
        const j = await r.json();
        const w = words(item.name);
        const scored = (j.products || []).map((p: any) => ({ p, hits: w.filter((x) => norm(p.product_name || '').includes(x)).length })).filter((x: any) => x.hits > 0);
        scored.sort((a: any, b: any) => b.hits - a.hits).slice(0, 8).forEach((x: any) => push(x.p, 'Open Beauty Facts'));
      } catch { /* offline */ }
    }
  }
  return out.slice(0, 9);
}

/** Link preview (og:image, title) through microlink's free tier. Some shops block it. */
export async function linkPreview(url: string): Promise<{ title?: string; image?: string; publisher?: string } | null> {
  try {
    const r = await timed(`https://api.microlink.io/?url=${encodeURIComponent(url)}`, 25000);
    const j = await r.json();
    if (j.status !== 'success') return null;
    const img: string | undefined = j.data?.image?.url;
    const okImg = img && !/\.svg($|\?)|logo|sprite|favicon|placeholder/i.test(img) ? img : undefined;
    const title: string | undefined = j.data?.title && !/^[\w-]+\.html?$/i.test(j.data.title) ? j.data.title : undefined;
    return { title, image: okImg, publisher: j.data?.publisher };
  } catch {
    return null;
  }
}

/** Google image search for a manual pick (long-press → copy → paste in ATELIER). */
export function webImageSearchUrl(item: Pick<Item, 'name' | 'brand' | 'colors' | 'sub' | 'group'>) {
  const color = ['tops', 'shirts', 'knit', 'bottoms', 'outer', 'shoes', 'acc'].includes(item.group) ? colorName(item.colors[0]) : '';
  const q = [item.brand, item.name || SUB[item.sub]?.de, color].filter(Boolean).join(' ');
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`;
}

/** Read an image the user copied (Safari: long-press image → Kopieren). */
export async function readClipboardImage(): Promise<Blob | null> {
  try {
    const items = await (navigator.clipboard as any).read();
    for (const it of items) {
      const type = it.types.find((t: string) => t.startsWith('image/'));
      if (type) return await it.getType(type);
    }
    // a copied image address also works
    const text = await navigator.clipboard.readText?.();
    if (text && /^https?:\/\/\S+$/.test(text.trim())) return await fetchImageBlob(text.trim());
  } catch { /* permission denied or unsupported */ }
  return null;
}

export type ImageSourceKind = 'photo' | 'paste' | 'link' | 'shop' | 'obf' | 'web';

/** Store a real image for an item: original, thumbnail, cut-out (product shots usually have plain backgrounds), colours. */
export async function attachImage(item: Item, blob: Blob, source: ImageSourceKind, credit?: string): Promise<Item> {
  const p = await prepareImage(blob);
  const imageId = await saveImage(p.original, 'original', p.w, p.h);
  const thumbId = await saveImage(p.thumb, 'thumb');
  const cut = await cutoutFlood(p.canvas);
  const cutoutId = cut?.ok ? await saveImage(cut.blob, 'cutout') : undefined;
  const isWear = ['tops', 'shirts', 'knit', 'bottoms', 'outer', 'shoes', 'acc', 'jewelry', 'watch'].includes(item.group);
  let colors = item.colors;
  const unconfirmed = new Set(item.unconfirmed || []);
  if (isWear && !colors.length) {
    colors = (await dominantColors(cut?.ok ? cut.blob : p.thumb)).slice(0, 2).map((c) => c.id);
    unconfirmed.add('colors');
  }
  return { ...item, imageId, thumbId, cutoutId, hash: await aHash(p.thumb), colors, imageSource: source, imageCredit: credit, unconfirmed: [...unconfirmed] } as Item;
}
