// MODULE: crowns. A crown = a profile (its shape) + a cut (its panels). Any profile works with any cut.
import { THREE, mergeGeometries, V, project, normalAt, lift, onXY, onXZ, base, az, curve, range, part, chart, panel, frames, ribbon, stitches, seamStitch, clamp } from '../capkit.js';
const { abs, pow, sign, sin, cos, PI, hypot } = Math;
import { TILE, meshMaps } from './fabrics.js';
/* PROFILE: how the crown stands. Centimetres. W, L: half width and half length. H: height without the button. M, Q: how square it is from above and from the side. wave: how much soft cloth ripples. seams: where the side seams of six wedges start, in radians */
export const PROFILES = {
  low: { es: 'Baja y suave', W: 8.83, L: 9.73, H: 10.7, M: 2.12, Q: 2.45, wave: 1.5, seams: [1.03, 2.05] },
  sport: { es: 'Baja deportiva', W: 8.72, L: 9.79, H: 10.6, M: 2.15, Q: 2.5, wave: 0.9, seams: [1.03, 2.05] },
  camp: { es: 'Baja cuadrada', W: 8.71, L: 9.57, H: 10.7, M: 2.3, Q: 2.8, wave: 0.7, seams: [1.03, 2.05] },
  mid: { es: 'Media firme', W: 8.81, L: 9.71, H: 11.3, M: 2.15, Q: 2.8, wave: 0.6, seams: [1.03, 2.05] },
  high: { es: 'Alta y recta', W: 8.83, L: 9.61, H: 12.0, M: 2.2, Q: 3.4, wave: 0.4, seams: [1.03, 2.08] },
};
/* PANELS: how the crown is cut. parts: the pieces a customer can colour, with the panel names of the quote builder. button, eyelets: what this cut normally carries */
export const PANELS = {
  six: { es: '6 paneles', layout: 'round', front: 2, button: 1, eyelets: 'fsb', parts: [['pc', 'Frente derecho'], ['pc2', 'Frente izquierdo'], ['prs', 'Lado derecho'], ['pls', 'Lado izquierdo'], ['prb', 'Atrás derecho'], ['plb', 'Atrás izquierdo']] },
  five: { es: '5 paneles', layout: 'round', front: 1, button: 1, eyelets: 'sb', parts: [['pc', 'Frente'], ['prs', 'Lado derecho'], ['pls', 'Lado izquierdo'], ['prb', 'Atrás derecho'], ['plb', 'Atrás izquierdo']] },
  seven: { es: '7 paneles running', layout: 'run', button: 0, eyelets: '', parts: [['pc', 'Centro'], ['prs', 'Banda 1 derecha'], ['pls', 'Banda 1 izquierda'], ['prb', 'Banda 2 derecha'], ['plb', 'Banda 2 izquierda'], ['pr3', 'Banda 3 derecha'], ['pl3', 'Banda 3 izquierda']] },
  brow: { es: '7 paneles frente bajo', layout: 'brow', button: 1, eyelets: '', parts: [['pc', 'Frente'], ['pr3', 'Arriba derecho'], ['pl3', 'Arriba izquierdo'], ['prs', 'Lado derecho'], ['pls', 'Lado izquierdo'], ['prb', 'Atrás derecho'], ['plb', 'Atrás izquierdo']] },
  camp: { es: '5 paneles camp', layout: 'camp', button: 0, eyelets: 'camp', parts: [['pc', 'Frente'], ['prs', 'Lado derecho'], ['pls', 'Lado izquierdo'], ['prb', 'Arriba derecho'], ['plb', 'Arriba izquierdo']] },
};

