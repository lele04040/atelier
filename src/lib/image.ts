// Client-side image pipeline: resize (strips EXIF/GPS), cut-out, dominant colours, perceptual hash.
import { nearestColor, rgbToLab, deltaE } from './colors';

export async function loadBitmap(src: Blob | string): Promise<HTMLImageElement> {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    if (typeof src !== 'string') setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
}

export function toCanvas(img: CanvasImageSource & { width: number; height: number }, max: number) {
  const iw = (img as HTMLImageElement).naturalWidth || img.width;
  const ih = (img as HTMLImageElement).naturalHeight || img.height;
  const k = Math.min(1, max / Math.max(iw, ih));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(iw * k));
  c.height = Math.max(1, Math.round(ih * k));
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

export const canvasBlob = (c: HTMLCanvasElement, type = 'image/jpeg', q = 0.86) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('toBlob failed'))), type, q));

/** Normalise an upload: max 1600 px JPEG (re-encoding drops all metadata incl. GPS) + 480 px thumb. */
export async function prepareImage(file: Blob) {
  const img = await loadBitmap(file);
  const big = toCanvas(img, 1600);
  const thumb = toCanvas(img, 480);
  return { original: await canvasBlob(big, 'image/jpeg', 0.86), thumb: await canvasBlob(thumb, 'image/jpeg', 0.82), w: big.width, h: big.height, canvas: big };
}

/** Background removal level 1: flood-fill from the border for plain backgrounds. Fast, offline. */
export async function cutoutFlood(src: HTMLCanvasElement, tolerance = 26): Promise<{ blob: Blob; coverage: number; ok: boolean } | null> {
  const W = Math.min(640, src.width), H = Math.round(src.height * (W / src.width));
  const small = document.createElement('canvas');
  small.width = W; small.height = H;
  const sctx = small.getContext('2d', { willReadFrequently: true })!;
  sctx.drawImage(src, 0, 0, W, H);
  const data = sctx.getImageData(0, 0, W, H).data;
  // background reference: median of border pixels
  const border: [number, number, number][] = [];
  for (let x = 0; x < W; x += 2) { border.push(px(data, x, 0, W), px(data, x, H - 1, W)); }
  for (let y = 0; y < H; y += 2) { border.push(px(data, 0, y, W), px(data, W - 1, y, W)); }
  const med = [0, 1, 2].map((k) => border.map((b) => b[k]).sort((a, b) => a - b)[border.length >> 1]) as [number, number, number];
  const refLab = rgbToLab(...med);
  // border uniformity check
  const spread = border.filter((b) => deltaE(rgbToLab(...b), refLab) > tolerance * 1.4).length / border.length;
  const mask = new Uint8Array(W * H); // 1 = background
  const queue: number[] = [];
  const labAt = (i: number) => rgbToLab(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const push = (i: number) => { if (!mask[i] && deltaE(labAt(i), refLab) < tolerance) { mask[i] = 1; queue.push(i); } };
  for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
  while (queue.length) {
    const i = queue.pop()!;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) push(i - 1);
    if (x < W - 1) push(i + 1);
    if (y > 0) push(i - W);
    if (y < H - 1) push(i + W);
  }
  let bg = 0;
  for (let i = 0; i < mask.length; i++) bg += mask[i];
  const coverage = 1 - bg / mask.length;
  const ok = spread < 0.35 && coverage > 0.06 && coverage < 0.92;
  // apply mask at full resolution with soft edges
  const out = document.createElement('canvas');
  out.width = src.width; out.height = src.height;
  const octx = out.getContext('2d')!;
  octx.drawImage(src, 0, 0);
  const m = document.createElement('canvas');
  m.width = W; m.height = H;
  const mctx = m.getContext('2d')!;
  const md = mctx.createImageData(W, H);
  for (let i = 0; i < mask.length; i++) { md.data[i * 4 + 3] = mask[i] ? 0 : 255; }
  mctx.putImageData(md, 0, 0);
  octx.globalCompositeOperation = 'destination-in';
  octx.filter = 'blur(1px)';
  octx.drawImage(m, 0, 0, out.width, out.height);
  octx.filter = 'none';
  octx.globalCompositeOperation = 'source-over';
  const trimmed = trim(out);
  return { blob: await canvasBlob(trimmed, 'image/png'), coverage, ok };
}

