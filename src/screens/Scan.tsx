import { useEffect, useRef, useState } from 'react';
import { Camera, Images, Barcode, ScanText, Search, Link2, PenLine, X, Check, Wand2, AlertTriangle } from 'lucide-react';
import type { Item, Group } from '../lib/types';
import { SUB, SUBS, subsOf } from '../lib/taxonomy';
import { colorName } from '../lib/colors';
import { db, putItem, saveImage } from '../lib/db';
import { prepareImage, cutoutFlood, dominantColors, aHash, hashDistance, urlToBlob } from '../lib/image';
import { searchCatalog, type Draft } from '../catalog/search';
import { lookupBarcode, searchOBF, gtinFromUrl } from '../scan/lookup';
import { parseShopLink, parseText, guessSub } from '../scan/parse';
import { detectCodes, ocr, aiClassify, AI_MODELS } from '../scan/engines';
import { attachImage, fetchImageBlob, linkPreview } from '../scan/images';
import { detectActives } from '../engine/grooming';
import { Badge, Button, Card, Chip, ChipRow, Field, Input, Page, Section, Select, Spinner, cx, toast } from '../ui/kit';
import { ItemEditor, blankItem } from '../ui/ItemEditor';
import { ItemImage } from '../ui/media';
import { go, useRoute } from '../lib/router';
import { useItems } from '../lib/hooks';

type Mode = 'home' | 'barcode' | 'label' | 'search' | 'link' | 'batch' | 'review';

function draftToItem(d: Partial<Item>): Item {
  const b = blankItem((d.group as Group) || 'tops', d.sub);
  const it = { ...b, ...d, id: b.id, createdAt: b.createdAt, updatedAt: b.updatedAt, status: d.status ?? 'available', wearCount: 0, colors: d.colors ?? [] } as Item;
  delete (it as any)._label; delete (it as any)._source; delete (it as any)._imageUrl;
  return it;
}