/* builds the crown with its seams, hems, eyelets and inside tape */
export async function crown(k) {
  const { Z, W, L, H, M, Q, OPEN, OPENH, base, baseArc, cap, fab, solidMat, add, mesh, tick } = k;

  const arch = curve(range(60, t => { const a = PI * (1 - t); return onXY(OPEN * sign(cos(a)) * pow(abs(cos(a)), 0.6), OPENH * pow(sin(a), 0.65), -1); })), OA = az(arch(1));
  const pole = onXZ(0, 0), half = (c, s) => s > 0 ? part(c, 0.5, 1) : part(c, 0.5, 0), st = {}, hems = {}, tape = [];
  const side = (c, q) => { const g = frames(c, 10)[5]; return sign(g.S.dot(q.clone().sub(g.p))); }, dot = p => { const f = () => p.clone(); f.pts = [p]; f.len = 0.01; return f; };
  const open = token => mesh.includes(token), { holes, weave } = mesh.length ? meshMaps() : {};
  const shell = (o, token, name) => { const m = fab(token, 0.42), cut = { alphaMap: holes, alphaTest: 0.5, alphaToCoverage: true }; if (open(token)) { Object.assign(m, cut); add(panel({ tile: [TILE, TILE], ...o, h: (o.h || 0) - 0.05 }), Object.assign(fab(token, 0.42), cut), name + '_inner', token, cap, false); } return add(panel({ tile: [TILE, TILE], ...o }), m, name, token); };
  // stitch both sides of a seam: [token, a point on that side]
  const seam = (c, A_, B_, a = 0.01, b = 0.99) => { for (const [t, q] of [A_, B_]) { const k = side(c, q); (st[t] ||= []).push(...seamStitch(c, 0.26 * k, 0.016, a, b)); if (open(t)) (hems[t] ||= []).push(ribbon(c, 0, 0.45 * k, 0.006, 0.02)); } tape.push(ribbon(c, -0.55, 0.55, -0.16, 0.03)); };
  const edgeTape = (c, t, q, w = 0.6) => { const k = side(c, q); (hems[t] ||= []).push(ribbon(c, -0.04 * k, w * k, 0.02, 0.045, 110), ribbon(c, -0.04 * k, w * k, -0.14, 0.04, 110)); (st[t] ||= []).push(...seamStitch(c, (w - 0.1) * k, 0.075)); };
  const hemOf = (a, b, t) => { const c = baseArc(a, b, 40), k = side(c, project(V(sin((a + b) / 2), 0.35, cos((a + b) / 2)))), n = Z.bind && Z.bind !== 'visor' ? 'bind' : t; (hems[n] ||= []).push(ribbon(c, -0.02 * k, 0.55 * k, 0.015, 0.045, 90), ribbon(c, -0.02 * k, 0.55 * k, -0.13, 0.03, 90)); (st[n] ||= []).push(...seamStitch(c, 0.44 * k, 0.068)); };
  const eye = (p, t) => { if (open(t)) return; const n = normalAt(p), M4 = new THREE.Matrix4().compose(lift(p, 0.02), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n), V(1, 1, 1)); (rings[t] ||= []).push(new THREE.TorusGeometry(0.24, 0.085, 12, 36).scale(1, 1, 0.7).applyMatrix4(M4)); add(new THREE.CircleGeometry(0.18, 24).applyMatrix4(M4), solidMat('hole', { color: '#08080a', roughness: 1 }), 'Eyelet_hole', t, cap, false); }, rings = {};
  const START = Z.visor.start - 0.17, all = Z.oneColor ? () => 'crown' : t => t; // the dad hat is one colour all over

  const LAYOUT = {
    /* six wedges that meet at the button. front: 2 = two front panels, 1 = one */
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
    /* low front panel, two small ones above it, sides and back that reach the button (the cut of the AFTER Electric Blue) */
    async brow() {
      const a = W / 8.8, b = H / 11, c = L / 9.6, XY = (x, y, s) => onXY(x * a, y * b, s), XZ = (x, z) => onXZ(x * a, z * c), top = () => pole.clone(), FA = 0.94; // lines were read off a crown 8.8 x 9.6 x 11
      const frontTop = curve(range(40, t => { const x = (t * 2 - 1) * 6.75; return XY(x, 8.55 - 1.65 * pow(abs(x / 6.75), 2.5), 1); })), corner = XY(6.75, 6.9, 1);
      const F = s => curve([base(s * FA), XY(s * 7.35, 3.2, 1), XY(s * 7.15, 5.2, 1), XY(s * 6.75, 6.9, 1), XZ(s * 5.2, 3.35), XZ(s * 3.1, 1.9), XZ(s * 1.3, 0.75), pole], 200), B = s => curve([XY(s * 7.75, 0, -1), XY(s * 7.65, 3, -1), XY(s * 7.1, 5.6, -1), XZ(s * 5.7, -3.7), XZ(s * 3.6, -2.2), XZ(s * 1.5, -0.9), pole], 200);
      const f = { 1: F(1), [-1]: F(-1) }, r = { 1: B(1), [-1]: B(-1) }, midF = curve([XY(0, 8.55, 1), ...range(8, t => XZ(0, 6 * (1 - t)))]), midB = curve([onXY(0, OPENH, -1), XY(0, 6.8, -1), XY(0, 8.6, -1), ...range(6, t => XZ(0, -5.8 * (1 - t)))]), RA = az(r[1](0)); let tc = 0, best = 9; range(400, t => { const d = f[1](t).distanceTo(corner); if (d < best) { best = d; tc = t; } });
      shell({ b: baseArc(-FA, FA), t: frontTop, l: part(f[-1], 0, tc), r: part(f[1], 0, tc), nu: 120, nv: 80, ch: chart(V(0, 4.9, 9)), free: 'b' }, 'pc', 'Front_panel');
      for (const s of [1, -1]) {
        const l = s > 0, up = l ? 'pl3' : 'pr3', sd = l ? 'pls' : 'prs', bk = l ? 'plb' : 'prb', nm = l ? 'left' : 'right', qf = onXY(s * 3, 4, 1), qu = onXZ(s * 2.2, 3.6), qs = project(V(s * 9, 5, 0)), qb = project(V(s * 5, 6, -7)), ft = half(frontTop, s);
        shell({ b: ft, t: top, l: midF, r: part(f[s], tc, 1), nu: 50, nv: 60, ch: chart(V(s * 3, 9, 4)) }, up, 'Upper_panel_' + nm);
        shell({ b: baseArc(s * FA, s * RA), t: top, l: f[s], r: r[s], nu: 90, nv: 90, ch: chart(V(s * 8, 5, 0)), free: 'b' }, sd, 'Side_panel_' + nm);
        const bA = baseArc(s * OA, s * RA), ha = half(arch, s), K = clamp(bA.len / (bA.len + ha.len), 0.1, 0.6); shell({ b: u => u < 1 - K ? ha(u / (1 - K)) : bA((u - 1 + K) / K), t: top, l: midB, r: r[s], nu: 90, nv: 90, ch: chart(V(s * 3.5, 6.5, -6)), free: 'b' }, bk, 'Back_panel_' + nm);
        seam(part(f[s], 0, tc), ['pc', qf], [sd, qs]); seam(part(f[s], tc, 1), [up, qu], [sd, qs], 0.01, 0.92); seam(ft, ['pc', qf], [up, qu]); seam(r[s], [sd, qs], [bk, qb], 0.01, 0.94); edgeTape(ha, bk, qb); hemOf(s * START, s * RA, sd); hemOf(s * RA, s * OA, bk); await tick();
      }
      seam(midF, ['pl3', onXZ(2, 4)], ['pr3', onXZ(-2, 4)], 0.02, 0.9); seam(midB, ['plb', project(V(3, 7, -7))], ['prb', project(V(-3, 7, -7))], 0.02, 0.92);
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
        seam(f[s], [sd, sm], ['pc', fm]); seam(e[s], [tp, tm], [sd, sm]); seam(half(frontTop, s), [tp, onXZ(s * 2, 3)], ['pc', fm]); edgeTape(ha, tp, onXY(s * 3, 6, -1)); hemOf(s * START, s * RA, sd); hemOf(s * RA, s * OA, tp); if (Z.eyelets) for (const z of [0.9, -3.3]) eye(project(V(s * 9, 4.9, z * 1.03)), sd); await tick();
      }
      seam(mid, ['plb', onXZ(2, 0)], ['prb', onXZ(-2, 0)]);
    },
  };
  await LAYOUT[Z.layout]();
  for (const k in hems) add(mergeGeometries(hems[k]), fab(k, 0.42), 'Hem_' + k, k);
  for (const k in st) add(stitches(st[k], 0.22, 0.025), solidMat('thread_' + k, { roughness: 0.7 }), 'Stitching_' + k, k, cap, false);
  for (const k in rings) add(mergeGeometries(rings[k]), solidMat('thread_' + k), 'Eyelets_' + k, k);
  add(mergeGeometries(tape), solidMat('tape', { roughness: 0.8 }), 'Seam_tape', 'tape', cap, false);
  return { OA, weave };
}
