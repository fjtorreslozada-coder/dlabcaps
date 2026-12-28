// Every 3D cap of the quote builder. STYLES holds the measurements of each one, taken from the builder's own drawings.
// Panel names (pc, pc2, prs, pls, prb, plb, pr3, pl3) are the same ones those drawings use.
import { THREE, mergeGeometries, toCreasedNormals, TessellateModifier, setCrown, V, project, normalAt, lift, onXY, onXZ, base as base0, az, curve, range, part, chart, grid, flip, faceOut, panel, frames, ribbon, stitches, seamStitch, rr, block, canvas, cloth, noise, inside, clamp, meshCloth } from './capkit.js';
const { abs, pow, sign, sin, cos, PI, max, min, hypot, sqrt } = Math, TAU = 2 * PI;

const TILE = 1.6;
/* Centimetres. W, L: half width and half length of the crown. H: height. M, Q: how square it is from above and from the side. RISE: how far a curved visor lifts the front.
   visor: [where it starts, in radians; how far it reaches; half width; squareness; lift at the centre of its edge; drop at its corners]. open: [half width, height] of the back opening.
   spots: where the drawings put a logo, as fractions of the crown: front height, side place and height, back height, top place, under-visor place; then the size of a drawing unit at front and side. */
export const STYLES = {
  '6 Panel Structured Hat': { layout: 'round', front: 2, button: 1, eyelets: 'fsb', W: 8.81, L: 9.71, H: 11.3, M: 2.15, Q: 2.8, RISE: 1.7, end: 80, visor: [1.32, 6.76, 8.75, 2.45, -0.1, 2], open: [3.6, 5], seams: [1.03, 2.05], spots: [0.6, 0.54, 0.42, 0.68, 0.7, 1.13], unit: [0.25, 0.19], wave: 0.6 },
  '6 Panel Flat Brim': { layout: 'round', front: 2, button: 1, eyelets: 'fsb', W: 8.83, L: 9.61, H: 12.0, M: 2.2, Q: 3.4, RISE: 0.8, end: 74, visor: [1.16, 6.94, 8.75, 2.8, -0.15, 0], open: [3.6, 5], seams: [1.03, 2.08], spots: [0.52, 0.48, 0.45, 0.66, 0.25, 1.1], unit: [0.21, 0.19], wave: 0.4 },
  'Dad Hat': { layout: 'round', front: 0, button: 1, eyelets: 'fsb', W: 8.83, L: 9.73, H: 10.7, M: 2.12, Q: 2.45, RISE: 1.8, end: 80, visor: [1.32, 6.74, 8.75, 2.4, -0.1, 2.1], open: [3.6, 5], seams: [1.03, 2.05], spots: [0.55, 0.52, 0.46, 0.72, 0.66, 1.1], unit: [0.29, 0.25], wave: 1.5 },
  '7 Panel Running Cap': { layout: 'run', button: 0, eyelets: '', W: 8.72, L: 9.79, H: 10.6, M: 2.15, Q: 2.5, RISE: 1.7, end: 80, visor: [1.3, 6.78, 8.75, 2.8, -0.05, 1.9], open: [3.6, 5], spots: [0.75, 0.55, 0.45, 0.52, 0.5, 1.11], unit: [0.27, 0.23], bind: 1, wave: 0.9 },
  '5 Panel Camp Cap': { layout: 'camp', button: 0, eyelets: 'camp', W: 8.71, L: 9.57, H: 10.7, M: 2.3, Q: 2.8, RISE: 0.9, end: 74, visor: [1.16, 6.92, 8.75, 3, -0.15, 0], open: [3.6, 5], spots: [0.43, 0.565, 0.43, 0.61, 0.455, 1.13], unit: [0.27, 0.24], wave: 0.7 },
  '5 Panel Curved Brim': { layout: 'round', front: 1, button: 1, eyelets: 'sb', W: 8.81, L: 9.7, H: 11.5, M: 2.15, Q: 2.8, RISE: 1.8, end: 80, visor: [1.32, 6.75, 8.75, 2.5, -0.05, 2], open: [3.6, 5], seams: [1.03, 2.05], spots: [0.52, 0.52, 0.46, 0.66, 0.26, 1.1], unit: [0.24, 0.2], wave: 0.6 },
  '5 Panel Flat Brim': { layout: 'round', front: 1, button: 1, eyelets: '', W: 8.83, L: 9.61, H: 12.0, M: 2.2, Q: 3.4, RISE: 0.8, end: 74, visor: [1.16, 6.94, 8.75, 2.8, -0.15, 0], open: [3.6, 5], seams: [1.03, 2.08], spots: [0.52, 0.48, 0.45, 0.66, 0.25, 1.1], unit: [0.24, 0.21], wave: 0.4 },
};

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