export default function Scan() {
  const route = useRoute();
  const items = useItems();
  const [mode, setMode] = useState<Mode>((route.query.get('mode') as Mode) || 'home');
  const [draft, setDraft] = useState<Item | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [dupe, setDupe] = useState<Item | null>(null);
  useEffect(() => { const m = route.query.get('mode') as Mode; if (m) setMode(m); }, [route.query.get('mode')]);

  const review = (it: Item) => { setDraft(it); setMode('review'); window.scrollTo({ top: 0 }); };

  const fromPhoto = async (file: File, base?: Partial<Item>) => {
    setBusy('Foto wird analysiert');
    try {
      const p = await prepareImage(file);
      const [imageId, thumbId] = [await saveImage(p.original, 'original', p.w, p.h), await saveImage(p.thumb, 'thumb')];
      const cut = await cutoutFlood(p.canvas);
      const cutoutId = cut?.ok ? await saveImage(cut.blob, 'cutout') : undefined;
      const cols = await dominantColors(cut?.ok ? cut.blob : p.thumb);
      const hash = await aHash(p.thumb);
      const near = items.find((i) => i.hash && hashDistance(i.hash, hash) <= 6);
      setDupe(near ?? null);
      const colors = base?.colors?.length ? base.colors : cols.slice(0, 2).map((c) => c.id);
      const sub = base?.sub ?? 'tee';
      const it = draftToItem({ ...base, sub, group: base?.group ?? SUB[sub].group, imageId, thumbId, cutoutId, hash, colors, source: 'photo', unconfirmed: [...(base?.sub ? [] : ['sub']), ...(base?.colors?.length ? [] : ['colors'])] });
      if (!it.name) it.name = colors[0] ? `${SUB[it.sub]?.de} in ${colorName(colors[0])}` : SUB[it.sub]?.de ?? '';
      review(it);
      if (!cut?.ok) toast('Hintergrund unruhig. Tipp: auf hellem, ruhigem Grund fotografieren');
    } catch {
      toast('Foto konnte nicht gelesen werden');
    } finally { setBusy(null); }
  };

  const fromDraft = async (d: Draft) => {
    let it = draftToItem(d);
    if (d._imageUrl) {
      setBusy('Echtes Produktbild wird geladen');
      const blob = await fetchImageBlob(d._imageUrl);
      if (blob) it = await attachImage(it, blob, d.url ? 'shop' : 'obf', d._label);
      setBusy(null);
    }
    review(it);
  };

  const save = async (andNext = false) => {
    if (!draft) return;
    if (!draft.name.trim()) { toast('Bitte einen Namen eingeben'); return; }
    await putItem(draft);
    const { requestPersistence } = await import('../lib/db');
    requestPersistence();
    toast(`${draft.name} gespeichert`);
    setDraft(null); setDupe(null);
    if (andNext) setMode('home'); else go(`/item/${draft.id}`);
  };

  if (mode === 'review' && draft) return (
    <Page kicker="Prüfen und speichern" title="Neues Teil" action={<button onClick={() => { setMode('home'); setDraft(null); }} className="press grid h-10 w-10 place-items-center rounded-full border border-line"><X size={18} /></button>}>
      {dupe && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-warn/40 bg-warn/10 p-3">
          <AlertTriangle size={18} className="shrink-0 text-warn" />
          <span className="t-small flex-1">Sieht aus wie <b>{dupe.name}</b>, das du schon hast.</span>
          <Button size="sm" variant="secondary" onClick={() => go(`/item/${dupe.id}`)}>Ansehen</Button>
        </div>
      )}
      <ItemEditor value={draft} onChange={setDraft} />
      <AiAssist draft={draft} onChange={setDraft} />
      <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+84px)] z-30 mt-6 flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={() => save(true)}>Speichern + nächstes</Button>
        <Button className="flex-1" onClick={() => save(false)}>Speichern</Button>
      </div>
    </Page>
  );

  return (
    <Page kicker="Digitalisieren" title="Scan">
      {busy && <Card className="mb-4"><Spinner label={busy} /></Card>}
      {mode === 'home' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <PhotoTile icon={<Camera size={22} />} title="Foto" text="Aufnehmen, freistellen, Farbe erkennen" capture onFile={(f) => fromPhoto(f[0])} />
            <PhotoTile icon={<Images size={22} />} title="Mehrere Fotos" text="Ganze Garderobe am Stück" multiple onFile={(f) => { setBatchFiles(f); setMode('batch'); }} />
            <Tile icon={<Barcode size={22} />} title="Barcode / QR" text="Pflege, Deo, Parfüm" onClick={() => setMode('barcode')} />
            <Tile icon={<ScanText size={22} />} title="Etikett lesen" text="Marke, ml, Wirkstoffe, Material" onClick={() => setMode('label')} />
            <Tile icon={<Search size={22} />} title="Namen suchen" text="Düfte, The Ordinary, Klassiker" onClick={() => setMode('search')} />
            <Tile icon={<Link2 size={22} />} title="Link / Screenshot" text="Aus dem Onlineshop" onClick={() => setMode('link')} />
          </div>
          <Button variant="secondary" block className="mt-3" icon={<PenLine size={16} />} onClick={() => review(blankItem())}>Manuell erfassen</Button>
          <Section title="So gelingen Fotos">
            <Card><ul className="t-small space-y-1.5 text-muted">
              <li>· Teil flach auf hellen, einfarbigen Grund legen (Bettlaken, Boden)</li>
              <li>· Tageslicht, kein Blitz, ganzes Teil im Bild</li>
              <li>· Parfüm und Pflege: Etikett frontal, gerade</li>
              <li>· GPS und Metadaten entfernt ATELIER automatisch</li>
            </ul></Card>
          </Section>
        </>
      )}
      {mode !== 'home' && mode !== 'batch' && <button onClick={() => setMode('home')} className="press mb-4 t-small text-muted">‹ Alle Scan-Arten</button>}
      {mode === 'barcode' && <BarcodeMode onDraft={fromDraft} onManual={(code) => review({ ...blankItem('face'), barcode: code, source: 'barcode' })} />}
      {mode === 'label' && <LabelMode onDraft={(d, file) => (file ? fromPhoto(file, d) : fromDraft({ ...d, _label: '', _source: 'OCR' } as Draft))} />}
      {mode === 'search' && <SearchMode onDraft={fromDraft} />}
      {mode === 'link' && <LinkMode onDraft={fromDraft} onScreenshot={(f, d) => fromPhoto(f, d)} />}
      {mode === 'batch' && <BatchMode files={batchFiles} onDone={() => { setMode('home'); go('/wardrobe'); }} onCancel={() => setMode('home')} existing={items} />}
    </Page>
  );
}

