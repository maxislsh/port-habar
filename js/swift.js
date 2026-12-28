'use strict';
/* Плавность: далёкие витрины и внутренности домов не рисуются, на телефоне тени обновляются через кадр */
const SWIFT = {
  t: 0, k: 0, L: [], init() {
    const inner = ['in', 'tile', 'wood', 'glow'];
    for (const m of W.meshes) if (!m.fine && inner.includes(Object.keys(MATS).find(k => MATS[k] === m.material))) { const s = m.geometry.boundingSphere; this.L.push({ m, x: s.center.x, z: s.center.z, R: s.radius + (m.material === MATS.glow ? 130 : 62) }); }
    // большой город: вывески, лампы и мелкие детали дальних кварталов тоже пропускаем
    for (const q of W.signs) this.L.push({ m: q.sm, x: q.x, z: q.z, R: TOUCH ? 130 : 260 }); for (const l of W.lamps) if (l.m) this.L.push({ m: l.m, x: l.x, z: l.z, R: 62 });
    for (const m of W.meshes) if (!m.fine && !inner.includes(Object.keys(MATS).find(k => MATS[k] === m.material)) && !['road', 'walk', 'lawn', 'wall', 'f0', 'f1', 'f2', 'f3', 'corr', 'brick', 'rock', 'sand'].some(k => MATS[k] === m.material)) { const s = m.geometry.boundingSphere; this.L.push({ m, x: s.center.x, z: s.center.z, R: s.radius + (TOUCH ? 120 : 330) }); }
    for (const c of W.conts) this.L.push({ m: c.mesh, x: c.x, z: c.z, R: c.kind === 'crate' ? 60 : 40 });
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; this.cull();
  },
  // слой 7 камера не видит: mesh.visible трогать нельзя, он хранит состояние добычи
  cull() { const x = cam.position.x, z = cam.position.z; for (const o of this.L) { const on = Math.hypot(o.x - x, o.z - z) < o.R; if (o.on !== on) { o.on = on; const l = on ? 0 : 7; o.m.layers.set(l); for (const c of o.m.children) c.layers.set(l); } } },
  tick(dt) { if ((this.t -= dt) < 0) { this.t = .25; this.cull(); } if (!TOUCH || ++this.k % 2) renderer.shadowMap.needsUpdate = true; }
};
/* Ровные кадры: меряет скорость, сам снижает чёткость, а когда 60 не тянет, держит ровные 30 с картинкой получше */
const PACE = {
  L: [], l30: 0, base: 1, w: 0,
  get lock() { return OPT.fps === 30 || OPT.fps === undefined && this.l30 === 1; },
  init() { this.base = RATIO; const p = store.get('pace'); if (p && !OPT.rs && Date.now() - p.t < 864e5 && p.b === this.base) { RATIO = Math.min(this.base, this.base * p.r); LENS.cap = p.cap; this.l30 = p.l30; size(); } },
  save() { store.set('pace', { r: RATIO / this.base, cap: LENS.cap, l30: this.l30, b: this.base, t: Date.now() }); },
  skip(t) { const g = G.menu || G.map ? 45 : this.lock ? 30 : 0; if (g && t - (this.lt || 0) < g) return true; this.lt = t; return false; }, // в меню экран почти не меняется: телефон отдыхает
  dt(t) { const r = Math.min(.25, (t - last) / 1000 || .016); this.raw = r; const d = Math.min(.05, r); this.s = !(this.s > 0) || Math.abs(d - this.s) > .012 ? d : lerp(this.s, d, .35); return this.s; },
  tick(t) {
    if (!G.on || G.menu || G.map || G.time < 4 || this.raw > .2) { this.L.length = 0; return; } this.L.push(this.raw); if (this.L.length < 60 || t < this.w) { if (this.L.length > 90) this.L.shift(); return; } const m = [...this.L].sort((a, b) => a - b), q = m[m.length >> 1], hi = m[Math.floor(m.length * .85)]; this.L.length = 0; const goal = this.lock ? .037 : TOUCH ? .0195 : .024; if (q < goal && hi < goal * 1.5) return; this.w = t + 2500; const fx = LENS.lv && OPT.fx === undefined;
    if (!this.lock && TOUCH && OPT.fps === undefined && (RATIO <= this.base * .72 || OPT.rs)) { this.l30 = 1; if (!OPT.rs) { RATIO = this.base * .87; size(); } } else if (!OPT.rs && RATIO > this.base * (fx ? .68 : .46)) { RATIO *= .87; size(); } else if (fx) { LENS.cap--; this.w = t + 5000; } else return; this.save();
  },
  // всё, что впервые попадёт в кадр, готовится до начала игры: без рывков на первых поворотах
  warm() { const T = new Set(); scene.traverse(o => { for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) for (const k of ['map', 'normalMap', 'roughnessMap', 'alphaMap', 'emissiveMap']) if (m[k] && m[k].image) T.add(m[k]); }); for (const t of T) renderer.initTexture(t); renderer.compile(scene, cam); const v = [cam.position.clone(), cam.quaternion.clone()]; for (const [x, y, z] of [[-281, 2, 100], [230, 2, 100], [0, 2, 210]]) for (let a = 0; a < 2; a++) { cam.position.set(x, y, z); cam.rotation.set(0, a * Math.PI, 0); cam.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; draw(); } cam.position.copy(v[0]); cam.quaternion.copy(v[1]); }
};
