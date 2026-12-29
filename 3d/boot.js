// Adds the "View in 3D" buttons to the quote builder. Nothing heavy loads until a customer taps one.
const MODELS = ['6 Panel Structured Hat', '6 Panel Flat Brim', 'Dad Hat', '7 Panel Running Cap', '5 Panel Camp Cap', '5 Panel Curved Brim', '5 Panel Flat Brim']; // the styles that have measurements in cap.js
const DL = () => window.__DL, es = () => { try { return DLANG() === 'es'; } catch { return false; } };
const model = () => { try { const n = DL().state().s[0]; return MODELS.includes(n) ? n : null; } catch { return null; } };
const css = document.createElement('style');
css.textContent = `.v3b{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;margin:10px 0;padding:13px 16px;border:0;border-radius:10px;background:#a8cdea;color:#0b1722;font-weight:700;font-size:15px;line-height:1.2;font-family:inherit;cursor:pointer}.v3b:hover{background:#c3def3}.v3b:disabled{opacity:.7}.v3b svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round}.v3b[hidden]{display:none}#tp .tpb .v3b{width:auto;margin:0;padding:10px 16px;background:#a8cdea;color:#0b1722;border:1.5px solid #0b1722;font-weight:700}#tp .tpb .v3b[hidden]{display:none}label.v3t{position:relative}label.v3t::after{content:'3D';position:absolute;right:6px;top:6px;background:#a8cdea;color:#0b1722;font:800 11px/1 sans-serif;padding:4px 6px;border-radius:6px}.v3demo{position:sticky;top:0;z-index:9000;background:#0b0b0c;padding:4px 16px}#mini .v3b{margin:8px 0 0;padding:10px;font-size:14px}`;
document.head.append(css);
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/></svg>';
let viewer = null, busy = false; const all = [];
async function open(e) {
  if (busy) return; const path = model(); if (!path) return; busy = true; const b = e.currentTarget, s = b.querySelector('span'), t = s.textContent; b.disabled = true; s.textContent = es() ? 'Abriendo…' : 'Opening…';
  try { viewer ||= await import('./viewer.js'); await viewer.open(path); } catch (x) { console.error(x); alert(es() ? 'No se pudo abrir la vista 3D. Revise su conexión e intente otra vez.' : 'The 3D view could not open. Check your connection and try again.'); }
  b.disabled = false; s.textContent = t; busy = false;
}
// for the realistic photos: a picture of the customer's cap from any angle (degrees), without opening the 3D view
window.DLAB_3D = { has: () => !!model(), shot: async (az, el) => { viewer ||= await import('./viewer.js'); return viewer.shot(model(), az, el); } };
function put(where, how, long) { if (!where) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'v3b'; b.translate = false; b.innerHTML = ICON + '<span></span>'; b.onclick = open; b.long = long; where[how](b); all.push(b); }
put(document.getElementById('styles'), 'after'); put(document.getElementById('lv'), 'before'); put(document.querySelector('#mini'), 'append'); put(document.getElementById('confirm'), 'before', true); // long: the ones in the quote say "mockup"
// the order mockup is drawn again each time it opens, so its button is put back when missing
function sheet() { const bar = document.querySelector('#tp.on .tpb'); if (bar && !bar.querySelector('.v3b')) { for (let i = all.length; i--;) if (!all[i].isConnected) all.splice(i, 1); put(bar, 'prepend', true); } }
// mark the styles that have a 3D model
function badges() { const S = DL().STYLES; for (const n of MODELS) { const l = document.querySelector(`#styles label[for="s${S.findIndex(x => x[0] === n)}"]`); if (l && !l.classList.contains('v3t')) l.classList.add('v3t'); } }
if (window.DLAB_3D_DEMO) { const i = DL().STYLES.findIndex(x => MODELS.includes(x[0])), d = document.createElement('div'); d.className = 'v3demo'; document.body.prepend(d); put(d, 'append'); document.getElementById('s' + i)?.click(); } // test copy only: starts on a style with 3D
function sync() { badges(); sheet(); const on = !!model(); for (const b of all) { const t = b.long ? (es() ? 'Ver mockup en 3D' : 'View mockup in 3D') : es() ? 'Ver en 3D' : 'View in 3D'; b.hidden = !on; const s = b.querySelector('span'); if (!busy && s.textContent !== t) s.textContent = t; } }
sync(); setInterval(sync, 700); new MutationObserver(sync).observe(document.getElementById('tp'), { childList: true, attributes: true, attributeFilter: ['class'] });