let batchFiles: File[] = [];
const setBatchFiles = (f: File[]) => { batchFiles = f; };

function Tile({ icon, title, text, onClick }: { icon: React.ReactNode; title: string; text: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="press card flex min-h-32 flex-col justify-between p-4 text-left">
      <span className="text-accent">{icon}</span>
      <span><span className="block font-medium">{title}</span><span className="t-small block text-muted">{text}</span></span>
    </button>
  );
}
function PhotoTile({ icon, title, text, onFile, multiple, capture }: { icon: React.ReactNode; title: string; text: string; onFile: (f: File[]) => void; multiple?: boolean; capture?: boolean }) {
  return (
    <label className="press card flex min-h-32 cursor-pointer flex-col justify-between p-4">
      <span className="text-accent">{icon}</span>
      <span><span className="block font-medium">{title}</span><span className="t-small block text-muted">{text}</span></span>
      <input type="file" accept="image/*" multiple={multiple} {...(capture ? { capture: 'environment' as any } : {})} className="hidden" onChange={(e) => e.target.files?.length && onFile([...e.target.files])} />
    </label>
  );
}

// ---------- barcode / QR ----------
function BarcodeMode({ onDraft, onManual }: { onDraft: (d: Draft) => void; onManual: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<'idle' | 'scanning' | 'looking' | 'notfound' | 'qr' | 'error'>('idle');
  const [code, setCode] = useState('');
  const [qr, setQr] = useState('');
  const stream = useRef<MediaStream | null>(null);
  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => stop, []);

  const handle = async (raw: string, format: string) => {
    stop();
    if (format === 'qr_code' || /^https?:/i.test(raw)) {
      const gtin = gtinFromUrl(raw);
      if (gtin) return lookup(gtin);
      setQr(raw); setState('qr'); return;
    }
    lookup(raw);
  };
  const lookup = async (c: string) => {
    setCode(c); setState('looking');
    const d = await lookupBarcode(c);
    if (d) onDraft(d); else setState('notfound');
  };
  const start = async () => {
    try {
      setState('scanning');
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
      const v = video.current!;
      v.srcObject = stream.current;
      await v.play();
      const tick = async () => {
        if (!stream.current) return;
        const res = await detectCodes(v);
        if (res[0]) return handle(res[0].rawValue, res[0].format);
        setTimeout(tick, 220);
      };
      tick();
    } catch { setState('error'); }
  };
  const fromImage = async (f: File) => {
    const bmp = await createImageBitmap(f);
    const res = await detectCodes(bmp);
    if (res[0]) handle(res[0].rawValue, res[0].format); else toast('Kein Code im Bild gefunden');
  };

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-black">
        <video ref={video} playsInline muted className={cx('h-full w-full object-cover', state !== 'scanning' && 'opacity-30')} />
        {state === 'scanning' && <div className="pointer-events-none absolute inset-x-10 top-1/2 h-24 -translate-y-1/2 rounded-2xl border-2 border-white/80" />}
        {state !== 'scanning' && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
            {state === 'idle' && <Button variant="accent" icon={<Camera size={16} />} onClick={start}>Kamera starten</Button>}
            {state === 'looking' && <Spinner label={`Suche ${code}`} />}
            {state === 'error' && <div><p className="t-small mb-3">Kamera nicht verfügbar. Erlaube den Zugriff in den iPhone-Einstellungen oder nutze ein Foto.</p><Button variant="accent" onClick={start}>Erneut</Button></div>}
            {state === 'notfound' && <div><p className="t-body">Code {code} ist in der freien Datenbank nicht bekannt.</p><p className="t-small mt-1 opacity-80">Das ist normal. Du kannst es trotzdem speichern.</p><div className="mt-3 flex justify-center gap-2"><Button variant="accent" onClick={() => onManual(code)}>Manuell ergänzen</Button><Button variant="secondary" onClick={start}>Nochmal</Button></div></div>}
            {state === 'qr' && <div className="w-full"><p className="t-small mb-1 opacity-80">QR-Code enthält (wird nicht automatisch geöffnet):</p><p className="break-all rounded-xl bg-white/10 p-2 text-[0.8rem]">{qr}</p><div className="mt-3 flex flex-wrap justify-center gap-2">{/^https?:/.test(qr) && <Button variant="secondary" onClick={() => window.open(qr, '_blank', 'noopener')}>Link öffnen</Button>}<Button variant="accent" onClick={() => { const p = /^https?:/.test(qr) ? parseShopLink(qr) : null; onDraft({ _label: '', _source: 'QR', group: SUB[p?.sub || 'tee']?.group ?? 'tops', sub: p?.sub || 'tee', name: p?.name || '', brand: p?.brand, url: /^https?:/.test(qr) ? qr : undefined, colors: p?.color ? [p.color] : [], source: 'qr' }); }}>Als Produkt übernehmen</Button></div></div>}
          </div>
        )}
      </div>
      <div className="mt-4 flex gap-2">
        <Input inputMode="numeric" placeholder="Barcode eintippen" value={code} onChange={(e) => setCode(e.target.value)} />
        <Button onClick={() => code && lookup(code)}>Suchen</Button>
      </div>
      <label className="press mt-3 inline-flex cursor-pointer items-center gap-2 t-small text-muted underline">Foto eines Barcodes wählen<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && fromImage(e.target.files[0])} /></label>
      <p className="t-small mt-4 text-faint">Datenquelle Open Beauty Facts (frei, ODbL). Kleidung hat selten offene Barcode-Daten: dafür Foto oder Namenssuche.</p>
    </div>
  );
}