function px(d: Uint8ClampedArray, x: number, y: number, W: number): [number, number, number] {
  const i = (y * W + x) * 4;
  return [d[i], d[i + 1], d[i + 2]];
}

/** Crop transparent margins, keep 4 % padding. */
export function trim(c: HTMLCanvasElement) {
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const { data, width: W, height: H } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  if (x1 <= x0 || y1 <= y0) return c;
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W, x1 + pad); y1 = Math.min(H, y1 + pad);
  const o = document.createElement('canvas');
  o.width = x1 - x0; o.height = y1 - y0;
  o.getContext('2d')!.drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}

/** Dominant colours of the visible (non-transparent, non-background) pixels via k-means in Lab. */
export async function dominantColors(src: Blob | HTMLCanvasElement, k = 4): Promise<{ id: string; share: number; hex: string }[]> {
  const c = src instanceof HTMLCanvasElement ? toCanvas(src, 120) : toCanvas(await loadBitmap(src), 120);
  const { data } = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);
  const pts: [number, number, number][] = [];
  const rgb: [number, number, number][] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    rgb.push([data[i], data[i + 1], data[i + 2]]);
    pts.push(rgbToLab(data[i], data[i + 1], data[i + 2]));
  }
  if (pts.length < 10) return [];
  let cents = Array.from({ length: k }, (_, j) => pts[Math.floor((j + 0.5) * pts.length / k)]);
  let assign = new Array(pts.length).fill(0);
  for (let it = 0; it < 8; it++) {
    assign = pts.map((p) => { let b = 0, bd = Infinity; cents.forEach((c2, j) => { const d = deltaE(p, c2); if (d < bd) { bd = d; b = j; } }); return b; });
    cents = cents.map((c2, j) => {
      const mine = pts.filter((_, i) => assign[i] === j);
      if (!mine.length) return c2;
      return [0, 1, 2].map((q) => mine.reduce((a, m) => a + m[q], 0) / mine.length) as [number, number, number];
    });
  }
  const res = cents.map((_, j) => {
    const idx = assign.map((a, i) => (a === j ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return null;
    const avg = [0, 1, 2].map((q) => idx.reduce((a, i) => a + rgb[i][q], 0) / idx.length) as [number, number, number];
    const named = nearestColor(...avg);
    return { id: named.id, share: idx.length / pts.length, hex: '#' + avg.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('') };
  }).filter(Boolean) as { id: string; share: number; hex: string }[];
  const merged = new Map<string, { id: string; share: number; hex: string }>();
  for (const r of res) { const m = merged.get(r.id); if (m) m.share += r.share; else merged.set(r.id, { ...r }); }
  return [...merged.values()].sort((a, b) => b.share - a.share).filter((r) => r.share >= 0.08);
}

/** 64-bit average hash for duplicate detection. */
export async function aHash(src: Blob | HTMLCanvasElement): Promise<string> {
  const img = src instanceof HTMLCanvasElement ? src : await loadBitmap(src);
  const c = document.createElement('canvas');
  c.width = 8; c.height = 8;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, 8, 8);
  const d = ctx.getImageData(0, 0, 8, 8).data;
  const g: number[] = [];
  for (let i = 0; i < d.length; i += 4) g.push(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11);
  const avg = g.reduce((a, b) => a + b, 0) / g.length;
  return g.map((v) => (v > avg ? '1' : '0')).join('');
}
export function hashDistance(a?: string, b?: string) {
  if (!a || !b || a.length !== b.length) return 64;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d;
}

export async function urlToBlob(url: string): Promise<Blob | null> {
  try {
    const r = await fetch(url, { mode: 'cors' });
    if (!r.ok) return null;
    return await r.blob();
  } catch {
    return null;
  }
}
