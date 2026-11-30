import { describe, it, expect } from 'vitest';
import { buildFigure, bodyMetrics, DEFAULT_AVATAR } from '../src/three/figure';
import type { Item } from '../src/lib/types';

const mk = (id: string, sub: string, group: any, colors: string[], extra: Partial<Item> = {}): Item => ({ id, sub, group, name: id, colors, status: 'available', wearCount: 0, createdAt: 0, updatedAt: 0, ...extra });
const items = [
  mk('t', 'turtleneck', 'knit', ['black'], { material: 'Merino' }), mk('tee', 'tee', 'tops', ['white']), mk('c', 'wool_coat', 'outer', ['anthracite']),
  mk('p', 'suit_trousers', 'bottoms', ['black'], { fit: 'straight' }), mk('s', 'sneaker_minimal', 'shoes', ['white']),
  mk('n', 'cross_necklace', 'jewelry', ['silver']), mk('w', 'tennis_bracelet', 'jewelry', ['silver']),
];
const names = (g: any) => { const out: string[] = []; g.traverse((o: any) => o.name && out.push(o.name)); return out; };

describe('3D try-on figure', () => {
  it('scales with height and build', () => {
    expect(bodyMetrics({ ...DEFAULT_AVATAR, heightCm: 175 }).H).toBeCloseTo(1.75);
    expect(bodyMetrics({ ...DEFAULT_AVATAR, build: 'strong' }).sx).toBeGreaterThan(bodyMetrics({ ...DEFAULT_AVATAR, build: 'slim' }).sx);
  });
  it('dresses every worn layer and hides the necklace under a turtleneck', () => {
    const g = buildFigure(DEFAULT_AVATAR, { slots: { base: 'tee', mid: 't', coat: 'c', bottom: 'p', shoes: 's', neck: 'n', wrist: 'w' }, necklaceVisible: false }, items);
    const n = names(g);
    for (const part of ['body.head', 'base', 'mid', 'mid.neck', 'coat', 'coat.skirt', 'bottom.pelvis', 'shoes.upper1', 'wrist']) expect(n).toContain(part);
    expect(n).not.toContain('neck.chain');
    const g2 = buildFigure(DEFAULT_AVATAR, { slots: { base: 'tee', bottom: 'p', shoes: 's', neck: 'n' }, necklaceVisible: true }, items);
    expect(names(g2)).toEqual(expect.arrayContaining(['neck.chain', 'neck.cross']));
  });
});

describe('live movement', () => {
  it('retargets a raised arm and keeps bone lengths', async () => {
    const { buildFigure: bf, applyPose, resetPose } = await import('../src/three/figure');
    const g = bf(DEFAULT_AVATAR, { slots: { base: 'tee', bottom: 'p', shoes: 's', wrist: 'w' } }, items);
    const rig = g.userData.rig;
    const restUpper = rig.rest.lElbow.distanceTo(rig.rest.lShoulder);
    // synthetic world landmarks (MediaPipe: y down), person's left arm raised sideways
    const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 }));
    const set = (i: number, x: number, y: number) => { lm[i] = { x, y, z: 0, visibility: 1 }; };
    set(11, 0.2, -0.5); set(12, -0.2, -0.5); set(13, 0.45, -0.55); set(15, 0.7, -0.6); set(19, 0.78, -0.6);
    set(14, -0.22, -0.25); set(16, -0.24, 0); set(20, -0.24, 0.08);
    set(23, 0.1, 0); set(24, -0.1, 0); set(25, 0.1, 0.45); set(26, -0.1, 0.45); set(27, 0.1, 0.85); set(28, -0.1, 0.85);
    for (let k = 0; k < 20; k++) applyPose(rig, lm);
    expect(rig.joints.lWrist.y).toBeGreaterThan(rig.joints.lShoulder.y - 0.05); // arm is up, not hanging
    expect(rig.joints.lWrist.x).toBeGreaterThan(rig.rest.lWrist.x + 0.2);
    expect(rig.joints.lElbow.distanceTo(rig.joints.lShoulder)).toBeCloseTo(restUpper, 5);
    resetPose(rig);
    expect(rig.joints.lWrist.distanceTo(rig.rest.lWrist)).toBeLessThan(1e-9);
  });
});
