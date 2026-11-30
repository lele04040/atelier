// Own flat-lay silhouettes (no third-party art). Tinted with the item's colour until a photo exists.
import type { Shape } from '../lib/taxonomy';
import { COLOR } from '../lib/colors';

const TOP = 'M30 18 L42 14 Q50 20 58 14 L70 18';
const LS = `${TOP} L84 40 L88 78 L80 80 L72 46 L70 86 L30 86 L28 46 L20 80 L12 78 L16 40 Z`;
const COAT = 'M36 8 L44 6 L50 14 L56 6 L64 8 L76 18 L82 70 L76 72 L72 44 L72 94 L28 94 L28 44 L24 72 L18 70 L24 18 Z';
const JACKET = 'M36 12 L44 10 L50 18 L56 10 L64 12 L76 22 L84 70 L76 72 L72 46 L72 82 L28 82 L28 46 L24 72 L16 70 L24 22 Z';

const P: Record<Shape, { fill: string[]; line?: string[] }> = {
  tee: { fill: [`${TOP} L86 32 L77 42 L70 37 L70 86 L30 86 L30 37 L23 42 L14 32 Z`] },
  tank: { fill: ['M36 14 L42 14 Q50 26 58 14 L64 14 L66 30 Q70 40 70 50 L70 86 L30 86 L30 50 Q30 40 34 30 Z'] },
  polo: { fill: [`${TOP} L86 32 L77 42 L70 37 L70 86 L30 86 L30 37 L23 42 L14 32 Z`], line: ['M42 14 L46 26 L50 20 L54 26 L58 14', 'M50 20 L50 36'] },
  longsleeve: { fill: [LS] },
  shirt: { fill: [LS], line: ['M42 14 L50 24 L58 14', 'M50 24 L50 86', 'M47 34 h0.1 M47 48 h0.1 M47 62 h0.1'] },
  knit: { fill: [LS], line: ['M31 80 L69 80', 'M42 15 Q50 23 58 15'] },
  turtleneck: { fill: [LS, 'M41 4 L59 4 L59 18 Q50 22 41 18 Z'], line: ['M31 80 L69 80', 'M41 9 L59 9'] },
  hoodie: { fill: [LS, 'M37 17 Q50 -2 63 17 Q50 26 37 17 Z'], line: ['M38 60 L62 60 L66 74 L34 74 Z', 'M46 22 L45 36 M54 22 L55 36'] },
  cardigan: { fill: [LS], line: ['M42 14 L50 42 L58 14', 'M50 42 L50 86', 'M52 50 h0.1 M52 62 h0.1 M52 74 h0.1'] },
  vest: { fill: ['M34 14 L42 14 L50 36 L58 14 L66 14 L70 30 L70 86 L30 86 L30 30 Z'], line: ['M50 36 L50 86'] },
  trousers: { fill: ['M32 8 L68 8 L72 92 L56 92 L50 32 L44 92 L28 92 Z'], line: ['M32 14 L68 14', 'M40 14 L41 26'] },
  jeans: { fill: ['M32 8 L68 8 L72 92 L56 92 L50 32 L44 92 L28 92 Z'], line: ['M32 14 L68 14', 'M34 14 Q38 24 46 22', 'M66 14 Q62 24 54 22'] },
  shorts: { fill: ['M30 20 L70 20 L74 62 L54 62 L50 38 L46 62 L26 62 Z'], line: ['M30 26 L70 26'] },
  coat: { fill: [COAT], line: ['M44 6 L50 32 L56 6', 'M50 32 L50 94', 'M45 50 h0.1 M45 64 h0.1'] },
  jacket: { fill: [JACKET], line: ['M50 18 L50 82', 'M44 10 L50 18 L56 10', 'M31 66 L42 66 M58 66 L69 66'] },
  blazer: { fill: [JACKET], line: ['M44 10 L50 44 L56 10', 'M50 44 L50 82', 'M48 54 h0.1 M48 64 h0.1', 'M58 32 L66 32'] },
  puffer: { fill: [JACKET], line: ['M28 34 L72 34', 'M28 48 L72 48', 'M28 62 L72 62', 'M50 18 L50 82'] },
  sneaker: { fill: ['M8 64 Q10 48 26 46 L44 40 Q52 38 58 46 L80 54 Q93 58 93 67 L93 73 L8 73 Z'], line: ['M8 67 L93 67', 'M40 46 L46 56 M48 44 L54 54'] },
  boot: { fill: ['M28 12 L54 12 L56 50 L82 58 Q93 62 93 70 L93 78 L28 78 Z'], line: ['M28 72 L93 72', 'M54 16 L54 48'] },
  loafer: { fill: ['M8 64 Q12 52 30 50 L60 48 Q86 52 93 62 L93 70 L8 70 Z'], line: ['M36 53 Q48 60 60 52', 'M8 66 L93 66'] },
  sandal: { fill: ['M10 66 Q12 58 30 58 L80 58 Q92 60 92 66 Q90 72 80 72 L30 72 Q12 72 10 66 Z'], line: ['M38 58 Q46 44 56 58', 'M60 58 Q66 48 74 58'] },
  necklace: { fill: ['M47 60 A3 3 0 1 0 53 60 A3 3 0 1 0 47 60 Z'], line: ['M22 12 Q50 74 78 12'] },
  bracelet: { fill: [], line: ['M20 50 A30 16 0 1 0 80 50 A30 16 0 1 0 20 50', 'M24 56 h0.1 M34 63 h0.1 M46 66 h0.1 M58 65 h0.1 M70 61 h0.1'] },
  ring: { fill: ['M44 22 L56 22 L53 30 L47 30 Z'], line: ['M30 58 A20 20 0 1 0 70 58 A20 20 0 1 0 30 58'] },
  watch: { fill: ['M42 6 L58 6 L58 34 L42 34 Z', 'M42 66 L58 66 L58 94 L42 94 Z', 'M32 50 A18 18 0 1 0 68 50 A18 18 0 1 0 32 50 Z'], line: ['M50 50 L50 40 M50 50 L57 54'] },
  belt: { fill: ['M6 42 L80 42 L80 58 L6 58 Z', 'M80 38 L94 38 L94 62 L80 62 Z'], line: ['M84 50 L90 50'] },
  scarf: { fill: ['M30 8 L56 8 L60 70 L46 70 L44 28 L40 92 L26 92 Z'], line: ['M26 92 l0 4 M30 92 l0 4 M34 92 l0 4 M38 92 l0 4'] },
  sunglasses: { fill: ['M8 40 L44 40 Q44 64 26 64 Q8 64 8 40 Z', 'M56 40 L92 40 Q92 64 74 64 Q56 64 56 40 Z'], line: ['M44 44 Q50 38 56 44'] },
  bag: { fill: ['M16 36 L84 36 L80 88 L20 88 Z'], line: ['M34 36 Q34 12 50 12 Q66 12 66 36'] },
  cap: { fill: ['M18 58 Q18 24 50 24 Q82 24 82 58 Z', 'M50 58 L94 58 Q94 68 76 68 L50 68 Z'], line: ['M50 24 L50 58'] },
  beanie: { fill: ['M20 64 Q20 18 50 18 Q80 18 80 64 Z', 'M18 60 L82 60 L82 78 L18 78 Z'], line: [] },
  tie: { fill: ['M42 8 L58 8 L54 20 L62 76 L50 92 L38 76 L46 20 Z'] },
  socks: { fill: ['M36 6 L58 6 L58 60 L82 74 Q90 82 80 90 L44 90 Q34 88 36 74 Z'], line: ['M36 14 L58 14'] },
  gloves: { fill: ['M30 92 L30 40 L34 20 L40 20 L42 36 L46 14 L52 14 L52 36 L56 18 L62 18 L62 40 L68 30 L74 34 L68 60 L70 92 Z'] },
  wallet: { fill: ['M14 28 L86 28 L86 76 L14 76 Z'], line: ['M14 40 L86 40', 'M70 52 L86 52 L86 64 L70 64'] },
  bottle: { fill: ['M42 6 L58 6 L58 22 L42 22 Z', 'M26 30 Q26 24 32 24 L68 24 Q74 24 74 30 L74 88 Q74 94 68 94 L32 94 Q26 94 26 88 Z'], line: ['M36 50 L64 50 L64 66 L36 66 Z'] },
  deo: { fill: ['M36 6 L64 6 L64 24 L36 24 Z', 'M34 24 L66 24 L66 92 Q66 96 62 96 L38 96 Q34 96 34 92 Z'], line: ['M40 46 L60 46'] },
  spray: { fill: ['M44 4 L56 4 L56 14 L44 14 Z', 'M36 14 L64 14 L64 24 L36 24 Z', 'M32 24 L68 24 L68 94 L32 94 Z'], line: ['M38 50 L62 50'] },
  tube: { fill: ['M30 8 L70 8 L64 80 L36 80 Z', 'M40 80 L60 80 L60 94 L40 94 Z'], line: ['M38 30 L62 30'] },
  jar: { fill: ['M24 30 L76 30 L76 40 L24 40 Z', 'M26 40 L74 40 L72 86 Q72 92 66 92 L34 92 Q28 92 28 86 Z'], line: ['M34 58 L66 58'] },
  dropper: { fill: ['M44 4 Q50 0 56 4 L56 20 L44 20 Z', 'M40 20 L60 20 L60 30 L40 30 Z', 'M32 34 Q32 30 36 30 L64 30 Q68 30 68 34 L68 90 Q68 94 64 94 L36 94 Q32 94 32 90 Z'], line: ['M38 56 L62 56'] },
};