export async function build(tick, style, mesh = []) { // mesh: the side and back panels the customer chose in mesh
  const Z = STYLES[style], { W, L, H, M, Q, RISE } = Z; setCrown({ A: W, C: L, H, M, Q, WAVE: Z.wave });
  const hem = a => RISE * pow(max(0, cos(clamp(a * 90 / Z.end, -PI / 2, PI / 2))), 1.5);
  const base = a => { const p = base0(a), y = hem(a), k = pow(1 - pow(y / H, Q), 1 / Q); return V(p.x * k, y, p.z * k); };
  const baseArc = (a, b, n = 60) => curve(range(n, t => base(a + (b - a) * t)));
  const cap = new THREE.Group(); cap.name = style.replace(/\W+/g, '_');
  const cloths = {}, mats = {};
  const fab = (key, inner) => { const m = new THREE.MeshPhysicalMaterial({ color: '#222', side: THREE.DoubleSide, vertexColors: true, roughness: 0.85, specularIntensity: 0.35, normalScale: new THREE.Vector2(0.5, 0.5) }); (cloths[key] ||= []).push(m); return inner ? inside(m, inner) : m; };
  const solidMat = (key, o = {}) => mats[key] ||= new THREE.MeshPhysicalMaterial({ color: '#888', roughness: 0.5, specularIntensity: 0.6, side: THREE.DoubleSide, ...o });
  const add = (g, m, name, token, to = cap, cast = true) => { if (m.vertexColors && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); const x = new THREE.Mesh(g, m); x.name = name; x.userData.token = token; x.castShadow = cast; x.receiveShadow = true; to.add(x); return x; };
  const T = [TILE, TILE];

  /* ---------- helpers shared by the layouts ---------- */
  const [OPEN, OPENH] = Z.open, arch = curve(range(60, t => { const a = PI * (1 - t); return onXY(OPEN * sign(cos(a)) * pow(abs(cos(a)), 0.6), OPENH * pow(sin(a), 0.65), -1); })), OA = az(arch(1));
  const pole = onXZ(0, 0), half = (c, s) => s > 0 ? part(c, 0.5, 1) : part(c, 0.5, 0), st = {}, hems = {}, tape = [];
  const side = (c, q) => { const g = frames(c, 10)[5]; return sign(g.S.dot(q.clone().sub(g.p))); }, dot = p => { const f = () => p.clone(); f.pts = [p]; f.len = 0.01; return f; };
  let holes = null, weave = null; if (mesh.length) { const t = meshCloth(), c = t.map.image, g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = d.data[i + 3]; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); holes = new THREE.CanvasTexture(c); holes.wrapS = holes.wrapT = THREE.RepeatWrapping; holes.anisotropy = 8; weave = t.normalMap; for (const x of [holes, weave]) x.repeat.set(TILE / 1.3, TILE / 1.56); } // trucker mesh, a hole every 3 mm
  const open = token => mesh.includes(token);
  const shell = (o, token, name) => { const m = fab(token, 0.42), cut = { alphaMap: holes, alphaTest: 0.5, alphaToCoverage: true }; if (open(token)) { Object.assign(m, cut); add(panel({ tile: [TILE, TILE], ...o, h: (o.h || 0) - 0.05 }), Object.assign(fab(token, 0.42), cut), name + '_inner', token, cap, false); } return add(panel({ tile: [TILE, TILE], ...o }), m, name, token); };
  // stitch both sides of a seam: [token, a point on that side]
  const seam = (c, A_, B_, a = 0.01, b = 0.99) => { for (const [t, q] of [A_, B_]) { const k = side(c, q); (st[t] ||= []).push(...seamStitch(c, 0.26 * k, 0.016, a, b)); if (open(t)) (hems[t] ||= []).push(ribbon(c, 0, 0.45 * k, 0.006, 0.02)); } tape.push(ribbon(c, -0.55, 0.55, -0.16, 0.03)); };
  const edgeTape = (c, t, q, w = 0.6) => { const k = side(c, q); (hems[t] ||= []).push(ribbon(c, -0.04 * k, w * k, 0.02, 0.045, 110), ribbon(c, -0.04 * k, w * k, -0.14, 0.04, 110)); (st[t] ||= []).push(...seamStitch(c, (w - 0.1) * k, 0.075)); };
  const hemOf = (a, b, t) => { const c = baseArc(a, b, 40), k = side(c, project(V(sin((a + b) / 2), 0.35, cos((a + b) / 2)))), n = Z.bind ? 'bind' : t; (hems[n] ||= []).push(ribbon(c, -0.02 * k, 0.55 * k, 0.015, 0.045, 90), ribbon(c, -0.02 * k, 0.55 * k, -0.13, 0.03, 90)); (st[n] ||= []).push(...seamStitch(c, 0.44 * k, 0.068)); };
  const eye = (p, t) => { const n = normalAt(p), M4 = new THREE.Matrix4().compose(lift(p, 0.02), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n), V(1, 1, 1)); (rings[t] ||= []).push(new THREE.TorusGeometry(0.24, 0.085, 12, 36).scale(1, 1, 0.7).applyMatrix4(M4)); add(new THREE.CircleGeometry(0.18, 24).applyMatrix4(M4), solidMat('hole', { color: '#08080a', roughness: 1 }), 'Eyelet_hole', t, cap, false); }, rings = {};
  const START = Z.visor[0] - 0.17, all = Z.front === 0 ? () => 'crown' : t => t; // the dad hat is one colour all over

  const LAYOUT = {
    /* six wedges that meet at the button. front: 2 = two front panels, 1 = one, 0 = the whole crown shares one colour */
    async round() {
      const [fa, ra] = Z.seams, mer = a => curve([base(a), ...range(22, t => { const b0 = base(a), f0 = Math.atan2(b0.y / H, hypot(b0.x / W, b0.z / L)), f = f0 + (PI / 2 - f0) * (0.06 + 0.94 * t); return project(V(sin(a) * cos(f), sin(f) * H / W * 0.9, cos(a) * cos(f))); }).slice(0, -1), pole], 160);
      const F = { 1: mer(fa), [-1]: mer(-fa) }, B = { 1: mer(ra), [-1]: mer(-ra) }, top = () => pole.clone(), midF = mer(0.0001), midB = curve([onXY(0, OPENH, -1), ...range(16, t => { const f = Math.asin(OPENH / H) + (PI / 2 - Math.asin(OPENH / H)) * (0.05 + 0.95 * t); return project(V(0, sin(f) * H / W * 0.9, -cos(f))); }).slice(0, -1), pole], 120);
      if (Z.front === 1) shell({ b: baseArc(-fa, fa), t: top, l: F[-1], r: F[1], nu: 110, nv: 100, ch: chart(V(0, 5, 9)), free: 'b' }, 'pc', 'Front_panel');
      for (const s of [1, -1]) {
        const l = s > 0, fr = all(Z.front === 1 ? 'pc' : l ? 'pc2' : 'pc'), sd = all(l ? 'pls' : 'prs'), bk = all(l ? 'plb' : 'prb'), nm = l ? 'left' : 'right', pf = project(V(s * 4, 5, 8)), ps = project(V(s * 9, 5, 0)), pb = project(V(s * 5, 6, -7));
        if (Z.front !== 1) shell({ b: baseArc(0, s * fa), t: top, l: midF, r: F[s], nu: 70, nv: 100, ch: chart(V(s * 4, 5, 8)), free: 'b' }, fr, 'Front_panel_' + nm);
        shell({ b: baseArc(s * fa, s * ra), t: top, l: F[s], r: B[s], nu: 80, nv: 90, ch: chart(V(s * 9, 5, 0)), free: 'b' }, sd, 'Side_panel_' + nm);
        const ha = half(arch, s), bA = baseArc(s * OA, s * ra), K = clamp(bA.len / (bA.len + ha.len), 0.1, 0.6);
        shell({ b: u => u < 1 - K ? ha(u / (1 - K)) : bA((u - 1 + K) / K), t: top, l: midB, r: B[s], nu: 90, nv: 90, ch: chart(V(s * 4, 6, -7)), free: 'b' }, bk, 'Back_panel_' + nm);
        seam(F[s], [fr, pf], [sd, ps], 0.01, 0.94); seam(B[s], [sd, ps], [bk, pb], 0.01, 0.94); edgeTape(ha, bk, pb); hemOf(s * START, s * ra, sd); hemOf(s * ra, s * OA, bk);
        const E_ = (x, z, t) => eye(project(V(x, H * 0.72, z)), t); // rough aim, the crown pulls it into place
        if (Z.eyelets.includes('f')) eye(onXY(s * W * 0.46, H * 0.73, 1), fr); if (Z.eyelets.includes('s')) eye(onXZ(s * W * 0.83, 0), sd); if (Z.eyelets.includes('b')) eye(onXY(s * W * 0.47, H * 0.71, -1), bk);
        await tick();
      }
      const L_ = project(V(3, 5, 8)), R_ = project(V(-3, 5, 8)), Lb = project(V(3, 7, -7)), Rb = project(V(-3, 7, -7)); if (Z.front !== 1) seam(midF, [all('pc2'), L_], [all('pc'), R_], 0.01, 0.93); seam(midB, [all('plb'), Lb], [all('prb'), Rb], 0.02, 0.92);
    },
    /* bands that run from the visor over the head to the back */
    async run() {
      const fz = (x, y) => onXY(x * W, y * H, 1), bz = (x, y) => onXY(x * W, y * H, -1), over = (x, z) => onXZ(x * W, z * L), at = x => { let lo = 0, hi = 1.5; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; base(m).x < x * W ? lo = m : hi = m; } return lo; };
      const a1 = at(0.27), a2 = at(0.72), a3 = at(0.93), P = [0.62, 0.55], K = [OPEN / W * 0.93, OPENH / H * 0.84];
      const back = curve(range(40, t => { const x = (t * 2 - 1) * P[0]; return bz(x, 0.7 - (0.7 - P[1]) * pow(abs(x / P[0]), 2)); }), 160), kc = 0.5 - 0.5 * 0.33 / P[0] * 0.98;
      const kOf = y => { let b = 0.5, m = 9; range(300, t => { const u = 0.5 + t / 2, d = abs(arch(u).y - y); if (d < m) { m = d; b = u; } }); return b; }, uK = kOf(K[1] * H), u3 = kOf(0.17 * H), side_ = (s, a, b) => s > 0 ? part(arch, a, b) : part(arch, 1 - a, 1 - b);
      const S1 = s => curve([base(s * a1), fz(s * 0.268, 0.45), fz(s * 0.262, 0.8), over(s * 0.245, 0.4), over(s * 0.23, 0), over(s * 0.245, -0.35), bz(s * 0.29, 0.86), s > 0 ? back(1 - kc) : back(kc)], 160);
      const S2 = s => curve([base(s * a2), fz(s * 0.735, 0.35), fz(s * 0.72, 0.58), over(s * 0.68, 0.36), over(s * 0.66, 0), over(s * 0.68, -0.34), bz(s * 0.66, 0.68), bz(s * P[0], P[1])], 160);
      const sidePt = (s, y, z) => { const r_ = pow(1 - pow(y, Q), 1 / Q); return V(s * W * pow(pow(r_, M) - pow(abs(z), M), 1 / M), y * H, z * L); };
      const S3 = s => curve([base(s * a3), sidePt(s, 0.2, 0.3), sidePt(s, 0.33, 0.08), sidePt(s, 0.36, -0.15), sidePt(s, 0.32, -0.45), bz(s * 0.8, 0.255), s > 0 ? arch(u3) : arch(1 - u3)], 160);
      const s1 = { 1: S1(1), [-1]: S1(-1) }, s2 = { 1: S2(1), [-1]: S2(-1) }, s3 = { 1: S3(1), [-1]: S3(-1) }, dg = s => curve([s > 0 ? arch(uK) : arch(1 - uK), bz(s * (K[0] + P[0]) / 2 * 1.01, (K[1] + P[1]) / 2), bz(s * P[0], P[1])], 60), d1 = { 1: dg(1), [-1]: dg(-1) };
      shell({ b: baseArc(-a1, a1), t: part(back, kc, 1 - kc), l: s1[-1], r: s1[1], nu: 40, nv: 150, ch: chart(V(0, 10, 1.5)), free: 'b' }, 'pc', 'Centre_panel');
      shell({ b: part(arch, 1 - uK, uK), t: back, l: d1[-1], r: d1[1], nu: 90, nv: 30, ch: chart(V(0, 6, -8)), free: 'b' }, 'pc', 'Back_band');
      const mc = onXZ(0, 0), mb = bz(0, 0.55);
      for (const s of [1, -1]) {
        const l = s > 0, A1 = l ? 'pls' : 'prs', A2 = l ? 'plb' : 'prb', A3 = l ? 'pl3' : 'pr3', nm = l ? 'left' : 'right', q1 = over(s * 0.45, 0), q2 = sidePt(s, 0.62, -0.05), q3 = sidePt(s, 0.15, -0.15);
        shell({ b: baseArc(s * a1, s * a2), t: l ? part(back, 1 - kc, 1) : part(back, kc, 0), l: s1[s], r: s2[s], nu: 50, nv: 150, ch: chart(V(s * 4, 9, 1)), free: 'b' }, A1, 'Band_1_' + nm);
        const e1 = side_(s, u3, uK), j = e1.len / (e1.len + d1[s].len), up = t => t < j ? e1(t / j) : d1[s]((t - j) / (1 - j)); up.len = e1.len + d1[s].len;
        shell({ b: s3[s], t: s2[s], l: baseArc(s * a3, s * a2, 20), r: up, nu: 130, nv: 40, ch: chart(V(s * 9, 6, -0.5)), free: 'lr' }, A2, 'Band_2_' + nm);
        shell({ b: baseArc(s * a3, s * OA), t: s3[s], l: dot(base(s * a3)), r: side_(s, 1, u3), nu: 130, nv: 34, ch: chart(V(s * 9, 2, -1)), free: 'blr' }, A3, 'Band_3_' + nm);
        seam(s1[s], ['pc', mc], [A1, q1]); seam(s2[s], [A1, q1], [A2, q2]); seam(s3[s], [A2, q2], [A3, q3], 0.03, 0.99); seam(d1[s], ['pc', mb], [A2, sidePt(s, 0.5, -0.7)], 0.05, 0.95); hemOf(s * START, s * OA, A3); await tick();
      }
      seam(part(back, kc, 1 - kc), ['pc', mc], ['pc', mb]); for (const s of [1, -1]) seam(s > 0 ? part(back, 1 - kc, 1) : part(back, kc, 0), [s > 0 ? 'pls' : 'prs', over(s * 0.45, -0.3)], ['pc', mb]); edgeTape(part(arch, 1 - uK, uK), 'pc', mb, 0.5); for (const s of [1, -1]) { edgeTape(side_(s, u3, uK), s > 0 ? 'plb' : 'prb', sidePt(s, 0.45, -0.6), 0.5); edgeTape(side_(s, u3, 1), s > 0 ? 'pl3' : 'pr3', sidePt(s, 0.1, -0.6), 0.5); }
    },
    /* flat front, two panels over the head, two sides */
    async camp() {
      const a = W / 9.1, b = H / 10.8, c = L / 10, XY = (x, y, s) => onXY(x * a, y * b, s), XZ = (x, z) => onXZ(x * a, z * c); // lines were read off a drawing 9.1 x 10 x 10.8
      const FX0 = 7.0, FY = 6.75, FA = az(XY(7.25, 0, 1)), RA = az(XY(5.85, 0, -1)), frontTop = curve(range(40, t => { const x = (t * 2 - 1) * FX0; return XY(x, 8.0 - 1.25 * pow(abs(x / FX0), 2.1), 1); }));
      const F = s => curve([base(s * FA), XY(s * 7.2, 2.6, 1), XY(s * 7.1, 4.8, 1), XY(s * FX0, FY, 1)], 100), E = s => curve([XY(s * FX0, FY, 1), XZ(s * 6.45, 4.9), XZ(s * 5.95, 2), XZ(s * 5.8, -1.5), XZ(s * 5.95, -4.8), XY(s * 6.2, 6.6, -1), XY(s * 6.15, 3.4, -1), XY(s * 5.85, 0, -1)], 220);
      const mid = curve([XY(0, 8, 1), ...range(10, t => XZ(0, 7 - 14 * t)), XY(0, 7.2, -1), XY(0, 6.0, -1), onXY(0, OPENH, -1)], 200), f = { 1: F(1), [-1]: F(-1) }, e = { 1: E(1), [-1]: E(-1) }; let kr = 0.6, bz = 9; range(200, t => { const p = e[1](t); if (p.z < 0 && abs(p.y - 7.4 * b) < bz) { bz = abs(p.y - 7.4 * b); kr = t; } });
      shell({ b: baseArc(-FA, FA), t: frontTop, l: f[-1], r: f[1], nu: 110, nv: 70, ch: chart(V(0, 4.2, 9)), free: 'b' }, 'pc', 'Front_panel');
      for (const s of [1, -1]) {
        const l = s > 0, sd = l ? 'pls' : 'prs', tp = l ? 'plb' : 'prb', nm = l ? 'left' : 'right', sm = project(V(s * 9, 4, -0.5)), tm = onXZ(s * 2, 0), fm = onXY(s * 2, 4, 1);
        shell({ b: baseArc(s * FA, s * RA), t: part(e[s], 0, kr), l: f[s], r: part(e[s], 1, kr), nu: 100, nv: 70, ch: chart(V(s * 9, 4, -0.5)), free: 'b' }, sd, 'Side_panel_' + nm);
        const bA = baseArc(s * OA, s * RA), ha = half(arch, s), K = 0.22; shell({ b: half(frontTop, s), t: u => u < 1 - K ? ha(u / (1 - K)) : bA((u - 1 + K) / K), l: mid, r: e[s], nu: 60, nv: 150, ch: chart(V(s * 2, 10.5, -1.5)), h: 0.012, free: 't' }, tp, 'Top_panel_' + nm);
        seam(f[s], [sd, sm], ['pc', fm]); seam(e[s], [tp, tm], [sd, sm]); seam(half(frontTop, s), [tp, onXZ(s * 2, 3)], ['pc', fm]); edgeTape(ha, tp, onXY(s * 3, 6, -1)); hemOf(s * START, s * RA, sd); hemOf(s * RA, s * OA, tp); for (const z of [0.9, -3.3]) eye(project(V(s * 9, 4.9, z * 1.03)), sd); await tick();
      }
      seam(mid, ['plb', onXZ(2, 0)], ['prb', onXZ(-2, 0)]);
    },
  };
  await LAYOUT[Z.layout]();
  for (const k in hems) add(mergeGeometries(hems[k]), fab(k, 0.42), 'Hem_' + k, k);
  for (const k in st) add(stitches(st[k], 0.22, 0.025), solidMat('thread_' + k, { roughness: 0.7 }), 'Stitching_' + k, k, cap, false);
  for (const k in rings) add(mergeGeometries(rings[k]), solidMat('thread_' + k), 'Eyelets_' + k, k);
  add(mergeGeometries(tape), solidMat('tape', { roughness: 0.8 }), 'Seam_tape', 'tape', cap, false);
  add(flip(grid(180, 10, (u, v) => { const a = (u * 2 - 1) * (OA - 0.02), b = base(a), q = project(V(b.x, b.y + v * 3.2, b.z)); return { p: lift(q, -0.2 - 0.12 * sin(v * PI)), uv: [u * 28, v * 2.6] }; })), solidMat('sweat', { roughness: 0.9 }), 'Sweatband', 'sweat', cap, false);
  if (Z.button) { const g = new THREE.SphereGeometry(0.78, 48, 24); g.scale(1, 0.42, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.12) p.setY(i, -0.12); g.computeVertexNormals(); g.translate(0, H + 0.14, 0); add(g, fab('button'), 'Top_button', 'button'); }
  await tick();

  /* visor */
  const [TH, REACH, XW, SQ, LIFT, DROP] = Z.visor, I1 = base(TH), TIP = L + REACH, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  let visorBits = [];
  const brimRaw = (s, t) => { const i = base(s * TH), al = s * PI / 2, ex = 2 / SQ, X = XW + (I1.x - XW) * pow(abs(sin(al)), 12), x = X * sign(s) * pow(abs(sin(al)), ex), z = I1.z + (TIP - I1.z) * pow(max(0, cos(al)), ex), far = smooth(cos(al) * 2.4), n = normalAt(i).setY(0).normalize(), yo = I1.y + (LIFT - DROP * pow(x / XW, 2) - I1.y) * far; return V(i.x + (x - i.x) * t - n.x * 0.15 * (1 - t), i.y + 0.05 + (yo - i.y) * pow(max(0, t), 1.1), i.z + (z - i.z) * t - n.z * 0.15 * (1 - t)); };
  const len = s => brimRaw(s, 1).distanceTo(brimRaw(s, 0));
  const brimAt = (s, t, h) => { const d = 0.004, q = s > 0 ? -1 : 1, ds = brimRaw(s + q * d, t).sub(brimRaw(s, t)).multiplyScalar(q), dt = brimRaw(s, t + d).sub(brimRaw(s, t - d)), n = dt.cross(ds).normalize(); return { p: brimRaw(s, t).addScaledVector(n, h), N: n }; };
  const sOf = u => 0.975 * sin((u * 2 - 1) * PI / 2), uvB = (s, t) => { const r = brimRaw(s, t); return [r.x / TILE, -r.z / TILE]; };
  function visor() {
    visorBits.forEach(x => { cap.remove(x); x.geometry.dispose(); }); visorBits = [];
    const sheet = (h, up) => { const g = grid(120, 28, (u, v) => { const s = sOf(u), t = v * (1 - min(0.5, 0.28 / len(s))); return { p: brimAt(s, t, h).p, uv: uvB(s, t) }; }); return up ? flip(g) : g; };
    const roll = pr => flip(grid(160, pr.length - 1, (u, v) => { const s = sOf(u), [a, h] = pr[Math.round(v * (pr.length - 1))], l = len(s), k = min(1, l / 0.8), t = max(0.02, 1 - a * k / l); return { p: brimAt(s, t, h).p, uv: uvB(s, t) }; }));
    const v = add(mergeGeometries([sheet(0.16, true), roll([[0.28, 0.16], [0.12, 0.155], [0.02, 0.12], [-0.03, 0.04], [-0.03, -0.04], [0.0, -0.1]])]), vm, 'Visor_top', 'visor'), w = add(mergeGeometries([sheet(-0.18, false), roll([[0.0, -0.09], [0.03, -0.14], [0.12, -0.175], [0.28, -0.18]])]), um, 'Visor_under', 'under');
    if (Z.bind) visorBits.push(add(roll([[0.5, 0.17], [0.47, 0.21], [0.25, 0.225], [0.06, 0.2], [-0.07, 0.1], [-0.08, -0.12], [0.06, -0.22], [0.25, -0.245], [0.47, -0.23], [0.5, -0.19]]), fab('bind'), 'Visor_binding', 'bind'));
    const rows = h => [0.6, 1.15, 1.7, 2.25, 2.8, 3.35].flatMap(q => { const P = range(420, t => { const s = sOf(t), l = len(s); return q < l * 0.88 ? { s, t: 1 - q / l, p: brimRaw(s, 1 - q / l) } : null; }).filter(Boolean), out = []; let a = 0; for (let i = 1; i < P.length; i++) { a += P[i].p.distanceTo(P[i - 1].p); if (a > 0.33) { a = 0; const k = brimAt(P[i].s, P[i].t, h); out.push({ p: k.p, T: k.p.clone().sub(brimAt(P[i - 1].s, P[i - 1].t, h).p).normalize(), N: k.N }); } } return out; });
    visorBits.push(v, w, add(stitches(rows(0.17), 0.21, 0.024), solidMat('thread_visor', { roughness: 0.7 }), 'Visor_stitching', 'visor', cap, false), add(stitches(rows(-0.19), 0.21, 0.024), solidMat('thread_under', { roughness: 0.7 }), 'Under_stitching', 'under', cap, false));
  }
  const vm = fab('visor'), um = fab('under'); visor();
  await tick();

  /* rope */
  const rope = new THREE.Group(); rope.name = 'Rope'; cap.add(rope);
  { const R = 0.21, end = TH - 0.02, P = range(700, t => { const a = (t * 2 - 1) * end, b = base(a), n = normalAt(b); return { p: project(b.clone().setY(b.y + 0.28)).addScaledVector(n, 0.18 - 0.3 * pow(abs(t * 2 - 1), 60)), n }; }); let l = 0; const ls = P.map((q, i) => i ? l += q.p.distanceTo(P[i - 1].p) : 0);
    add(flip(grid(700, 24, (u, v) => { const i = Math.round(u * 700), q = P[i], t = P[min(700, i + 1)].p.clone().sub(P[max(0, i - 1)].p).normalize(), x = q.n.clone().addScaledVector(t, -q.n.dot(t)).normalize(), y = t.clone().cross(x), a = v * TAU, r = R * (0.92 + 0.13 * abs(sin(ls[i] * 5 + a * 2.5))); return { p: q.p.clone().addScaledVector(x, cos(a) * r).addScaledVector(y, sin(a) * r), c: 0.72 + 0.28 * abs(sin(ls[i] * 5 + a * 2.5)) }; })), solidMat('rope', { roughness: 0.65, vertexColors: true }), 'Rope', 'rope', rope); }
  rope.visible = false;

  /* rear closures: one group for each choice, built the first time it is used */
  const strapArc = curve(range(60, t => onXY(5.2 - 10.4 * t, 1.05, -1))), aL = strapArc.len, aM = aL / 2;
  const put = (o, out) => (x, y) => { const tuck = out ? 0 : clamp((abs(x) - OPEN + 0.5) / 0.6, 0, 1) * 0.32; const p = strapArc(clamp((x + aM) / aL, 0, 1)), n = V(p.x / W / W, 0, p.z / L / L).normalize(); return { p: p.setY(y).addScaledVector(n, o - tuck), N: n }; }; // x runs, tucked inside the crown at both ends, to the viewer's right, seen from behind
  const drape = (g, o, out) => { const p = g.attributes.position, w = put(0, out); for (let i = 0; i < p.count; i++) { const q = w(p.getX(i), p.getY(i)), z = p.getZ(i) + o; p.setXYZ(i, q.p.x + q.N.x * z, q.p.y, q.p.z + q.N.z * z); } return toCreasedNormals(g, 0.7); };
  const slab = (s, d, b = 0.03) => { const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 20 }).translate(0, 0, b); return new TessellateModifier(0.4, 6).modify(g.index ? g.toNonIndexed() : g); };
  const place = (x, y, o, out) => { const q = put(o, out)(x, y); return new THREE.Matrix4().makeBasis(V(0, 1, 0).cross(q.N), V(0, 1, 0), q.N).setPosition(q.p); };
  const Y = 1.06, strap = (a, b, h = 2) => rr(b - a, h, 0.06, (a + b) / 2, Y), tongue = (a, b, h, S = THREE.Shape) => { const r = h / 2, s = new S(); s.moveTo(a, Y - r); s.lineTo(b - r, Y - r); s.absarc(b - r, Y, r, -PI / 2, PI / 2); s.lineTo(a, Y + r); s.closePath(); return s; };
  const clothM = solidMat('strap', { roughness: 0.8, ...fabricTex('Cotton'), normalScale: new THREE.Vector2(0.5, 0.5) }), plas = solidMat('snap', { roughness: 0.38 }), hw = solidMat('metal', { roughness: 0.3, metalness: 0.9 }), blk = solidMat('buckle', { color: '#2b2b2e', roughness: 0.5 }), edge = solidMat('thread_strap');
  const row = (y, a, b, o) => range(Math.round((b - a) / 0.3), t => { const q = put(o)(a + (b - a) * t, y); return { p: q.p, T: V(0, 1, 0).cross(q.N), N: q.N }; });
  const two = (g, end = 1.6) => { add(drape(slab(strap(-4.9, 4.9), 0.1), -0.26), clothM, 'Strap', 'strap', g); add(drape(slab(strap(-4.9, end), 0.1), -0.13), clothM, 'Strap_over', 'strap', g); add(stitches([...row(0.2, -4.3, end - 0.1, -0.02), ...row(1.92, -4.3, end - 0.1, -0.02)], 0.18, 0.02), edge, 'Strap_stitching', 'strap', g, false); };
  const ringOf = (w, h, t, x, d = 0.14) => { const s = rr(w, h, 0.18); s.holes.push(rr(w - 2 * t, h - 2 * t, 0.1, 0, 0, THREE.Path)); return block(s, d, 0.04).applyMatrix4(place(x, Y, -0.06)); };
  const tail = (g, end) => add(drape(slab(tongue(1, end, 1.9), 0.1), 0.05, true), clothM, 'Strap_tail', 'strap', g); // the free end lies outside, over the crown
  const plate = (g, x) => { const h = 2.36, t = []; for (let i = 0; i <= 12; i++) { const a = i / 12; t.push([(a - 0.5) * h, 0.16 + 0.1 * pow(sin(a * PI), 0.35)]); } const w = put(0, true); add(faceOut(grid(6, 12, (u, v) => { const [y, d] = t[Math.round(v * 12)], q = w(x - 0.62 + u * 1.24, Y + y); return { p: q.p.addScaledVector(q.N, d + (v === 0 || v === 1 ? -0.2 : 0)) }; })), hw, 'Press_plate', 'metal', g); add(block(rr(1.24, h, 0.12), 0.2, 0.05).applyMatrix4(place(x, Y, 0.0, true)), hw, 'Press_body', 'metal', g); };
  const CL = {
    'Snapback': g => { const HX = [-2.35, -1.45, -0.55, 0.35, 1.25, 2.1]; add(drape(slab(rr(8.3, 1.86, 0.06, 0.7, Y), 0.13), -0.3), solidMat('snapLo', { roughness: 0.45 }), 'Snap_under', 'snap', g); const o = tongue(-4.8, 2.75, 2); for (const x of HX) { const h = new THREE.Path(); h.absarc(x, Y, 0.27, 0, TAU, true); o.holes.push(h); } add(drape(slab(o, 0.12), -0.12), plas, 'Snap_over', 'snap', g);
      const wire = (h, end, r) => { const q = h / 2, P = [...range(40, t => [-4.8 + (end - q + 4.8) * t, Y - q]), ...range(24, t => [end - q + q * cos(-PI / 2 + PI * t), Y + q * sin(-PI / 2 + PI * t)]).slice(1, -1), ...range(40, t => [end - q - (end - q + 4.8) * t, Y + q])]; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(([x, y]) => put(0)(x, y).p)), 240, r, 10); }; add(mergeGeometries([wire(1.88, 2.69, 0.065), wire(0.88, 2.32, 0.028)]), plas, 'Snap_rims', 'snap', g);
      const S = [], R = []; for (const x of [...HX, 3.0]) { const m4 = place(x, Y, -0.17); S.push(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 24).rotateX(PI / 2).translate(0, 0, 0.05).applyMatrix4(m4), new THREE.SphereGeometry(0.19, 24, 14).scale(1, 1, 0.55).translate(0, 0, 0.13).applyMatrix4(m4)); if (x < 2.5) R.push(new THREE.TorusGeometry(0.3, 0.04, 8, 36).translate(0, 0, 0.18).applyMatrix4(m4)); } add(mergeGeometries([...S, ...R]), plas, 'Snap_studs', 'snap', g); },
    'Velcro': g => { two(g, 1.9); add(stitches([...row(Y, 1.6, 1.85, -0.02)], 0.1, 0.02), edge, 'Velcro_end', 'strap', g, false); add(drape(slab(strap(1.95, 3.5, 1.7), 0.05, 0.015), -0.17), blk, 'Velcro_loop', 'strap', g); },
    'Nylon Strap with Clip': g => { add(drape(slab(strap(-4.9, 4.9), 0.1), -0.26), clothM, 'Strap', 'strap', g); const b = new THREE.Group(); b.applyMatrix4(place(-0.9, Y, -0.12)); g.add(b); const fr = rr(3, 2.7, 0.34); fr.holes.push(rr(0.52, 2.05, 0.1, 0.92, 0, THREE.Path)); add(block(fr, 0.26, 0.07), blk, 'Clip_frame', 'strap', b); add(block(rr(1.3, 2.74, 0.1, -0.02), 0.38, 0.06), blk, 'Clip_body', 'strap', b); add(drape(slab(strap(0.8, 4.8, 1.96), 0.09), -0.13), clothM, 'Strap_fold', 'strap', g); },
    'Fabric Strap with Metal Slide': g => { two(g, 0); add(ringOf(1.4, 2.4, 0.2, 0.1), hw, 'Slide', 'metal', g); add(block(rr(0.2, 2.2, 0.05), 0.12, 0.03).applyMatrix4(place(0.1, Y, -0.02)), hw, 'Slide_bar', 'metal', g); },
    'Fabric Strap with Metal Press': g => { two(g, 1.6); tail(g, 4.6); plate(g, 1.7); },
    'Fabric Strap with Metal Press and Grommet': g => { two(g, 1.6); add(drape(slab(strap(1, 3.75, 1.7), 0.1), 0.05, true), clothM, 'Strap_tail', 'strap', g); plate(g, 1.5); const q = rr(0.95, 2.5, 0.42); q.holes.push(rr(0.6, 2.1, 0.28, 0, 0, THREE.Path)); add(block(q, 0.2, 0.08).applyMatrix4(place(3.8, Y, 0.06, true)), hw, 'Loop', 'metal', g); },
    'Fabric with Slide Zipper': g => { add(drape(slab(strap(-4.9, 1.6, 1.8), 0.12), -0.22), clothM, 'Strap', 'strap', g); const z = []; range(46, t => { const i = Math.round(t * 46), x = -3.4 + t * 4.7, q = put(-0.085)(x, Y + (i % 2 ? 0.42 : -0.42)); if (i) { const o = z.last; z.push({ p: q.p.clone().lerp(o.p, 0.5), T: q.p.clone().sub(o.p).normalize(), N: q.N }); } z.last = q; }); add(stitches(z, 0.82, 0.022), edge, 'Zigzag', 'strap', g, false); add(block(rr(1.5, 2.1, 0.22), 0.34, 0.08).applyMatrix4(place(2.1, Y, -0.16)), blk, 'Slide_lock', 'metal', g); add(block(rr(0.7, 1.2, 0.12), 0.12, 0.04).applyMatrix4(place(2.1, Y, 0.14)), blk, 'Slide_lock_key', 'metal', g); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(range(12, t => put(-0.08)(2.7 + 2.1 * t, Y).p)), 40, 0.16, 12), blk, 'Slide_cord', 'strap', g); },
    'Leather Strap with Metal Press': g => { two(g, 1.6); tail(g, 4.4); plate(g, 1.7); },
    'Leather Strap with Buckle': g => { two(g, 2.9); const q = rr(1.9, 2.5, 0.5); q.holes.push(rr(1.4, 2.0, 0.34, 0, 0, THREE.Path)); add(block(q, 0.2, 0.08).applyMatrix4(place(0.4, Y, -0.05)), hw, 'Buckle', 'metal', g); add(new THREE.CapsuleGeometry(0.09, 1.3, 6, 12).rotateZ(PI / 2).applyMatrix4(place(0.45, Y, 0.1)), hw, 'Buckle_pin', 'metal', g); for (const x of [-2.4, -1.5, 1.9]) add(new THREE.CircleGeometry(0.12, 20).applyMatrix4(place(x, Y, -0.012)), solidMat('hole'), 'Strap_hole', 'strap', g, false); },
  };
  const closures = {};

  /* artwork: any picture becomes a raised piece that follows the cap */
  const IN = 2.54, [fY, sZ, sY, bY, tZ, uZ] = Z.spots, S = 2 * W * Z.unit[0] / 50, SS = 2 * L * Z.unit[1] / 50; // cm per inch; cm per drawing unit seen from the front and from the side
  const spots = { // x, y in cm from where the drawing puts the spot, y down
    'Front': (x, y) => { const q = onXY(clamp(x, -W * 0.93, W * 0.93), clamp(fY * H - y, hem(0) + 0.05, H * 0.93), 1); return { p: lift(q, 0.03), N: normalAt(q) }; },
    'Back': (x, y) => { const q = onXY(clamp(-x, -W * 0.93, W * 0.93), clamp(bY * H - y, 0.1, H * 0.93), -1); return { p: lift(q, 0.03), N: normalAt(q) }; },
    'Left Side': (x, y) => onSide(1, L - sZ * 2 * L - x, sY * H - y), 'Right Side': (x, y) => onSide(-1, L - sZ * 2 * L + x, sY * H - y),
    'Top': (x, y) => { const q = onXZ(clamp(-y, -W * 0.88, W * 0.88), clamp(-L + tZ * 2 * L + x, -L * 0.9, L * 0.9)); return { p: lift(q, 0.03), N: normalAt(q) }; },
    'Under Brim': (x, y) => underAt(y, -L + uZ * 2 * L + x),
  };
  const onSide = (s, z, y) => { y = clamp(y, 0.1, H * 0.89); z = clamp(z, -L * 0.93, L * 0.93); const r = pow(1 - pow(y / H, Q), 1 / Q), x = W * pow(max(0.02, pow(r, M) - pow(abs(z / L), M)), 1 / M), q = V(s * x, y, z); return { p: lift(q, 0.03), N: normalAt(q) }; };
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
    const r = p.rot * PI / 180, cs = cos(r), sn = sin(r), k = /Side/.test(p.loc) ? SS : S;
    const m = grid(nx, ny, (u, v) => { const i = Math.round(u * nx), j = Math.round(v * ny), t = min(1, B[id(i, j)] / round), up = height * sqrt(1 - pow(1 - t, 2)), x = (u - 0.5) * w, y = (v - 0.5) * h, X = p.dx * k + x * cs - y * sn, Y_ = p.dy * k + x * sn + y * cs, o = at(X, Y_); return { p: o.p.addScaledVector(o.N, up), uv: [u, 1 - v] }; });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let nm = null; if (surf) { nm = (reliefTex[surf] ||= RELIEF[surf]()).normalMap.clone(); nm.repeat.set(w / 1.2, h / 1.2); nm.needsUpdate = true; }
    const mat = new THREE.MeshPhysicalMaterial({ map: t, roughness: rough, metalness: fxKind(p.t) === 'metal' ? 0.6 : 0, specularIntensity: 0.6, normalMap: nm, normalScale: new THREE.Vector2(0.6, 0.6), alphaTest: 0.5, alphaToCoverage: true, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 });
    flip(m); const x = add(m, mat, 'Art_' + p.n, 'art:' + p.i, art, height > 0.05); x.userData.label = p.loc; return x;
  }

  const METAL = { brass: '#b0843a', 'latón': '#b0843a', nickel: '#b8bcc2', 'níquel': '#b8bcc2', black: '#26262a', negro: '#26262a', gold: '#d4af37', dorado: '#d4af37', silver: '#c8ccd2' }; // the page translates these names
  /* apply(design) -> true if the outline changed and shadows need redrawing */
  async function apply(d) {
    let shape = false; const col = (k, fb) => d.colors[k] || d.colors.crown || fb || '#1a1a1a';
    for (const k in cloths) { const name = (d.fabrics[k] || d.fabrics.crown || 'Cotton').replace(/ .*/, ''), tx = fabricTex(TEX[name] || FAB[name] ? name : 'Cotton'), [ro, re, sp] = FAB[name] || FAB.Cotton, pat = d.patterns[k] || (!d.colors[k] && d.patterns.crown); for (const m of cloths[k]) { m.color.set(pat ? '#ffffff' : col(k)); m.map = pat || tx.map; m.normalMap = m.alphaMap ? weave : tx.normalMap; m.roughness = ro; m.specularIntensity = sp; m.normalScale.set(re, re); m.needsUpdate = true; } const th = mats['thread_' + k]; if (th) th.color.copy(shade(d.solid[k] || col(k))); }
    mats.tape.color.set(col('tape', '#5aa9c0')); mats.sweat.color.set(col('sweat', '#262626')); const band = d.snap || col('strap'); clothM.color.set(band); edge.color.copy(shade(band)); /* one field holds the colour of every closure */ clothM.roughness = /Leather/.test(d.closure) ? 0.5 : 0.8;
    plas.color.set(d.snap || '#1c1c1e'); mats.snapLo?.color.copy(new THREE.Color(d.snap || '#1c1c1e')).multiplyScalar(0.7); hw.color.set(METAL[Object.keys(METAL).find(k => (d.metal || '').toLowerCase().includes(k))] || METAL.silver);
    if (rope.visible !== !!d.rope) { rope.visible = !!d.rope; shape = true; } if (d.rope) mats.rope.color.set(d.rope);
    const key = CL[d.closure] ? d.closure : 'Snapback'; for (const k in closures) if (closures[k].visible && k !== key) { closures[k].visible = false; shape = true; } if (!closures[key]) { const g = closures[key] = new THREE.Group(); g.name = 'Closure'; cap.add(g); CL[key](g); shape = true; mats.snapLo?.color.copy(new THREE.Color(d.snap || '#1c1c1e')).multiplyScalar(0.7); } if (!closures[key].visible) { closures[key].visible = true; shape = true; }
    const ak = JSON.stringify(d.art.map(p => [p.i, p.t, p.loc, p.w, p.h, p.dx, p.dy, p.rot, p.url && p.url.length + p.url.slice(-40)]));
    if (ak !== artKey) { artKey = ak; const old = [...art.children]; const fresh = []; for (const p of d.art) fresh.push(await piece(p)); if (artKey === ak) { old.forEach(x => { art.remove(x); x.geometry.dispose(); x.material.map?.dispose(); x.material.dispose(); }); } else fresh.forEach(x => x && art.remove(x)); shape = true; }
    return shape;
  }
  return { cap, apply };
}
