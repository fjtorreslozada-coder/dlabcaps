// The 3D view: reads the customer's design from the quote builder, draws it, and writes changes back to the same fields.
import * as THREE from 'three';
import { createStage } from './stage.js';
const DL = () => window.__DL, $ = id => document.getElementById(id), es = () => { try { return DLANG() === 'es'; } catch { return false; } }, T = (a, b) => es() ? b : a;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- parts the customer can tap, and the builder field behind each one ---------- */
const PARTS = { // token: [color field, English, Spanish]
  crown: ['color', 'Crown', 'Copa'], pc: ['pccol', 'Front panel', 'Panel del frente'], pc2: ['pc2col', 'Left front panel', 'Panel del frente izquierdo'], prs: ['prscol', 'Right side panel', 'Panel del lado derecho'], pls: ['plscol', 'Left side panel', 'Panel del lado izquierdo'], prb: ['prbcol', 'Right back panel', 'Panel de atrás derecho'], plb: ['plbcol', 'Left back panel', 'Panel de atrás izquierdo'], pr3: ['pr3col', 'Right panel 3', 'Panel derecho 3'], pl3: ['pl3col', 'Left panel 3', 'Panel izquierdo 3'],
  visor: ['vcol', 'Visor', 'Visera'], under: ['ucol', 'Under visor', 'Debajo de la visera'], bind: ['bdcol', 'Visor binding', 'Ribete de la visera'], button: ['btcol', 'Top button', 'Botón de arriba'], strap: ['snapcol', 'Closure strap', 'Correa del cierre'], snap: ['snapcol', 'Snapback', 'Snapback'], tape: ['tcol', 'Inside tape', 'Cinta interior'], sweat: ['sbcol', 'Sweatband', 'Banda interior'],
};
const NAMES = { 'Right front panel': 'Panel del frente derecho', 'Center panel': 'Panel del centro', 'Right top panel': 'Panel de arriba derecho', 'Left top panel': 'Panel de arriba izquierdo', 'Right panel 1': 'Panel derecho 1', 'Left panel 1': 'Panel izquierdo 1', 'Right panel 2': 'Panel derecho 2', 'Left panel 2': 'Panel izquierdo 2' };
const label = tok => { const P = PARTS[tok], i = DL().PNL.indexOf(tok), n = i < 0 ? null : DL().PSTY[DL().STYLES.findIndex(x => x[0] === DL().state().s[0])]?.n[i]; return n ? T(n, NAMES[n] || P[2]) : T(P[1], P[2]); };
const SWATCH = ['#1a1a1a', '#ffffff', '#8b8f96', '#c9b99a', '#14213d', '#0047d9', '#a8cdea', '#0b6b3a', '#b9f51e', '#ffd400', '#f26b1d', '#c8102e', '#ff1675', '#5b2a86', '#5a3a22', '#e8e2d4'];

