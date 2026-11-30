// Full backup (data + images) as ZIP, optionally AES-256-GCM encrypted with a passphrase.
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { db, SCHEMA_VERSION, setSetting } from './db';

const MAGIC = 'ATELIERENC1';
const TABLES = ['items', 'outfits', 'wear', 'plans', 'feedback', 'places', 'trips', 'routines', 'settings'] as const;
const NO_EXPORT_SETTINGS = /^(wx:|lock$|dirtySince$)/;

export interface BackupMeta { app: 'ATELIER'; schema: number; createdAt: string; counts: Record<string, number>; encrypted: boolean }

async function pbkdf2(pass: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt as BufferSource, iterations: 600_000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function encrypt(data: Uint8Array, pass: string): Promise<Uint8Array> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await pbkdf2(pass, salt);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data as BufferSource));
  const head = strToU8(MAGIC);
  const out = new Uint8Array(head.length + 16 + 12 + ct.length);
  out.set(head, 0); out.set(salt, head.length); out.set(iv, head.length + 16); out.set(ct, head.length + 28);
  return out;
}

export function isEncrypted(buf: Uint8Array) {
  return strFromU8(buf.slice(0, MAGIC.length)) === MAGIC;
}

export async function decrypt(buf: Uint8Array, pass: string): Promise<Uint8Array> {
  const h = MAGIC.length;
  const salt = buf.slice(h, h + 16), iv = buf.slice(h + 16, h + 28), ct = buf.slice(h + 28);
  const key = await pbkdf2(pass, salt);
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, ct as BufferSource));
  } catch {
    throw new Error('Passwort falsch oder Datei beschädigt.');
  }
}

export async function createBackup(opts: { passphrase?: string; includeImages?: boolean } = {}): Promise<{ bytes: Uint8Array; name: string; meta: BackupMeta }> {
  const files: Record<string, Uint8Array> = {};
  const counts: Record<string, number> = {};
  for (const t of TABLES) {
    let rows: any[] = await (db as any)[t].toArray();
    if (t === 'settings') rows = rows.filter((r) => !NO_EXPORT_SETTINGS.test(r.key));
    counts[t] = rows.length;
    files[`data/${t}.json`] = strToU8(JSON.stringify(rows));
  }
  if (opts.includeImages !== false) {
    const imgs = await db.images.toArray();
    counts.images = imgs.length;
    const index: any[] = [];
    for (const im of imgs) {
      const ext = im.blob.type.includes('png') ? 'png' : im.blob.type.includes('webp') ? 'webp' : 'jpg';
      const path = `images/${im.id}.${ext}`;
      files[path] = new Uint8Array(await im.blob.arrayBuffer());
      index.push({ id: im.id, kind: im.kind, w: im.w, h: im.h, createdAt: im.createdAt, type: im.blob.type, path });
    }
    files['data/images.json'] = strToU8(JSON.stringify(index));
  }
  const meta: BackupMeta = { app: 'ATELIER', schema: SCHEMA_VERSION, createdAt: new Date().toISOString(), counts, encrypted: !!opts.passphrase };
  files['meta.json'] = strToU8(JSON.stringify(meta, null, 2));
  let bytes: Uint8Array = zipSync(files, { level: 0 });
  if (opts.passphrase) bytes = await encrypt(bytes, opts.passphrase);
  const stamp = new Date().toISOString().slice(0, 10);
  return { bytes, name: `atelier-backup-${stamp}.${opts.passphrase ? 'atelier' : 'zip'}`, meta };
}

export async function readBackup(bytes: Uint8Array, passphrase?: string) {
  let raw = bytes;
  if (isEncrypted(raw)) {
    if (!passphrase) throw new Error('PASSWORD_REQUIRED');
    raw = await decrypt(raw, passphrase);
  }
  let files: Record<string, Uint8Array>;
  try { files = unzipSync(raw); } catch { throw new Error('Keine gültige ATELIER-Sicherung.'); }
  const meta = files['meta.json'] ? (JSON.parse(strFromU8(files['meta.json'])) as BackupMeta) : null;
  if (!meta || meta.app !== 'ATELIER') throw new Error('Keine gültige ATELIER-Sicherung.');
  if (meta.schema > SCHEMA_VERSION) throw new Error('Diese Sicherung stammt aus einer neueren App-Version. Bitte App aktualisieren.');
  return { files, meta };
}

export async function restoreBackup(bytes: Uint8Array, opts: { passphrase?: string; mode: 'replace' | 'merge' }) {
  const { files, meta } = await readBackup(bytes, opts.passphrase);
  const parse = (t: string) => (files[`data/${t}.json`] ? JSON.parse(strFromU8(files[`data/${t}.json`])) : []);
  const imgIndex: any[] = files['data/images.json'] ? JSON.parse(strFromU8(files['data/images.json'])) : [];
  const valid = (rows: any[]) => Array.isArray(rows) ? rows.filter((r) => r && typeof r === 'object' && (typeof r.id === 'string' || typeof r.key === 'string')) : [];
  await db.transaction('rw', [db.items, db.images, db.outfits, db.wear, db.plans, db.feedback, db.places, db.trips, db.routines, db.settings], async () => {
    if (opts.mode === 'replace') {
      for (const t of [...TABLES, 'images'] as const) {
        if (t === 'settings') { const keep = (await db.settings.toArray()).filter((r) => r.key === 'lock'); await db.settings.clear(); await db.settings.bulkPut(keep); }
        else await (db as any)[t].clear();
      }
    }
    for (const t of TABLES) {
      const rows = valid(parse(t)).filter((r) => !(t === 'settings' && NO_EXPORT_SETTINGS.test(r.key)));
      if (opts.mode === 'merge') {
        const tbl = (db as any)[t];
        for (const r of rows) { const k = t === 'settings' ? r.key : r.id; if (!(await tbl.get(k))) await tbl.put(r); }
      } else await (db as any)[t].bulkPut(rows);
    }
    for (const im of imgIndex) {
      const data = files[im.path];
      if (!data) continue;
      if (opts.mode === 'merge' && (await db.images.get(im.id))) continue;
      await db.images.put({ id: im.id, kind: im.kind, w: im.w, h: im.h, createdAt: im.createdAt, blob: new Blob([data as BlobPart], { type: im.type || 'image/jpeg' }) });
    }
  });
  await setSetting('lastBackupAt', Date.now());
  return meta;
}

export function itemsCsv(items: any[]) {
  const cols = ['id', 'name', 'brand', 'group', 'sub', 'colors', 'material', 'fit', 'size', 'status', 'wearCount', 'lastWorn', 'price', 'currency', 'purchaseDate', 'retailer', 'barcode', 'notes'];
  const esc = (v: any) => { const s = Array.isArray(v) ? v.join('/') : v ?? ''; return /[",;\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s); };
  return [cols.join(';'), ...items.map((i) => cols.map((c) => esc(i[c])).join(';'))].join('\n');
}

/** Share sheet on iPhone ("In Dateien sichern" -> iCloud Drive), download elsewhere. */
export async function deliverFile(bytes: Uint8Array | string, name: string, type: string) {
  const blob = new Blob([bytes as BlobPart], { type });
  const file = new File([blob], name, { type });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return 'shared'; }
  } catch (e: any) { if (e?.name === 'AbortError') return 'cancelled'; }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
