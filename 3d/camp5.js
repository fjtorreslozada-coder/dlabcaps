// 5 Panel Camp Cap. Panel names (pc, prs, pls, prb, plb) are the same ones the quote builder's drawings use.
import { THREE, mergeGeometries, toCreasedNormals, TessellateModifier, setCrown, V, project, normalAt, lift, onXY, onXZ, base as base0, az, curve, range, part, chart, grid, flip, faceOut, panel, frames, ribbon, stitches, seamStitch, rr, block, canvas, cloth, noise, inside, clamp } from './capkit.js';
const { abs, pow, sign, sin, cos, PI, max, min, hypot, sqrt } = Math, TAU = 2 * PI;

const W = 9.1, L = 10, H = 10.8, M = 2.3, Q = 2.8, RISE = 0.9, TILE = 1.6;
const hem = a => RISE * pow(max(0, cos(clamp(a * 90 / 74, -PI / 2, PI / 2))), 1.5);
const base = a => { const p = base0(a), y = hem(a), k = pow(1 - pow(y / H, Q), 1 / Q); return V(p.x * k, y, p.z * k); };
const baseArc = (a, b, n = 60) => curve(range(n, t => base(a + (b - a) * t)));

/* fabric textures, grey, tinted by the part's colour */
const TEX = {};
const fabricTex = name => TEX[name] ||= ({
  Cotton: () => cloth(256, (x, y) => { const w = sin((x + y) * 26 * TAU) * 0.6 + sin((x - y) * 26 * TAU) * 0.3; return [w * 0.5 + noise(x, y) * 0.35, 0.95 + w * 0.05]; }, 1.1),
  Polyester: () => cloth(512, (x, y) => { const k = sin((x + y) * TAU * 28) > 0, w = (k ? sin(x * TAU * 56) : sin(y * TAU * 56)) * 0.5 + 0.5; return [w * 0.8 + noise(x, y) * 0.25, 0.96 + 0.04 * w]; }, 0.9),
  Waterproof: () => cloth(512, (x, y) => { const w = sin(x * TAU * 48) * sin(y * TAU * 48); return [w * 0.3, 0.97 + 0.03 * w]; }, 0.8),
  Denim: () => cloth(512, (x, y) => { const d = sin((x + y) * TAU * 40), n = noise(x * 0.5, y); return [d * 0.8 + n * 0.5, 0.86 + 0.12 * d * 0.5 + 0.14 * (n - 0.4)]; }, 1.3),
  Corduroy: () => cloth(256, (x, y) => { const r = abs(sin(x * PI * 6)); return [sqrt(r) * 7 + noise(x, y) * 0.5, 0.62 + 0.38 * sqrt(r)]; }, 0.9),
  Suede: () => cloth(256, (x, y) => { const n = noise(x, y) * 0.5 + noise(x * 0.37, y * 0.61) * 0.5; return [n * 1.2, 0.9 + 0.12 * n]; }, 0.9),
}[name] || (() => fabricTex('Cotton')))();
const FAB = { Cotton: [0.86, 0.45, 0.35], Polyester: [0.66, 0.4, 0.45], Waterproof: [0.42, 0.3, 0.6], Denim: [0.9, 0.8, 0.25], Corduroy: [0.92, 1, 0.2], Suede: [0.98, 0.7, 0.1] }; // roughness, relief, shine
/* how high each decoration stands (cm), how round its edge is, roughness, surface */
const FX = { flat: [0.05, 0.06, 0.5, 'thread'], d3: [0.28, 0.3, 0.5, 'thread'], combo: [0.17, 0.2, 0.5, 'thread'], chen: [0.32, 0.22, 0.95, 'fuzz'], chain: [0.1, 0.1, 0.6, 'thread'], metal: [0.06, 0.06, 0.28, 'thread'], sublim: [0.012, 0.05, 0.8, ''], ink: [0.015, 0.05, 0.7, ''], puff: [0.25, 0.32, 0.65, 'foam'], hd: [0.12, 0.05, 0.45, ''], heat: [0.015, 0.05, 0.4, ''], woven: [0.06, 0.05, 0.75, 'weave'], emp: [0.16, 0.08, 0.55, 'thread'], leather: [0.16, 0.08, 0.6, 'fuzz'], suede: [0.16, 0.08, 0.95, 'fuzz'], sil: [0.2, 0.1, 0.42, ''] };
const RELIEF = { thread: () => cloth(256, (x, y) => { const s = abs(sin((x * 14 + y * 5) * TAU)); return [s * 2, 1]; }, 1.2), foam: () => cloth(256, (x, y) => [noise(x, y) * 0.5 + noise(y * 0.5, x * 0.5) * 0.7, 1], 0.5), fuzz: () => cloth(256, (x, y) => [noise(x, y) * 1.6, 1], 1), weave: () => cloth(256, (x, y) => [sin(x * TAU * 40) * sin(y * TAU * 40), 1], 1) };
const reliefTex = {};
export function fxKind(n = '') { const T = [[/Flat Embroidery/, 'flat'], [/3D Embroidery/, 'd3'], [/Combination|\+ Embroidery/, 'combo'], [/Chenille/, 'chen'], [/Chain Stitch/, 'chain'], [/Metallic/, 'metal'], [/Sublimated/, 'sublim'], [/Puff/, 'puff'], [/High Density/, 'hd'], [/Heat Transfer/, 'heat'], [/Embroidered (Patch|Edge)/, 'emp'], [/Screen Print/, 'ink'], [/Woven/, 'woven'], [/Leather/, 'leather'], [/Suede/, 'suede'], [/Silicone|Rubber/, 'sil']]; return (T.find(t => t[0].test(n)) || [0, 'flat'])[1]; }
const shade = c => { const q = new THREE.Color(c), h = {}; q.getHSL(h, THREE.SRGBColorSpace); return new THREE.Color().setHSL(h.h, h.s * 0.85, h.l < 0.22 ? h.l + 0.16 : h.l * 0.72, THREE.SRGBColorSpace); };