/* ---------- read the design ---------- */
const pats = new Map();
async function pattern(url, swatch) { // the drawings use SVG patterns for camo, denim and so on: turn one into a texture
  const id = /url\(["']?#([^"')]+)/.exec(url)?.[1], el = id && document.getElementById(id); if (!el) return null; const src = new XMLSerializer().serializeToString(el), key = src.length + src.slice(0, 200) + src.slice(-200); if (pats.has(key)) return pats.get(key);
  const owner = el.ownerSVGElement, defs = [...owner.querySelectorAll('pattern,filter,image[id],linearGradient')].filter(x => !x.parentElement.closest('pattern')).map(x => new XMLSerializer().serializeToString(x)).join(''), N = 1024, W = +el.getAttribute('width'), tiled = swatch && W && W === +el.getAttribute('height'), U = tiled ? W * 4 : 160; // 160 drawing units = 16 cm; a fabric swatch is cut at whole repeats so it joins without a mirror
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${N}" height="${N}" viewBox="0 0 ${U} ${U}"><defs>${defs}</defs><rect width="${U}" height="${U}" fill="url(#${id})"/></svg>`;
  const tex = await new Promise(ok => { const i = new Image(); i.onload = () => { const c = Object.assign(document.createElement('canvas'), { width: N, height: N }), g = c.getContext('2d', { willReadFrequently: true }); try { g.drawImage(i, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; let r = 0, q = 0, b = 0, n = 0; for (let k = 0; k < d.length; k += 4001 * 4) { r += d[k]; q += d[k + 1]; b += d[k + 2]; n++; } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = tiled ? THREE.RepeatWrapping : THREE.MirroredRepeatWrapping; const f = tiled ? 16 / U * 2.5 : 0.1; t.repeat.set(f, f); /* swatches are drawn 2.5 times too big */ t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok({ t, solid: '#' + [r, q, b].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('') }); } catch { ok(null); } }; i.onerror = () => ok(null); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  pats.set(key, tex); return tex;
}
const meshed = () => ['prs', 'pls', 'prb', 'plb', 'pr3', 'pl3'].filter(k => /mesh|malla/i.test(DL().partFabric(k) || '')); // solid cloth unless the customer picks a fabric with "mesh" in its name
const hex = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : null;
async function design() {
  const S = DL().state(), d = { colors: {}, patterns: {}, solid: {}, fabrics: {}, closure: S.c?.[0] || 'Snapback', snap: $('snapcol')?.value, metal: $('k_metal')?.value, rope: hex(DL().ropeHex()), art: DL().placements().filter(p => p.loc !== 'Other') };
  const raw = {}; document.querySelectorAll('#lv svg [data-t]').forEach(e => { const t = e.dataset.t, f = e.getAttribute('fill') || ''; if (e.getAttribute('display') !== 'none' && (!raw[t] || /^url/.test(raw[t]))) raw[t] = f; });
  for (const t in raw) if (/^url/.test(raw[t])) { const own = !/^Denim/.test(DL().partFabric(t) || '') && hex(DL().tokenHex(t)?.h); if (own) { d.colors[t] = own; continue; } /* swatch photos are too big (corduroy ribs 8 mm) and repeat visibly: use their colour on the weave of cap.js. Denim keeps its photo, for the wash */ const p = await pattern(raw[t], !!DL().tokenHex(t)?.h); if (p) { d.patterns[t] = p.t; d.solid[t] = p.solid; } else d.colors[t] = hex(DL().tokenHex(t)?.h) || '#777777'; } else if (hex(raw[t])) d.colors[t] = raw[t];
  if (!d.colors.tape && !/None|Ninguna/.test($('k_tape')?.value || '')) d.colors.tape = hex($('tcol')?.value); // some drawings paint the tape without naming it
  for (const k of ['crown', ...DL().PNL, 'visor', 'under', 'button', 'bind']) d.fabrics[k] = DL().partFabric(k) || 'Cotton'; return d;
}
const mark = () => { const s = window.__snap?.(); if (!s) return ''; const { notes, helpnote, name, email, ...f } = s.f; return JSON.stringify([s.r, f, s.c, s.e, s.cust, s.ptch, Object.values(s.PL).map(p => ({ ...p, logo: p.logo?.url?.length })), s.ins]); };

/* ---------- page ---------- */
const css = document.createElement('style'); css.textContent = `
#v3{position:fixed;inset:0;z-index:9400;display:flex;flex-direction:column;background:#0b0b0c;color:#f3efe6;font-family:inherit;overscroll-behavior:contain}#v3[hidden]{display:none}#v3 *{box-sizing:border-box}
#v3 button{width:auto;margin:0;font:inherit;color:inherit;border:0;background:none;cursor:pointer;touch-action:manipulation}#v3 :focus-visible{outline:3px solid #a8cdea;outline-offset:2px}
#v3 .st{position:relative;flex:1;min-height:0;background:radial-gradient(90% 75% at 50% 42%,#fff 0,#f4f5f7 55%,#dfe2e7 100%)}#v3 canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}#v3 canvas:focus{outline:none}#v3 canvas:focus-visible{outline:2px solid #a8cdea;outline-offset:-2px}
#v3 .hd{position:absolute;left:16px;top:calc(12px + env(safe-area-inset-top));color:#17181c;pointer-events:none;max-width:62%}#v3 .hd b{display:block;font-size:18px;line-height:1.15}#v3 .hd span{font-size:13px;color:#5b5e66}
#v3 .tl{position:absolute;right:12px;top:calc(10px + env(safe-area-inset-top));display:grid;gap:8px}#v3 .tl button{width:44px;height:44px;border-radius:50%;background:#fff;color:#17181c;display:grid;place-items:center;box-shadow:0 1px 6px #1d2a4a33}
#v3 svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#v3 .ld{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:#17181c;color:#fff;border-radius:20px;padding:9px 16px;font-size:14px;width:max-content;max-width:90%;text-align:center;pointer-events:none}#v3 .ld:empty{display:none}
#v3 .tr{padding:10px 14px calc(12px + env(safe-area-inset-bottom));display:grid;gap:10px;max-width:760px;width:100%;margin:0 auto}
#v3 .cm{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;justify-content:safe center}#v3 .cm button{flex:none;min-height:40px;padding:0 13px;border-radius:20px;font-size:14px;font-weight:600;color:#b9b5ac}#v3 .cm button[aria-pressed=true]{background:#f3efe6;color:#111}
#v3 .go{display:grid;grid-template-columns:1fr 1fr;gap:10px}#v3 .go button{min-height:48px;border-radius:10px;font-weight:700;font-size:15px;padding:0 10px}#v3 .ph{min-height:46px;border-radius:10px;font-weight:700;font-size:15px;color:#fff;background:linear-gradient(90deg,#d4401c,#e8892a)}#v3 .ph[hidden]{display:none}#v3 .ph:disabled{opacity:.6}#v3 .pn img{display:block;width:100%;max-height:46vh;object-fit:contain;border-radius:10px;background:#e9e8e5}#v3 .pn p{margin:0;font-size:14px;line-height:1.4;color:#d8d4ca}#v3 .pn a{color:#a8cdea;font-weight:700;padding:10px 0;display:inline-block}#v3 .nt{border:1.5px solid #55534e!important}#v3 .ok{background:#a8cdea!important;color:#0b1722!important}
#v3 .pn{background:#19191b;border-radius:14px;padding:12px 14px;display:grid;gap:10px}#v3 .pn[hidden]{display:none}#v3 .pn .r{display:flex;align-items:center;justify-content:space-between;gap:10px}#v3 .pn b{font-size:15px}#v3 .x{width:40px!important;height:40px;display:grid;place-items:center;margin:-8px!important}
#v3 .sw{display:flex;gap:8px;overflow-x:auto;padding:3px;scrollbar-width:none;align-items:center}#v3 .sw button,#v3 .sw label{flex:none;width:36px;height:36px;border-radius:50%;box-shadow:inset 0 0 0 1.5px #ffffff40}#v3 .sw button[aria-pressed=true]{outline:3px solid #a8cdea;outline-offset:1px}
#v3 .sw label{position:relative;overflow:hidden;background:conic-gradient(red,#ff0,lime,cyan,blue,#f0f,red);cursor:pointer}#v3 .sw input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
#v3 textarea{width:100%;min-height:74px;border-radius:10px;border:1px solid #55534e;background:#0f0f10;color:#f3efe6;font:16px/1.4 inherit;font-family:inherit;padding:10px;resize:vertical}#v3 .pn .sv{background:#a8cdea;color:#0b1722;font-weight:700;border-radius:10px;min-height:44px;padding:0 18px}
#v3 .fine{font-size:12.5px;line-height:1.4;color:#a19d94;text-align:center;margin:0}
@media(max-height:560px){#v3 .fine{display:none}#v3 .tr{gap:6px;padding-top:6px}}`;
document.head.append(css);
const I = { x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3"/></svg>', play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>' };
const root = document.createElement('div'); root.id = 'v3'; root.hidden = true; root.translate = false; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
root.innerHTML = `<div class="st"><canvas tabindex="0"></canvas><div class="hd"><b></b><span></span></div><div class="tl"><button class="cl">${I.x}</button><button class="pl"></button></div><div class="ld" role="status"></div></div>
<div class="tr"><div class="pn" hidden></div><div class="cm"></div><button class="ph" hidden></button><div class="go"><button class="nt"></button><button class="ok"></button></div><p class="fine"></p></div>`;
document.body.append(root); const q = s => root.querySelector(s), canvas = q('canvas'), stage = q('.st'), panel = q('.pn'), say = (t, ms) => { q('.ld').textContent = t; clearTimeout(say.t); if (ms) say.t = setTimeout(() => q('.ld').textContent = '', ms); };

/* ---------- studio ---------- */
const CAMS = () => [['45°', 32, 13], [T('Front', 'Frente'), 0, 6], [T('Left', 'Izquierda'), 90, 5], [T('Right', 'Derecha'), -90, 5], [T('Back', 'Atrás'), 180, 6], [T('Top', 'Arriba'), 0, 86], [T('Under', 'Abajo'), 0, -40]];
const press = i => [...q('.cm').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
const face = on => { q('.pl').innerHTML = on ? I.pause : I.play; q('.pl').setAttribute('aria-label', on ? T('Pause rotation', 'Pausar giro') : T('Rotate', 'Girar')); if (on) press(-1); };
const studio = createStage(canvas, stage, { onSpin: face, onMove: () => press(-1), onTick: () => sync(), onTap: p => { if (!model) return; if (p) pick(p.token || '', p.label); else shut(); } }), { go, spin, redraw } = studio;
q('.cm').onclick = e => { const i = [...q('.cm').children].indexOf(e.target.closest('button')); if (i < 0) return; spin(false); press(i); go(...CAMS()[i].slice(1)); }; q('.pl').onclick = () => spin(!studio.spinning);

/* ---------- keep the model equal to the builder ---------- */
let path = '', model = null, last = '', syncing = false;
async function sync(force) { if (!model || syncing) return; const m = mark(); if (!force && m === last) return; syncing = true; last = m; try { const d = await design(); if (await model.apply(d) || force) redraw(); studio.touch(); } finally { syncing = false; } }
/* ---------- tap a part ---------- */
const light = tok => studio.flash([tok]);
const shut = () => { panel.hidden = true; panel.replaceChildren(); };
const head = t => { const d = document.createElement('div'); d.className = 'r'; const b = document.createElement('b'); b.textContent = t; const x = document.createElement('button'); x.className = 'x'; x.innerHTML = I.x; x.setAttribute('aria-label', T('Close', 'Cerrar')); x.onclick = shut; d.append(b, x); return d; };
function setColor(id, v) { const e = $(id); if (!e) return; e.value = v; e.dataset.touched = 1; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
function pick(tok, loc) {
  spin(false); light(tok); if (tok.startsWith('art:') || tok === 'rope') { note(tok === 'rope' ? T('Rope', 'Soga') : T('Artwork: ', 'Arte: ') + loc); return; }
  const P = PARTS[tok]; if (!P || !$(P[0])) return; const id = P[0], wrap = document.createElement('div'); wrap.className = 'sw'; const now = $(id).value.toLowerCase();
  for (const c of SWATCH) { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', c); b.setAttribute('aria-pressed', c === now); b.onclick = () => { setColor(id, c); [...wrap.children].forEach(x => x.setAttribute('aria-pressed', x === b)); sync(); }; wrap.append(b); }
  const l = document.createElement('label'), i = document.createElement('input'); i.type = 'color'; i.value = now; i.setAttribute('aria-label', T('Any color', 'Cualquier color')); i.oninput = () => { setColor(id, i.value); sync(); }; l.append(i); wrap.prepend(l); const h = head(label(tok)), n = document.createElement('button'); n.className = 'nt'; n.style.cssText = 'min-height:40px;border-radius:10px;padding:0 14px;font-size:14px;font-weight:600'; n.textContent = T('Leave a note on this part', 'Dejar una nota en esta parte'); n.onclick = () => note(label(tok)); panel.replaceChildren(h, wrap, n); panel.hidden = false;
}
function addNote(t) { const n = $('notes'); n.value = (n.value.trim() ? n.value.trim() + '\n' : '') + t; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); }
function note(where) { const a = document.createElement('textarea'), s = document.createElement('button'); a.placeholder = T('Example: make the logo smaller', 'Ejemplo: hacer el logo más pequeño'); a.setAttribute('aria-label', T('Your note', 'Su nota')); s.className = 'sv'; s.textContent = T('Add note', 'Añadir nota'); s.onclick = () => { const v = a.value.trim(); if (!v) return a.focus(); addNote(`${T('3D view', 'Vista 3D')}, ${where || T('whole cap', 'gorra completa')}: ${v}`); shut(); say(T('Note added to your design notes', 'Nota añadida a las notas de su diseño'), 3000); }; panel.replaceChildren(head(where ? T('Note: ', 'Nota: ') + where : T('What would you change?', '¿Qué le cambiaría?')), a, s); panel.hidden = false; a.focus(); }
q('.nt').onclick = () => note('');
/* a realistic photo from the angle on screen */
q('.ph').onclick = async () => {
  const b = q('.ph'), t = T('Realistic photo', 'Foto realista'), p = (...x) => { const e = document.createElement('p'); e.innerHTML = x.join(''); return e; }; spin(false); b.disabled = true; const { az, el } = studio.angle(); let o;
  const wait = k => { panel.replaceChildren(head(t), p(k === 1 ? T('Step 1 of 2: making a first photo of your cap, to get the fabric and light right. Each step takes 30 to 90 seconds.', 'Paso 1 de 2: creando una primera foto de su gorra, para lograr la tela y la luz. Cada paso toma de 30 a 90 segundos.') : T('Making your photo from this angle. It takes 30 to 90 seconds; you can keep turning the cap.', 'Creando su foto desde este ángulo. Toma de 30 a 90 segundos; puede seguir girando la gorra.'))); panel.hidden = false; }; wait(2);
  try { o = await dlabPhoto.make(az, el, paper(), wait); } catch (e) { console.error(e); o = { err: T('This photo could not be created right now.', 'No se pudo crear esta foto ahora.') }; } b.disabled = false;
  const n = dlabPhoto.left(), rest = n == null ? '' : ' ' + T('Photos left: ', 'Fotos que le quedan: ') + n; if (!o.img) { panel.replaceChildren(head(t), p(o.err)); panel.hidden = false; return; }
  const i = new Image(), a = document.createElement('a'); i.src = o.img; i.alt = t; a.href = o.img; a.download = 'dlab-cap-photo.png'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = T('Download photo', 'Descargar foto'); panel.replaceChildren(head(t), i, p(T('Made by AI from your 3D design. The final mockup you approve is the official reference.', 'Creada con IA a partir de su diseño 3D. La referencia oficial es el mockup final que usted aprueba.'), rest), a); panel.hidden = false;
};
q('.ok').onclick = () => { const n = $('notes'), t = T('3D view: customer likes how the cap looks.', 'Vista 3D: al cliente le gusta cómo se ve la gorra.'); if (!n.value.includes(t)) addNote(t); const s = sheetOn(); close(); if (s) return; const c = $('qty')?.closest('.card'); c?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); };

/* ---------- open and close ---------- */
let from = null, was = ''; const now = () => mark() + ($('notes')?.value || ''), sheetOn = () => $('tp')?.classList.contains('on');
export function close() { studio.stop(); root.hidden = true; document.documentElement.style.overflow = ''; shut(); if (sheetOn() && now() !== was) $('confirm').click(); /* opened from the order mockup and something changed: draw that mockup again */ from?.focus?.({ preventScroll: true }); }
q('.cl').onclick = close; addEventListener('keydown', e => { if (e.key === 'Escape' && !root.hidden) { if (!panel.hidden) shut(); else close(); } });
/* builds the cap when the style or its mesh panels change, and brings it up to date. One at a time */
let line = Promise.resolve(); const turn = f => line = line.catch(() => {}).then(f);
const ensure = p => turn(async () => { const mesh = meshed(), key = p + mesh; if (path !== key) { studio.show(null); model = null; path = ''; await new Promise(r => setTimeout(r, 30)); const m = await (await import('./cap.js')).build(() => new Promise(r => setTimeout(r)), p, mesh); model = m; path = key; studio.show(m.cap); } while (syncing) await new Promise(r => setTimeout(r, 40)); last = ''; await sync(true); });
/* a picture on a light paper background, for the realistic photos */
const paper = () => { const w = 1280, h = 960, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'); g.fillStyle = '#e9e8e5'; g.fillRect(0, 0, w, h); g.drawImage(studio.still(w, h), 0, 0); return c.toDataURL('image/jpeg', 0.92); };
export async function open(p) {
  from = document.activeElement; was = now(); q('.cl').setAttribute('aria-label', T('Close', 'Cerrar')); q('.hd b').textContent = T('Your cap in 3D', 'Su gorra en 3D'); q('.hd span').textContent = T('Tap a part to change its color', 'Toque una parte para cambiar su color'); canvas.setAttribute('aria-label', T('Cap in 3D. Drag or use the arrow keys to turn it.', 'Gorra en 3D. Arrastre o use las flechas para girarla.'));
  q('.nt').textContent = T('Leave a note', 'Dejar una nota'); q('.ok').textContent = T('I like it, continue', 'Me gusta, continuar'); q('.ph').hidden = !window.dlabPhoto?.on(); q('.ph').textContent = '✨ ' + T('Make a realistic photo from this angle', 'Crear foto realista de este ángulo'); q('.fine').textContent = T('A 3D preview of your design. Final colors and materials are confirmed in the mockup you approve in writing.', 'Vista 3D de su diseño. Los colores y materiales finales se confirman en el mockup que usted aprueba por escrito.'); q('.cm').innerHTML = CAMS().map(c => `<button type="button" aria-pressed="false">${c[0]}</button>`).join('');
  root.hidden = false; document.documentElement.style.overflow = 'hidden'; studio.resize(); say(T('Building your cap…', 'Montando su gorra…'));
  try { await ensure(p); } catch (e) { close(); throw e; }
  go(32, 13, true); press(0); studio.start(); face(!calm); spin(!calm); say(T('Drag to turn, pinch to zoom', 'Arrastre para girar, pellizque para acercar'), 3500); q('.cl').focus({ preventScroll: true, focusVisible: false });
}
window.__v3 = { go: (...a) => go(...a, true), spin, sync, pick, get model() { return model; }, design };
