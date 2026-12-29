// MODULE: fabrics. Texture, relief and shine of every cloth, at real size. Add one: a texture in fabricTex, a row in FAB, a name in FABRICS.
import { THREE, cloth, noise, meshCloth } from '../capkit.js';
const { abs, sin, PI, sqrt } = Math, TAU = 2 * PI;
export const TILE = 1.6; // centimetres covered by one repeat of a texture
/* fabric textures, drawn by code: what shows until the scans load. Grey, tinted by the part's colour */
export const TEX = {};
export const fabricTex = name => TEX[name] ||= ({
  Cotton: () => cloth(256, (x, y) => { const w = sin((x + y) * 26 * TAU) * 0.6 + sin((x - y) * 26 * TAU) * 0.3; return [w * 0.5 + noise(x, y) * 0.35, 0.95 + w * 0.05]; }, 1.1),
  Polyester: () => cloth(512, (x, y) => { const k = sin((x + y) * TAU * 28) > 0, w = (k ? sin(x * TAU * 56) : sin(y * TAU * 56)) * 0.5 + 0.5; return [w * 0.8 + noise(x, y) * 0.25, 0.96 + 0.04 * w]; }, 0.9),
  Waterproof: () => cloth(512, (x, y) => { const w = sin(x * TAU * 48) * sin(y * TAU * 48); return [w * 0.3, 0.97 + 0.03 * w]; }, 0.8),
  Denim: () => cloth(512, (x, y) => { const d = sin((x + y) * TAU * 40), n = noise(x * 0.5, y); return [d * 0.8 + n * 0.5, 0.86 + 0.12 * d * 0.5 + 0.14 * (n - 0.4)]; }, 1.3),
  Corduroy: () => cloth(256, (x, y) => { const r = abs(sin(x * PI * 6)); return [sqrt(r) * 7 + noise(x, y) * 0.5, 0.62 + 0.38 * sqrt(r)]; }, 0.9),
  Suede: () => cloth(256, (x, y) => { const n = noise(x, y) * 0.5 + noise(x * 0.37, y * 0.61) * 0.5; return [n * 1.2, 0.9 + 0.12 * n]; }, 0.9),
}[name] || (() => fabricTex('Cotton')))();
/* Scans of real cloth (Poly Haven, CC0), cut to a seamless piece by 3d/tex/prep.py: its size in cm, how deep its relief looks, its fuzz (soft light at the edges) how white the cross threads are, and how strong its light and dark (1 = as scanned). Colour stays the customer's: file 1 is only light and dark (R) and white threads (G), file 2 is the relief */
export const SCAN = { Cotton: [13.95, 11.94, 0.9, 0.25, 0], Polyester: [11.71, 12.94, 0.9, 0.1, 0], Waterproof: [12.64, 13.94, 0.7, 0, 0], Denim: [12.46, 13.27, 0.9, 0.2, 0.75], Corduroy: [11.71, 14.2, 1.5, 0.3, 0, 1.8], Suede: [14.47, 14.36, 0.75, 0.5, 0] };
const scans = {}, load = (f, w, h) => new THREE.TextureLoader().loadAsync(new URL('../tex/' + f + '.webp', import.meta.url).href).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(TILE / w, TILE / h); t.anisotropy = 16; return t; });
/* loads a cloth once. If it cannot be read (no signal), the drawn texture above stays */
export const loadScan = n => scans[n] ||= SCAN[n] ? Promise.all([load(n.toLowerCase(), ...SCAN[n]), load(n.toLowerCase() + '_n', ...SCAN[n])]).then(([map, normalMap]) => ({ map, normalMap }), () => (delete scans[n], null)) : Promise.resolve(null);
/* teaches a cloth material to read a scan: colour x light and dark, plus the white threads of denim */
export const scanned = m => { const u = m.userData.scan = { on: { value: 0 }, weft: { value: 0 }, amp: { value: 1 } }, was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uOn = u.on; s.uniforms.uWeft = u.weft; s.uniforms.uAmp = u.amp; s.fragmentShader = 'uniform float uOn, uWeft, uAmp;\n' + s.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
  vec4 sc = texture2D(map, vMapUv);
  if (uOn > 0.5) { float l = pow(pow(sc.r, 2.2) * 1.8, uAmp); vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = mix(c * l, mix(c, vec3(0.62, 0.64, 0.65), 0.35 + 0.4 * lum) , clamp(sc.g * 1.6, 0.0, 1.0) * uWeft); } else diffuseColor *= sc;
#endif`); }; m.customProgramCacheKey = () => 'scan' + key; return m; };
export const FAB = { Cotton: [0.86, 0.45, 0.35], Polyester: [0.66, 0.4, 0.45], Waterproof: [0.42, 0.3, 0.6], Denim: [0.9, 0.8, 0.25], Corduroy: [0.92, 1, 0.2], Suede: [0.98, 0.7, 0.1] }; // roughness, relief, shine
export const shade = c => { const q = new THREE.Color(c), h = {}; q.getHSL(h, THREE.SRGBColorSpace); return new THREE.Color().setHSL(h.h, h.s * 0.85, h.l < 0.22 ? h.l + 0.16 : h.l * 0.72, THREE.SRGBColorSpace); };
/* trucker mesh, a hole every 3 mm: any panel can be cut from it */
export function meshMaps() {
  const t = meshCloth(), c = t.map.image, g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = d.data[i + 3]; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); const holes = new THREE.CanvasTexture(c); holes.wrapS = holes.wrapT = THREE.RepeatWrapping; holes.anisotropy = 8; const weave = t.normalMap; for (const x of [holes, weave]) x.repeat.set(TILE / 1.3, TILE / 1.56);
  return { holes, weave };
}
/* what a picker shows */
export const FABRICS = { Cotton: 'Algodón', Polyester: 'Poliéster', Waterproof: 'Waterproof', Denim: 'Denim', Corduroy: 'Corduroy', Suede: 'Suede', Mesh: 'Malla (mesh)' }; // Mesh only on crown panels
