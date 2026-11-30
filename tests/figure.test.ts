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
