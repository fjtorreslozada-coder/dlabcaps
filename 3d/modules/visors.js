// MODULE: visors. Any visor fits any crown.
import { mergeGeometries, V, normalAt, base, range, grid, flip, stitches, clamp } from '../capkit.js';
const { abs, pow, sign, sin, cos, PI, max, min } = Math;
import { TILE } from './fabrics.js';
/* start: where it begins on the crown, in radians. reach: how far past the crown it goes, about 7 cm of visor. half: half its width. square: 2 = round edge, 3 = squarer. lift: height at the centre of its edge. drop: how far its corners fall. rise, end: how far it pushes the front of the crown up, and to where */
export const VISORS = {
  curved: { es: 'Curva', start: 1.32, reach: 6.76, half: 8.75, square: 2.45, lift: -0.1, drop: 2, rise: 1.7, end: 80 },
  relaxed: { es: 'Curva suave', start: 1.32, reach: 6.74, half: 8.75, square: 2.4, lift: -0.1, drop: 2.1, rise: 1.8, end: 80 },
  sport: { es: 'Running', start: 1.3, reach: 6.78, half: 8.75, square: 2.8, lift: -0.05, drop: 1.9, rise: 1.7, end: 80 },
  flat: { es: 'Plana', start: 1.16, reach: 6.94, half: 8.75, square: 2.8, lift: -0.15, drop: 0, rise: 0.8, end: 74 },
  square: { es: 'Plana cuadrada', start: 1.16, reach: 6.92, half: 8.75, square: 3, lift: -0.15, drop: 0, rise: 0.9, end: 74 },
};

export function visor(k) {
  const { Z, L, base, cap, fab, solidMat, add } = k;
  const { start: TH, reach: REACH, half: XW, square: SQ, lift: LIFT, drop: DROP } = Z.visor, I1 = base(TH), TIP = L + REACH, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  let visorBits = [];
  const brimRaw = (s, t) => { const i = base(s * TH), al = s * PI / 2, ex = 2 / SQ, X = XW + (I1.x - XW) * pow(abs(sin(al)), 12), x = X * sign(s) * pow(abs(sin(al)), ex), z = I1.z + (TIP - I1.z) * pow(max(0, cos(al)), ex), far = smooth(cos(al) * 2.4), n = normalAt(i).setY(0).normalize(), yo = I1.y + (LIFT - DROP * pow(x / XW, 2) - I1.y) * far; return V(i.x + (x - i.x) * t - n.x * 0.15 * (1 - t), i.y + 0.05 + (yo - i.y) * pow(max(0, t), 1.1), i.z + (z - i.z) * t - n.z * 0.15 * (1 - t)); };
  const len = s => brimRaw(s, 1).distanceTo(brimRaw(s, 0));
  const brimAt = (s, t, h) => { const d = 0.004, q = s > 0 ? -1 : 1, ds = brimRaw(s + q * d, t).sub(brimRaw(s, t)).multiplyScalar(q), dt = brimRaw(s, t + d).sub(brimRaw(s, t - d)), n = dt.cross(ds).normalize(); return { p: brimRaw(s, t).addScaledVector(n, h), N: n }; };
  const sOf = u => 0.975 * sin((u * 2 - 1) * PI / 2), uvB = (s, t) => { const r = brimRaw(s, t); return [r.x / TILE, -r.z / TILE]; };
  function draw() {
    visorBits.forEach(x => { cap.remove(x); x.geometry.dispose(); }); visorBits = [];
    const sheet = (h, up) => { const g = grid(120, 28, (u, v) => { const s = sOf(u), t = v * (1 - min(0.5, 0.28 / len(s))); return { p: brimAt(s, t, h).p, uv: uvB(s, t) }; }); return up ? flip(g) : g; };
    const roll = pr => flip(grid(160, pr.length - 1, (u, v) => { const s = sOf(u), [a, h] = pr[Math.round(v * (pr.length - 1))], l = len(s), k = min(1, l / 0.8), t = max(0.02, 1 - a * k / l); return { p: brimAt(s, t, h).p, uv: uvB(s, t) }; }));
    const v = add(mergeGeometries([sheet(0.16, true), roll([[0.28, 0.16], [0.12, 0.155], [0.02, 0.12], [-0.03, 0.04], [-0.03, -0.04], [0.0, -0.1]])]), vm, 'Visor_top', 'visor'), w = add(mergeGeometries([sheet(-0.18, false), roll([[0.0, -0.09], [0.03, -0.14], [0.12, -0.175], [0.28, -0.18]])]), um, 'Visor_under', 'under');
    if (Z.bind) visorBits.push(add(roll([[0.5, 0.17], [0.47, 0.21], [0.25, 0.225], [0.06, 0.2], [-0.07, 0.1], [-0.08, -0.12], [0.06, -0.22], [0.25, -0.245], [0.47, -0.23], [0.5, -0.19]]), fab('bind'), 'Visor_binding', 'bind'));
    const rows = h => [0.6, 1.15, 1.7, 2.25, 2.8, 3.35].flatMap(q => { const P = range(420, t => { const s = sOf(t), l = len(s); return q < l * 0.88 ? { s, t: 1 - q / l, p: brimRaw(s, 1 - q / l) } : null; }).filter(Boolean), out = []; let a = 0; for (let i = 1; i < P.length; i++) { a += P[i].p.distanceTo(P[i - 1].p); if (a > 0.33) { a = 0; const k = brimAt(P[i].s, P[i].t, h); out.push({ p: k.p, T: k.p.clone().sub(brimAt(P[i - 1].s, P[i - 1].t, h).p).normalize(), N: k.N }); } } return out; });
    visorBits.push(v, w, add(stitches(rows(0.17), 0.21, 0.024), solidMat('thread_visor', { roughness: 0.7 }), 'Visor_stitching', 'visor', cap, false), add(stitches(rows(-0.19), 0.21, 0.024), solidMat('thread_under', { roughness: 0.7 }), 'Under_stitching', 'under', cap, false));
  }
  const vm = fab('visor'), um = fab('under'); draw();
  return { brimRaw, brimAt };
}
