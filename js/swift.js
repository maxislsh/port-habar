'use strict';
/* Плавность: далёкие витрины и внутренности домов не рисуются, на телефоне тени обновляются через кадр */
const SWIFT = {
  t: 0, k: 0, L: [], init() {
    const inner = ['in', 'tile', 'wood', 'glow'];
    for (const m of W.meshes) if (!m.fine && inner.includes(Object.keys(MATS).find(k => MATS[k] === m.material))) { const s = m.geometry.boundingSphere; this.L.push({ m, x: s.center.x, z: s.center.z, R: s.radius + (m.material === MATS.glow ? 130 : 62) }); }
    // большой город: вывески, лампы и мелкие детали дальних кварталов тоже пропускаем
    for (const q of W.signs) this.L.push({ m: q.sm, x: q.x, z: q.z, R: TOUCH ? 130 : 260 }); for (const l of W.lamps) if (l.m) this.L.push({ m: l.m, x: l.x, z: l.z, R: 62 });
    for (const m of W.meshes) if (!m.fine && !inner.includes(Object.keys(MATS).find(k => MATS[k] === m.material)) && !['road', 'walk', 'lawn', 'wall', 'f0', 'f1', 'f2', 'f3', 'corr', 'brick', 'rock', 'sand'].some(k => MATS[k] === m.material)) { const s = m.geometry.boundingSphere; this.L.push({ m, x: s.center.x, z: s.center.z, R: s.radius + (TOUCH ? 120 : 330) }); }
    for (const c of W.conts) this.L.push({ m: c.mesh, x: c.x, z: c.z, R: c.kind === 'crate' ? 60 : 40, S: 13 });
    for (const o of this.L) o.cs = o.m.castShadow;
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; this.cull();
  },
  // слой 7 камера не видит: mesh.visible трогать нельзя, он хранит состояние добычи
  cull() { const x = cam.position.x, z = cam.position.z; for (const o of this.L) { const d = Math.hypot(o.x - x, o.z - z), on = d < o.R; if (o.S && o.cs) o.m.castShadow = d < o.S; if (o.on !== on) { o.on = on; const l = on ? 0 : 7; o.m.layers.set(l); for (const c of o.m.children) c.layers.set(l); } } },
  tick(dt) { if ((this.t -= dt) < 0) { this.t = .25; this.cull(); } if (!TOUCH && !PACE.weak || ++this.k % 2) renderer.shadowMap.needsUpdate = true; }
};
/* Ровные кадры: меряет скорость, сам снижает чёткость, а когда 60 не тянет, держит ровные 30 с картинкой получше */
const PACE = {
  L: [], l30: 0, base: 1, w: 0, weak: 0,
  // встроенная видеокарта или стабильно медленные кадры: мягче сглаживание, тени легче
  ease() { if (this.weak) return; this.weak = 1; const s = sun.shadow; if (s.mapSize.x > 1536) { s.mapSize.setScalar(1536); if (s.map) { s.map.dispose(); s.map = null; } } LENS.free(); renderer.shadowMap.needsUpdate = true; },
  slowGpu() { try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); return /Intel.*(HD|UHD|Iris|Graphics)|Vega \d+ Graphics|Radeon\(TM\) (Vega.*)?Graphics|Radeon Graphics|Microsoft Basic/i.test(n) && !/Arc.*[AB]\d{3}/i.test(n); } catch (e) { return false; } },
  get lock() { return OPT.fps === 30 || OPT.fps === undefined && this.l30 === 1; },
  init() { this.base = RATIO; const p = store.get('pace'); if (p && !OPT.rs && Date.now() - p.t < 864e5 && p.b === this.base) { RATIO = Math.min(this.base, this.base * p.r); LENS.cap = p.cap; this.l30 = p.l30; if (p.weak) this.ease(); size(); } else if (!TOUCH && this.slowGpu()) { this.ease(); LENS.cap = 1; if (!OPT.rs) { RATIO = this.base * .8; size(); } } },
  save() { store.set('pace', { r: RATIO / this.base, cap: LENS.cap, l30: this.l30, weak: this.weak, b: this.base, t: Date.now() }); },
  skip(t) { const g = G.menu || G.map ? 45 : this.lock ? 30 : 0; if (g && t - (this.lt || 0) < g) return true; this.lt = t; return false; }, // в меню экран почти не меняется: телефон отдыхает
  dt(t) { const r = Math.min(.25, (t - last) / 1000 || .016); this.raw = r; const d = Math.min(.05, r); this.s = !(this.s > 0) || Math.abs(d - this.s) > .012 ? d : lerp(this.s, d, .35); return this.s; },
  tick(t) {
    if (!G.on || G.menu || G.map || G.time < 1.5 || this.raw > .35) { this.L.length = 0; return; } this.L.push(this.raw); if (this.L.length < (this.raw > .04 ? 20 : 60) || t < this.w) { if (this.L.length > 90) this.L.shift(); return; } const m = [...this.L].sort((a, b) => a - b), q = m[m.length >> 1], hi = m[Math.floor(m.length * .85)]; this.L.length = 0; const goal = this.lock ? .037 : TOUCH ? .0195 : .024; if (q < goal && hi < goal * 1.5) return; this.w = t + 2500; const fx = LENS.lv && OPT.fx === undefined;
    if (!TOUCH) { this.desk(t, q, goal, fx); return; }
    if (!this.lock && TOUCH && OPT.fps === undefined && (RATIO <= this.base * .72 || OPT.rs)) { this.l30 = 1; if (!OPT.rs) { RATIO = this.base * .87; size(); } } else if (!OPT.rs && RATIO > this.base * (fx ? .68 : .46)) { RATIO *= .87; size(); } else if (fx) { LENS.cap--; this.w = t + 5000; } else return; this.save();
  },
  // компьютер: сначала лёгкие тени и сглаживание, потом чёткость; если шаг не ускорил кадр, он отменяется
  desk(t, q, goal, fx) {
    const u = this.u; this.u = null; this.w = t + 900; if (u && q > u.q * .94) { RATIO = u.r; this.cpu = 1; size(); this.save(); return; }
    if (!this.weak) this.ease(); else if (fx && LENS.lv > 1) LENS.cap = 1; else if (!OPT.rs && !this.cpu && RATIO > this.base * .61) { this.u = { q, r: RATIO }; RATIO = Math.max(this.base * .6, RATIO * clamp(Math.sqrt(goal / q) * 1.08, .76, .92)); size(); }
    else if (OPT.fps === undefined && !this.lock) this.l30 = 1; else if (fx && q > .055 && LENS.lv && !this.cpu) LENS.cap = 0; else { this.w = t + 6000; return; } this.save();
  },
  // всё, что впервые попадёт в кадр, готовится до начала игры: без рывков на первых поворотах
  warm() { const T = new Set(); scene.traverse(o => { for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) for (const k of ['map', 'normalMap', 'roughnessMap', 'alphaMap', 'emissiveMap']) if (m[k] && m[k].image) T.add(m[k]); }); for (const t of T) renderer.initTexture(t); renderer.compile(scene, cam); const v = [cam.position.clone(), cam.quaternion.clone()]; for (const [x, y, z] of [[-281, 2, 100], [230, 2, 100], [0, 2, 210]]) for (let a = 0; a < 2; a++) { cam.position.set(x, y, z); cam.rotation.set(0, a * Math.PI, 0); cam.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; draw(); } cam.position.copy(v[0]); cam.quaternion.copy(v[1]); }
};
