// MODULE: trims. The small pieces: sweatband, top button, rope. The binding is drawn by the visor and the crown when a recipe has bind: 1 (visor and hem) or bind: 'visor' (visor only).
import { THREE, V, project, normalAt, lift, base, range, grid, flip } from '../capkit.js';
const { abs, pow, sin, cos, PI, max, min } = Math, TAU = 2 * PI;
export function sweatband(k) {
  const { base, H, OA, solidMat, add, cap } = k;
  add(flip(grid(180, 10, (u, v) => { const a = (u * 2 - 1) * (OA - 0.02), b = base(a), q = project(V(b.x, b.y + v * 3.2, b.z)); return { p: lift(q, -0.2 - 0.12 * sin(v * PI)), uv: [u * 28, v * 2.6] }; })), solidMat('sweat', { roughness: 0.9 }), 'Sweatband', 'sweat', cap, false);
}
export function button(k) {
  const { Z, H, fab, add } = k;
  if (Z.button) { const g = new THREE.SphereGeometry(0.78, 48, 24); g.scale(1, 0.42, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.12) p.setY(i, -0.12); g.computeVertexNormals(); g.translate(0, H + 0.14, 0); add(g, fab('button'), 'Top_button', 'button'); }
}
/* braided rope where the visor meets the crown */
export function rope(k) {
  const { Z, base, cap, solidMat, add } = k, TH = Z.visor.start;
  const rope = new THREE.Group(); rope.name = 'Rope'; cap.add(rope);
  { const R = 0.21, end = TH - 0.02, P = range(700, t => { const a = (t * 2 - 1) * end, b = base(a), n = normalAt(b); return { p: project(b.clone().setY(b.y + 0.28)).addScaledVector(n, 0.18 - 0.3 * pow(abs(t * 2 - 1), 60)), n }; }); let l = 0; const ls = P.map((q, i) => i ? l += q.p.distanceTo(P[i - 1].p) : 0);
    add(flip(grid(700, 24, (u, v) => { const i = Math.round(u * 700), q = P[i], t = P[min(700, i + 1)].p.clone().sub(P[max(0, i - 1)].p).normalize(), x = q.n.clone().addScaledVector(t, -q.n.dot(t)).normalize(), y = t.clone().cross(x), a = v * TAU, r = R * (0.92 + 0.13 * abs(sin(ls[i] * 5 + a * 2.5))); return { p: q.p.clone().addScaledVector(x, cos(a) * r).addScaledVector(y, sin(a) * r), c: 0.72 + 0.28 * abs(sin(ls[i] * 5 + a * 2.5)) }; })), solidMat('rope', { roughness: 0.65, vertexColors: true }), 'Rope', 'rope', rope); }
  rope.visible = false; return rope;
}
