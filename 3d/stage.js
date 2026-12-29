// The studio: light, floor shadow, camera, turning, zooming and tapping. Knows nothing about caps, so any product can stand in it.
// createStage(canvas, host, { onTap(part), onTick(), onSpin(on), onMove(), onGrab(event), onFrame() }) -> { show(group), go(azimuth, elevation, now), angle(), spin(on), start(), stop(), redraw(), flash(tokens), still(w, h) }
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const D = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, none = () => {};
export function createStage(canvas, host, { onTap = none, onTick = none, onSpin = none, onMove = none, onGrab = none, onFrame = none } = {}) {
canvas.addEventListener('pointerdown', e => { if (onGrab(e)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); // before the camera hears of it: a true answer means someone else took the finger
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 5, 300), HOME = new THREE.Vector3(0, 4.2, 3);
{ const room = new THREE.Scene(), box = (c, k, w, h, x, y, z) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); b.position.set(x, y, z); b.lookAt(0, 0, 0); room.add(b); };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: '#8b8d92', side: THREE.BackSide }))); box('#fff', 5, 26, 18, 0, 26, 6); box('#fffaf2', 3.6, 16, 22, -24, 9, 16); box('#f4f8ff', 2, 12, 22, 25, 6, 12); box('#fff', 2.2, 24, 9, 0, 13, -26); box('#f4f6ff', 2.4, 40, 40, 0, -24, 0);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture; scene.environmentIntensity = 0.74; }
const key = new THREE.DirectionalLight('#fffaf3', 1.3); key.position.set(-9, 34, 17); key.target.position.set(0, 3, 2); key.castShadow = true; Object.assign(key.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 5, far: 60 }); key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.06;
const fill = new THREE.DirectionalLight('#fff', 0.8); scene.add(key, key.target, fill, fill.target);
const shadow = (() => { const S = 44, N = 512, rt = () => new THREE.WebGLRenderTarget(N, N), a = rt(), b = rt(), cam = new THREE.OrthographicCamera(-S / 2, S / 2, S / 2, -S / 2, 1, 60); cam.position.set(0, 30, 2.5); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 2.5);
  const ink = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide }), blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec4 s=vec4(0.);float w=0.;for(int i=-12;i<=12;i++){float k=exp(-float(i*i)/60.);s+=texture2D(t,u+d*float(i))*k;w+=k;}gl_FragColor=s/w;}', depthTest: false, depthWrite: false }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur), qs = new THREE.Scene(); quad.frustumCulled = false; qs.add(quad);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshBasicMaterial({ map: a.texture, transparent: true, opacity: 0.28, color: '#1a2238', depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -2, 2.5); scene.add(floor);
  return () => { const env = scene.environment; floor.visible = false; scene.overrideMaterial = ink; scene.environment = null; renderer.setRenderTarget(a); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam); scene.overrideMaterial = null; scene.environment = env; for (const r of [1, 2.2, 3.2]) for (const [s, t, x, y] of [[a, b, r, 0], [b, a, 0, r]]) { blur.uniforms.t.value = s.texture; blur.uniforms.d.value.set(x / N, y / N); renderer.setRenderTarget(t); renderer.render(qs, cam); } renderer.setRenderTarget(null); floor.visible = true; }; })();

/* ---------- camera ---------- */
const ctl = new OrbitControls(camera, canvas); ctl.enablePan = false; ctl.enableDamping = true; ctl.dampingFactor = 0.07; ctl.rotateSpeed = 0.85; ctl.minPolarAngle = 0.02; ctl.maxPolarAngle = Math.PI - 0.02; ctl.autoRotateSpeed = 2.6; ctl.target.copy(HOME);
const fit = el => { const t = Math.tan(camera.fov * D / 2), k = Math.abs(Math.sin(el)); return Math.max((8.6 + 4.6 * Math.max(0, Math.sin(el)) ** 2 + 1.5 * k) / t, 13.8 / (t * camera.aspect)) + 5; };
const pose = () => { const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(ctl.target)); return { az: s.theta, el: Math.PI / 2 - s.phi, r: s.radius }; }, setPose = p => camera.position.setFromSpherical(new THREE.Spherical(p.r, Math.PI / 2 - p.el, p.az)).add(ctl.target);
let fly = null, dirty = 3, live = false, spinning = false;
function go(az, el, now) { const a = pose(), to = { az: az * D, el: el * D, r: 0 }; to.r = fit(to.el); to.az = a.az + ((to.az - a.az + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; if (now || calm) { fly = null; setPose(to); } else fly = { a, to, t: 0 }; dirty = 3; }
function spin(on) { if (spinning !== on) { spinning = ctl.autoRotate = on; onSpin(on); } dirty = 3; }
ctl.addEventListener('start', () => { fly = null; onMove(); if (spinning) spin(false); }); ctl.addEventListener('change', () => dirty = Math.max(dirty, 2));
canvas.onkeydown = e => { const p = pose(), k = e.key, s = 8 * D; if (k === 'ArrowLeft') p.az -= s; else if (k === 'ArrowRight') p.az += s; else if (k === 'ArrowUp') p.el = Math.min(1.55, p.el + s); else if (k === 'ArrowDown') p.el = Math.max(-1.55, p.el - s); else if (k === '+' || k === '=') p.r = Math.max(ctl.minDistance, p.r * 0.9); else if (k === '-') p.r = Math.min(ctl.maxDistance, p.r * 1.1); else return; e.preventDefault(); fly = null; spin(false); setPose(p); };
function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; const p = pose(), f0 = fit(p.el), full = !!resize.on; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); const f = fit(p.el); ctl.minDistance = f * 0.25; ctl.maxDistance = f * 1.6; if (full && !fly) { p.r *= f / f0; setPose(p); } resize.on = 1; dirty = 3; }
const sizes = new ResizeObserver(resize); sizes.observe(host);
const redraw = () => { renderer.shadowMap.needsUpdate = true; shadow(); dirty = 3; };

