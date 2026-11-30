// Lazy-loaded scan engines: barcode/QR (zxing-wasm), OCR (Tesseract.js), optional AI (Transformers.js).
let detector: any = null;

export const BARCODE_FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code', 'data_matrix'];

export async function getDetector() {
  if (detector) return detector;
  const mod: any = await import('barcode-detector/ponyfill');
  // self-hosted wasm (public/zxing_reader.wasm) so scanning works offline
  mod.prepareZXingModule?.({
    overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? new URL('zxing_reader.wasm', document.baseURI).href : prefix + path) },
  });
  detector = new mod.BarcodeDetector({ formats: BARCODE_FORMATS });
  return detector;
}

export async function detectCodes(source: ImageBitmapSource): Promise<{ rawValue: string; format: string }[]> {
  const d = await getDetector();
  try { return await d.detect(source); } catch { return []; }
}

// ---------- OCR ----------
let worker: any = null;
export async function ocr(image: Blob | HTMLCanvasElement, onProgress?: (p: number) => void): Promise<string> {
  const T: any = await import('tesseract.js');
  if (!worker) {
    worker = await T.createWorker(['deu', 'eng'], 1, {
      logger: (m: any) => { if (m.status === 'recognizing text' && onProgress) onProgress(m.progress); },
    });
  }
  const { data } = await worker.recognize(image);
  return (data?.text || '').trim();
}

// ---------- optional AI (experimental, user-triggered) ----------
const TJS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
let tjs: any = null;
async function transformers() {
  if (!tjs) tjs = await import(/* @vite-ignore */ TJS);
  return tjs;
}

let bgPipe: any = null;
export const AI_MODELS = {
  background: { id: 'briaai/RMBG-1.4', size: 'ca. 45 MB', license: 'RMBG-1.4, nur nicht-kommerziell (privat ok)' },
  classify: { id: 'Xenova/clip-vit-base-patch32', size: 'ca. 90 MB', license: 'MIT' },
};

export async function aiRemoveBackground(blob: Blob): Promise<Blob> {
  const T = await transformers();
  if (!bgPipe) bgPipe = await T.pipeline('background-removal', AI_MODELS.background.id, { dtype: 'q8' });
  const url = URL.createObjectURL(blob);
  try {
    const out = await bgPipe(url);
    const raw = Array.isArray(out) ? out[0] : out;
    if (raw?.toBlob) return await raw.toBlob();
    const canvas = raw.toCanvas();
    return await new Promise<Blob>((res) => canvas.toBlob((b: Blob) => res(b), 'image/png'));
  } finally { URL.revokeObjectURL(url); }
}

let clipPipe: any = null;
const CLIP_LABELS: [string, string][] = [
  ['a photo of a t-shirt', 'tee'], ['a photo of a polo shirt', 'polo'], ['a photo of a button-up shirt', 'shirt_casual'],
  ['a photo of a linen shirt', 'shirt_linen'], ['a photo of a knitted crewneck sweater', 'crewneck'], ['a photo of a turtleneck sweater', 'turtleneck'],
  ['a photo of a hoodie', 'hoodie'], ['a photo of a cardigan', 'cardigan'], ['a photo of dress trousers', 'suit_trousers'], ['a photo of jeans', 'jeans'],
  ['a photo of chino trousers', 'chinos'], ['a photo of shorts', 'shorts'], ['a photo of a wool overcoat', 'wool_coat'], ['a photo of a trench coat', 'trench'],
  ['a photo of a leather jacket', 'leather_jacket'], ['a photo of a puffer jacket', 'down_jacket'], ['a photo of a blazer', 'blazer'],
  ['a photo of sneakers', 'sneaker_leather'], ['a photo of loafers', 'loafer'], ['a photo of chelsea boots', 'chelsea'], ['a photo of boots', 'boots'],
  ['a photo of a necklace', 'necklace'], ['a photo of a bracelet', 'chain_bracelet'], ['a photo of a wristwatch', 'steel_watch'], ['a photo of a ring', 'ring'],
  ['a photo of a belt', 'belt'], ['a photo of a scarf', 'scarf'], ['a photo of sunglasses', 'sunglasses'], ['a photo of a bag', 'bag'], ['a photo of a cap', 'cap'],
  ['a photo of a perfume bottle', 'perfume'], ['a photo of a deodorant', 'deo_stick'], ['a photo of a skincare serum dropper bottle', 'serum'],
  ['a photo of a face cream jar', 'moisturizer'], ['a photo of a shampoo bottle', 'shampoo'], ['a photo of a hair styling product', 'clay'],
];
export async function aiClassify(blob: Blob): Promise<{ sub: string; score: number }[]> {
  const T = await transformers();
  if (!clipPipe) clipPipe = await T.pipeline('zero-shot-image-classification', AI_MODELS.classify.id, { dtype: 'q8' });
  const url = URL.createObjectURL(blob);
  try {
    const out: { label: string; score: number }[] = await clipPipe(url, CLIP_LABELS.map((l) => l[0]));
    return out.slice(0, 3).map((o) => ({ sub: CLIP_LABELS.find((l) => l[0] === o.label)![1], score: o.score }));
  } finally { URL.revokeObjectURL(url); }
}
