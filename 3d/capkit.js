// capkit: shared tools for building caps in Three.js. Units are centimetres. +Z front, +X wearer's left, +Y up.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
export { THREE, mergeGeometries, toCreasedNormals, TessellateModifier, SVGLoader };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { abs, pow, sign, sin, cos, exp, min, max, PI, hypot, sqrt } = Math;
const clamp = (x, a, b) => min(b, max(a, x));

/* ---------- crown surface: one smooth closed-form shell that every panel, seam and patch sits on ---------- */
let A = 8.8, C = 9.6, H = 11, M = 2.2, Q = 2.35, WAVE = 1;
// half width, half length, height, plan squareness, profile fullness, wrinkle amount
const setCrown = o => { ({ A, C, H, M, Q, WAVE } = { A, C, H, M, Q, WAVE, ...o }); };
const project = p => {
  const y = max(p.y, 0), r = pow(pow(abs(p.x / A), M) + pow(abs(p.z / C), M), 1 / M);
  return p.clone().setY(y).multiplyScalar(pow(pow(r, Q) + pow(y / H, Q), -1 / Q));
};
const normalAt = p => {
  const r = max(1e-5, pow(pow(abs(p.x / A), M) + pow(abs(p.z / C), M), 1 / M)), k = pow(r, Q - M);
  return V(k * pow(abs(p.x / A), M - 1) * sign(p.x) / A, pow(max(p.y, 0) / H, Q - 1) / H, k * pow(abs(p.z / C), M - 1) * sign(p.z) / C).normalize();
};
// soft fabric tension: broad, shallow waves
const wave = p => 0.05 * sin(p.x * 0.75 + p.y * 0.9 + 1) * sin(p.z * 0.6 - p.y * 0.5) + 0.028 * sin(p.x * 1.7 - p.z * 1.3) * sin(p.y * 1.5 + p.z * 0.8 + 2);
const lift = (p, h) => p.clone().addScaledVector(normalAt(p), h + WAVE * wave(p) * clamp(p.y / 2, 0, 1));
const onXY = (x, y, s) => {
  const r = pow(1 - pow(y / H, Q), 1 / Q);
  return V(x, y, s * C * pow(max(0, pow(r, M) - pow(abs(x / A), M)), 1 / M));
};
const onXZ = (x, z) => project(V(x, H * pow(max(0, 1 - pow(pow(abs(x / A), M) + pow(abs(z / C), M), Q / M)), 1 / Q), z));
const base = az => project(V(sin(az), 0, cos(az)));

function curve(pts, n = 120) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const s = c.getSpacedPoints(n).map(project);
  const f = t => { const i = clamp(t, 0, 1) * n, k = min(n - 1, i | 0); return s[k].clone().lerp(s[k + 1], i - k); };
  f.pts = s; f.len = s.reduce((a, p, i) => i ? a + p.distanceTo(s[i - 1]) : 0, 0);
  return f;
}
const range = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const rev = c => { const f = t => c(1 - t); f.pts = [...c.pts].reverse(); f.len = c.len; return f; };
const part = (c, a, b) => { const f = t => c(a + (b - a) * t); f.pts = range(80, f); f.len = c.len * abs(b - a); return f; };

const az = p => Math.atan2(p.x, p.z);
/* ---------- flattening charts, so cloth grids and holes keep their real size on every panel ---------- */
function chart(center) {
  const c = project(center), d = c.clone().normalize(), up = abs(d.y) > 0.9 ? V(0, 0, -1) : V(0, 1, 0);
  const y = up.addScaledVector(d, -up.dot(d)).normalize(), x = y.clone().cross(d), R = c.length();
  const raw = (a, b) => { const r = hypot(a, b) / R; return r < 1e-7 ? c.clone() : project(d.clone().multiplyScalar(cos(r)).addScaledVector(x, sin(r) * a / R / r).addScaledVector(y, sin(r) * b / R / r)); };
  const kx = 2 / raw(1, 0).distanceTo(raw(-1, 0)), ky = 2 / raw(0, 1).distanceTo(raw(0, -1));
  return {
    at: (a, b) => raw(a * kx, b * ky),
    uv: p => { const q = p.clone().normalize(), g = Math.acos(clamp(q.dot(d), -1, 1)), u = q.dot(x), v = q.dot(y), l = hypot(u, v) || 1; return [g * R * u / l, g * R * v / l]; },
  };
}

