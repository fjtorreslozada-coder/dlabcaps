// MODULE: fabrics. Texture, relief and shine of every cloth, at real size. Add one: a texture in fabricTex, a row in FAB, a name in FABRICS.
import { THREE, cloth, noise, meshCloth } from '../capkit.js';
const { abs, sin, PI, sqrt } = Math, TAU = 2 * PI;
/* fabric textures, grey, tinted by the part's colour */
export const TEX = {};
export const fabricTex = name => TEX[name] ||= ({
  Cotton: () => cloth(256, (x, y) => { const w = sin((x + y) * 26 * TAU) * 0.6 + sin((x - y) * 26 * TAU) * 0.3; return [w * 0.5 + noise(x, y) * 0.35, 0.95 + w * 0.05]; }, 1.1),
  Polyester: () => cloth(512, (x, y) => { const k = sin((x + y) * TAU * 28) > 0, w = (k ? sin(x * TAU * 56) : sin(y * TAU * 56)) * 0.5 + 0.5; return [w * 0.8 + noise(x, y) * 0.25, 0.96 + 0.04 * w]; }, 0.9),
  Waterproof: () => cloth(512, (x, y) => { const w = sin(x * TAU * 48) * sin(y * TAU * 48); return [w * 0.3, 0.97 + 0.03 * w]; }, 0.8),
  Denim: () => cloth(512, (x, y) => { const d = sin((x + y) * TAU * 40), n = noise(x * 0.5, y); return [d * 0.8 + n * 0.5, 0.86 + 0.12 * d * 0.5 + 0.14 * (n - 0.4)]; }, 1.3),
  Corduroy: () => cloth(256, (x, y) => { const r = abs(sin(x * PI * 6)); return [sqrt(r) * 7 + noise(x, y) * 0.5, 0.62 + 0.38 * sqrt(r)]; }, 0.9),
  Suede: () => cloth(256, (x, y) => { const n = noise(x, y) * 0.5 + noise(x * 0.37, y * 0.61) * 0.5; return [n * 1.2, 0.9 + 0.12 * n]; }, 0.9),
}[name] || (() => fabricTex('Cotton')))();
export const FAB = { Cotton: [0.86, 0.45, 0.35], Polyester: [0.66, 0.4, 0.45], Waterproof: [0.42, 0.3, 0.6], Denim: [0.9, 0.8, 0.25], Corduroy: [0.92, 1, 0.2], Suede: [0.98, 0.7, 0.1] }; // roughness, relief, shine
export const shade = c => { const q = new THREE.Color(c), h = {}; q.getHSL(h, THREE.SRGBColorSpace); return new THREE.Color().setHSL(h.h, h.s * 0.85, h.l < 0.22 ? h.l + 0.16 : h.l * 0.72, THREE.SRGBColorSpace); };
export const TILE = 1.6; // centimetres covered by one repeat of a texture
/* trucker mesh, a hole every 3 mm: any panel can be cut from it */
export function meshMaps() {
  const t = meshCloth(), c = t.map.image, g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = d.data[i + 3]; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); const holes = new THREE.CanvasTexture(c); holes.wrapS = holes.wrapT = THREE.RepeatWrapping; holes.anisotropy = 8; const weave = t.normalMap; for (const x of [holes, weave]) x.repeat.set(TILE / 1.3, TILE / 1.56);
  return { holes, weave };
}
/* what a picker shows */
export const FABRICS = { Cotton: 'Algodón', Polyester: 'Poliéster', Waterproof: 'Waterproof', Denim: 'Denim', Corduroy: 'Corduroy', Suede: 'Suede', Mesh: 'Malla (mesh)' }; // Mesh only on crown panels
