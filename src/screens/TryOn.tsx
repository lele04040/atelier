import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useLiveQuery } from 'dexie-react-hooks';
import { Camera, Download, SlidersHorizontal, RotateCw, ImagePlus, Eye, EyeOff, ArrowUp, Activity, Square } from 'lucide-react';
import { useEngineBase } from '../lib/hooks';
import { useSetting } from '../lib/settings';
import { db, today, setSetting, saveImage } from '../lib/db';
import type { Item, Slot } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { generate, evaluate, seedFrom, grade, SLOT_LABEL, type Look } from '../engine/outfit';
import { buildFigure, disposeGroup, applyPose, resetPose, SKINS, DEFAULT_AVATAR, type AvatarParams, type Build, type Rig } from '../three/figure';
import { prepareImage } from '../lib/image';
import { deliverFile } from '../lib/backup';
import { Button, Chip, ChipRow, Empty, Field, Page, Section, Segmented, Sheet, cx } from '../ui/kit';
import { ItemImage, useImageUrl } from '../ui/media';
import { go, useRoute } from '../lib/router';

const WEAR_SLOTS: Slot[] = ['base', 'mid', 'jacket', 'coat', 'bottom', 'shoes', 'neck', 'wrist', 'belt', 'scarf', 'head', 'eyes'];