/* ---------- geometry builders ---------- */
function grid(nu, nv, f) { // f(u, v) -> {p, uv, c}
  const pos = [], uv = [], col = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const r = f(i / nu, j / nv); pos.push(r.p.x, r.p.y, r.p.z); uv.push(...(r.uv || [i / nu, j / nv])); const c = r.c ?? 1; col.push(c, c, c);
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function flip(g) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } g.computeVertexNormals(); return g; }
function faceOut(g) { // make sure a crown piece faces away from the head
  const p = g.attributes.position, n = g.attributes.normal; let s = 0; const a = V(), b = V();
  for (let i = 0; i < p.count; i += 7) s += normalAt(a.fromBufferAttribute(p, i)).dot(b.fromBufferAttribute(n, i));
  return s < 0 ? flip(g) : g;
}
function panel({ b, t, l, r, nu, nv, ch, h = 0, tile, free = '' }) {
  const p00 = b(0), p10 = b(1), p01 = t(0), p11 = t(1), wu = (p00.distanceTo(p10) + p01.distanceTo(p11)) / 2, wv = (l.len + r.len) / 2;
  return faceOut(grid(nu, nv, (u, v) => {
    const p = b(u).multiplyScalar(1 - v).addScaledVector(t(u), v).addScaledVector(l(v), 1 - u).addScaledVector(r(v), u)
      .addScaledVector(p00, -(1 - u) * (1 - v)).addScaledVector(p10, -u * (1 - v)).addScaledVector(p01, -(1 - u) * v).addScaledVector(p11, -u * v);
    const q = project(p), d = min(free.includes('l') ? 9 : u * wu, free.includes('r') ? 9 : (1 - u) * wu, free.includes('b') ? 9 : v * wv, (1 - v) * wv);
    const along = (q.x + q.z * 0.8 + q.y) * 5.2, dip = exp(-d / 0.13), pucker = 0.012 * sin(along) * exp(-d / 0.5);
    const [a, c] = ch.uv(q);
    return { p: lift(q, h - 0.05 * dip + pucker), uv: [a / tile[0], c / tile[1]], c: 1 - 0.3 * dip };
  }));
}
function frames(c, n) { return range(n, t => { const p = c(t), T = c(min(1, t + 0.004)).sub(c(max(0, t - 0.004))).normalize(), N = normalAt(p); return { p, T, N, S: T.clone().cross(N).normalize(), t }; }); }
// a folded strip of cloth lying on the crown, between two sideways offsets
function ribbon(c, a, b, h, th = 0.05, n = 110, tile = 0.8) {
  const F = frames(c, n), prof = [[0, -th], [0.02, th * 0.5], [0.12, th], [0.5, th * 1.05], [0.88, th], [0.98, th * 0.5], [1, -th]];
  return faceOut(grid(n, 6, (u, v) => {
    const f = F[Math.round(u * n)], [w, k] = prof[Math.round(v * 6)], o = a + (b - a) * w;
    return { p: lift(project(f.p.clone().addScaledVector(f.S, o)), h + k), uv: [u * c.len / tile, o / tile] };
  }));
}
// individual thread stitches
const bead = new THREE.SphereGeometry(1, 6, 4);
function stitches(list, len = 0.23, r = 0.03) { // list of {p, T, N}
  const bp = bead.attributes.position, bi = bead.index.array, pos = [], nor = [], idx = [], s = V(), v = V();
  for (const { p, T, N } of list) {
    const o = pos.length / 3; s.copy(T).cross(N).normalize();
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
      v.copy(p).addScaledVector(T, y * len / 2).addScaledVector(s, x * r).addScaledVector(N, z * r); pos.push(v.x, v.y, v.z);
      v.set(0, 0, 0).addScaledVector(T, y * 0.3).addScaledVector(s, x).addScaledVector(N, z).normalize(); nor.push(v.x, v.y, v.z);
    }
    for (const i of bi) idx.push(o + i);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
const STEP = 0.34;
function seamStitch(c, off, h = 0.035, a = 0.01, b = 0.99) {
  return frames(part(c, a, b), Math.round(c.len * (b - a) / STEP)).map(f => ({ p: lift(project(f.p.clone().addScaledVector(f.S, off)), h), T: f.T, N: f.N }));
}
function shapesOf(d) { return new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${d.map(x => `<path d="${x}"/>`).join('')}</svg>`).paths.flatMap(p => p.toShapes()); }
function solid(shapes, { cx, cy, k, depth, bevel = 0.045, rot = 0 }) { // SVG shapes -> raised rubber, in cm, y up
  const gs = shapes.map(s => {
    const e = new THREE.ExtrudeGeometry(s, { depth: max(0.001, (depth - bevel) / k), bevelThickness: bevel / k, bevelSize: bevel * 0.8 / k, bevelOffset: -bevel * 0.8 / k, bevelSegments: 4, curveSegments: 10 });
    e.translate(-cx, -cy, 0); e.scale(k, -k, k); if (rot) e.rotateZ(rot);
    const i = e.index ? e.toNonIndexed() : e, p = i.attributes.position.array; // y flip reverses the winding
    for (let t = 0; t < p.length; t += 9) for (let q = 0; q < 3; q++) { const x = p[t + q]; p[t + q] = p[t + 3 + q]; p[t + 3 + q] = x; }
    const f = new Float32Array(p.length / 3 * 2); for (let t = 0; t < f.length / 2; t++) { f[t * 2] = p[t * 3]; f[t * 2 + 1] = p[t * 3 + 1]; } i.setAttribute('uv', new THREE.BufferAttribute(f, 2)); return i;
  });
  return mergeGeometries(gs);
}
function wrap(g, ch, ox, oy, h) { // lay a flat relief onto the crown
  const p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) { const q = ch.at(p.getX(i) + ox, p.getY(i) + oy), n = normalAt(q); v.copy(lift(q, h)).addScaledVector(n, p.getZ(i)); p.setXYZ(i, v.x, v.y, v.z); }
  return toCreasedNormals(g, 0.7);
}
const rr = (w, h, r, x = 0, y = 0, S = THREE.Shape) => { const s = new S(), a = x - w / 2, b = y - h / 2; s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.absarc(a + w - r, b + r, r, -PI / 2, 0); s.lineTo(a + w, b + h - r); s.absarc(a + w - r, b + h - r, r, 0, PI / 2); s.lineTo(a + r, b + h); s.absarc(a + r, b + h - r, r, PI / 2, PI); s.lineTo(a, b + r); s.absarc(a + r, b + r, r, PI, 1.5 * PI); return s; };
const block = (shape, d, bev = 0.05) => toCreasedNormals(new THREE.ExtrudeGeometry(shape, { depth: d - 2 * bev, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, bev), 0.6);

/* ---------- procedural cloth textures ---------- */
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function cloth(n, fn, strength, m = n) { // fn(x, y) in 0..1 -> [height, shade, alpha]
  const h = new Float32Array(n * m), a = canvas(n, m), b = canvas(n, m), ca = a.getContext('2d'), cb = b.getContext('2d'), ia = ca.createImageData(n, m), ib = cb.createImageData(n, m);
  for (let y = 0, i = 0; y < m; y++) for (let x = 0; x < n; x++, i++) { const [q, s, al = 1] = fn(x / n, y / m); h[i] = q; const c = clamp(s, 0, 1) * 255; ia.data.set([c, c, c, clamp(al, 0, 1) * 255], i * 4); }
  for (let y = 0, i = 0; y < m; y++) for (let x = 0; x < n; x++, i++) {
    const dx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * strength, dy = (h[((y + 1) % m) * n + x] - h[((y + m - 1) % m) * n + x]) * strength, l = 1 / hypot(dx, dy, 1);
    ib.data.set([(-dx * l * 0.5 + 0.5) * 255, (dy * l * 0.5 + 0.5) * 255, (l * 0.5 + 0.5) * 255, 255], i * 4);
  }
  ca.putImageData(ia, 0, 0); cb.putImageData(ib, 0, 0);
  const t = (c, s) => { const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; if (s) x.colorSpace = THREE.SRGBColorSpace; return x; };
  return { map: t(a, 1), normalMap: t(b) };
}
const tau = 2 * PI, noise = (() => { const r = new Float32Array(4096); let s = 7; for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; r[i] = s / 2147483647; } return (x, y) => r[((x * 512 | 0) * 71 + (y * 512 | 0) * 1931) & 4095]; })();
const ripstop = dark => cloth(512, (x, y) => {
  const g = q => { const d = abs(((q * 4) % 1) - 0.5) * 2; return exp(-pow((1 - d) / 0.075, 2)); }, r = max(g(x), g(y)), w = sin(x * tau * 64) * sin(y * tau * 64);
  return [r * 1.5 + w * 0.22 + noise(x, y) * 0.12, dark ? 0.86 + 0.14 * r + w * 0.02 : 0.93 + 0.07 * r + w * 0.015 - 0.05 * exp(-pow((1 - r) / 0.25, 2)) * 0];
}, 1.5);
const MESH = [2.0, 2.4]; // 4 x 4 hole pitches
const meshCloth = () => cloth(1024, (x, y) => {
  let e = 9; const u = x * 4, v = y * 4;
  for (const [ox, oy] of [[0, 0], [0.5, 0.5]]) { const dx = abs(((u + ox) % 1) - 0.5) / 0.235, dy = abs(((v + oy) % 1) - 0.5) / 0.285; e = min(e, pow(pow(dx, 1.45) + pow(dy, 1.45), 1 / 1.45)); }
  const t = clamp((e - 1) / 0.5, 0, 1), k = sin((u + v) * tau * 7) * sin((u - v) * tau * 7);
  return [sqrt(t) * 5 + k * 0.35 + noise(x, y) * 0.25, 0.8 + 0.2 * sqrt(t) + k * 0.025, 0.5 + (e - 1) * 7];
}, 0.9);
const plain = () => cloth(256, (x, y) => { const w = sin(x * tau * 24) * sin(y * tau * 24); return [w * 0.5 + noise(x, y) * 0.3, 0.95 + w * 0.04]; }, 1.1);
const twill = () => cloth(256, (x, y) => { const w = sin((x * 26 + y * 26) * tau) * 0.6 + sin((x - y) * 26 * tau) * 0.3; return [w * 0.5 + noise(x, y) * 0.35, 0.95 + w * 0.05]; }, 1.1);
const webbing = () => cloth(256, (x, y) => { const c = x * 16, k = (c | 0) % 2, a = abs(sin(c * PI)), b = abs(sin((y * 8 + k * 0.5) * PI)); return [a * 1.6 + b * 1.6, 0.7 + 0.16 * a + 0.16 * b]; }, 1.4);
const cordTex = () => cloth(256, (x, y) => { const a = sin((x * 6 + y * 4) * tau), b = sin((x * 6 - y * 4) * tau), f = ((x * 6 + y * 4) % 3 < 0.5 && b > 0) ? 1 : 0; return [max(a, b) * 1.5, f ? 1 : 0.78 + 0.12 * max(a, b)]; }, 1.4);

// cloth that is lit less on the inside of the cap, since there is no light in there
const inside = (m, k) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n if(!gl_FrontFacing) diffuseColor.rgb*=${k.toFixed(2)};`); }; m.customProgramCacheKey = () => 'in' + k; return m; };


