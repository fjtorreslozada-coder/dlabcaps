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
const CAMO = [[16.93, 11.44], [16.93, 12.56], [16.93, 12.56], [16.93, 12.56], [16.93, 7.63], [16.93, 9.87], [16.93, 7.4], [16.93, 8.75], [16.93, 9.2]]; // centimetres of tex/camo1..9.webp, big seamless cloths made from the photos by tex/camo.py
async function pattern(url) { // the drawings use SVG patterns for camo, tweed and so on: turn one whole repeat into a texture, so it joins without a mirror
  const id = /url\(["']?#([^"')]+)/.exec(url)?.[1], el = id && document.getElementById(id); if (!el) return null; const src = new XMLSerializer().serializeToString(el), key = src.length + src.slice(0, 200) + src.slice(-200); if (pats.has(key)) return pats.get(key);
  const read = u => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; }), href = el.querySelector('image')?.getAttribute('href'), camo = +/^Camo (\d+) /.exec([...document.querySelectorAll('input[name=camo]')].find(e => href && e.nextElementSibling?.innerHTML.includes(href.slice(0, 2000)))?.value || '')?.[1];
  let W = +el.getAttribute('width') || 160, H = +el.getAttribute('height') || W, i = CAMO[camo - 1] && await read(new URL('./tex/camo' + camo + '.webp', import.meta.url).href); if (i) [W, H] = CAMO[camo - 1].map(v => v * 10); // 10 drawing units = 1 cm
  else { const owner = el.ownerSVGElement, turned = el.hasAttribute('patternTransform'), defs = [...owner.querySelectorAll('pattern,filter,image[id],linearGradient')].filter(x => !x.parentElement.closest('pattern')).map(x => new XMLSerializer().serializeToString(x)).join(''); if (turned) W = H = 160; const k = 1024 / Math.max(W, H);
    i = await read('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${Math.round(W * k)}" height="${Math.round(H * k)}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs>${defs}</defs><rect width="${W}" height="${H}" fill="url(#${id})"/></svg>`)); }
  let tex = null; if (i) try { const c = Object.assign(document.createElement('canvas'), { width: i.naturalWidth || 1024, height: i.naturalHeight || 1024 }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; let r = 0, q = 0, b = 0, n = 0; for (let k = 0; k < d.length; k += 4001 * 4) { r += d[k]; q += d[k + 1]; b += d[k + 2]; n++; }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16 / W, 16 / H); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tex = { t, solid: '#' + [r, q, b].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('') }; } catch { /* the cap keeps a plain colour */ }
  if (tex) pats.set(key, tex); return tex;
}
const meshed = () => ['prs', 'pls', 'prb', 'plb', 'pr3', 'pl3'].filter(k => /mesh|malla/i.test(DL().partFabric(k) || '')); // solid cloth unless the customer picks a fabric with "mesh" in its name
const hex = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : null;
async function design() {
  const S = DL().state(), d = { colors: {}, patterns: {}, solid: {}, fabrics: {}, closure: S.c?.[0] || 'Snapback', snap: $('snapcol')?.value, metal: $('k_metal')?.value, rope: hex(DL().ropeHex()), art: DL().placements().filter(p => p.loc !== 'Other') };
  const raw = {}; document.querySelectorAll('#lv svg [data-t]').forEach(e => { const t = e.dataset.t, f = e.getAttribute('fill') || ''; if (e.getAttribute('display') !== 'none' && (!raw[t] || /^url/.test(raw[t]))) raw[t] = f; });
  for (const t in raw) if (/^url/.test(raw[t])) { const own = hex(DL().tokenHex(t)?.h); if (own) { d.colors[t] = own; continue; } /* a swatch photo: use its colour on the real cloth of modules/fabrics.js */ const p = await pattern(raw[t]); if (p) { d.patterns[t] = p.t; d.solid[t] = p.solid; } else d.colors[t] = hex(DL().tokenHex(t)?.h) || '#777777'; } else if (hex(raw[t])) d.colors[t] = raw[t];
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
#v3 .bx{position:absolute;inset:0;pointer-events:none;overflow:hidden}#v3 .bx[hidden]{display:none}#v3 .bx>svg{position:absolute;inset:0;width:100%;height:100%;stroke:#d4401c;stroke-width:2;stroke-dasharray:6 4}#v3 .bx button{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;display:grid;place-items:center;pointer-events:auto;touch-action:none;color:#fff}#v3 .bx button::before{content:'';position:absolute;inset:7px;border-radius:50%;background:#d4401c;box-shadow:0 0 0 2px #fff,0 1px 6px #0006}#v3 .bx button svg{position:relative;width:17px;height:17px;stroke-width:2.4}#v3 .bx .hs{cursor:nwse-resize}#v3 .bx .hr{cursor:grab}
#v3 .sl{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 12px;align-items:center;font-size:14px}#v3 .sl input{width:100%;height:36px;margin:0;accent-color:#a8cdea}#v3 .sl b{font-size:14px;min-width:96px;white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}#v3 .bt{display:grid;grid-template-columns:1fr 1fr;gap:10px}#v3 .bt button{min-height:42px;border-radius:10px;font-size:14px;font-weight:600;border:1.5px solid #55534e}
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
const I = { turn: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 11-2.6-5.9M20 3v4h-4"/></svg>', size: '<svg viewBox="0 0 24 24"><path d="M7 17L17 7M7 11v6h6M17 13V7h-6" transform="rotate(90 12 12)"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3"/></svg>', play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>' };
const root = document.createElement('div'); root.id = 'v3'; root.hidden = true; root.translate = false; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
root.innerHTML = `<div class="st"><canvas tabindex="0"></canvas><div class="hd"><b></b><span></span></div><div class="tl"><button class="cl">${I.x}</button><button class="pl"></button></div><div class="bx" hidden><svg><polygon/></svg><button class="hr" type="button">${I.turn}</button><button class="hs" type="button">${I.size}</button></div><div class="ld" role="status"></div></div>
<div class="tr"><div class="pn" hidden></div><div class="cm"></div><button class="ph" hidden></button><div class="go"><button class="nt"></button><button class="ok"></button></div><p class="fine"></p></div>`;
document.body.append(root); const q = s => root.querySelector(s), canvas = q('canvas'), stage = q('.st'), panel = q('.pn'), say = (t, ms) => { q('.ld').textContent = t; clearTimeout(say.t); if (ms) say.t = setTimeout(() => q('.ld').textContent = '', ms); };

/* ---------- studio ---------- */
const CAMS = () => [['45°', 32, 13], [T('Front', 'Frente'), 0, 6], [T('Left', 'Izquierda'), 90, 5], [T('Right', 'Derecha'), -90, 5], [T('Back', 'Atrás'), 180, 6], [T('Top', 'Arriba'), 0, 86], [T('Under', 'Abajo'), 0, -40]];
const press = i => [...q('.cm').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
const face = on => { q('.pl').innerHTML = on ? I.pause : I.play; q('.pl').setAttribute('aria-label', on ? T('Pause rotation', 'Pausar giro') : T('Rotate', 'Girar')); if (on) press(-1); };
const studio = createStage(canvas, stage, { onSpin: face, onMove: () => press(-1), onTick: () => sync(), onGrab: grab, onFrame: () => frame(), onTap: p => { if (!model) return; if (p) pick(p.token || '', p.label); else shut(); } }), { go, spin, redraw } = studio;
q('.cm').onclick = e => { const i = [...q('.cm').children].indexOf(e.target.closest('button')); if (i < 0) return; spin(false); press(i); go(...CAMS()[i].slice(1)); }; q('.pl').onclick = () => spin(!studio.spinning);

/* ---------- keep the model equal to the builder ---------- */
let path = '', model = null, last = '', syncing = false;
async function sync(force) { if (!model || syncing) return; const m = mark(); if (!force && m === last) return; syncing = true; last = m; try { const d = await design(); if (await model.apply(d) || force) redraw(); studio.touch(); } finally { syncing = false; } }
/* ---------- tap a part ---------- */
const light = tok => studio.flash([tok]);
const shut = () => { sel = null; frame(); panel.hidden = true; panel.replaceChildren(); };
const head = t => { const d = document.createElement('div'); d.className = 'r'; const b = document.createElement('b'); b.textContent = t; const x = document.createElement('button'); x.className = 'x'; x.innerHTML = I.x; x.setAttribute('aria-label', T('Close', 'Cerrar')); x.onclick = shut; d.append(b, x); return d; };
function setColor(id, v) { const e = $(id); if (!e) return; e.value = v; e.dataset.touched = 1; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
function pick(tok, loc) {
  spin(false); light(tok); if (tok.startsWith('art:')) return edit(tok.slice(4)); if (tok === 'rope') return note(T('Rope', 'Soga')); sel = null; frame();
  const P = PARTS[tok]; if (!P || !$(P[0])) return; const id = P[0], wrap = document.createElement('div'); wrap.className = 'sw'; const now = $(id).value.toLowerCase();
  for (const c of SWATCH) { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', c); b.setAttribute('aria-pressed', c === now); b.onclick = () => { setColor(id, c); [...wrap.children].forEach(x => x.setAttribute('aria-pressed', x === b)); sync(); }; wrap.append(b); }
  const l = document.createElement('label'), i = document.createElement('input'); i.type = 'color'; i.value = now; i.setAttribute('aria-label', T('Any color', 'Cualquier color')); i.oninput = () => { setColor(id, i.value); sync(); }; l.append(i); wrap.prepend(l); const h = head(label(tok)), n = document.createElement('button'); n.className = 'nt'; n.style.cssText = 'min-height:40px;border-radius:10px;padding:0 14px;font-size:14px;font-weight:600'; n.textContent = T('Leave a note on this part', 'Dejar una nota en esta parte'); n.onclick = () => note(label(tok)); panel.replaceChildren(h, wrap, n); panel.hidden = false;
}
/* ---------- move, resize and turn a logo ----------
   The numbers are the builder's own, so the drawings, the quote and the 3D always agree. While a finger is down only the 3D moves (temp); lifting it writes the builder once */
let sel = null, temp = null, next = 0; const at = () => sel && DL().placements().find(p => p.i === sel), now3 = () => { const p = temp || at(); return p && { dx: p.dx, dy: p.dy, w: p.w, h: p.h, rot: p.rot }; }, artOf = i => { let m = null; model?.cap.traverse(o => { if (o.userData.token === 'art:' + i) m = o; }); return m; };
function frame() { const b = q('.bx'), m = sel && artOf(sel), p = m && now3(); if (!p) { b.hidden = true; return; } const c = m.userData.spot(p, 0.5, 0.5); b.hidden = !studio.faces(c.p, c.N); if (b.hidden) return;
  const E = [], n = 8; for (const [x, y, u, v] of [[0, 0, 1, 0], [1, 0, 0, 1], [1, 1, -1, 0], [0, 1, 0, -1]]) for (let i = 0; i < n; i++) E.push(studio.project(m.userData.spot(p, x + u * i / n, y + v * i / n).p)); b.querySelector('polygon').setAttribute('points', E.map(e => e.map(x => x.toFixed(1)).join()).join(' ')); b.querySelector('polygon').setAttribute('fill', 'none');
  const o = studio.project(c.p), out = (e, d) => { const l = Math.hypot(e[0] - o[0], e[1] - o[1]) || 1; return `translate(${e[0] + (e[0] - o[0]) / l * d}px,${e[1] + (e[1] - o[1]) / l * d}px)`; }; q('.hs').style.transform = out(E[2 * n], 10); q('.hr').style.transform = out(E[n / 2], 26); }
const lay = p => { temp = p; if (!next) next = requestAnimationFrame(() => { next = 0; if (!temp) return; artOf(sel)?.userData.fit(temp); frame(); studio.touch(); nums(); }); }; // at most once per picture
function keep() { if (!temp || !sel) return; const p = temp; cancelAnimationFrame(next); next = 0; artOf(sel)?.userData.fit(p); DL().place(sel, p); temp = null; sync().then(() => { frame(); nums(); }); }
const size = (p, w) => { const k = Math.min(12 / Math.max(p.w, p.h), Math.max(0.25 / Math.min(p.w, p.h), w / p.w)); return { ...p, w: p.w * k, h: p.h * k }; }, turnTo = a => { a = Math.round(((a + 540) % 360 + 360) % 360 - 180); for (const s of [0, 90, -90, 180, -180, 45, -45, 135, -135]) if (Math.abs(a - s) < 4) a = s; return a === -180 ? 180 : a; };
/* fingers on the logo itself: one moves it, two resize it. With a mouse any logo can be dragged; with a finger it has to be chosen first, so turning the cap never moves a logo by accident */
const CLOTH = u => /^(crown|pc2?|p[rl][sb3]|visor|under)$/.test(u.token || ''); let F = null;
function grab(e) {
  if (!model || (e.button && e.pointerType === 'mouse')) return false;
  if (F) { if (F.ids.size < 2 && !F.ids.has(e.pointerId)) { F.ids.set(e.pointerId, [e.clientX, e.clientY]); F.pinch = null; } return true; }
  const h = studio.hit(e, u => u.token !== 'metal'); const tok = h?.object.userData.token || ''; if (!tok.startsWith('art:')) return false; const i = tok.slice(4); if (i !== sel) { if (e.pointerType !== 'mouse') return false; edit(i); }
  const p = now3(); if (!p) return false; spin(false); F = { p, from: h.object.userData.local(h.point), ids: new Map([[e.pointerId, [e.clientX, e.clientY]]]), moved: false }; return true;
}
addEventListener('pointermove', e => { if (!F || !F.ids.has(e.pointerId)) return; const s = F.ids.get(e.pointerId); if (!F.moved && Math.hypot(e.clientX - s[0], e.clientY - s[1]) < 4) return; F.moved = true; F.ids.set(e.pointerId, [e.clientX, e.clientY]);
  if (F.ids.size === 2) { const [a, b] = [...F.ids.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); F.pinch ||= { d, p: now3() }; lay(size(F.pinch.p, F.pinch.p.w * d / F.pinch.d)); return; }
  if (F.pinch) return; const h = studio.hit(e, CLOTH), m = artOf(sel); if (!h || !m) return; const c = m.userData.local(h.point); lay({ ...F.p, dx: F.p.dx + c.x - F.from.x, dy: F.p.dy + c.y - F.from.y }); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (!F || !F.ids.delete(e.pointerId)) return; if (F.ids.size) return; F = null; keep(); });
/* the two round handles: size at the corner, turn at the top */
for (const [c, go2] of [['.hs', (p, o, a, b) => size(p, p.w * Math.hypot(b[0] - o[0], b[1] - o[1]) / Math.max(12, Math.hypot(a[0] - o[0], a[1] - o[1])))], ['.hr', (p, o, a, b) => ({ ...p, rot: turnTo(p.rot + (Math.atan2(b[1] - o[1], b[0] - o[0]) - Math.atan2(a[1] - o[1], a[0] - o[0])) * 180 / Math.PI) })]]) {
  const b = q(c); let s = null; b.onpointerdown = e => { if (F) { e.preventDefault(); grab(e); return; } /* the second finger of a pinch landed here */ const p = now3(), m = artOf(sel); if (!p || !m) return; e.preventDefault(); b.setPointerCapture(e.pointerId); const r = canvas.getBoundingClientRect(), o = studio.project(m.userData.spot(p, 0.5, 0.5).p); s = { p, o: [o[0] + r.left, o[1] + r.top], a: [e.clientX, e.clientY] }; };
  b.onpointermove = e => { if (s) lay(go2(s.p, s.o, s.a, [e.clientX, e.clientY])); }; b.onpointerup = b.onpointercancel = () => { if (s) { s = null; keep(); } };
}
/* the panel of a chosen logo */
let nums = () => {};
function edit(i) {
  spin(false); sel = i; temp = null; const p = now3(); if (!p) return shut(); const loc = at().loc, L = { Front: 'frente', Back: 'atrás', 'Left Side': 'lado izquierdo', 'Right Side': 'lado derecho', Top: 'arriba', 'Under Brim': 'debajo de la visera' }[loc] || loc, box = document.createElement('div'); box.className = 'sl';
  const row = (t, min, max, step, set) => { const s = document.createElement('span'), r = document.createElement('input'), b = document.createElement('b'); s.textContent = t; r.type = 'range'; Object.assign(r, { min, max, step }); r.setAttribute('aria-label', t); r.oninput = () => lay(set(now3(), +r.value)); r.onchange = keep; box.append(s, r, b); return [r, b]; };
  const [w, wb] = row(T('Size', 'Tamaño'), 0.5, Math.max(6, p.w), 0.05, size), [a, ab] = row(T('Turn', 'Girar'), -180, 180, 1, (p, v) => ({ ...p, rot: turnTo(v) }));
  nums = () => { const p = now3(); if (!p || !box.isConnected) return; if (document.activeElement !== w || !temp) w.value = p.w; if (document.activeElement !== a || !temp) a.value = p.rot; wb.textContent = `${+p.w.toFixed(2)} × ${+p.h.toFixed(2)}"`; ab.textContent = Math.round(p.rot) + '°'; };
  const bt = document.createElement('div'), mk = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f; bt.append(b); }; bt.className = 'bt'; mk(T('Center it', 'Centrarlo'), () => { temp = { ...now3(), dx: 0, dy: 0, rot: 0 }; keep(); }); mk(T('Leave a note', 'Dejar una nota'), () => note(T('Logo, ', 'Logo, ') + T(loc.toLowerCase(), L)));
  const h = document.createElement('p'); h.textContent = T('Drag the logo to move it. Use the round handles or two fingers to resize it.', 'Arrastre el logo para moverlo. Agrándelo con los botones redondos o con dos dedos.'); panel.replaceChildren(head(T('Logo: ', 'Logo: ') + T(loc.toLowerCase(), L)), h, box, bt); panel.hidden = false; nums(); studio.touch(); frame();
}
function addNote(t) { const n = $('notes'); n.value = (n.value.trim() ? n.value.trim() + '\n' : '') + t; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); }
function note(where) { sel = null; frame(); const a = document.createElement('textarea'), s = document.createElement('button'); a.placeholder = T('Example: make the logo smaller', 'Ejemplo: hacer el logo más pequeño'); a.setAttribute('aria-label', T('Your note', 'Su nota')); s.className = 'sv'; s.textContent = T('Add note', 'Añadir nota'); s.onclick = () => { const v = a.value.trim(); if (!v) return a.focus(); addNote(`${T('3D view', 'Vista 3D')}, ${where || T('whole cap', 'gorra completa')}: ${v}`); shut(); say(T('Note added to your design notes', 'Nota añadida a las notas de su diseño'), 3000); }; panel.replaceChildren(head(where ? T('Note: ', 'Nota: ') + where : T('What would you change?', '¿Qué le cambiaría?')), a, s); panel.hidden = false; a.focus(); }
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
  from = document.activeElement; was = now(); q('.cl').setAttribute('aria-label', T('Close', 'Cerrar')); q('.hd b').textContent = T('Your cap in 3D', 'Su gorra en 3D'); q('.hd span').textContent = T('Tap a part to change its color, or a logo to move it', 'Toque una parte para cambiar su color, o un logo para moverlo'); canvas.setAttribute('aria-label', T('Cap in 3D. Drag or use the arrow keys to turn it.', 'Gorra en 3D. Arrastre o use las flechas para girarla.'));
  q('.nt').textContent = T('Leave a note', 'Dejar una nota'); q('.ok').textContent = T('I like it, continue', 'Me gusta, continuar'); q('.ph').hidden = !window.dlabPhoto?.on(); q('.ph').textContent = '✨ ' + T('Make a realistic photo from this angle', 'Crear foto realista de este ángulo'); q('.fine').textContent = T('A 3D preview of your design. Final colors and materials are confirmed in the mockup you approve in writing.', 'Vista 3D de su diseño. Los colores y materiales finales se confirman en el mockup que usted aprueba por escrito.'); q('.cm').innerHTML = CAMS().map(c => `<button type="button" aria-pressed="false">${c[0]}</button>`).join('');
  root.hidden = false; document.documentElement.style.overflow = 'hidden'; studio.resize(); say(T('Building your cap…', 'Montando su gorra…'));
  try { await ensure(p); } catch (e) { close(); throw e; }
  go(32, 13, true); press(0); studio.start(); face(!calm); spin(!calm); say(T('Drag to turn, pinch to zoom', 'Arrastre para girar, pellizque para acercar'), 3500); q('.cl').focus({ preventScroll: true, focusVisible: false });
}
window.__v3 = { go: (...a) => go(...a, true), spin, sync, pick, get model() { return model; }, design };