export default function TryOn() {
  const route = useRoute();
  const base = useEngineBase();
  const { items, profile, learned, recent } = base;
  const stored = useSetting<Partial<AvatarParams>>('avatar', {});
  const avatar: AvatarParams = { ...DEFAULT_AVATAR, heightCm: profile.heightCm ?? DEFAULT_AVATAR.heightCm, build: /sport|athlet/i.test(profile.build ?? 'sportlich') ? 'athletic' : DEFAULT_AVATAR.build, ...stored };
  const [mode, setMode] = useState<'3d' | 'photo'>('3d');
  const [slots, setSlots] = useState<Partial<Record<Slot, string>> | null>(null);
  const [source, setSource] = useState('today');
  const [picking, setPicking] = useState<Slot | null>(null);
  const [tune, setTune] = useState(false);
  const favLooks = useLiveQuery(() => db.outfits.filter((o) => !!o.favorite && o.kind !== 'combo').toArray(), []) ?? [];

  const wx = base.ctxFor('daily');
  const ctx = { items, profile, learned, occasion: 'daily', weather: wx, recent, favoriteCombos: base.favoriteCombos };
  const todayLook = useMemo(() => (items.length ? generate({ ...ctx, seed: seedFrom(today() + 'daily'), count: 1 }).looks[0] : undefined), [items, wx?.feels]);

  // initial look: ?ids=a,b,c from a look card, else today's look
  useEffect(() => {
    if (slots) return;
    const ids = route.query.get('ids');
    if (ids) {
      const s: Partial<Record<Slot, string>> = {};
      for (const id of ids.split(',')) { const it = items.find((i) => i.id === id); const sl = it ? SUB[it.sub]?.slot : undefined; if (it && sl && WEAR_SLOTS.includes(sl)) s[sl] = id; }
      if (Object.keys(s).length) { setSlots(s); setSource('link'); }
    } else if (todayLook) setSlots(todayLook.slots);
  }, [items, todayLook]);

  const look: Look | null = slots && slots.bottom && (slots.base || slots.mid) && slots.shoes ? evaluate(slots, ctx, { autoAccessories: false, autoScent: false }) : null;
  const worn = slots ?? {};

  if (!items.length) return <Page kicker="Simulation" title="Anprobe"><Empty title="Erst ein paar Teile" text="Sobald Oberteil, Hose und Schuhe erfasst sind, ziehst du sie hier deiner 3D-Figur an." action={<Button onClick={() => go('/scan')}>Teile scannen</Button>} /></Page>;

  return (
    <Page kicker="Simulation" title="Anprobe" action={<button onClick={() => setTune(true)} className="press grid h-10 w-10 place-items-center rounded-full border border-line" aria-label="Figur anpassen"><SlidersHorizontal size={17} /></button>}>
      <Segmented value={mode} onChange={setMode} options={[{ id: '3d', label: '3D-Figur' }, { id: 'photo', label: 'Auf meinem Foto' }]} />
      <ChipRow className="mt-4">
        {todayLook && <Chip active={source === 'today'} onClick={() => { setSlots(todayLook.slots); setSource('today'); }}>Look des Tages</Chip>}
        {favLooks.map((o) => <Chip key={o.id} active={source === o.id} onClick={() => { setSlots(o.slots); setSource(o.id); }}>♥ {o.name}</Chip>)}
      </ChipRow>

      <div className="mt-4">
        {mode === '3d' ? <Stage3D avatar={avatar} slots={worn} necklaceVisible={look?.necklace?.visible ?? true} items={items} /> : <PhotoTryOn slots={worn} items={items} />}
      </div>
      {look && look.score > 0 && <div className="mt-3 flex items-baseline justify-between"><span className="font-serif text-xl">{look.title}</span><span className="font-serif text-xl text-good">{grade(look.score)}<span className="text-sm text-muted">/10</span></span></div>}
      {look && look.score === 0 && look.warnings.length > 0 && <p className="t-small mt-3 text-warn">{look.warnings.join(', ')}.</p>}
      <p className="t-small mt-1 text-faint">Simulation für Farben, Schichten und Proportionen. Die echte Passform zeigt sie nicht.</p>

      <Section title="Teile tauschen">
        <div className="grid grid-cols-3 gap-2">
          {WEAR_SLOTS.filter((s) => ['base', 'mid', 'jacket', 'coat', 'bottom', 'shoes'].includes(s) || worn[s]).map((s) => {
            const it = items.find((i) => i.id === worn[s]);
            return (
              <button key={s} onClick={() => setPicking(s)} className={cx('press rounded-2xl border p-2 text-left', it ? 'border-line bg-surface' : 'border-dashed border-line')}>
                <div className="aspect-square rounded-xl bg-photo">{it ? <ItemImage item={it} className="h-full w-full p-1.5" /> : <div className="grid h-full place-items-center text-faint">+</div>}</div>
                <div className="t-label mt-1 text-[0.58rem] text-faint">{SLOT_LABEL[s]}</div>
                <div className="truncate text-[0.72rem]">{it?.name ?? 'Leer'}</div>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(['neck', 'wrist', 'belt', 'scarf', 'head', 'eyes'] as Slot[]).filter((s) => !worn[s] && items.some((i) => SUB[i.sub]?.slot === s)).map((s) => <Chip key={s} onClick={() => setPicking(s)}>+ {SLOT_LABEL[s]}</Chip>)}
        </div>
      </Section>

      <Sheet open={!!picking} onClose={() => setPicking(null)} title={picking ? `${SLOT_LABEL[picking]} wählen` : ''}>
        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => { const n = { ...worn }; delete n[picking!]; setSlots(n); setSource('custom'); setPicking(null); }} className="press grid aspect-square place-items-center rounded-2xl border border-line t-small text-muted">Ohne</button>
          {picking && items.filter((i) => SUB[i.sub]?.slot === picking && !['sold', 'archived', 'wishlist'].includes(i.status)).map((i) => (
            <button key={i.id} onClick={() => { setSlots(withRules(worn, picking, i, items)); setSource('custom'); setPicking(null); }} className={cx('press rounded-2xl border p-2 text-left', worn[picking] === i.id ? 'border-ink' : 'border-line')}>
              <div className="aspect-square rounded-xl bg-photo"><ItemImage item={i} className="h-full w-full p-1" /></div>
              <div className="mt-1 truncate text-[0.72rem]">{i.name}</div>
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet open={tune} onClose={() => setTune(false)} title="Deine Figur">
        <Field label={`Grösse ${avatar.heightCm} cm`}><input type="range" min={155} max={205} value={avatar.heightCm} onChange={(e) => setSetting('avatar', { ...stored, heightCm: Number(e.target.value) })} className="w-full accent-[var(--ink)]" /></Field>
        <div className="t-label mb-2 mt-5 text-muted">Statur</div>
        <div className="flex gap-2">{([['slim', 'Schlank'], ['athletic', 'Sportlich'], ['strong', 'Kräftig']] as [Build, string][]).map(([id, de]) => <Chip key={id} active={avatar.build === id} onClick={() => setSetting('avatar', { ...stored, build: id })}>{de}</Chip>)}</div>
        <div className="t-label mb-2 mt-5 text-muted">Hautton</div>
        <div className="flex flex-wrap gap-2">{SKINS.map((s) => (
          <button key={s.id} onClick={() => setSetting('avatar', { ...stored, skin: s.id })} className={cx('press flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-[0.8rem]', avatar.skin === s.id ? 'border-ink' : 'border-line')}>
            <span className="h-6 w-6 rounded-full border border-line" style={{ background: s.hex }} />{s.de}
          </button>
        ))}</div>
        <p className="t-small mt-5 text-muted">Bleibt nur auf deinem Gerät. Ein echtes 3D-Abbild von dir (Gesicht, genaue Masse) bauen wir später in Blender, dann lädt ATELIER es hier.</p>
      </Sheet>
    </Page>
  );
}

const TAILORED = new Set(['blazer', 'sport_coat']);
/** Keep picked combinations wearable: one main jacket, collar shirts not under turtlenecks. */
function withRules(worn: Partial<Record<Slot, string>>, slot: Slot, it: Item, items: Item[]) {
  const next = { ...worn, [slot]: it.id };
  const sub = (s: Slot) => items.find((x) => x.id === next[s])?.sub ?? '';
  if (slot === 'coat' && next.jacket && !TAILORED.has(sub('jacket'))) delete next.jacket;
  if (slot === 'jacket' && next.coat && !TAILORED.has(it.sub)) delete next.coat;
  return next;
}

// ---------------- 3D stage ----------------
function Stage3D({ avatar, slots, items, necklaceVisible }: { avatar: AvatarParams; slots: Partial<Record<Slot, string>>; items: Item[]; necklaceVisible: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const three = useRef<{ renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; controls: OrbitControls; figure?: THREE.Group } | null>(null);
  const [view, setView] = useState<'full' | 'upper' | 'feet'>('full');
  const [failed, setFailed] = useState(false);
  const [tracking, setTracking] = useState<'off' | 'loading' | 'on' | 'error'>('off');
  const [trackMsg, setTrackMsg] = useState('');
  const video = useRef<HTMLVideoElement>(null);
  const trk = useRef<{ stream?: MediaStream; lm?: any; raf?: number; last: number; on: boolean; seen: number }>({ last: 0, on: false, seen: 0 });

  const stopTracking = () => {
    const k = trk.current;
    k.on = false;
    if (k.raf) cancelAnimationFrame(k.raf);
    k.stream?.getTracks().forEach((x) => x.stop());
    try { k.lm?.close(); } catch { /* ignore */ }
    k.stream = undefined; k.lm = undefined;
    const f = three.current?.figure;
    if (f) { f.scale.x = 1; f.rotation.y = 0; resetPose(f.userData.rig as Rig); }
    setTracking('off');
  };
  const startTracking = async () => {
    const t = three.current;
    if (!t) return;
    setTracking('loading'); setTrackMsg('Bewegungserkennung lädt, beim ersten Mal ca. 20 MB');
    try {
      const vision: any = await import('@mediapipe/tasks-vision');
      setTrackMsg('Erkennung wird vorbereitet');
      const fileset = await vision.FilesetResolver.forVisionTasks(new URL('mediapipe', document.baseURI).href);
      const opts = (delegate: 'GPU' | 'CPU') => ({ baseOptions: { modelAssetPath: new URL('models/pose_landmarker_lite.task', document.baseURI).href, delegate }, runningMode: 'VIDEO', numPoses: 1 });
      const within = <T,>(pr: Promise<T>, ms: number) => Promise.race([pr, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
      let lm: any;
      try { lm = await within(vision.PoseLandmarker.createFromOptions(fileset, opts('GPU')), 20000); } catch { setTrackMsg('Erkennung startet ohne Grafikchip'); lm = await vision.PoseLandmarker.createFromOptions(fileset, opts('CPU')); }
      setTrackMsg('Kamera startet');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      const v = video.current!;
      v.srcObject = stream; await v.play();
      Object.assign(trk.current, { stream, lm, on: true, seen: 0 });
      t.controls.autoRotate = false;
      t.camera.position.set(0, (avatar.heightCm / 100) * 0.6, 4.2); t.controls.target.set(0, (avatar.heightCm / 100) * 0.52, 0);
      setTracking('on'); setTrackMsg('Stell dich 2 bis 3 Meter vor das Handy, ganzer Körper im Bild.');
      const loop = () => {
        const k = trk.current;
        if (!k.on) return;
        k.raf = requestAnimationFrame(loop);
        const now = performance.now();
        if (now - k.last < 33 || v.readyState < 2) return;
        k.last = now;
        const res = k.lm.detectForVideo(v, now);
        const wl = res?.worldLandmarks?.[0];
        const f = three.current?.figure;
        if (wl && f) {
          f.scale.x = -1; // mirror: your left stays on the left
          const yaw = applyPose(f.userData.rig as Rig, wl);
          f.rotation.y += (-yaw - f.rotation.y) * 0.3;
          if (!k.seen++) setTrackMsg('Erkannt. Beweg dich, die Figur macht mit.');
        }
      };
      loop();
    } catch (e: any) {
      stopTracking();
      setTracking('error');
      setTrackMsg(e?.name === 'NotAllowedError' ? 'Kamera nicht erlaubt. In den iPhone-Einstellungen freigeben.' : 'Bewegungserkennung nicht möglich auf diesem Gerät.');
    }
  };
  useEffect(() => () => stopTracking(), []);

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = 'none';
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    scene.add(new THREE.HemisphereLight('#fff8ee', '#b9b1a4', 0.7));
    const key = new THREE.DirectionalLight('#fff6ea', 2.4);
    key.position.set(2.2, 4.2, 3.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025;
    Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 2.4, bottom: -0.2, near: 0.5, far: 12 });
    scene.add(key);
    const rim = new THREE.DirectionalLight('#dfe8ff', 0.9); rim.position.set(-2.5, 3, -3); scene.add(rim);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.6, 64), new THREE.ShadowMaterial({ opacity: 0.16 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 30);
    camera.position.set(0.55, 1.12, 4.0);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.95, 0);
    Object.assign(controls, { enablePan: false, enableDamping: true, dampingFactor: 0.08, minDistance: 1.3, maxDistance: 7, minPolarAngle: 0.6, maxPolarAngle: 1.75 });
    controls.autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotateSpeed = 0.8;
    controls.addEventListener('start', () => { controls.autoRotate = false; });
    const size = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(size); ro.observe(el); size();
    let raf = 0;
    const loop = () => { raf = requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); };
    loop();
    three.current = { renderer, scene, camera, controls };
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      if (three.current?.figure) disposeGroup(three.current.figure);
      pmrem.dispose(); renderer.dispose(); el.removeChild(renderer.domElement); three.current = null;
    };
  }, []);

  useEffect(() => {
    const t = three.current;
    if (!t) return;
    if (t.figure) { t.scene.remove(t.figure); disposeGroup(t.figure); }
    t.figure = buildFigure(avatar, { slots, necklaceVisible }, items);
    if (trk.current.on) t.figure.scale.x = -1;
    t.scene.add(t.figure);
  }, [JSON.stringify(slots), avatar.heightCm, avatar.build, avatar.skin, necklaceVisible, items]);

  useEffect(() => {
    const t = three.current;
    if (!t) return;
    const H = avatar.heightCm / 100;
    const pos = { full: [0.55, H * 0.64, 4.0, H * 0.53], upper: [0.35, H * 0.8, 2.2, H * 0.74], feet: [0.4, 0.35, 1.9, 0.18] }[view];
    t.camera.position.set(pos[0], pos[1], pos[2]);
    t.controls.target.set(0, pos[3], 0);
  }, [view, avatar.heightCm]);

  const snapshot = async () => {
    const t = three.current;
    if (!t) return;
    t.renderer.render(t.scene, t.camera);
    const blob = await new Promise<Blob>((r) => t.renderer.domElement.toBlob((b) => r(b!), 'image/png'));
    await deliverFile(new Uint8Array(await blob.arrayBuffer()), `atelier-anprobe-${today()}.png`, 'image/png');
  };

  if (failed) return <Empty title="3D nicht verfügbar" text="Dein Browser unterstützt kein WebGL. Die Foto-Anprobe funktioniert trotzdem." />;
  return (
    <div>
      <div ref={host} className="relative aspect-[3/4] w-full overflow-hidden rounded-[24px] border border-line" style={{ background: 'radial-gradient(ellipse at 50% 35%, #fbf9f5 0%, #ebe6dd 70%, #e2ddd3 100%)' }}>
        <div className="pointer-events-none absolute left-4 top-3 z-10 wordmark text-[0.6rem] text-[#8d887f]">Atelier · Anprobe</div>
        <video ref={video} playsInline muted className={cx('absolute bottom-3 right-3 z-10 w-[26%] rounded-xl border border-white/70 object-cover shadow-lg', tracking === 'on' ? 'block' : 'hidden')} style={{ transform: 'scaleX(-1)', aspectRatio: '3 / 4' }} />
      </div>
      <div className="mt-3 flex items-center gap-2">
        {tracking === 'on' || tracking === 'loading'
          ? <Button size="sm" variant="secondary" icon={<Square size={14} />} onClick={stopTracking}>Stopp</Button>
          : <Button size="sm" icon={<Activity size={15} />} onClick={startTracking}>Mitbewegen</Button>}
        {trackMsg && <span className={cx('t-small', tracking === 'error' ? 'text-warn' : 'text-muted', tracking === 'loading' && 'loading')}>{trackMsg}</span>}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Chip active={view === 'full'} onClick={() => setView('full')}>Ganz</Chip>
        <Chip active={view === 'upper'} onClick={() => setView('upper')}>Oberkörper</Chip>
        <Chip active={view === 'feet'} onClick={() => setView('feet')}>Schuhe</Chip>
        <button onClick={() => { if (three.current) three.current.controls.autoRotate = !three.current.controls.autoRotate; }} className="press grid h-9 w-9 place-items-center rounded-full border border-line" aria-label="Drehen"><RotateCw size={15} /></button>
        <button onClick={snapshot} className="press grid h-9 w-9 place-items-center rounded-full border border-line" aria-label="Als Bild speichern"><Download size={15} /></button>
      </div>
      <p className="t-small mt-2 text-muted">Mit dem Finger drehen, mit zwei Fingern zoomen. „Mitbewegen“ erkennt deine Haltung über die Frontkamera. Das Kamerabild bleibt auf dem Handy und wird nicht gespeichert.</p>
    </div>
  );
}

// ---------------- photo try-on ----------------
interface Layer { id: string; slot: Slot; x: number; y: number; w: number; r: number; hidden?: boolean; z: number }
const DEFAULT_POS: Partial<Record<Slot, [number, number, number]>> = {
  coat: [50, 40, 50], jacket: [50, 37, 46], mid: [50, 33, 40], base: [50, 32, 38], bottom: [50, 66, 32], shoes: [50, 93, 30],
  neck: [50, 22, 10], wrist: [64, 52, 7], belt: [50, 49, 24], scarf: [50, 21, 22], head: [50, 6, 16], eyes: [50, 10, 12],
};

function PhotoTryOn({ slots, items }: { slots: Partial<Record<Slot, string>>; items: Item[] }) {
  const photoId = useSetting<string | null>('tryonPhoto', null);
  const url = useImageUrl(photoId ?? undefined);
  const box = useRef<HTMLDivElement>(null);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const drag = useRef<{ id: string; ox: number; oy: number } | null>(null);
  const byId = new Map(items.map((i) => [i.id, i]));

  useEffect(() => {
    const order: Slot[] = ['bottom', 'shoes', 'base', 'mid', 'belt', 'jacket', 'coat', 'scarf', 'neck', 'wrist', 'head', 'eyes'];
    setLayers(order.filter((s) => slots[s] && DEFAULT_POS[s]).map((s, z) => { const [x, y, w] = DEFAULT_POS[s]!; return { id: slots[s]!, slot: s, x, y, w, r: 0, z }; }));
  }, [JSON.stringify(slots)]);

  const upload = async (f: File) => { const p = await prepareImage(f); await setSetting('tryonPhoto', await saveImage(p.original, 'selfie', p.w, p.h)); };
  const selected = layers.find((l) => l.id === sel);
  const patch = (id: string, p: Partial<Layer>) => setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));

  const exportPng = async () => {
    if (!url || !box.current) return;
    const W = 1080, H = 1440;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d')!;
    const bg = new Image(); bg.src = url; await bg.decode();
    const k = Math.max(W / bg.naturalWidth, H / bg.naturalHeight);
    ctx.drawImage(bg, (W - bg.naturalWidth * k) / 2, (H - bg.naturalHeight * k) / 2, bg.naturalWidth * k, bg.naturalHeight * k);
    for (const l of [...layers].sort((a, b) => a.z - b.z)) {
      if (l.hidden) continue;
      const img = box.current.querySelector<HTMLImageElement>(`[data-layer="${l.id}"] img`);
      if (!img || !img.complete) continue;
      const w = (l.w / 100) * W, h = w * (img.naturalHeight / img.naturalWidth);
      ctx.save(); ctx.translate((l.x / 100) * W, (l.y / 100) * H); ctx.rotate((l.r * Math.PI) / 180);
      ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
    }
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
    await deliverFile(new Uint8Array(await blob.arrayBuffer()), `atelier-foto-anprobe-${today()}.png`, 'image/png');
  };

  if (!url) return (
    <label className="press card flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-3 p-6 text-center">
      <ImagePlus size={30} className="text-accent" />
      <span className="font-medium">Ganzkörperfoto wählen</span>
      <span className="t-small text-muted">Am besten frontal vor heller Wand, enge Kleidung. Deine freigestellten Kleiderfotos werden darübergelegt und lassen sich verschieben.</span>
      <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
    </label>
  );
  return (
    <div>
      <div ref={box} className="relative aspect-[3/4] w-full touch-none overflow-hidden rounded-[24px] border border-line bg-photo"
        onPointerMove={(e) => {
          const d = drag.current; if (!d || !box.current) return;
          const r = box.current.getBoundingClientRect();
          patch(d.id, { x: Math.max(0, Math.min(100, ((e.clientX - d.ox - r.left) / r.width) * 100)), y: Math.max(0, Math.min(100, ((e.clientY - d.oy - r.top) / r.height) * 100)) });
        }}
        onPointerUp={() => { drag.current = null; }}>
        <img src={url} alt="Dein Foto" className="absolute inset-0 h-full w-full object-cover" />
        {layers.map((l) => {
          const it = byId.get(l.id);
          if (!it || l.hidden) return null;
          return (
            <div key={l.id} data-layer={l.id}
              onPointerDown={(e) => {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                const r = box.current!.getBoundingClientRect();
                drag.current = { id: l.id, ox: e.clientX - (r.left + (l.x / 100) * r.width), oy: e.clientY - (r.top + (l.y / 100) * r.height) };
                setSel(l.id);
              }}
              className={cx('absolute cursor-grab', sel === l.id && 'outline outline-1 outline-offset-2 outline-white/80')}
              style={{ left: `${l.x}%`, top: `${l.y}%`, width: `${l.w}%`, transform: `translate(-50%,-50%) rotate(${l.r}deg)`, zIndex: l.z, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.25))' }}>
              <ItemImage item={it} prefer="cutout" className="pointer-events-none w-full" />
            </div>
          );
        })}
      </div>
      {selected ? (
        <div className="card mt-3 space-y-2 p-3">
          <div className="flex items-center justify-between"><span className="t-small font-medium">{byId.get(selected.id)?.name}</span>
            <div className="flex gap-1">
              <button onClick={() => patch(selected.id, { z: Math.max(...layers.map((x) => x.z)) + 1 })} className="press grid h-8 w-8 place-items-center rounded-full border border-line" aria-label="Nach vorne"><ArrowUp size={14} /></button>
              <button onClick={() => patch(selected.id, { hidden: true })} className="press grid h-8 w-8 place-items-center rounded-full border border-line" aria-label="Ausblenden"><EyeOff size={14} /></button>
            </div></div>
          <label className="t-small flex items-center gap-3">Grösse<input type="range" min={4} max={90} value={selected.w} onChange={(e) => patch(selected.id, { w: Number(e.target.value) })} className="flex-1 accent-[var(--ink)]" /></label>
          <label className="t-small flex items-center gap-3">Drehung<input type="range" min={-30} max={30} value={selected.r} onChange={(e) => patch(selected.id, { r: Number(e.target.value) })} className="flex-1 accent-[var(--ink)]" /></label>
        </div>
      ) : <p className="t-small mt-2 text-muted">Teil antippen und ziehen, dann Grösse und Drehung anpassen.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {layers.filter((l) => l.hidden).map((l) => <Chip key={l.id} onClick={() => patch(l.id, { hidden: false })}><Eye size={13} />{SLOT_LABEL[l.slot]}</Chip>)}
        <Button size="sm" icon={<Download size={15} />} onClick={exportPng}>Als Bild</Button>
        <label className="press inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[0.82rem]"><Camera size={15} />Anderes Foto<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
      </div>
      <p className="t-small mt-2 text-faint">Tipp: Kleider vorher freistellen (Garderobe → Teil → KI-Freistellen), dann wirkt es wie angezogen. Das Foto bleibt nur auf deinem Gerät.</p>
    </div>
  );
}