// ---------- OCR label ----------
function LabelMode({ onDraft }: { onDraft: (d: Partial<Item>, file?: File) => void }) {
  const [text, setText] = useState('');
  const [prog, setProg] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const run = async (f: File) => {
    setFile(f); setProg(0);
    try { setText(await ocr(f, setProg)); } catch { toast('Texterkennung nicht verfügbar (erstes Mal braucht Internet)'); }
    setProg(null);
  };
  const p = text ? parseText(text) : null;
  const sub = p?.sub ?? (p?.concentration ? 'perfume' : p?.actives.length ? 'serum' : undefined);
  return (
    <div>
      <label className="press card flex cursor-pointer items-center gap-3 p-4">
        <ScanText size={22} className="text-accent" /><span className="flex-1"><span className="block font-medium">Etikett fotografieren</span><span className="t-small text-muted">Pflegeetikett, Flakon, Verpackung, Screenshot</span></span>
        <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => e.target.files?.[0] && run(e.target.files[0])} />
      </label>
      {prog !== null && <div className="mt-4"><Spinner label={`Text wird gelesen ${Math.round(prog * 100)} %`} /></div>}
      {text && p && (
        <Card className="mt-4">
          <div className="t-label mb-2 text-muted">Erkannt</div>
          <div className="flex flex-wrap gap-2">
            {p.brand && <Badge tone="accent">Marke: {p.brand}</Badge>}
            {p.ml && <Badge>{p.ml} ml</Badge>}
            {p.concentration && <Badge>{p.concentration}</Badge>}
            {p.actives.map((a) => <Badge key={a}>{a}</Badge>)}
            {p.materials.map((m) => <Badge key={m.name}>{m.pct}% {m.name}</Badge>)}
            {p.size && <Badge>Grösse {p.size}</Badge>}
            {p.articleNo && <Badge>Art. {p.articleNo}</Badge>}
            {p.care.map((c) => <Badge key={c}>{c}</Badge>)}
            {sub && <Badge tone="good">{SUB[sub]?.de}</Badge>}
          </div>
          <details className="mt-3"><summary className="t-small cursor-pointer text-muted">Rohtext</summary><pre className="mt-2 whitespace-pre-wrap text-[0.75rem] text-muted">{text}</pre></details>
          <Button className="mt-4" block onClick={() => {
            const s = sub ?? 'tee';
            const g = SUB[s].group;
            onDraft({
              group: g, sub: s, brand: p.brand, size: p.size, articleNo: p.articleNo, care: p.care.join(', ') || undefined,
              material: p.materials.length ? p.materials.map((m) => `${m.pct}% ${m.name}`).join(', ') : undefined,
              name: text.split('\n').map((l) => l.trim()).filter((l) => l.length > 3 && !/\d{3,}/.test(l)).slice(0, 2).join(' ').slice(0, 60) || '',
              fragrance: g === 'fragrance' ? { concentration: p.concentration, sizeMl: p.ml, notesSource: 'unknown' } : undefined,
              careInfo: ['face', 'hair', 'styling', 'body'].includes(g) ? { actives: p.actives, volumeMl: p.ml } : undefined,
              source: 'ocr', unconfirmed: ['sub'],
            }, file ?? undefined);
          }}>Übernehmen und prüfen</Button>
        </Card>
      )}
    </div>
  );
}

