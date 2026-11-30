// Demo wardrobe: clearly marked development data (demo: true), removable with one tap.
import type { Item } from './types';
import { db, uid } from './db';
import { PERFUMES } from '../catalog/perfumes';
import { CARE } from '../catalog/products';
import { careDraft, perfumeDraft } from '../catalog/search';

type D = [string, string, string, string[], Partial<Item>?];
const W: D[] = [
  ['tee', 'Weisses Heavyweight T-Shirt', 'COS', ['white'], { material: 'Baumwolle', fit: 'regular' }],
  ['tee', 'Schwarzes Basic T-Shirt', 'Uniqlo', ['black'], { material: 'Baumwolle', fit: 'regular' }],
  ['tee_muscle', 'Schwarzes Muscle-Fit-Shirt', '', ['black'], { material: 'Baumwolle', fit: 'muscle' }],
  ['tee_muscle', 'Weisses Muscle-Fit-Shirt', '', ['white'], { material: 'Baumwolle', fit: 'muscle' }],
  ['polo_knit', 'Strick-Polo Creme', 'Massimo Dutti', ['cream'], { material: 'Baumwolle', fit: 'regular' }],
  ['shirt_linen', 'Weisses Leinenhemd', '', ['white'], { material: 'Leinen', fit: 'regular' }],
  ['shirt_oxford', 'Hellblaues Oxford-Hemd', 'Ralph Lauren', ['lightblue'], { material: 'Baumwolle' }],
  ['turtleneck', 'Schwarzer Rollkragen', 'Uniqlo', ['black'], { material: 'Merino', fit: 'slim' }],
  ['mockneck', 'Mock Neck Creme', 'COS', ['cream'], { material: 'Wolle', fit: 'regular' }],
  ['crewneck', 'Navy Crewneck', '', ['navy'], { material: 'Merino', fit: 'regular' }],
  ['crewneck', 'Grauer Crewneck', '', ['grey'], { material: 'Kaschmir', fit: 'regular' }],
  ['suit_trousers', 'Schwarze gerade Anzugshose', '', ['black'], { material: 'Wolle', fit: 'straight' }],
  ['trousers', 'Graue Stoffhose', '', ['grey'], { material: 'Wolle', fit: 'straight' }],
  ['trousers', 'Beige Stoffhose', '', ['beige'], { material: 'Baumwolle', fit: 'straight' }],
  ['linen_trousers', 'Leinenhose Creme', '', ['cream'], { material: 'Leinen', fit: 'relaxed' }],
  ['jeans', 'Dunkle Straight Jeans', "Levi's", ['denim'], { material: 'Denim', fit: 'straight' }],
  ['wool_coat', 'Anthrazit Wollmantel', '', ['anthracite'], { material: 'Wolle', fit: 'regular' }],
  ['trench', 'Beige Trenchcoat', '', ['beige'], { material: 'Baumwolle' }],
  ['leather_jacket', 'Schwarze Lederjacke', 'AllSaints', ['black'], { material: 'Leder', fit: 'slim' }],
  ['blazer', 'Navy Blazer', '', ['navy'], { material: 'Wolle' }],
  ['sneaker_minimal', 'Oversized Sneaker', 'Alexander McQueen', ['white'], { material: 'Leder' }],
  ['sneaker_leather', "Air Force 1 '07 Low", 'Nike', ['white'], { material: 'Leder' }],
  ['loafer', 'Braune Wildleder-Loafer', '', ['brown'], { material: 'Wildleder' }],
  ['chelsea', 'Schwarze Chelsea Boots', '', ['black'], { material: 'Leder' }],
  ['belt', 'Schwarzer Ledergürtel', '', ['black'], { material: 'Leder' }],
  ['belt', 'Brauner Ledergürtel', '', ['brown'], { material: 'Leder' }],
  ['scarf', 'Grauer Kaschmirschal', '', ['grey'], { material: 'Kaschmir' }],
  ['sunglasses', 'Schwarze Sonnenbrille', 'Ray-Ban', ['black'], {}],
  ['cross_necklace', 'Silberne Kreuzkette', '', ['silver'], { jewelry: { metal: 'silver', material: 'Silber 925', water: 'unknown', shower: 'unknown', saltwater: 'unknown', meaning: 'Persönliches Erkennungszeichen' } }],
  ['tennis_bracelet', 'Tennisarmband 3 mm', '', ['silver'], { jewelry: { metal: 'silver', widthMm: 3, water: 'unknown', saltwater: 'unknown' } }],
  ['steel_watch', 'Edelstahluhr', 'Tissot', ['silver'], { watch: { metal: 'steel', strapMaterial: 'steel', caseMm: 40, caseShape: 'round', dial: 'Blau' } }],
];

export async function loadDemo() {
  const now = Date.now();
  const items: Item[] = W.map(([sub, name, brand, colors, extra], k) => ({
    id: uid(), group: (null as any), sub, name, brand: brand || undefined, colors, status: 'available', wearCount: (k * 7) % 9, createdAt: now - k * 1000, updatedAt: now, demo: true, source: 'demo', ...extra,
  }));
  const { SUB } = await import('./taxonomy');
  items.forEach((i) => (i.group = SUB[i.sub].group));
  const perf = ['Bleu de Chanel|EdP', 'Sauvage|EdT', 'Acqua di Giò Profondo|EdP', 'Stronger With You Intensely|EdP', "Terre d'Hermès|EdT"];
  for (const key of perf) {
    const [n, c] = key.split('|');
    const p = PERFUMES.find((x) => x.name === n && x.conc === c);
    if (!p) continue;
    const d = perfumeDraft(p);
    items.push({ ...(d as Item), id: uid(), colors: [], status: 'available', wearCount: 3, sizeMl: undefined, fragrance: { ...d.fragrance, sizeMl: 100, remainingPct: 70 }, createdAt: now, updatedAt: now, demo: true, source: 'demo' } as Item);
  }
  for (const n of ['The Deodorant (fragrance-free)', 'Invisible Dry Antitranspirant', 'Squalane Cleanser', 'Niacinamide 10% + Zinc 1%', 'Hyaluronic Acid 2% + B5', 'Retinol 0.5% in Squalane', 'Natural Moisturizing Factors + HA', 'Mineral UV Filters SPF 30 with Antioxidants', 'This Is A Sea Salt Spray', 'Fiber']) {
    const c = CARE.find((x) => x.name === n);
    if (!c) continue;
    const d = careDraft(c);
    items.push({ ...(d as Item), id: uid(), colors: [], status: 'available', wearCount: 0, createdAt: now, updatedAt: now, demo: true, source: 'demo' } as Item);
  }
  for (const i of items) { delete (i as any)._label; delete (i as any)._source; delete (i as any)._imageUrl; delete (i as any).sizeMl; }
  await db.items.bulkPut(items);
  return items.length;
}

export async function removeDemo() {
  const demo = await db.items.filter((i) => !!i.demo).toArray();
  const imgs = demo.flatMap((i) => [i.imageId, i.cutoutId, i.thumbId]).filter(Boolean) as string[];
  await db.transaction('rw', db.items, db.images, db.outfits, db.wear, async () => {
    await db.items.bulkDelete(demo.map((i) => i.id));
    await db.images.bulkDelete(imgs);
    const ids = new Set(demo.map((i) => i.id));
    for (const o of await db.outfits.toArray()) if (o.demo || Object.values(o.slots).some((id) => id && ids.has(id))) await db.outfits.delete(o.id);
    for (const w of await db.wear.toArray()) if (w.itemIds.some((id) => ids.has(id))) await db.wear.delete(w.id);
  });
  return demo.length;
}
