// Adds the "View in 3D" buttons to the quote builder. Nothing heavy loads until a customer taps one.
const MODELS = { '5 Panel Camp Cap': './camp5.js' }; // add a line here when a style gets its 3D model
const DL = () => window.__DL, es = () => { try { return DLANG() === 'es'; } catch { return false; } };
const model = () => { try { return MODELS[DL().state().s[0]]; } catch { return null; } };
const css = document.createElement('style');
css.textContent = `.v3b{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;margin:10px 0;padding:13px 16px;border:0;border-radius:10px;background:#a8cdea;color:#0b1722;font:700 15px/1.2 inherit;font-family:inherit;cursor:pointer}.v3b:hover{background:#c3def3}.v3b:disabled{opacity:.7}.v3b svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round}.v3b[hidden]{display:none}#mini .v3b{margin:8px 0 0;padding:10px;font-size:14px}`;
document.head.append(css);
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/></svg>';
let viewer = null, busy = false; const all = [];
async function open(e) {
  if (busy) return; const path = model(); if (!path) return; busy = true; const b = e.currentTarget, s = b.querySelector('span'), t = s.textContent; b.disabled = true; s.textContent = es() ? 'Abriendo…' : 'Opening…';
  try { viewer ||= await import('./viewer.js'); await viewer.open(path); } catch (x) { console.error(x); alert(es() ? 'No se pudo abrir la vista 3D. Revise su conexión e intente otra vez.' : 'The 3D view could not open. Check your connection and try again.'); }
  b.disabled = false; s.textContent = t; busy = false;
}
function put(where, how) { if (!where) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'v3b'; b.translate = false; b.innerHTML = ICON + '<span></span>'; b.onclick = open; where[how](b); all.push(b); }
put(document.getElementById('lv'), 'before'); put(document.querySelector('#mini'), 'append');
function sync() { const on = !!model(), t = es() ? 'Ver en 3D' : 'View in 3D'; for (const b of all) { b.hidden = !on; const s = b.querySelector('span'); if (!busy && s.textContent !== t) s.textContent = t; } }
sync(); setInterval(sync, 700);