// ---------- name search ----------
function SearchMode({ onDraft }: { onDraft: (d: Draft) => void }) {
  const [q, setQ] = useState('');
  const [online, setOnline] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(false);
  const local = searchCatalog(q);
  useEffect(() => {
    setOnline([]);
    if (q.trim().length < 3) return;
    const t = setTimeout(async () => { setLoading(true); setOnline(await searchOBF(q)); setLoading(false); }, 600);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <div>
      <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="z. B. Bleu de Chanel, Niacinamide, Air Force" />
      <ChipRow className="mt-3">{['Sauvage', 'Aventus', 'The Ordinary', 'Retinol', 'Sea Salt', 'McQueen', 'Deodorant'].map((s) => <Chip key={s} onClick={() => setQ(s)}>{s}</Chip>)}</ChipRow>
      {local.length > 0 && <Section title="ATELIER-Katalog"><Results list={local} onPick={onDraft} /></Section>}
      {(loading || online.length > 0) && <Section title="Open Beauty Facts">{loading ? <Spinner label="Suche online" /> : <Results list={online} onPick={onDraft} />}</Section>}
      {q.length >= 3 && !local.length && !online.length && !loading && (
        <Card className="mt-6"><p className="t-body">Nichts gefunden.</p><Button className="mt-3" size="sm" onClick={() => { const sub = guessSub(q.toLowerCase()) ?? 'tee'; onDraft({ _label: q, _source: 'Hand', name: q, group: SUB[sub].group, sub, colors: [], source: 'manual', unconfirmed: ['sub'] }); }}>„{q}“ selbst anlegen</Button></Card>
      )}
    </div>
  );
}
function Results({ list, onPick }: { list: Draft[]; onPick: (d: Draft) => void }) {
  return (
    <div className="card divide-y divide-line p-0">
      {list.map((d, i) => (
        <button key={i} onClick={() => onPick(d)} className="press flex w-full items-center gap-3 px-4 py-3 text-left">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-photo">{d._imageUrl ? <img src={d._imageUrl} alt="" className="h-full w-full object-contain" loading="lazy" /> : <ItemImage item={draftToItem(d)} className="h-full w-full p-1.5" />}</div>
          <div className="min-w-0 flex-1"><div className="truncate font-medium">{d._label}</div><div className="t-small truncate text-muted">{SUB[d.sub || '']?.de}{d.fragrance?.family ? ` · ${d.fragrance.family}` : ''}{d.careInfo?.actives?.length ? ` · ${d.careInfo.actives.join(', ')}` : ''}</div></div>
          <Badge>{d._source}</Badge>
        </button>
      ))}
    </div>
  );
}

// ---------- link / screenshot ----------
function LinkMode({ onDraft, onScreenshot }: { onDraft: (d: Draft) => void; onScreenshot: (f: File, d: Partial<Item>) => void }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const p = url ? parseShopLink(url) : null;
  return (
    <div>
      <Field label="Produktlink"><Input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.zalando.ch/…" /></Field>
      {p && (
        <Card className="mt-4">
          <div className="t-label mb-2 text-muted">Aus dem Link gelesen</div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="accent">{p.retailer}</Badge>{p.brand && <Badge>{p.brand}</Badge>}{p.color && <Badge>{colorName(p.color)}</Badge>}{p.sub && <Badge tone="good">{SUB[p.sub]?.de}</Badge>}
          </div>
          {p.name && <p className="t-body mt-2">{p.name}</p>}
          <Button className="mt-4" block loading={busy} onClick={async () => {
            setBusy(true);
            const pv = await linkPreview(p.url);
            setBusy(false);
            onDraft({ _label: pv?.title ?? '', _source: 'Link', _imageUrl: pv?.image, group: SUB[p.sub || 'tee'].group, sub: p.sub || 'tee', name: (pv?.title && pv.title.length < 70 ? pv.title.replace(/\s*[|·-]\s*[^|·-]*$/, '') : p.name) || '', brand: p.brand, retailer: p.retailer, url: p.url, colors: p.color ? [p.color] : [], source: 'link', unconfirmed: ['sub', 'colors'] });
          }}>Übernehmen mit Shop-Bild</Button>
          <p className="t-small mt-2 text-faint">ATELIER versucht, das echte Produktbild aus dem Shop zu laden. Manche Shops (z. B. Zalando) blockieren das, dann im Editor „Bild einfügen“ nutzen.</p>
        </Card>
      )}
      <p className="t-small mt-3 text-faint">Shops blockieren das direkte Auslesen ihrer Seiten im Browser. ATELIER liest darum Marke, Name und Farbe aus dem Link. Für Bild und Preis: Screenshot der Produktseite.</p>
      <label className="press card mt-4 flex cursor-pointer items-center gap-3 p-4">
        <Images size={22} className="text-accent" /><span className="flex-1"><span className="block font-medium">Screenshot importieren</span><span className="t-small text-muted">Liest Marke, Name und Preis per Texterkennung</span></span>
        <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          setBusy(true);
          let text = '';
          try { text = await ocr(f); } catch { /* offline */ }
          const t = parseText(text);
          setBusy(false);
          const sub = t.sub ?? p?.sub ?? 'tee';
          onScreenshot(f, { group: SUB[sub].group, sub, brand: t.brand ?? p?.brand, name: p?.name, price: t.price?.value, currency: (['CHF', 'EUR', 'USD', 'BRL'].includes(t.price?.currency || '') ? t.price!.currency : undefined) as any, url: p?.url, retailer: p?.retailer, colors: t.color ? [t.color] : p?.color ? [p.color] : [] });
        }} />
      </label>
      {busy && <div className="mt-3"><Spinner label="Screenshot wird gelesen" /></div>}
    </div>
  );
}