export async function build(tick = async () => {}) {
  setCrown({ A: W, C: L, H, M, Q, WAVE: 0.7 });
  const cap = new THREE.Group(); cap.name = 'Camp_cap_5_panel';
  const cloths = {}, mats = {};
  const fab = (key, inner) => { const m = new THREE.MeshPhysicalMaterial({ color: '#222', side: THREE.DoubleSide, vertexColors: true, roughness: 0.85, specularIntensity: 0.35, normalScale: new THREE.Vector2(0.5, 0.5) }); (cloths[key] ||= []).push(m); return inner ? inside(m, inner) : m; };
  const solidMat = (key, o = {}) => mats[key] ||= new THREE.MeshPhysicalMaterial({ color: '#888', roughness: 0.5, specularIntensity: 0.6, side: THREE.DoubleSide, ...o });
  const add = (g, m, name, token, to = cap, cast = true) => { if (m.vertexColors && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); const x = new THREE.Mesh(g, m); x.name = name; x.userData.token = token; x.castShadow = cast; x.receiveShadow = true; to.add(x); return x; };
  const T = [TILE, TILE];

  /* seams */
  const FX0 = 7.0, FY = 6.75;
  const frontTop = curve(range(40, t => { const x = (t * 2 - 1) * FX0; return onXY(x, 8.0 - 1.25 * pow(abs(x / FX0), 2.1), 1); }));
  const FA = az(onXY(7.25, 0, 1)), RA = az(onXY(5.85, 0, -1)), OPEN = 4.25, OPENH = 3.9;
  const F = s => curve([base(s * FA), onXY(s * 7.2, 2.6, 1), onXY(s * 7.1, 4.8, 1), onXY(s * FX0, FY, 1)], 100);
  const E = s => curve([onXY(s * FX0, FY, 1), onXZ(s * 6.45, 4.9), onXZ(s * 5.95, 2), onXZ(s * 5.8, -1.5), onXZ(s * 5.95, -4.8), onXY(s * 6.2, 6.6, -1), onXY(s * 6.15, 3.4, -1), onXY(s * 5.85, 0, -1)], 220);
  const arch = curve(range(60, t => { const a = PI * (1 - t); return onXY(OPEN * sign(cos(a)) * pow(abs(cos(a)), 0.55), OPENH * pow(sin(a), 0.6), -1); }));
  const mid = curve([onXY(0, 8, 1), ...range(10, t => onXZ(0, 7 - 14 * t)), onXY(0, 7.2, -1), onXY(0, 5.4, -1), onXY(0, OPENH, -1)], 200), OA = az(arch(1));
  const f = { 1: F(1), [-1]: F(-1) }, e = { 1: E(1), [-1]: E(-1) }, half = (c, s) => s > 0 ? part(c, 0.5, 1) : part(c, 0.5, 0);
  let kr = 0.6, bz = 9; range(200, t => { const p = e[1](t); if (p.z < 0 && abs(p.y - 7.4) < bz) { bz = abs(p.y - 7.4); kr = t; } });

  add(panel({ b: baseArc(-FA, FA), t: frontTop, l: f[-1], r: f[1], nu: 110, nv: 70, ch: chart(V(0, 4.2, 9)), tile: T, free: 'b' }), fab('pc', 0.35), 'Front_panel', 'pc');
  await tick();
  for (const s of [1, -1]) {
    const L_ = s > 0, side = L_ ? 'pls' : 'prs', top = L_ ? 'plb' : 'prb';
    add(panel({ b: baseArc(s * FA, s * RA), t: part(e[s], 0, kr), l: f[s], r: part(e[s], 1, kr), nu: 100, nv: 70, ch: chart(V(s * 9, 4, -0.5)), tile: T, free: 'b' }), fab(side, 0.35), L_ ? 'Left_side_panel' : 'Right_side_panel', side);
    const bA = baseArc(s * OA, s * RA), ha = half(arch, s), K = 0.22, back = u => u < 1 - K ? ha(u / (1 - K)) : bA((u - 1 + K) / K);
    // the top panel runs from the front seam over the head to the back opening
    add(panel({ b: half(frontTop, s), t: back, l: mid, r: e[s], nu: 60, nv: 150, ch: chart(V(s * 2, 10.5, -1.5)), tile: T, h: 0.012, free: 't' }), fab(top, 0.35), L_ ? 'Left_top_panel' : 'Right_top_panel', top);
    await tick();
  }
  const side = (c, q) => { const g = frames(c, 10)[5]; return sign(g.S.dot(q.clone().sub(g.p))); }, st = { pc: [], prs: [], pls: [], prb: [], plb: [] }, tape = [], hems = { prb: [], plb: [], pls: [], prs: [] };
  for (const s of [1, -1]) {
    const sd = s > 0 ? 'pls' : 'prs', tp = s > 0 ? 'plb' : 'prb', sm = project(V(s * 9, 4, -0.5)), tm = onXZ(s * 2, 0);
    const a = side(f[s], sm), b = side(e[s], tm); st[sd].push(...seamStitch(f[s], 0.26 * a, 0.015)); st.pc.push(...seamStitch(f[s], -0.26 * a, 0.015)); st[tp].push(...seamStitch(e[s], 0.26 * b, 0.027)); st[sd].push(...seamStitch(e[s], -0.26 * b, 0.015));
    const c = side(mid, tm); st[tp].push(...seamStitch(mid, 0.26 * c, 0.027)); const h2 = half(frontTop, s), d = side(h2, onXZ(s * 2, 3)); st[tp].push(...seamStitch(h2, 0.26 * d, 0.027)); st.pc.push(...seamStitch(h2, -0.26 * d, 0.015));
    for (const q of [f[s], e[s]]) tape.push(ribbon(q, -0.6, 0.6, -0.16, 0.03));
    const ha = half(arch, s), u = side(ha, onXY(s * 3, 6, -1)); hems[tp].push(ribbon(ha, -0.05 * u, 0.6 * u, 0.02, 0.045, 100), ribbon(ha, -0.05 * u, 0.6 * u, -0.14, 0.04, 100)); st[tp].push(...seamStitch(ha, 0.5 * u, 0.075));
    const ba = baseArc(s * 1.12, s * RA), bb = baseArc(s * RA, s * OA), up = project(V(s * 7, 2, -6)); for (const [q, t] of [[ba, sd], [bb, tp]]) { const k = side(q, up.clone().setY(3)); hems[t].push(ribbon(q, 0, 0.55 * k, 0.012, 0.035, 90), ribbon(q, 0, 0.55 * k, -0.13, 0.03, 90)); st[t].push(...seamStitch(q, 0.44 * k, 0.055)); }
  }
  for (const q of [frontTop, mid]) tape.push(ribbon(q, -0.6, 0.6, -0.16, 0.03));
  for (const k in hems) add(mergeGeometries(hems[k]), fab(k, 0.35), 'Hem_' + k, k);
  for (const k in st) add(stitches(st[k], 0.22, 0.025), solidMat('thread_' + k, { roughness: 0.7 }), 'Stitching_' + k, k, cap, false);
  add(mergeGeometries(tape), solidMat('tape', { roughness: 0.8 }), 'Seam_tape', 'tape', cap, false);
  add(flip(grid(180, 10, (u, v) => { const a = (u * 2 - 1) * (OA - 0.02), b = base(a), q = project(V(b.x, b.y + v * 3.2, b.z)); return { p: lift(q, -0.2 - 0.12 * sin(v * PI)), uv: [u * 28, v * 2.6] }; })), solidMat('sweat', { roughness: 0.9 }), 'Sweatband', 'sweat', cap, false);
  { // eyelets, two on each side
    const rings = { pls: [], prs: [] }; for (const s of [1, -1]) for (const z of [0.9, -3.3]) { const p = project(V(s * 9, 4.9, z * 1.03)), n = normalAt(p), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n), o = lift(p, 0.02), M4 = new THREE.Matrix4().compose(o, q, V(1, 1, 1)); rings[s > 0 ? 'pls' : 'prs'].push(new THREE.TorusGeometry(0.24, 0.085, 12, 36).scale(1, 1, 0.7).applyMatrix4(M4)); add(new THREE.CircleGeometry(0.18, 24).applyMatrix4(M4), solidMat('hole', { color: '#08080a', roughness: 1 }), 'Eyelet_hole', s > 0 ? 'pls' : 'prs', cap, false); }
    for (const k in rings) add(mergeGeometries(rings[k]), solidMat('thread_' + k), 'Eyelets_' + k, k); }
  await tick();

  /* visor */
  const TH = 1.16, I1 = base(TH), TIP = 16.8, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  let droop = 0, visorBits = [];
  const brimRaw = (s, t) => { const i = base(s * TH), al = s * PI / 2, ex = 2 / 3, X = 8.75 + (I1.x - 8.75) * pow(abs(sin(al)), 14), x = X * sign(s) * pow(abs(sin(al)), ex), z = I1.z + (TIP - I1.z) * pow(max(0, cos(al)), ex), far = smooth(cos(al) * 2.4), n = normalAt(i).setY(0).normalize(), yo = I1.y + (-0.15 - droop * 0.35 - droop * pow(x / 8.75, 2) - I1.y) * far; return V(i.x + (x - i.x) * t - n.x * 0.15 * (1 - t), i.y + 0.05 + (yo - i.y) * pow(max(0, t), 1.1), i.z + (z - i.z) * t - n.z * 0.15 * (1 - t)); };
  const len = s => brimRaw(s, 1).distanceTo(brimRaw(s, 0));
  const brimAt = (s, t, h) => { const d = 0.004, q = s > 0 ? -1 : 1, ds = brimRaw(s + q * d, t).sub(brimRaw(s, t)).multiplyScalar(q), dt = brimRaw(s, t + d).sub(brimRaw(s, t - d)), n = dt.cross(ds).normalize(); return { p: brimRaw(s, t).addScaledVector(n, h), N: n }; };
  const sOf = u => 0.975 * sin((u * 2 - 1) * PI / 2), uvB = (s, t) => { const r = brimRaw(s, t); return [r.x / TILE, -r.z / TILE]; };
  function visor() {
    visorBits.forEach(x => { cap.remove(x); x.geometry.dispose(); }); visorBits = [];
    const sheet = (h, up) => { const g = grid(120, 28, (u, v) => { const s = sOf(u), t = v * (1 - min(0.5, 0.28 / len(s))); return { p: brimAt(s, t, h).p, uv: uvB(s, t) }; }); return up ? flip(g) : g; };
    const roll = pr => flip(grid(160, pr.length - 1, (u, v) => { const s = sOf(u), [a, h] = pr[Math.round(v * (pr.length - 1))], l = len(s), k = min(1, l / 0.8), t = max(0.02, 1 - a * k / l); return { p: brimAt(s, t, h).p, uv: uvB(s, t) }; }));
    const v = add(mergeGeometries([sheet(0.16, true), roll([[0.28, 0.16], [0.12, 0.155], [0.02, 0.12], [-0.03, 0.04], [-0.03, -0.04], [0.0, -0.1]])]), vm, 'Visor_top', 'visor'), w = add(mergeGeometries([sheet(-0.18, false), roll([[0.0, -0.09], [0.03, -0.14], [0.12, -0.175], [0.28, -0.18]])]), um, 'Visor_under', 'under');
    const rows = h => [0.6, 1.15, 1.7, 2.25, 2.8, 3.35].flatMap(q => { const P = range(420, t => { const s = sOf(t), l = len(s); return q < l * 0.88 ? { s, t: 1 - q / l, p: brimRaw(s, 1 - q / l) } : null; }).filter(Boolean), out = []; let a = 0; for (let i = 1; i < P.length; i++) { a += P[i].p.distanceTo(P[i - 1].p); if (a > 0.33) { a = 0; const k = brimAt(P[i].s, P[i].t, h); out.push({ p: k.p, T: k.p.clone().sub(brimAt(P[i - 1].s, P[i - 1].t, h).p).normalize(), N: k.N }); } } return out; });
    visorBits.push(v, w, add(stitches(rows(0.17), 0.21, 0.024), solidMat('thread_visor', { roughness: 0.7 }), 'Visor_stitching', 'visor', cap, false), add(stitches(rows(-0.19), 0.21, 0.024), solidMat('thread_under', { roughness: 0.7 }), 'Under_stitching', 'under', cap, false));
  }
  const vm = fab('visor'), um = fab('under'); visor();
  await tick();

  /* rope */
  const rope = new THREE.Group(); rope.name = 'Rope'; cap.add(rope);
  { const R = 0.21, end = 1.14, P = range(700, t => { const a = (t * 2 - 1) * end, b = base(a), n = normalAt(b); return { p: project(b.clone().setY(b.y + 0.28)).addScaledVector(n, 0.18 - 0.3 * pow(abs(t * 2 - 1), 60)), n }; }); let l = 0; const ls = P.map((q, i) => i ? l += q.p.distanceTo(P[i - 1].p) : 0);
    add(flip(grid(700, 24, (u, v) => { const i = Math.round(u * 700), q = P[i], t = P[min(700, i + 1)].p.clone().sub(P[max(0, i - 1)].p).normalize(), x = q.n.clone().addScaledVector(t, -q.n.dot(t)).normalize(), y = t.clone().cross(x), a = v * TAU, r = R * (0.92 + 0.13 * abs(sin(ls[i] * 5 + a * 2.5))); return { p: q.p.clone().addScaledVector(x, cos(a) * r).addScaledVector(y, sin(a) * r), c: 0.72 + 0.28 * abs(sin(ls[i] * 5 + a * 2.5)) }; })), solidMat('rope', { roughness: 0.65, vertexColors: true }), 'Rope', 'rope', rope); }
  rope.visible = false;

  /* rear closures: one group for each choice, built the first time it is used */
  const strapArc = curve(range(60, t => onXY(5.2 - 10.4 * t, 1.05, -1))), aL = strapArc.len, aM = aL / 2;
  const put = o => (x, y) => { const tuck = clamp((abs(x) - 3.75) / 0.6, 0, 1) * 0.32; const p = strapArc(clamp((x + aM) / aL, 0, 1)), n = V(p.x / 83, 0, p.z / 100).normalize(); return { p: p.setY(y).addScaledVector(n, o - tuck), N: n }; }; // x runs, tucked inside the crown at both ends, to the viewer's right, seen from behind
  const drape = (g, o) => { const p = g.attributes.position, w = put(0); for (let i = 0; i < p.count; i++) { const q = w(p.getX(i), p.getY(i)), z = p.getZ(i) + o; p.setXYZ(i, q.p.x + q.N.x * z, q.p.y, q.p.z + q.N.z * z); } return toCreasedNormals(g, 0.7); };
  const slab = (s, d, b = 0.03) => { const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 20 }).translate(0, 0, b); return new TessellateModifier(0.4, 6).modify(g.index ? g.toNonIndexed() : g); };
  const place = (x, y, o) => { const q = put(o)(x, y); return new THREE.Matrix4().makeBasis(V(0, 1, 0).cross(q.N), V(0, 1, 0), q.N).setPosition(q.p); };
  const Y = 1.06, strap = (a, b, h = 2) => rr(b - a, h, 0.06, (a + b) / 2, Y), tongue = (a, b, h, S = THREE.Shape) => { const r = h / 2, s = new S(); s.moveTo(a, Y - r); s.lineTo(b - r, Y - r); s.absarc(b - r, Y, r, -PI / 2, PI / 2); s.lineTo(a, Y + r); s.closePath(); return s; };
  const clothM = solidMat('strap', { roughness: 0.8, ...fabricTex('Cotton'), normalScale: new THREE.Vector2(0.5, 0.5) }), plas = solidMat('snap', { roughness: 0.38 }), hw = solidMat('metal', { roughness: 0.3, metalness: 0.9 }), blk = solidMat('buckle', { color: '#2b2b2e', roughness: 0.5 }), edge = solidMat('thread_strap');
  const row = (y, a, b, o) => range(Math.round((b - a) / 0.3), t => { const q = put(o)(a + (b - a) * t, y); return { p: q.p, T: V(0, 1, 0).cross(q.N), N: q.N }; });
  const two = (g, end = 1.6) => { add(drape(slab(strap(-4.9, 4.9), 0.1), -0.26), clothM, 'Strap', 'strap', g); add(drape(slab(strap(-4.9, end), 0.1), -0.13), clothM, 'Strap_over', 'strap', g); add(stitches([...row(0.2, -4.3, end - 0.1, -0.02), ...row(1.92, -4.3, end - 0.1, -0.02)], 0.18, 0.02), edge, 'Strap_stitching', 'strap', g, false); };
  const ringOf = (w, h, t, x, d = 0.14) => { const s = rr(w, h, 0.18); s.holes.push(rr(w - 2 * t, h - 2 * t, 0.1, 0, 0, THREE.Path)); return block(s, d, 0.04).applyMatrix4(place(x, Y, -0.06)); };
  const stud = (x, r, m, g) => { add(new THREE.SphereGeometry(r, 32, 16).scale(1, 1, 0.32).applyMatrix4(place(x, Y, 0)), m, 'Press_stud', 'metal', g); add(new THREE.TorusGeometry(r, 0.05, 10, 40).applyMatrix4(place(x, Y, 0)), m, 'Press_ring', 'metal', g); };
  const CL = {
    'Snapback': g => { const HX = [-2.62, -1.52, -0.4, 0.72, 1.82]; add(drape(slab(rr(8.3, 1.86, 0.06, 0.7, Y), 0.13), -0.3), solidMat('snapLo', { roughness: 0.45 }), 'Snap_under', 'snap', g); const o = tongue(-4.8, 2.75, 2); for (const x of HX) { const h = new THREE.Path(); h.absarc(x, Y, 0.3, 0, TAU, true); o.holes.push(h); } add(drape(slab(o, 0.12), -0.12), plas, 'Snap_over', 'snap', g);
      const wire = (h, end, r) => { const q = h / 2, P = [...range(40, t => [-4.8 + (end - q + 4.8) * t, Y - q]), ...range(24, t => [end - q + q * cos(-PI / 2 + PI * t), Y + q * sin(-PI / 2 + PI * t)]).slice(1, -1), ...range(40, t => [end - q - (end - q + 4.8) * t, Y + q])]; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(([x, y]) => put(0)(x, y).p)), 240, r, 10); }; add(mergeGeometries([wire(1.88, 2.69, 0.065), wire(0.88, 2.32, 0.028)]), plas, 'Snap_rims', 'snap', g);
      const S = [], R = []; for (const x of [...HX, 2.98, 4.02]) { const m4 = place(x, Y, -0.17); S.push(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 24).rotateX(PI / 2).translate(0, 0, 0.05).applyMatrix4(m4), new THREE.SphereGeometry(0.19, 24, 14).scale(1, 1, 0.55).translate(0, 0, 0.13).applyMatrix4(m4)); if (x < 2.5) R.push(new THREE.TorusGeometry(0.33, 0.045, 8, 36).translate(0, 0, 0.18).applyMatrix4(m4)); } add(mergeGeometries([...S, ...R]), plas, 'Snap_studs', 'snap', g); },
    'Velcro': g => { two(g, 2.2); add(stitches([...row(Y, 1.9, 2.15, -0.02)], 0.1, 0.02), edge, 'Velcro_end', 'strap', g, false); add(drape(slab(strap(2.25, 3.6, 1.6), 0.05, 0.015), -0.17), blk, 'Velcro_loop', 'strap', g); },
    'Nylon Strap with Clip': g => { add(drape(slab(strap(-4.9, 4.9), 0.1), -0.26), clothM, 'Strap', 'strap', g); const b = new THREE.Group(); b.applyMatrix4(place(-0.3, Y, -0.12)); g.add(b); const fr = rr(3, 2.7, 0.34); fr.holes.push(rr(0.52, 2.05, 0.1, 0.92, 0, THREE.Path)); add(block(fr, 0.26, 0.07), blk, 'Clip_frame', 'strap', b); add(block(rr(1.3, 2.74, 0.1, -0.02), 0.38, 0.06), blk, 'Clip_body', 'strap', b); add(drape(slab(strap(1.4, 4.8, 1.96), 0.09), -0.13), clothM, 'Strap_fold', 'strap', g); },
    'Fabric Strap with Metal Slide': g => { two(g, 0.6); add(ringOf(1.3, 2.5, 0.2, 0.9), hw, 'Slide', 'metal', g); add(block(rr(0.2, 2.3, 0.05), 0.12, 0.03).applyMatrix4(place(0.9, Y, -0.02)), hw, 'Slide_bar', 'metal', g); },
    'Fabric Strap with Metal Press': g => { two(g, 2.4); stud(1.7, 0.42, hw, g); },
    'Fabric Strap with Metal Press and Grommet': g => { two(g, 2.4); stud(1.7, 0.42, hw, g); add(new THREE.TorusGeometry(0.3, 0.09, 12, 40).applyMatrix4(place(3.4, Y, -0.14)), hw, 'Grommet', 'metal', g); add(new THREE.CircleGeometry(0.24, 24).applyMatrix4(place(3.4, Y, -0.14)), solidMat('hole'), 'Grommet_hole', 'metal', g, false); },
    'Fabric with Slide Zipper': g => { add(drape(slab(strap(-4.9, 4.9), 0.1), -0.22), clothM, 'Strap', 'strap', g); const t = []; for (let x = -4.1; x < 4.1; x += 0.17) t.push(new THREE.BoxGeometry(0.09, 0.34, 0.09).applyMatrix4(place(x, Y + (Math.round(x / 0.17) % 2 ? 0.05 : -0.05), -0.08))); add(mergeGeometries(t), hw, 'Zipper', 'metal', g); add(block(rr(0.55, 0.7, 0.15), 0.2, 0.05).applyMatrix4(place(2.2, Y, -0.05)), hw, 'Zipper_slide', 'metal', g); add(block(rr(0.3, 1.1, 0.14), 0.08, 0.03).applyMatrix4(place(2.2, Y - 0.7, 0.1)), hw, 'Zipper_pull', 'metal', g); },
    'Leather Strap with Metal Press': g => { two(g, 2.4); stud(1.7, 0.42, hw, g); },
    'Leather Strap with Buckle': g => { two(g, 2.6); add(ringOf(1.7, 2.6, 0.2, 0.3), hw, 'Buckle', 'metal', g); add(new THREE.CapsuleGeometry(0.08, 1.1, 6, 12).rotateZ(PI / 2).applyMatrix4(place(0.4, Y, 0.06)), hw, 'Buckle_pin', 'metal', g); for (const x of [1.4, 2.0]) add(new THREE.CircleGeometry(0.1, 20).applyMatrix4(place(x, Y, -0.015)), solidMat('hole'), 'Strap_hole', 'strap', g, false); },
  };
  const closures = {};

  /* artwork: any picture becomes a raised piece that follows the cap */
  const S = 0.1, IN = 2.54; // cm per drawing unit, cm per inch
  const spots = { // where the drawings place each spot, and which way is up
    'Front': (x, y) => { const q = onXY(x * S, clamp(4.6 - y * S, 0.95, 10), 1); return { p: lift(q, 0.012), N: normalAt(q) }; },
    'Back': (x, y) => { const q = onXY(clamp(-x * S, -8.5, 8.5), clamp(6.6 - y * S, 0.1, 10), -1); return { p: lift(q, 0.03), N: normalAt(q) }; },
    'Left Side': (x, y) => onSide(1, -1.3 - x * S, 4.6 - y * S), 'Right Side': (x, y) => onSide(-1, -1.5 + x * S, 4.6 - y * S),
    'Top': (x, y) => { const q = onXZ(clamp(-y * S, -8, 8), clamp(-0.9 + x * S, -9, 9)); return { p: lift(q, 0.03), N: normalAt(q) }; },
    'Under Brim': (x, y) => underAt(y * S, 12.6 + x * S),
  };
  const onSide = (s, z, y) => { y = clamp(y, 0.1, 9.6); z = clamp(z, -9.3, 9.3); const r = pow(1 - pow(y / H, Q), 1 / Q), x = W * pow(max(0.02, pow(r, M) - pow(abs(z / L), M)), 1 / M), q = V(s * x, y, z); return { p: lift(q, 0.03), N: normalAt(q) }; };
  const underAt = (x, z) => { let a = 0, b = 0.5; for (let i = 0; i < 14; i++) { const p = brimRaw(a, b), da = brimRaw(a + 0.01, b).sub(p).multiplyScalar(100), db = brimRaw(a, b + 0.01).sub(p).multiplyScalar(100), ex = x - p.x, ez = z - p.z, det = da.x * db.z - db.x * da.z || 1; a = clamp(a + (ex * db.z - db.x * ez) / det, -0.9, 0.9); b = clamp(b + (da.x * ez - ex * da.z) / det, 0.05, 0.95); } const q = brimAt(a, b, -0.185); return { p: q.p, N: q.N.negate() }; };
  const art = new THREE.Group(); art.name = 'Artwork'; cap.add(art); let artKey = '';
  const load = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
  async function piece(p) {
    const at = spots[p.loc]; if (!at) return null; const w = p.w * IN, h = p.h * IN, [height, round, rough, surf] = p.url ? FX[fxKind(p.t)] : [0.01, 0.05, 0.8, ''], K = 34, cw = Math.max(8, Math.min(1400, Math.round(w * 70))), ch = Math.max(8, Math.round(cw * h / w)), c = canvas(cw, ch), g = c.getContext('2d', { willReadFrequently: true });
    if (p.url) { let im; try { im = await load(p.url); } catch { return null; } const iw = im.naturalWidth || 300, ih = im.naturalHeight || 300, k = min(cw / iw, ch / ih); g.drawImage(im, (cw - iw * k) / 2, (ch - ih * k) / 2, iw * k, ih * k); }
    else { g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#d4401c'; g.lineWidth = 5; g.setLineDash([16, 10]); g.strokeRect(4, 4, cw - 8, ch - 8); g.fillStyle = '#d4401c'; g.font = `700 ${Math.min(ch * 0.34, cw * 0.16)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LOGO ' + p.n, cw / 2, ch / 2); }
    const nx = clamp(Math.round(w * 22), 12, 260), ny = clamp(Math.round(h * 22), 12, 260), data = g.getImageData(0, 0, cw, ch).data, a = (i, j) => { const x = clamp(Math.round(i / nx * cw), 0, cw - 1), y = clamp(Math.round(j / ny * ch), 0, ch - 1); return data[(y * cw + x) * 4 + 3] / 255; };
    const N = (nx + 1) * (ny + 1), D = new Float32Array(N), stepc = w / nx, id = (i, j) => j * (nx + 1) + i; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) D[id(i, j)] = a(i, j) > 0.5 && i && j && i < nx && j < ny ? 9 : 0;
    const relax = (i, j, q) => { const o = q > 0 ? [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.414], [1, -1, 1.414]] : [[1, 0, 1], [0, 1, 1], [1, 1, 1.414], [-1, 1, 1.414]]; for (const [x, y, d] of o) { const X = i + x, Y_ = j + y; if (X >= 0 && Y_ >= 0 && X <= nx && Y_ <= ny) D[id(i, j)] = min(D[id(i, j)], D[id(X, Y_)] + d * stepc); } };
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) relax(i, j, 1); for (let j = ny; j >= 0; j--) for (let i = nx; i >= 0; i--) relax(i, j, -1);
    let B = D; for (let it = 0; it < 3; it++) { const n = B.slice(); for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) if (D[id(i, j)] > 0) n[id(i, j)] = (B[id(i, j)] * 2 + B[id(i - 1, j)] + B[id(i + 1, j)] + B[id(i, j - 1)] + B[id(i, j + 1)]) / 6; B = n; }
    const r = p.rot * PI / 180, cs = cos(r), sn = sin(r), k = IN / 25 / S; // the drawings use 25 units per inch
    const m = grid(nx, ny, (u, v) => { const i = Math.round(u * nx), j = Math.round(v * ny), t = min(1, B[id(i, j)] / round), up = height * sqrt(1 - pow(1 - t, 2)), x = (u - 0.5) * w / S, y = (v - 0.5) * h / S, X = p.dx * k + x * cs - y * sn, Y_ = p.dy * k + x * sn + y * cs, o = at(X, Y_); return { p: o.p.addScaledVector(o.N, up), uv: [u, 1 - v] }; });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let nm = null; if (surf) { nm = (reliefTex[surf] ||= RELIEF[surf]()).normalMap.clone(); nm.repeat.set(w / 1.2, h / 1.2); nm.needsUpdate = true; }
    const mat = new THREE.MeshPhysicalMaterial({ map: t, roughness: rough, metalness: fxKind(p.t) === 'metal' ? 0.6 : 0, specularIntensity: 0.6, normalMap: nm, normalScale: new THREE.Vector2(0.6, 0.6), alphaTest: 0.5, alphaToCoverage: true, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 });
    flip(m); const x = add(m, mat, 'Art_' + p.n, 'art:' + p.i, art, height > 0.05); x.userData.label = p.loc; return x;
  }

  const METAL = { brass: '#b0843a', 'latón': '#b0843a', nickel: '#b8bcc2', 'níquel': '#b8bcc2', black: '#26262a', negro: '#26262a', gold: '#d4af37', dorado: '#d4af37', silver: '#c8ccd2' }; // the page translates these names
  /* apply(design) -> true if the outline changed and shadows need redrawing */
  async function apply(d) {
    let shape = false; const col = (k, fb) => d.colors[k] || d.colors.crown || fb || '#1a1a1a';
    for (const k in cloths) { const name = (d.fabrics[k] || 'Cotton').replace(/ .*/, ''), tx = fabricTex(TEX[name] || FAB[name] ? name : 'Cotton'), [ro, re, sp] = FAB[name] || FAB.Cotton, pat = d.patterns[k]; for (const m of cloths[k]) { m.color.set(pat ? '#ffffff' : col(k)); m.map = pat || tx.map; m.normalMap = tx.normalMap; m.roughness = ro; m.specularIntensity = sp; m.normalScale.set(re, re); m.needsUpdate = true; } const th = mats['thread_' + k]; if (th) th.color.copy(shade(d.solid[k] || col(k))); }
    mats.tape.color.set(col('tape', '#5aa9c0')); mats.sweat.color.set(col('sweat', '#262626')); clothM.color.set(col('strap')); edge.color.copy(shade(d.solid.strap || col('strap'))); clothM.roughness = /Leather/.test(d.closure) ? 0.5 : 0.8;
    plas.color.set(d.snap || '#1c1c1e'); mats.snapLo?.color.copy(new THREE.Color(d.snap || '#1c1c1e')).multiplyScalar(0.7); hw.color.set(METAL[Object.keys(METAL).find(k => (d.metal || '').toLowerCase().includes(k))] || METAL.silver);
    const want = d.visor === 'Full-curved' ? 2.0 : d.visor === 'Half-curved' ? 1.0 : 0; if (want !== droop) { droop = want; visor(); shape = true; artKey = ''; }
    if (rope.visible !== !!d.rope) { rope.visible = !!d.rope; shape = true; } if (d.rope) mats.rope.color.set(d.rope);
    const key = CL[d.closure] ? d.closure : 'Snapback'; for (const k in closures) if (closures[k].visible && k !== key) { closures[k].visible = false; shape = true; } if (!closures[key]) { const g = closures[key] = new THREE.Group(); g.name = 'Closure'; cap.add(g); CL[key](g); shape = true; mats.snapLo?.color.copy(new THREE.Color(d.snap || '#1c1c1e')).multiplyScalar(0.7); } if (!closures[key].visible) { closures[key].visible = true; shape = true; }
    const ak = JSON.stringify(d.art.map(p => [p.i, p.t, p.loc, p.w, p.h, p.dx, p.dy, p.rot, p.url && p.url.length + p.url.slice(-40)]));
    if (ak !== artKey) { artKey = ak; const old = [...art.children]; const fresh = []; for (const p of d.art) fresh.push(await piece(p)); if (artKey === ak) { old.forEach(x => { art.remove(x); x.geometry.dispose(); x.material.map?.dispose(); x.material.dispose(); }); } else fresh.forEach(x => x && art.remove(x)); shape = true; }
    return shape;
  }
  return { cap, apply };
}