function frame(now) { if (!live) return; requestAnimationFrame(frame); const dt = Math.min(0.05, (now - frame.t) / 1000 || 0); frame.t = now; if (fly) { fly.t = Math.min(1, fly.t + dt / 0.8); const e = 1 - (1 - fly.t) ** 3, { a, to } = fly; setPose({ az: a.az + (to.az - a.az) * e, el: a.el + (to.el - a.el) * e, r: a.r + (to.r - a.r) * e }); if (fly.t === 1) fly = null; dirty = 3; }
  if (now - (frame.s || 0) > 350) { frame.s = now; onTick(); } ctl.update(dt); if (spinning) dirty = 2; if (dirty <= 0 || document.hidden) return; dirty--; light(); renderer.render(scene, camera); onFrame(); }
function light() { scene.environmentRotation.y = pose().az; fill.target.position.copy(ctl.target); fill.position.set(-14, 9, 0).applyQuaternion(camera.quaternion).add(camera.position); }

/* what is under the pointer after a tap (not a drag), or undefined while dragging */
const ray = new THREE.Raycaster(); let down = null;
canvas.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
canvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || !root) return; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); const h = ray.intersectObject(root, true).find(x => { for (let o = x.object; o; o = o.parent) if (!o.visible) return false; return !(x.object.userData.token || '').startsWith('metal'); }); onTap(h && h.object.userData); });
/* first thing under a pointer that passes the test, and where a point of the scene falls on the screen */
const hit = (e, ok) => { if (!root) return null; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); const L = []; root.traverseVisible(o => { if (o.isMesh && ok(o.userData, o)) L.push(o); }); return ray.intersectObjects(L, false)[0] || null; };
const project = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * host.clientWidth, (1 - p.y) / 2 * host.clientHeight]; }, faces = (p, n) => n.dot(camera.position.clone().sub(p)) > 0;
let glow = [];
function flash(tokens) { glow.forEach(m => m.emissive.set(0)); glow = []; root.traverse(o => { if (o.isMesh && tokens.includes(o.userData.token) && o.material.emissive && !/thread/.test(o.name)) { o.material.emissive.set('#a8cdea'); o.material.emissiveIntensity = 0.28; glow.push(o.material); } }); dirty = 3; setTimeout(() => { glow.forEach(m => m.emissive.set(0)); dirty = 3; }, 650); }
let root = null; // the cap on show
function show(g) { if (root) { scene.remove(root); root.traverse(o => o.geometry?.dispose()); } root = g; if (g) scene.add(g); }
/* one picture at any size, with a clear background */
function still(w, h) { const pr = renderer.getPixelRatio(), p = pose(), as = camera.aspect; renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); setPose({ ...p, r: fit(p.el) }); camera.lookAt(ctl.target); camera.updateMatrixWorld(); light(); renderer.render(scene, camera); const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.getContext('2d').drawImage(canvas, 0, 0); renderer.setPixelRatio(pr); camera.aspect = as; camera.updateProjectionMatrix(); setPose(p); resize(); return c; }
const start = () => { if (!live) { live = true; resize(); requestAnimationFrame(frame); } }, stop = () => live = false, touch = () => dirty = 3;
const angle = () => { const p = pose(); return { az: p.az / D, el: p.el / D }; }; // in degrees
return { hit, project, faces, angle, go, spin, start, stop, show, flash, redraw, touch, resize, still, get spinning() { return spinning; } };
}
