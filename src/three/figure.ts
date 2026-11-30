// Procedural 3D figure + garments for the try-on tab. Pure scene building (no DOM), testable in Node.
// It is a styling SIMULATION: colours, layers and proportions, not real fit or cloth physics.
import * as THREE from 'three';
import type { Item, Slot } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { colorHex } from '../lib/colors';

export type Build = 'slim' | 'athletic' | 'strong';
export interface AvatarParams { heightCm: number; build: Build; skin: string }

export const SKINS = [
  { id: 'mannequin', de: 'Schaufensterpuppe', hex: '#e9e4da' },
  { id: 'light', de: 'Hell', hex: '#f0d2bb' },
  { id: 'fair', de: 'Hellbraun', hex: '#deb393' },
  { id: 'medium', de: 'Mittel', hex: '#c49170' },
  { id: 'tan', de: 'Gebräunt', hex: '#a46f4c' },
  { id: 'deep', de: 'Dunkel', hex: '#6b4530' },
];
export const DEFAULT_AVATAR: AvatarParams = { heightCm: 178, build: 'athletic', skin: 'mannequin' };

interface Body {
  H: number; s: number; ys: number; sx: number; chest: number; waist: number; hip: number; crotch: number; knee: number; ankle: number;
  neckTop: number; headY: number; elbowY: number; wristY: number; chestR: number; waistR: number; hipR: number;
  armR: number; foreR: number; wristR: number; thighR: number; kneeR: number; calfR: number; ankleR: number; hipX: number; depth: number; neckR: number;
}

export function bodyMetrics(p: AvatarParams): Body {
  const H = Math.max(1.5, Math.min(2.1, p.heightCm / 100));
  const s = H / 1.75;
  const k = { slim: 0, athletic: 1, strong: 2 }[p.build] ?? 1;
  const pick = (a: number, b: number, c: number) => [a, b, c][k] * s;
  const ys = H * 0.815;
  return {
    H, s, ys, sx: pick(0.19, 0.215, 0.23),
    chest: H * 0.73, waist: H * 0.615, hip: H * 0.53, crotch: H * 0.475, knee: H * 0.285, ankle: H * 0.045,
    neckTop: H - H * 0.118, headY: H - H * 0.064, elbowY: ys - H * 0.19, wristY: ys - H * 0.355,
    chestR: pick(0.15, 0.17, 0.185), waistR: pick(0.128, 0.135, 0.155), hipR: pick(0.148, 0.15, 0.162),
    armR: pick(0.042, 0.05, 0.056), foreR: pick(0.035, 0.04, 0.045), wristR: 0.029 * s,
    thighR: pick(0.074, 0.082, 0.09), kneeR: 0.054 * s, calfR: pick(0.052, 0.058, 0.062), ankleR: 0.034 * s,
    hipX: 0.085 * s, depth: 0.64, neckR: 0.052 * s,
  };
}

const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);

/** Tapered tube between two points with optional rounded ends. */
function seg(a: THREE.Vector3, b: THREE.Vector3, r1: number, r2: number, mat: THREE.Material, caps: 'none' | 'start' | 'both' = 'both') {
  const g = new THREE.Group();
  const dir = b.clone().sub(a);
  const len = dir.length();
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, 28, 1, caps === 'none'), mat);
  cyl.position.copy(a).addScaledVector(dir, 0.5);
  cyl.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  g.add(cyl);
  if (caps !== 'none') { const sa = new THREE.Mesh(new THREE.SphereGeometry(r1, 24, 16), mat); sa.position.copy(a); g.add(sa); }
  if (caps === 'both') { const sb = new THREE.Mesh(new THREE.SphereGeometry(r2, 24, 16), mat); sb.position.copy(b); g.add(sb); }
  return g;
}

/** Torso radius along the height (front/back flattened later by depth). */
function torsoR(b: Body, y: number) {
  const pts: [number, number][] = [
    [b.crotch - 0.02, b.hipR * 0.82], [b.hip, b.hipR], [b.waist, b.waistR], [b.chest, b.chestR],
    [b.ys - 0.06 * b.s, b.chestR * 0.99], [b.ys, b.sx * 0.8], [b.ys + 0.035 * b.s, b.neckR + 0.03 * b.s], [b.ys + 0.06 * b.s, b.neckR],
  ];
  if (y <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [y0, r0] = pts[i - 1], [y1, r1] = pts[i]; return r0 + ((y - y0) / (y1 - y0)) * (r1 - r0); }
  return pts[pts.length - 1][1];
}