// ---------- batch ----------
interface BatchRow { file: File; item: Item | null; status: 'wait' | 'ok' | 'err'; dupe?: string }
const QUICK_SUBS = ['tee', 'tee_muscle', 'polo', 'shirt_casual', 'shirt_linen', 'crewneck', 'turtleneck', 'mockneck', 'hoodie', 'suit_trousers', 'trousers', 'chinos', 'jeans', 'shorts', 'wool_coat', 'leather_jacket', 'blazer', 'sneaker_minimal', 'loafer', 'chelsea', 'belt', 'scarf'];

function BatchMode({ files, onDone, onCancel, existing }: { files: File[]; onDone: () => void; onCancel: () => void; existing: Item[] }) {
  const [rows, setRows] = useState<BatchRow[]>(() => files.map((file) => ({ file, item: null, status: 'wait' })));
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      for (let i = 0; i < files.length; i++) {
        try {
          const p = await prepareImage(files[i]);
          const imageId = await saveImage(p.original, 'original', p.w, p.h);
          const thumbId = await saveImage(p.thumb, 'thumb');
          const cut = await cutoutFlood(p.canvas);
          const cutoutId = cut?.ok ? await saveImage(cut.blob, 'cutout') : undefined;
          const cols = await dominantColors(cut?.ok ? cut.blob : p.thumb);
          const hash = await aHash(p.thumb);
          const dupe = existing.find((x) => x.hash && hashDistance(x.hash, hash) <= 6)?.name;
          const it = { ...blankItem('tops', 'tee'), imageId, thumbId, cutoutId, hash, colors: cols.slice(0, 2).map((c) => c.id), source: 'photo' as const, unconfirmed: ['sub'] };
          it.name = it.colors[0] ? `${SUB[it.sub].de} in ${colorName(it.colors[0])}` : SUB[it.sub].de;
          if (!alive) return;
          setRows((r) => r.map((x, k) => (k === i ? { ...x, item: it, status: 'ok', dupe } : x)));
        } catch { setRows((r) => r.map((x, k) => (k === i ? { ...x, status: 'err' } : x))); }
      }
    })();
    return () => { alive = false; };
  }, []);
  const setSub = (k: number, sub: string) => setRows((r) => r.map((x, i) => (i === k && x.item ? { ...x, item: { ...x.item, sub, group: SUB[sub].group, name: x.item.colors[0] ? `${SUB[sub].de} in ${colorName(x.item.colors[0])}` : SUB[sub].de, unconfirmed: [] } } : x)));
  const ready = rows.filter((r) => r.item);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between"><span className="t-small text-muted">{ready.length} von {rows.length} analysiert</span><button onClick={onCancel} className="t-small text-muted underline">Abbrechen</button></div>
      <div className="space-y-3">
        {rows.map((r, k) => (
          <Card key={k} className="p-3">
            <div className="flex gap-3">
              <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-photo">{r.item ? <ItemImage item={r.item} className="h-full w-full p-1.5" /> : <div className="loading h-full w-full" />}</div>
              <div className="min-w-0 flex-1">
                {r.item ? <>
                  <Input value={r.item.name} onChange={(e) => setRows((rs) => rs.map((x, i) => (i === k && x.item ? { ...x, item: { ...x.item, name: e.target.value } } : x)))} className="h-9" />
                  <div className="mt-2"><Select value={r.item.sub} onChange={(v) => setSub(k, v)} options={SUBS.filter((s) => s.slot !== 'care').map((s) => ({ id: s.id, label: s.de }))} className="h-9" /></div>
                  {r.dupe && <div className="t-small mt-1 text-warn">Mögliches Duplikat: {r.dupe}</div>}
                </> : <span className="t-small text-muted">{r.status === 'err' ? 'Fehler beim Lesen' : 'wird analysiert'}</span>}
              </div>
            </div>
            {r.item && <ChipRow className="mt-2">{QUICK_SUBS.map((s) => <Chip key={s} active={r.item!.sub === s} onClick={() => setSub(k, s)}>{SUB[s].de}</Chip>)}</ChipRow>}
          </Card>
        ))}
      </div>
      <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+84px)] z-30 mt-5">
        <Button block loading={saving} disabled={!ready.length} icon={<Check size={16} />} onClick={async () => {
          setSaving(true);
          for (const r of ready) await putItem(r.item!);
          toast(`${ready.length} Teile gespeichert`);
          onDone();
        }}>Alle {ready.length} speichern</Button>
        <p className="t-small mt-2 text-center text-muted">Details wie Material und Preis kannst du später ergänzen.</p>
      </div>
    </div>
  );
}

