import { useEffect, useState } from 'react';
import { Camera, ClipboardPaste, Link2, Search, Sparkles, Wand2, MessageCircle } from 'lucide-react';
import { copyAndOpen } from '../engine/claude';
import { usePrefs } from '../lib/settings';
import type { Item } from '../lib/types';
import { db, saveImage } from '../lib/db';
import { loadBitmap, toCanvas } from '../lib/image';
import { aiRemoveBackground } from '../scan/engines';
import { attachImage, fetchImageBlob, findProductImages, readClipboardImage, webImageSearchUrl, proxied, type ImageCandidate, type ImageSourceKind } from '../scan/images';
import { Badge, Button, Input, toast } from './kit';
import { ItemImage } from './media';

const SOURCE_DE: Record<ImageSourceKind, string> = { photo: 'Eigenes Foto', paste: 'Eingefügtes Bild', link: 'Bild-Link', shop: 'Shop-Bild', obf: 'Open Beauty Facts', web: 'Web-Bild' };
const AUTO_GROUPS = ['fragrance', 'deo', 'face', 'hair', 'styling', 'body'];

/** All ways to give an item a REAL image. Used in the item editor and in "Echte Bilder". */
export function RealImagePanel({ item, onChange, autoSearch }: { item: Item; onChange: (i: Item) => void; autoSearch?: boolean }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [cands, setCands] = useState<ImageCandidate[] | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState('');
  const [pasteBox, setPasteBox] = useState(false);
  const canAuto = AUTO_GROUPS.includes(item.group) && !!(item.name || item.barcode);
  const prefs = usePrefs();
  const recognise = async () => {
    const ok = await copyAndOpen('Erkenne das Produkt auf meinem Foto (Kleidung, Schuh, Schmuck, Parfüm oder Pflege). Antworte kurz in dieser Form:\nName: …\nMarke: …\nFarbe: …\nMaterial: …\nKategorie: …\nSuchbegriff für ein Shop-Produktbild: …\nWenn du unsicher bist, sag es und nenne das ähnlichste Produkt.', prefs.claudeUrl);
    toast(ok ? 'Text kopiert. In Claude einfügen und Foto anhängen.' : 'Claude geöffnet');
  };

  const use = async (blob: Blob | null, source: ImageSourceKind, credit?: string) => {
    if (!blob) { toast('Bild konnte nicht geladen werden'); return; }
    setBusy('Bild wird freigestellt');
    try {
      const next = await attachImage(item, blob, source, credit);
      onChange(next);
      setCands(null);
      toast(next.cutoutId || source !== 'photo' ? 'Echtes Bild gespeichert' : 'Hintergrund zu unruhig. Auf weissem Laken neu fotografieren oder KI-Freistellen.');
    }
    finally { setBusy(null); }
  };
  const auto = async () => {
    setBusy('Suche echte Produktbilder');
    const c = await findProductImages(item);
    setCands(c);
    setBusy(null);
    if (!c.length) toast('Nichts gefunden. Probier „Im Web suchen“.');
  };
  useEffect(() => { if (autoSearch && canAuto && !item.imageId && cands === null) auto(); }, [autoSearch, item.id]);

  const paste = async () => {
    const b = await readClipboardImage();
    if (b) return use(b, 'paste');
    setPasteBox(true);
  };
  const aiCut = async () => {
    const src = item.imageId ? await db.images.get(item.imageId) : null;
    if (!src) return;
    setBusy('KI-Modell lädt (einmalig ca. 45 MB)');
    try {
      const blob = await aiRemoveBackground(src.blob);
      const { trim, canvasBlob } = await import('../lib/image');
      const cutoutId = await saveImage(await canvasBlob(trim(toCanvas(await loadBitmap(blob), 1200)), 'image/png'), 'cutout');
      onChange({ ...item, cutoutId });
      toast('Freigestellt');
    } catch { toast('KI-Freistellen nicht möglich: Netz oder Speicher'); }
    finally { setBusy(null); }
  };

  return (
    <div>
      <div className="flex gap-3">
        <div className="relative h-40 w-32 shrink-0 overflow-hidden rounded-2xl border border-line bg-photo">
          <ItemImage item={item} className="h-full w-full p-2" />
          {!item.imageId && <div className="absolute inset-x-1 bottom-1 rounded-lg bg-white/85 px-1.5 py-1 text-center text-[0.62rem] leading-tight text-[#625e57]">Platzhalter, echtes Bild fehlt</div>}
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-2">
          {item.imageSource && <Badge tone="good">{SOURCE_DE[item.imageSource]}</Badge>}
          <label className="press inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-ink px-3.5 text-[0.82rem] text-on-ink">
            <Camera size={15} /> {item.imageId ? 'Neues Foto' : 'Foto machen'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && use(e.target.files[0], 'photo')} />
          </label>
          {canAuto && <Button size="sm" variant="secondary" icon={<Sparkles size={15} />} onClick={auto}>Automatisch finden</Button>}
          {item.imageId && <Button size="sm" variant="ghost" icon={<Wand2 size={15} />} onClick={aiCut}>KI-Freistellen</Button>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" icon={<ClipboardPaste size={15} />} onClick={paste}>Bild einfügen</Button>
        <Button size="sm" variant="secondary" icon={<Search size={15} />} onClick={() => window.open(webImageSearchUrl(item), '_blank', 'noopener')}>Im Web suchen</Button>
        <Button size="sm" variant="secondary" icon={<Link2 size={15} />} onClick={() => setLinkOpen(!linkOpen)}>Bild-Link</Button>
        <Button size="sm" variant="secondary" icon={<MessageCircle size={15} />} onClick={recognise}>Mit Claude erkennen</Button>
      </div>
      <p className="t-small mt-2 text-faint">Shop-Look: Produktbild im Shop oder in „Im Web suchen“ lange drücken, „Kopieren“, hier „Bild einfügen“. Unbekanntes Teil: „Mit Claude erkennen“ oder in der Google-App mit Lens fotografieren, dann das gefundene Shop-Bild kopieren. Eigenes Foto: flach auf ein weisses Laken, Tageslicht, von oben, ganzes Teil im Bild.</p>
      {pasteBox && (
        <div
          contentEditable
          suppressContentEditableWarning
          onPaste={(e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')); e.preventDefault(); setPasteBox(false); if (f) use(f, 'paste'); else { const t = e.clipboardData.getData('text').trim(); if (/^https?:\/\//.test(t)) fetchImageBlob(t).then((b) => use(b, 'link', new URL(t).hostname)); else toast('Kein Bild in der Zwischenablage'); } }}
          className="mt-2 rounded-2xl border border-dashed border-accent p-4 text-center t-small text-muted outline-none"
        >Hier lange drücken und „Einsetzen“ wählen</div>
      )}
      {linkOpen && (
        <div className="mt-2 flex gap-2">
          <Input type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://… Bildadresse" />
          <Button disabled={!/^https?:\/\//.test(link)} onClick={async () => { setBusy('Bild wird geladen'); const b = await fetchImageBlob(link.trim()); setBusy(null); use(b, 'link', new URL(link).hostname); setLinkOpen(false); }}>Laden</Button>
        </div>
      )}
      {busy && <p className="t-small mt-2 text-muted loading">{busy}</p>}
      {cands && cands.length > 0 && (
        <div className="mt-3 rounded-2xl border border-line p-3">
          <div className="t-label mb-2 text-accent">Ist das dein Produkt? Antippen zum Übernehmen</div>
          <div className="grid grid-cols-3 gap-2">
            {cands.map((c) => (
              <button key={c.url} onClick={async () => { setBusy('Bild wird geladen'); const b = await fetchImageBlob(c.url); setBusy(null); use(b, 'obf', c.label); }} className="press rounded-xl border border-line bg-photo p-1.5 text-left">
                <img src={proxied(c.url, 300)} alt={c.label} loading="lazy" className="aspect-square w-full rounded-lg bg-white object-contain" />
                <div className="mt-1 line-clamp-2 text-[0.66rem] leading-tight text-[#625e57]">{c.label}</div>
              </button>
            ))}
          </div>
          <p className="t-small mt-2 text-faint">Quelle: Open Beauty Facts (freie Produktdatenbank). Nur übernehmen, wenn es wirklich dein Produkt ist.</p>
        </div>
      )}
    </div>
  );
}