/** Lathe shell around the torso. gap > 0 leaves the front open (jackets, cardigans). */
function torsoShell(b: Body, d: number, from: number, to: number, mat: THREE.Material, opts: { gap?: number; closeBottom?: boolean; flare?: number } = {}) {
  const n = 26;
  const pts: THREE.Vector2[] = [];
  if (opts.closeBottom) pts.push(new THREE.Vector2(0.001, from));
  for (let i = 0; i <= n; i++) {
    const y = from + ((to - from) * i) / n;
    let r = torsoR(b, y) + d;
    if (opts.flare && y < b.hip) r += opts.flare * ((b.hip - y) / Math.max(0.01, b.hip - from));
    pts.push(new THREE.Vector2(r, y));
  }
  const gap = opts.gap ?? 0;
  const geo = new THREE.LatheGeometry(pts, 48, gap / 2, Math.PI * 2 - gap);
  const m = new THREE.Mesh(geo, mat);
  m.scale.z = b.depth;
  return m;
}

function capsuleFoot(b: Body, x: number, mat: THREE.Material, len = 0.26, h = 0.07, w = 0.05) {
  const g = new THREE.Mesh(new THREE.CapsuleGeometry(w * b.s, len * b.s, 8, 20), mat);
  g.rotation.x = Math.PI / 2;
  g.scale.set(1, 1, (h / w) * 0.8);
  g.position.set(x, h * 0.5 * b.s, 0.06 * b.s);
  return g;
}

// ---------- materials ----------
const physical = (color: string, rough: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
  new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color), roughness: rough, metalness: 0, side: THREE.DoubleSide, ...extra });

export function fabricFor(it: Item | undefined, fallback = '#b9b4aa') {
  const hex = it ? colorHex(it.colors[0]) : fallback;
  const m = `${it?.material ?? ''} ${it?.sub ?? ''}`.toLowerCase();
  if (/wildleder|suede/.test(m)) return physical(hex, 0.95, { sheen: 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color(hex) });
  if (/leder|leather/.test(m)) return physical(hex, 0.38, { clearcoat: 0.35, clearcoatRoughness: 0.4 });
  if (/kaschmir|cashmere|merino|wolle|wool|knit|crewneck|turtleneck|mockneck|cardigan/.test(m)) return physical(hex, 0.92, { sheen: 0.7, sheenRoughness: 0.6, sheenColor: new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.25) });
  if (/denim|jeans/.test(m)) return physical(hex, 0.93, { sheen: 0.3 });
  if (/leinen|linen/.test(m)) return physical(hex, 0.97, { sheen: 0.4, sheenColor: new THREE.Color('#ffffff') });
  if (/nylon|daune|down/.test(m)) return physical(hex, 0.45, { clearcoat: 0.2 });
  return physical(hex, 0.86, { sheen: 0.4, sheenRoughness: 0.7, sheenColor: new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.2) });
}
const metal = (it?: Item) => new THREE.MeshStandardMaterial({ color: (it?.colors.includes('gold') || it?.watch?.metal === 'gold' || it?.jewelry?.metal === 'gold') ? '#d4af5c' : '#dfe2e6', metalness: 1, roughness: 0.22 });

// ---------- figure ----------
const SHORT_SLEEVE = new Set(['tee', 'tee_muscle', 'tee_oversized', 'tee_vneck', 'polo', 'polo_knit', 'shirt_short', 'sport_tee', 'henley']);
const NO_SLEEVE = new Set(['tank', 'sweater_vest', 'waistcoat']);
const OPEN_FRONT = new Set(['cardigan', 'overshirt', 'fullzip', 'zip_hoodie', 'leather_jacket', 'suede_jacket', 'harrington', 'bomber', 'jean_jacket', 'transitional', 'blazer', 'sport_coat', 'wool_coat', 'chesterfield', 'trench', 'winter_coat', 'rain_jacket']);
const SHIRT_COLLAR = new Set(['shirt_business', 'shirt_oxford', 'shirt_linen', 'shirt_casual', 'shirt_short', 'shirt_dress', 'flannel', 'overshirt', 'polo', 'polo_knit']);