// ---------- optional AI ----------
function AiAssist({ draft, onChange }: { draft: Item; onChange: (i: Item) => void }) {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ sub: string; score: number }[] | null>(null);
  if (!draft.imageId) return null;
  return (
    <div className="mt-6 rounded-2xl border border-dashed border-line p-4">
      <div className="flex items-center justify-between gap-3">
        <div><div className="t-label text-accent">Experimentell</div><div className="t-small text-muted">KI-Kategorie aus dem Foto ({AI_MODELS.classify.size}, einmaliger Download, danach offline)</div></div>
        <Button size="sm" variant="secondary" loading={busy} icon={<Wand2 size={15} />} onClick={async () => {
          setBusy(true);
          try { const img = await db.images.get(draft.cutoutId ?? draft.imageId!); if (img) setRes(await aiClassify(img.blob)); } catch { toast('KI nicht verfügbar'); }
          setBusy(false);
        }}>Erkennen</Button>
      </div>
      {res && <div className="mt-3 flex flex-wrap gap-2">{res.map((r) => <Chip key={r.sub} onClick={() => onChange({ ...draft, sub: r.sub, group: SUB[r.sub].group, unconfirmed: (draft.unconfirmed || []).filter((f) => f !== 'sub') })}>{SUB[r.sub]?.de} {Math.round(r.score * 100)}%</Chip>)}</div>}
    </div>
  );
}
void detectActives; void subsOf;
