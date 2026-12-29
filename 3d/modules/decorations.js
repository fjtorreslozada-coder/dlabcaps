// MODULE: decorations. Technique + picture + place + size. Add a technique: its height, edge, roughness and surface in FX, and a word that finds it in fxKind.
import { THREE, V, normalAt, lift, onXY, onXZ, grid, flip, canvas, cloth, noise, puff, clamp } from '../capkit.js';
const { abs, pow, sin, cos, PI, max, min, sqrt } = Math, TAU = 2 * PI;
/* how high each decoration stands (cm), how round its edge is, roughness, surface */
export const FX = { flat: [0.05, 0.06, 0.5, 'thread'], d3: [0.28, 0.3, 0.5, 'thread'], combo: [0.17, 0.2, 0.5, 'thread'], chen: [0.32, 0.22, 0.95, 'fuzz'], chain: [0.1, 0.1, 0.6, 'thread'], metal: [0.06, 0.06, 0.28, 'thread'], sublim: [0.012, 0.05, 0.8, ''], ink: [0.015, 0.05, 0.7, ''], puff: [0.25, 0.32, 0.65, 'foam'], hd: [0.12, 0.05, 0.45, ''], heat: [0.015, 0.05, 0.4, ''], woven: [0.06, 0.05, 0.75, 'weave'], emp: [0.16, 0.08, 0.55, 'thread'], leather: [0.16, 0.08, 0.6, 'fuzz'], suede: [0.16, 0.08, 0.95, 'fuzz'], sil: [0.2, 0.1, 0.42, ''] };
const RELIEF = { thread: () => cloth(512, (x, y) => { const d = x * 26 + y * 6 + sin(y * TAU * 2) * 0.12, n = Math.floor(d), r = v => { const q = sin((((v % 26) + 26) % 26) * 127.1 + 3) * 43758.5; return q - Math.floor(q); }; return [sqrt(max(0, 1 - pow((d - n) * 2 - 1, 2))) * (1.5 + r(n)) + sin((y * 9 + r(n)) * TAU) * 0.12, 1]; }, 1.5) /* strands 0.45 mm thick, no two alike */, foam: () => cloth(256, (x, y) => [noise(x, y) * 0.5 + noise(y * 0.5, x * 0.5) * 0.7, 1], 0.5), fuzz: () => cloth(256, (x, y) => [noise(x, y) * 1.6, 1], 1), weave: () => cloth(256, (x, y) => [sin(x * TAU * 40) * sin(y * TAU * 40), 1], 1) };
const reliefTex = {};
export function fxKind(n = '') { const T = [[/Flat Embroidery/, 'flat'], [/3D Embroidery/, 'd3'], [/Combination|\+ Embroidery/, 'combo'], [/Chenille/, 'chen'], [/Chain Stitch/, 'chain'], [/Metallic/, 'metal'], [/Sublimated/, 'sublim'], [/Puff/, 'puff'], [/High Density/, 'hd'], [/Heat Transfer/, 'heat'], [/Embroidered (Patch|Edge)/, 'emp'], [/Screen Print/, 'ink'], [/Woven/, 'woven'], [/Leather/, 'leather'], [/Suede/, 'suede'], [/Silicone|Rubber/, 'sil']]; return (T.find(t => t[0].test(n)) || [0, 'flat'])[1]; }
/* what a picker shows */
export const TECHNIQUES = { 'Flat Embroidery': 'Bordado plano', '3D Embroidery': 'Bordado 3D', 'Chenille': 'Chenille', 'Chain Stitch': 'Punto de cadena', 'Metallic Embroidery': 'Bordado metálico', 'Puff Print': 'Puff print', 'Screen Printing': 'Serigrafía', 'High Density': 'Alta densidad', 'Heat Transfer': 'Heat transfer', 'Sublimated': 'Sublimado', 'Woven Label': 'Etiqueta tejida', 'Embroidered Patch': 'Parche bordado', 'Leather Patch': 'Parche de cuero', 'Suede Patch': 'Parche de suede', 'Silicone Patch': 'Parche de silicona' };
export const PLACES = { 'Front': 'Frente', 'Left Side': 'Lado izquierdo', 'Right Side': 'Lado derecho', 'Back': 'Atrás', 'Top': 'Arriba', 'Under Brim': 'Debajo de la visera' };