/* ---------- puff print: real inflated relief from a flat outline ---------- */
// shapes: THREE.Shape[] in SVG units. toXY maps SVG units to cm on a plane (y up). put(x, y) -> {p, N} lays that plane on the cap.
function puff(shapes, toXY, put, { height = 0.27, round = 0.34, step = 0.04, dome = 0.05 } = {}) {
  const geos = shapes.map(s => {
    const { shape, holes } = s.extractPoints(14), rings = [shape, ...holes].map(r => { const q = r.map(p => toXY(p.x, p.y)); return q[0][0] === q.at(-1)[0] && q[0][1] === q.at(-1)[1] ? q.slice(0, -1) : q; });
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of rings[0]) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
    x0 -= step * 2; y0 -= step * 2; const nx = Math.ceil((x1 - x0) / step) + 3, ny = Math.ceil((y1 - y0) / step) + 3, N = nx * ny, D = new Float32Array(N), CX = new Float32Array(N), CY = new Float32Array(N);
    for (let j = 0, i = 0; j < ny; j++) for (let k = 0; k < nx; k++, i++) { // signed distance and nearest outline point
      const x = x0 + k * step, y = y0 + j * step; let b = 1e9, ins = false;
      for (const r of rings) for (let a = 0, e = r.length - 1; a < r.length; e = a++) { const [ax, ay] = r[e], [bx, by] = r[a], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), px = ax + dx * t, py = ay + dy * t, d = (x - px) ** 2 + (y - py) ** 2; if (d < b) { b = d; CX[i] = px; CY[i] = py; } if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) ins = !ins; }
      D[i] = sqrt(b) * (ins ? 1 : -1);
    }
    let S = D.map(d => max(d, 0)); // soften the ridge down the middle of each stroke
    for (let it = 0; it < 14; it++) { const n = S.slice(); for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nx - 1; k++) { const i = j * nx + k; if (D[i] > step) n[i] = (S[i] * 2 + S[i - 1] + S[i + 1] + S[i - nx] + S[i + nx]) / 6; } S = n; }
    const hgt = i => { if (D[i] <= 0) return 0; const t = min(1, S[i] / round); return height * pow(1 - pow(1 - t, 2.4), 0.5) + dome * S[i]; };
    const id = new Int32Array(N).fill(-1), pos = [], uv = [], idx = [], used = []; const vert = i => { if (id[i] < 0) { id[i] = used.length; used.push(i); } return id[i]; };
    for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nx - 1; k++) { const a = j * nx + k, b = a + 1, c = a + nx, d = c + 1, q = [a, b, d, c]; if (q.some(i => D[i] > 0)) { const v = q.map(vert); idx.push(v[0], v[1], v[2], v[0], v[2], v[3]); } }
    for (const i of used) { const k = i % nx, j = (i / nx) | 0; let x = x0 + k * step, y = y0 + j * step, h = hgt(i); if (D[i] <= 0) { x = CX[i]; y = CY[i]; h = -0.012; } const o = put(x, y); pos.push(o.p.x + o.N.x * h, o.p.y + o.N.y * h, o.p.z + o.N.z * h); uv.push(x, y); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
  return mergeGeometries(geos);
}
// drop a flat raised shape onto any surface
function drape(g, put, h = 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const o = put(p.getX(i), p.getY(i)), z = p.getZ(i) + h; p.setXYZ(i, o.p.x + o.N.x * z, o.p.y + o.N.y * z, o.p.z + o.N.z * z); } return toCreasedNormals(g, 0.7); }
export { setCrown, V, project, normalAt, lift, onXY, onXZ, base, az, curve, range, rev, part, chart, grid, flip, faceOut, panel, frames, ribbon, stitches, seamStitch, shapesOf, solid, wrap, rr, block, canvas, cloth, noise, ripstop, meshCloth, MESH, plain, twill, webbing, cordTex, inside, puff, drape, clamp };
