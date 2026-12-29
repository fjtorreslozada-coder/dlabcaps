// Puts a cap together from modules: profile + panels + visor + closure + trims + fabrics + decorations.
// build(tick, recipe) takes the name of a preset or a recipe such as { profile: 'high', panels: 'camp', visor: 'curved', bind: 1 }.
import { THREE, setCrown, V, base as base0, curve, range, inside, clamp } from './capkit.js';
import { PROFILES, PANELS, crown } from './modules/crowns.js';
import { VISORS, visor } from './modules/visors.js';
import { TEX, FAB, SCAN, fabricTex, loadScan, scanned, shade } from './modules/fabrics.js';
import { sweatband, button, rope as ropeOf } from './modules/trims.js';
import { METAL, closures as closuresOf } from './modules/closures.js';
import { decorations } from './modules/decorations.js';
import { PRESETS } from './presets.js';
const { pow, cos, PI, max } = Math;

/* fills in what a recipe leaves out */
export function recipe(r) {
  const R = typeof r === 'string' ? { name: r, ...PRESETS[r] } : r, P = PROFILES[R.profile], C = PANELS[R.panels], VZ = VISORS[R.visor];
  if (!P || !C || !VZ) throw new Error('Unknown module in recipe: ' + JSON.stringify(R));
  return { spots: [VZ.drop ? 0.55 : 0.5, 0.52, 0.45, 0.68, 0.5, 1.12], open: [3.6, 5], bind: 0, ...C, ...P, ...R, visor: VZ };
}

export async function build(tick, r, mesh = []) { // mesh: the panels cut from mesh
  const Z = recipe(r), { W, L, H, M, Q } = Z, [OPEN, OPENH] = Z.open, RISE = Z.visor.rise; setCrown({ A: W, C: L, H, M, Q, WAVE: Z.wave });
  const hem = a => RISE * pow(max(0, cos(clamp(a * 90 / Z.visor.end, -PI / 2, PI / 2))), 1.5);
  const base = a => { const p = base0(a), y = hem(a), k = pow(1 - pow(y / H, Q), 1 / Q); return V(p.x * k, y, p.z * k); };
  const baseArc = (a, b, n = 60) => curve(range(n, t => base(a + (b - a) * t)));
  const cap = new THREE.Group(); cap.name = (Z.name || 'DLAB cap').replace(/\W+/g, '_');
  const cloths = {}, mats = {};
  const fab = (key, inner) => { const m = new THREE.MeshPhysicalMaterial({ color: '#222', side: THREE.DoubleSide, vertexColors: true, roughness: 0.85, specularIntensity: 0.35, normalScale: new THREE.Vector2(0.5, 0.5) }); (cloths[key] ||= []).push(m); return scanned(inner ? inside(m, inner) : m); };
  const solidMat = (key, o = {}) => mats[key] ||= new THREE.MeshPhysicalMaterial({ color: '#888', roughness: 0.5, specularIntensity: 0.6, side: THREE.DoubleSide, ...o });
  const add = (g, m, name, token, to = cap, cast = true) => { if (m.vertexColors && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); const x = new THREE.Mesh(g, m); x.name = name; x.userData.token = token; x.castShadow = cast; x.receiveShadow = true; to.add(x); return x; };

  const k = { Z, W, L, H, M, Q, OPEN, OPENH, hem, base, baseArc, cap, fab, solidMat, add, mesh, tick }; // what every module receives
  const { OA, weave } = await crown(k); k.OA = OA; sweatband(k); button(k); await tick();
  Object.assign(k, visor(k)); await tick();
  const rope = ropeOf(k), { CL, clothM, plas, hw, edge } = closuresOf(k), closures = {}, { art, piece } = decorations(k); let artKey = '';

  /* apply(design) -> true if the outline changed and shadows need redrawing */
  async function apply(d) {
    let shape = false; const col = (k, fb) => d.colors[k] || d.colors.crown || fb || '#1a1a1a';
    const named = k => (d.fabrics[k] || d.fabrics.crown || 'Cotton').replace(/ .*/, ''), scan = {}; for (const n of new Set(Object.keys(cloths).map(k => SCAN[named(k)] ? named(k) : 'Cotton'))) scan[n] = loadScan(n); for (const n in scan) scan[n] = await scan[n];
    for (const k in cloths) { const name = named(k), sc = scan[SCAN[name] ? name : 'Cotton'], [, , deep, fuzz, weft, amp = 1] = SCAN[name] || SCAN.Cotton, tx = sc || fabricTex(TEX[name] || FAB[name] ? name : 'Cotton'), [ro, re, sp] = FAB[name] || FAB.Cotton, pat = d.patterns[k] || (!d.colors[k] && d.patterns.crown); for (const m of cloths[k]) { m.color.set(pat ? '#ffffff' : col(k)); m.map = pat || tx.map; m.normalMap = m.alphaMap ? weave : tx.normalMap; m.roughness = ro; m.specularIntensity = sc ? sp * 0.55 : sp; m.normalScale.set(sc && !m.alphaMap ? deep : re, sc && !m.alphaMap ? deep : re); m.userData.scan.on.value = sc && !pat ? 1 : 0; m.userData.scan.weft.value = weft; m.userData.scan.amp.value = amp; m.sheen = m.alphaMap ? 0 : fuzz; m.sheenRoughness = 0.55; m.sheenColor.copy(m.color).lerp(new THREE.Color('#fff'), 0.06); m.needsUpdate = true; } const th = mats['thread_' + k]; if (th) th.color.copy(shade(d.solid[k] || col(k))); }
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