/* turns a picture into a raised piece that follows the cap. k.brimRaw and k.brimAt come from the visor */
export function decorations(k) {
  const { Z, W, L, H, M, Q, hem, brimRaw, brimAt, cap, add } = k;
  /* artwork: any picture becomes a raised piece that follows the cap */
  const IN = 2.54, [fY, sZ, sY, bY, tZ, uZ] = Z.spots, S = Z.unit ? 2 * W * Z.unit[0] / 50 : 1, SS = Z.unit ? 2 * L * Z.unit[1] / 50 : 1; // cm per inch; cm per drawing unit from the front and from the side (1 = the offsets are already centimetres)
  const spots = { // x, y in cm from where the drawing puts the spot, y down
    'Front': (x, y) => { const q = onXY(clamp(x, -W * 0.93, W * 0.93), clamp(fY * H - y, hem(0) + 0.05, H * 0.93), 1); return { p: lift(q, 0.03), N: normalAt(q) }; },
    'Back': (x, y) => { const q = onXY(clamp(-x, -W * 0.93, W * 0.93), clamp(bY * H - y, 0.1, H * 0.93), -1); return { p: lift(q, 0.03), N: normalAt(q) }; },
    'Left Side': (x, y) => onSide(1, L - sZ * 2 * L - x, sY * H - y), 'Right Side': (x, y) => onSide(-1, L - sZ * 2 * L + x, sY * H - y),
    'Top': (x, y) => { const q = onXZ(clamp(-y, -W * 0.88, W * 0.88), clamp(-L + tZ * 2 * L + x, -L * 0.9, L * 0.9)); return { p: lift(q, 0.03), N: normalAt(q) }; },
    'Under Brim': (x, y) => underAt(y, -L + uZ * 2 * L + x),
  };
  const onSide = (s, z, y) => { y = clamp(y, 0.1, H * 0.89); z = clamp(z, -L * 0.93, L * 0.93); const r = pow(1 - pow(y / H, Q), 1 / Q), x = W * pow(max(0.02, pow(r, M) - pow(abs(z / L), M)), 1 / M), q = V(s * x, y, z); return { p: lift(q, 0.03), N: normalAt(q) }; };
  const underAt = (x, z) => { let a = 0, b = 0.5; for (let i = 0; i < 14; i++) { const p = brimRaw(a, b), da = brimRaw(a + 0.01, b).sub(p).multiplyScalar(100), db = brimRaw(a, b + 0.01).sub(p).multiplyScalar(100), ex = x - p.x, ez = z - p.z, det = da.x * db.z - db.x * da.z || 1; a = clamp(a + (ex * db.z - db.x * ez) / det, -0.9, 0.9); b = clamp(b + (da.x * ez - ex * da.z) / det, 0.05, 0.95); } const q = brimAt(a, b, -0.185); return { p: q.p, N: q.N.negate() }; };
  // the way back: from a point of the cap to centimetres from the spot
  const LOCAL = { 'Front': c => [c.x, fY * H - c.y], 'Back': c => [-c.x, bY * H - c.y], 'Left Side': c => [L - sZ * 2 * L - c.z, sY * H - c.y], 'Right Side': c => [c.z - L + sZ * 2 * L, sY * H - c.y], 'Top': c => [c.z + L - tZ * 2 * L, -c.x], 'Under Brim': c => [c.z + L - uZ * 2 * L, c.x] };
  const art = new THREE.Group(); art.name = 'Artwork'; cap.add(art); 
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
    const k = /Side/.test(p.loc) ? SS : S;
    // q: { dx, dy, w, h, rot }, the same units the builder keeps. spot: the point of the cap under a place of the picture, u and v from 0 to 1
    const spot = (q, u, v) => { const r = q.rot * PI / 180, cs = cos(r), sn = sin(r), x = (u - 0.5) * q.w * IN, y = (v - 0.5) * q.h * IN; return at(q.dx * k + x * cs - y * sn, q.dy * k + x * sn + y * cs); };
    const shape = q => grid(nx, ny, (u, v) => { const i = Math.round(u * nx), j = Math.round(v * ny), t = min(1, B[id(i, j)] / round), up = height * sqrt(1 - pow(1 - t, 2)), o = spot(q, u, v); return { p: o.p.addScaledVector(o.N, up), uv: [u, 1 - v] }; }), m = shape(p);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let nm = null; if (surf) { nm = (reliefTex[surf] ||= RELIEF[surf]()).normalMap.clone(); nm.repeat.set(w / 1.2, h / 1.2); nm.needsUpdate = true; }
    if (surf) { const C = new Float32Array(N * 3); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = 0.7 + 0.3 * min(1, B[id(i, j)] / (round * 0.4)); C.fill(v, id(i, j) * 3, id(i, j) * 3 + 3); } if (m.attributes.position.count === N) m.setAttribute('color', new THREE.BufferAttribute(C, 3)); } // darker where it sinks into the cloth
    const mat = new THREE.MeshPhysicalMaterial({ map: t, vertexColors: !!m.attributes.color, roughness: rough, metalness: fxKind(p.t) === 'metal' ? 0.6 : 0, specularIntensity: 0.6, normalMap: nm, normalScale: new THREE.Vector2(0.9, 0.9), sheen: surf === 'thread' ? 0.2 : 0, sheenRoughness: 0.4, sheenColor: new THREE.Color('#fff'), alphaTest: 0.5, alphaToCoverage: true, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 });
    flip(m); const x = add(m, mat, 'Art_' + p.n, 'art:' + p.i, art, height > 0.05); x.userData.label = p.loc;
    // for moving it by hand: fit(q) lays the same picture somewhere else at once; local(point) says where a point of the cap falls, in builder units
    x.userData.spot = spot; x.userData.fit = q => { const n = flip(shape(q)); for (const a of ['position', 'normal']) { x.geometry.attributes[a].copy(n.attributes[a]); x.geometry.attributes[a].needsUpdate = true; } x.geometry.computeBoundingSphere(); n.dispose(); };
    x.userData.local = c => { const [a, b] = LOCAL[p.loc](c); return { x: a / k, y: b / k }; }; return x;
  }
  return { art, piece };
}