export interface WornLook { slots: Partial<Record<Slot, string>>; necklaceVisible?: boolean }

export function buildFigure(p: AvatarParams, look: WornLook, items: Item[]): THREE.Group {
  const b = bodyMetrics(p);
  const root = new THREE.Group();
  root.name = 'figure';
  const byId = new Map(items.map((i) => [i.id, i]));
  const get = (s: Slot) => (look.slots[s] ? byId.get(look.slots[s]!) : undefined);
  const skinHex = SKINS.find((x) => x.id === p.skin)?.hex ?? SKINS[0].hex;
  const skin = new THREE.MeshPhysicalMaterial({ color: skinHex, roughness: p.skin === 'mannequin' ? 0.55 : 0.7, sheen: 0.25, clearcoat: p.skin === 'mannequin' ? 0.15 : 0 });
  const add = (o: THREE.Object3D, name: string) => { o.name = name; o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } }); root.add(o); return o; };

  const L = { shoulder: V(b.sx, b.ys - 0.03 * b.s), elbow: V(b.sx + 0.025 * b.s, b.elbowY), wrist: V(b.sx + 0.04 * b.s, b.wristY), hand: V(b.sx + 0.045 * b.s, b.wristY - 0.1 * b.s) };
  const mirror = (v: THREE.Vector3) => V(-v.x, v.y, v.z);
  const legTop = (x: number) => V(x, b.crotch + 0.06 * b.s), legKnee = (x: number) => V(x * 1.02, b.knee), legAnkle = (x: number) => V(x * 1.04, b.ankle + 0.03 * b.s);

  // body
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), skin);
  head.scale.set(0.079 * b.s, 0.112 * b.s, 0.094 * b.s);
  head.position.set(0, b.headY, 0.008);
  add(head, 'body.head');
  add(seg(V(0, b.ys), V(0, b.neckTop), b.neckR * 1.1, b.neckR, skin, 'none'), 'body.neck');
  add(torsoShell(b, 0, b.crotch - 0.03, b.ys + 0.06 * b.s, skin, { closeBottom: true }), 'body.torso');
  for (const side of [1, -1]) {
    const f = (v: THREE.Vector3) => (side > 0 ? v : mirror(v));
    add(seg(f(L.shoulder), f(L.elbow), b.armR, b.foreR * 1.05, skin), `body.upperarm${side}`);
    add(seg(f(L.elbow), f(L.wrist), b.foreR, b.wristR, skin), `body.forearm${side}`);
    const hand = seg(f(L.wrist), f(L.hand), b.wristR * 1.15, b.wristR * 0.9, skin);
    hand.scale.z = 0.55;
    add(hand, `body.hand${side}`);
    add(seg(legTop(side * b.hipX), legKnee(side * b.hipX), b.thighR, b.kneeR, skin), `body.thigh${side}`);
    add(seg(legKnee(side * b.hipX), legAnkle(side * b.hipX), b.calfR, b.ankleR, skin), `body.calf${side}`);
    add(capsuleFoot(b, side * b.hipX * 1.04, skin, 0.2, 0.05, 0.04), `body.foot${side}`);
  }

  // garments
  const sleeves = (it: Item, d: number, kind: 'short' | 'long' | 'none', name: string) => {
    if (kind === 'none') return;
    const mat = fabricFor(it);
    for (const side of [1, -1]) {
      const f = (v: THREE.Vector3) => (side > 0 ? v : mirror(v));
      if (kind === 'short') {
        const end = L.shoulder.clone().lerp(L.elbow, 0.5);
        add(seg(f(L.shoulder), f(end), b.armR + d + 0.004, b.armR + d * 0.9 + 0.006, mat, 'start'), `${name}.sleeve${side}`);
      } else {
        add(seg(f(L.shoulder.clone().add(V(-0.01 * b.s, 0.005))), f(L.elbow), b.armR + d, b.foreR + d + 0.004, mat, 'start'), `${name}.sleeveU${side}`);
        add(seg(f(L.elbow), f(L.wrist.clone().add(V(0, 0.012))), b.foreR + d + 0.004, b.wristR + d + 0.008, mat, 'none'), `${name}.sleeveL${side}`);
      }
    }
  };
  const collar = (it: Item, d: number, name: string, big = false) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(b.neckR + d + (big ? 0.03 : 0.012) * b.s, (big ? 0.018 : 0.01) * b.s, 10, 36), fabricFor(it));
    t.rotation.x = Math.PI / 2 - 0.25;
    t.scale.y = b.depth * 1.2;
    t.position.set(0, b.ys + 0.05 * b.s, 0.004);
    add(t, `${name}.collar`);
  };
  const neckTube = (it: Item, d: number, height: number, name: string) => add(seg(V(0, b.ys + 0.02 * b.s), V(0, b.ys + 0.02 * b.s + height), b.neckR + d + 0.012, b.neckR + d + 0.006, fabricFor(it), 'none'), `${name}.neck`);

  const base = get('base'), mid = get('mid'), jacket = get('jacket'), coat = get('coat'), bottom = get('bottom'), shoes = get('shoes');
  const tucked = !!base && /shirt_business|shirt_dress/.test(base.sub);

  if (bottom) {
    const mat = fabricFor(bottom);
    const fit = bottom.fit || (bottom.sub === 'jeans' ? 'straight' : 'regular');
    const wide = fit === 'wide' || fit === 'relaxed' ? 1 : fit === 'slim' ? -0.6 : 0;
    add(torsoShell(b, 0.012, b.crotch - 0.035, b.waist + 0.02, mat, { closeBottom: true }), 'bottom.pelvis');
    const shortLen = bottom.sub === 'shorts' || bottom.sub === 'swim';
    for (const side of [1, -1]) {
      const x = side * b.hipX;
      const top = legTop(x), knee = legKnee(x), ankle = legAnkle(x);
      const thigh = b.thighR + 0.016 + wide * 0.012, knr = b.kneeR + 0.022 + wide * 0.018, hem = b.ankleR + 0.03 + wide * 0.03;
      if (shortLen) {
        const end = top.clone().lerp(knee, bottom.sub === 'swim' ? 0.6 : 0.88);
        add(seg(top, end, thigh, thigh * 0.92, mat, 'start'), `bottom.leg${side}`);
      } else {
        add(seg(top, knee, thigh, knr, mat, 'start'), `bottom.thigh${side}`);
        add(seg(knee, V(ankle.x, ankle.y + 0.01), knr, hem, mat, 'none'), `bottom.shin${side}`);
      }
    }
  }
  if (bottom && (look.slots.belt) && (tucked || !mid)) {
    const belt = new THREE.Mesh(new THREE.TorusGeometry(torsoR(b, b.waist) + 0.022, 0.011 * b.s, 8, 48), fabricFor(byId.get(look.slots.belt!)));
    belt.rotation.x = Math.PI / 2; belt.scale.y = b.depth; belt.position.y = b.waist + 0.005;
    add(belt, 'belt');
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.035 * b.s, 0.025 * b.s, 0.006), metal());
    buckle.position.set(0, b.waist + 0.005, (torsoR(b, b.waist) + 0.03) * b.depth);
    add(buckle, 'belt.buckle');
  }
  if (base) {
    const kind = NO_SLEEVE.has(base.sub) ? 'none' : SHORT_SLEEVE.has(base.sub) ? 'short' : 'long';
    const from = tucked ? b.waist - 0.02 : base.sub === 'tee_oversized' ? b.crotch : b.hip - 0.035;
    const d = base.fit === 'oversized' ? 0.03 : base.fit === 'muscle' || base.fit === 'slim' ? 0.006 : 0.012;
    add(torsoShell(b, d, from, b.ys + 0.055 * b.s, fabricFor(base)), 'base');
    sleeves(base, Math.min(d, 0.008), kind, 'base');
    if (SHIRT_COLLAR.has(base.sub)) collar(base, d, 'base');
  }
  if (mid) {
    const vest = NO_SLEEVE.has(mid.sub);
    const open = OPEN_FRONT.has(mid.sub);
    add(torsoShell(b, 0.026, b.hip - 0.05, b.ys + 0.058 * b.s, fabricFor(mid), { gap: open ? 0.5 : 0 }), 'mid');
    sleeves(mid, 0.014, vest ? 'none' : 'long', 'mid');
    if (mid.sub === 'turtleneck') neckTube(mid, 0.012, 0.085 * b.s, 'mid');
    if (mid.sub === 'mockneck') neckTube(mid, 0.012, 0.05 * b.s, 'mid');
    if (mid.sub === 'hoodie' || mid.sub === 'zip_hoodie') {
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.11 * b.s, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), fabricFor(mid));
      hood.rotation.x = Math.PI * 0.75; hood.position.set(0, b.ys + 0.06 * b.s, -0.07 * b.s);
      add(hood, 'mid.hood');
    }
    if (SHIRT_COLLAR.has(mid.sub)) collar(mid, 0.026, 'mid');
  }
  if (jacket) {
    const d = jacket.sub === 'blazer' || jacket.sub === 'sport_coat' ? 0.042 : 0.048;
    const from = jacket.sub === 'blazer' || jacket.sub === 'sport_coat' ? b.crotch - 0.01 : b.hip - 0.06;
    add(torsoShell(b, d, from, b.ys + 0.06 * b.s, fabricFor(jacket), { gap: OPEN_FRONT.has(jacket.sub) ? 0.62 : 0 }), 'jacket');
    sleeves(jacket, 0.022, 'long', 'jacket');
    collar(jacket, d, 'jacket', true);
  }
  if (coat) {
    const d = 0.064 + (jacket ? 0.014 : 0);
    const len = coat.sub === 'down_jacket' ? b.hip - 0.08 : coat.sub === 'trench' ? b.knee - 0.05 : b.knee + 0.02;
    const mat = fabricFor(coat);
    add(torsoShell(b, d, Math.max(len, b.crotch - 0.02), b.ys + 0.065 * b.s, mat, { gap: coat.sub === 'down_jacket' ? 0 : 0.5 }), 'coat');
    if (len < b.crotch - 0.02) {
      const top = torsoR(b, b.crotch) + d + 0.02;
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(top, top + 0.05 * b.s, b.crotch - len, 48, 1, true, 0.25, Math.PI * 2 - 0.5), mat);
      skirt.position.y = (b.crotch + len) / 2; skirt.scale.z = 0.8;
      add(skirt, 'coat.skirt');
    }
    sleeves(coat, jacket ? 0.036 : 0.03, 'long', 'coat');
    collar(coat, d, 'coat', true);
  }
  if (shoes) {
    const mat = fabricFor(shoes);
    const sh = SUB[shoes.sub]?.shape;
    for (const side of [1, -1]) {
      const x = side * b.hipX * 1.04;
      if (sh === 'sneaker') {
        add(capsuleFoot(b, x, mat, 0.2, 0.068, 0.052), `shoes.upper${side}`);
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.105 * b.s, 0.03 * b.s, 0.31 * b.s), physical(shoes.colors[0] === 'black' ? '#1b1b1b' : '#f4f1ea', 0.7));
        sole.position.set(x, 0.015 * b.s, 0.06 * b.s);
        add(sole, `shoes.sole${side}`);
      } else {
        add(capsuleFoot(b, x, mat, 0.21, 0.055, 0.047), `shoes.upper${side}`);
        if (sh === 'boot') add(seg(V(x, 0.03), V(x, b.ankle + 0.12 * b.s), b.ankleR + 0.03, b.ankleR + 0.026, mat, 'none'), `shoes.shaft${side}`);
      }
    }
  } else {
    // bare feet stay
  }
  const scarf = get('scarf');
  if (scarf) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(b.neckR + 0.04 * b.s, 0.028 * b.s, 12, 36), fabricFor(scarf));
    t.rotation.x = Math.PI / 2 - 0.2; t.scale.y = b.depth * 1.3; t.position.set(0, b.ys + 0.06 * b.s, 0.01);
    add(t, 'scarf');
    add(seg(V(0.03, b.ys + 0.03, (b.chestR + 0.08) * b.depth), V(0.04, b.chest - 0.05, (b.chestR + 0.09) * b.depth), 0.03 * b.s, 0.028 * b.s, fabricFor(scarf)), 'scarf.end');
  }
  const neck = get('neck');
  const coveredNeck = !!mid && !OPEN_FRONT.has(mid.sub);
  if (neck && look.necklaceVisible !== false && !coveredNeck) {
    const zFront = (y: number) => (torsoR(b, y) + (base ? 0.018 : 0.006)) * b.depth + 0.004;
    const yTop = b.ys + 0.04 * b.s, yLow = b.chest + 0.06 * b.s;
    const curve = new THREE.CatmullRomCurve3([V(-0.05 * b.s, yTop, 0.02), V(-0.035 * b.s, (yTop + yLow) / 2, zFront((yTop + yLow) / 2)), V(0, yLow, zFront(yLow)), V(0.035 * b.s, (yTop + yLow) / 2, zFront((yTop + yLow) / 2)), V(0.05 * b.s, yTop, 0.02)]);
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.0016 * b.s, 6), metal(neck)), 'neck.chain');
    if (neck.sub === 'cross_necklace') {
      const m = metal(neck), z = zFront(yLow) + 0.004;
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.008 * b.s, 0.042 * b.s, 0.004), m); v.position.set(0, yLow - 0.024 * b.s, z);
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.026 * b.s, 0.008 * b.s, 0.004), m); h.position.set(0, yLow - 0.014 * b.s, z);
      add(v, 'neck.cross'); add(h, 'neck.cross2');
    }
  }
  const wrist = get('wrist');
  if (wrist) {
    const sleeveCover = !!(coat || jacket || mid || (base && !SHORT_SLEEVE.has(base.sub) && !NO_SLEEVE.has(base.sub)));
    const pos = L.wrist.clone().add(V(0, 0.022 * b.s));
    const dir = L.wrist.clone().sub(L.elbow).normalize();
    const g = new THREE.Group();
    const r = b.wristR + (sleeveCover ? 0.014 : 0.004);
    if (wrist.group === 'watch') {
      g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.006 * b.s, 8, 32), wrist.watch?.strapMaterial === 'leather' ? physical(colorHex(wrist.watch?.strapColor === 'black' ? 'black' : 'brown'), 0.5) : metal(wrist)));
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.019 * b.s, 0.019 * b.s, 0.008, 28), metal(wrist));
      face.rotation.z = Math.PI / 2; face.position.x = r; g.add(face);
      const dial = new THREE.Mesh(new THREE.CircleGeometry(0.015 * b.s, 28), new THREE.MeshStandardMaterial({ color: '#1d2333', roughness: 0.3 }));
      dial.rotation.y = Math.PI / 2; dial.position.x = r + 0.0045; g.add(dial);
    } else {
      g.add(new THREE.Mesh(new THREE.TorusGeometry(r, (wrist.jewelry?.widthMm ?? 3) / 2000 * 1.2, 8, 40), metal(wrist)));
    }
    g.position.copy(pos);
    g.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
    add(g, 'wrist');
  }
  const hat = get('head');
  if (hat) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.088 * b.s, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), fabricFor(hat));
    cap.scale.set(1, hat.sub === 'beanie' ? 1.05 : 0.7, 1.08);
    cap.position.set(0, b.headY + 0.03 * b.s, 0.006);
    add(cap, 'head.hat');
    if (hat.sub === 'cap') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * b.s, 0.06 * b.s, 0.006, 24, 1, false, -Math.PI / 2, Math.PI), fabricFor(hat));
      brim.position.set(0, b.headY + 0.032 * b.s, 0.075 * b.s);
      add(brim, 'head.brim');
    }
  }
  const eyes = get('eyes');
  if (eyes) {
    const glass = new THREE.MeshPhysicalMaterial({ color: '#111', roughness: 0.1, clearcoat: 1 });
    for (const side of [1, -1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * b.s, 0.02 * b.s, 0.004, 24), glass); l.rotation.x = Math.PI / 2; l.position.set(side * 0.03 * b.s, b.headY + 0.012 * b.s, 0.088 * b.s); add(l, `eyes${side}`); }
  }
  return root;
}

export function disposeGroup(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (Array.isArray(m.material) ? m.material : [m.material]).forEach((mt) => mt.dispose());
    }
  });
}