export function Garment({ shape, color, cross, className }: { shape: Shape; color?: string; cross?: boolean; className?: string }) {
  const c = COLOR[color || ''];
  const fill = c?.hex ?? '#b9b4aa';
  const light = (c?.light ?? 0.5) > 0.8;
  const stroke = light ? '#a9a398' : 'rgba(0,0,0,0.28)';
  const lineColor = light ? '#a9a398' : (c?.light ?? 0.5) < 0.3 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.3)';
  const def = P[shape] ?? P.tee;
  const metal = shape === 'necklace' || shape === 'bracelet' || shape === 'ring';
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {def.fill.map((d, i) => <path key={i} d={d} fill={fill} stroke={stroke} strokeWidth={1} strokeLinejoin="round" />)}
      {(def.line || []).map((d, i) => <path key={`l${i}`} d={d} fill="none" stroke={metal ? fill : lineColor} strokeWidth={metal ? 2.6 : 1.4} strokeLinecap="round" strokeLinejoin="round" style={metal ? { filter: 'drop-shadow(0 0 0.5px rgba(0,0,0,.45))' } : undefined} />)}
      {cross && <path d="M50 50 L50 82 M41 60 L59 60" stroke={fill} strokeWidth={4.5} strokeLinecap="square" style={{ filter: 'drop-shadow(0 0 0.6px rgba(0,0,0,.5))' }} />}
    </svg>
  );
}
