'use strict';
/* Багажник: крышка вырезается из кузова и открывается на петлях, вещи лежат внутри моделями, окно перекладывает их между машиной, сумкой и руками */
const TRUNK = {
  S: {}, I: {}, on: null, L: new Set(),
  // как открывается багажник у каждого кузова: d седан, h хэтчбек, v фургон (две двери), b пикап (борт)
  spec(type) {
    const s = VT[type], L = s.L / 2, w = s.w, b0 = s.wr > .4 || s.bed ? .3 : .22, k = s.roof > 2 ? 'v' : s.bed ? 'b' : type === 'hatch' ? 'h' : 'd', X = v => Math.abs(v[0]);
    if (k === 'v') return { k, w: w - .2, y0: b0 + .16, y1: s.roof - .2, z0: -L + .12, z1: .3, lids: [1, -1].map(q => ({ at: [q * (w - .14), 0, -L + .02], ax: 'y', a: -q * 1.95, f: [v => v[0] * q, v => w - .14 - X(v), v => v[1] - b0 - .16, v => s.roof - .13 - v[1], v => -L + .34 - v[2], v => -v[5] - .35] })), drop: [v => w - .16 - X(v), v => v[1] - b0 - .18, v => s.roof - .15 - v[1], v => -L + .05 - v[2]] };
    if (k === 'b') return { k, w: w - .19, y0: .64, y1: s.trunk, z0: -L + .16, z1: s.zr - .16, lids: [{ at: [0, .67, -L + .02], ax: 'x', a: -1.5, f: [v => w - .24 - X(v), v => v[1] - .67, v => -L + .3 - v[2], v => -v[5] - .3] }], drop: [v => w - .17 - X(v), v => v[1] - .6, v => s.trunk + .03 - v[1], v => v[2] + L - .12, v => s.zr - .08 - v[2]] };
    if (k === 'h') return { k, w: w - .24, y0: b0 + .2, y1: s.trunk - .17, z0: -L + .2, z1: -.92, back: 1, lids: [{ at: [0, s.roof - .02, s.rr], ax: 'x', a: 1.35, f: [v => w * .8 - X(v), v => v[1] - s.trunk + .17, v => s.rr - v[2], v => .66 - Math.abs(v[3])] }], drop: [v => w - .26 - X(v), v => v[1] - b0 - .16, v => s.roof - .3 - v[1], v => v[2] + L - .2, v => -.85 - v[2]] };
    return { k, w: w - .22, y0: b0 + .16, y1: s.trunk - .17, z0: -L + .16, z1: s.zr + .3, back: 1, lids: [{ at: [0, s.trunk + .02, s.zr - .06], ax: 'x', a: 1.15, f: [v => w - .2 - X(v), v => v[1] - s.trunk + .17, v => s.zr - .06 - v[2]] }], drop: null };
  },
  // разрезать сетку плоскостями: внутри всех f в одну часть, остальное в другую
  cut(L, F) {
    const A = [], B = []; for (const t of L) {
      let p = t; for (const f of F) { if (!p.length) break; const a = [], b = []; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length], x = f(u), y = f(v); (x > 0 ? a : b).push(u); if (x > 0 !== y > 0) { const m = x / (x - y), q = u.map((c, j) => c + (v[j] - c) * m); a.push(q); b.push(q); } } for (let i = 2; i < b.length; i++) B.push([b[0], b[i - 1], b[i]]); p = a.length > 2 ? a : []; }
      for (let i = 2; i < p.length; i++) A.push([p[0], p[i - 1], p[i]]);
    } return [A, B];
  },
  tris(g) { const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, I = g.index, n = I ? I.count : P.count, L = [], v = i => { const k = I ? I.getX(i) : i; return [P.getX(k), P.getY(k), P.getZ(k), N.getX(k), N.getY(k), N.getZ(k), C ? C.getX(k) : 1, C ? C.getY(k) : 1, C ? C.getZ(k) : 1]; }; for (let i = 0; i < n; i += 3) L.push([v(i), v(i + 1), v(i + 2)]); return L; },
  geo(L, o = [0, 0, 0]) { const p = [], n = [], c = []; for (const t of L) for (const v of t) { p.push(v[0] - o[0], v[1] - o[1], v[2] - o[2]); n.push(v[3], v[4], v[5]); c.push(v[6], v[7], v[8]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; },
  split(type) {
    if (this.S[type]) return this.S[type]; const G_ = carGeo(type), q = this.spec(type), R = { q, body: {}, lids: q.lids.map(() => ({})) };
    for (const k of ['paint', 'det', 'glass']) if (G_[k]) { let l = this.tris(G_[k]); q.lids.forEach((d, i) => { const [a, b] = this.cut(l, d.f); R.lids[i][k] = this.geo(a, d.at); l = b; }); if (q.drop && k !== 'glass') l = this.cut(l, q.drop)[1]; R.body[k] = this.geo(l); }
    const W_ = q.w, h = q.y1 - q.y0, d = q.z1 - q.z0, zc = (q.z0 + q.z1) / 2, c = col('#34373b'), P = [{ g: bx3(W_ * 2, .02, d), c: col('#4a4640'), m: mx(0, q.y0 - .01, zc) }, { g: bx3(W_ * 2, h, .02), c, m: mx(0, q.y0 + h / 2, q.z1) }, { g: bx3(.02, h, d), c, m: mx(W_, q.y0 + h / 2, zc) }, { g: bx3(.02, h, d), c, m: mx(-W_, q.y0 + h / 2, zc) }]; if (q.back) P.push({ g: bx3(W_ * 2, h, .02), c, m: mx(0, q.y0 + h / 2, q.z0) }); R.box = mergeGeo(P); return this.S[type] = R;
  },
  model(id) { if (this.I[id]) return this.I[id]; this.X = this.X || SHELF.parts(); const g = mergeGeo(this.X[id] || this.X.crate); g.computeBoundingBox(); const b = g.boundingBox, z = b.getSize(V3()), sz = ITEM[id][2], k = (sz >= 9 ? .74 : sz >= 5 ? .56 : sz >= 3 ? .46 : sz === 2 ? .36 : .29) / Math.max(z.x, z.y, z.z); g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(k, k, k); return this.I[id] = { g, x: z.x * k, y: z.y * k, z: z.z * k }; },
  // поднять или опустить крышку
  lift(c, to) {
    if (!to && !c.lid) return; if (!c.lid) {
      const s = this.split(c.type), g = new THREE.Group(), o = c.lid = { t: 0, g, L: [], s, was: {} }; for (const k of ['paint', 'det', 'glass']) if (c[k] && s.body[k]) { o.was[k] = c[k].geometry; c[k].geometry = s.body[k]; }
      const bx = new THREE.Mesh(s.box, MCAR); bx.receiveShadow = true; g.add(bx); s.lids.forEach((d, i) => { const q = s.q.lids[i], p = new THREE.Group(); p.position.set(...q.at); for (const k of ['paint', 'det', 'glass']) if (c[k] && d[k]) { const m = new THREE.Mesh(d[k], c[k].material); m.renderOrder = c[k].renderOrder; p.add(m); } g.add(p); o.L.push(p); }); o.in = new THREE.Group(); g.add(o.in); c.body.add(g); this.L.add(c); this.fill(c);
    } c.lid.to = to; snd.noise(.12, to ? 900 : 420, .35, c);
  },
  // разложить вещи по полу багажника, крупные первыми
  fill(c) {
    const o = c.lid; if (!o) return; o.in.clear ? o.in.clear() : o.in.children.slice().forEach(m => o.in.remove(m)); const q = o.s.q, W_ = q.w - .04, z1 = q.k === 'v' ? q.z0 + 1.35 : q.z1; let x = -W_, z = q.z0 + .04, y = q.y0, row = 0, lay = 0; this.M = this.M || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .1, side: THREE.DoubleSide });
    for (const it of c.trunk.slice().sort((a, b) => ITEM[b.id][2] - ITEM[a.id][2])) { const g = this.model(it.id); if (x + g.x > W_ + .02 && x > -W_) { x = -W_; z += row + .03; row = 0; } if (z + g.z > z1 && (z > q.z0 + .05)) { z = q.z0 + .04; x = -W_; row = 0; y += Math.max(.12, lay * .8); lay = 0; } const m = new THREE.Mesh(g.g, this.M); m.castShadow = true; m.receiveShadow = true; m.position.set(x + g.x / 2, y, q.z0 + z1 - z - g.z / 2); m.userData.it = it; o.in.add(m); x += g.x + .04; row = Math.max(row, g.z); lay = Math.max(lay, g.y); }
  },
  drop(c) { const o = c.lid; for (const k in o.was) c[k].geometry = o.was[k]; c.body.remove(o.g); c.lid = null; this.L.delete(c); },
  tick(dt) { for (const c of [...this.L]) { const o = c.lid; if (c.gone) { this.L.delete(c); continue; } if (o.to && !this.on && !(G.act && G.act.o.boot === c) && (Math.abs(c.v) > .5 || player.car === c || dist2(c, player) > 6)) this.lift(c, 0); o.t = clamp(o.t + (o.to ? dt : -dt) / .45, 0, 1); const e = smooth(0, 1, o.t); o.L.forEach((p, i) => { const q = o.s.q.lids[i]; p.rotation[q.ax] = q.a * e; }); if (!o.to && !o.t) { this.drop(c); snd.punch(null); } } },
  /* ---------- окно ---------- */
  open(c) { act(.5, 'Открываю багажник', () => this.show(c), { boot: c, face: c.h }); this.lift(c, 1); },
  show(c) {
    this.on = c; UI.menu('Багажник', '', [], { cls: 'boot' }); this.k = 0; const ml = $('ml'); ml.textContent = ''; const M = VT[c.type].name, side = (cls, name, use, cap, all, fn, L) => {
      const e = document.createElement('section'), h = document.createElement('header'), g = document.createElement('div'); e.className = cls; h.innerHTML = `<b>${esc(name)}</b><i>${use} из ${cap}</i><u style="--p:${clamp(use / cap, 0, 1)}"></u>`; e.append(h, g); g.className = 'bl'; if (!L.length) { const p = document.createElement('p'); p.textContent = 'Пусто'; g.append(p); }
      for (const [it, f, note] of L) { const b = document.createElement('button'); b.innerHTML = `<span><b>${esc(ITEM[it.id][0])}</b><i>${note ? esc(note) + ', ' : ''}${money(it.v)}</i></span>`; if (SHELF.at[it.id] !== undefined) b.prepend(SHELF.pic(it.id)); b.onclick = f; g.append(b); } const b = document.createElement('button'); b.className = 'all'; b.textContent = all; b.disabled = !L.length; b.onclick = fn; e.append(b); ml.append(e);
    };
    side('car', M, bagUsed(c.trunk), c.cap, 'Забрать всё в сумку', () => this.all(c, 0), c.trunk.map(it => [it, () => this.take(c, it), ITEM[it.id][4] ? 'в руки' : '']));
    side('bag', 'Сумка', bagUsed(G.bag), bagCap(), 'Сложить всё в машину', () => this.all(c, 1), [...(G.carry ? [[G.carry, () => this.put(c, G.carry), 'в руках']] : []), ...G.bag.map(it => [it, () => this.put(c, it)])]); $('mp').textContent = 'Нажми на вещь, чтобы переложить'; $('mx').textContent = 'Закрыть багажник'; document.body.classList.add('booting');
  },
  again(c) { c.used = 1; this.fill(c); snd.punch(null); this.show(c); save(); },
  take(c, it) {
    const i = c.trunk.indexOf(it); if (i < 0) return; if (ITEM[it.id][4]) { if (G.carry) return this.say('Руки заняты'); c.trunk.splice(i, 1); G.carry = it; carryMesh(); this.again(c); return; }
    if (bagUsed(G.bag) + ITEM[it.id][2] > bagCap()) return this.say('В сумке нет места'); c.trunk.splice(i, 1); G.bag.push(it); this.again(c);
  },
  fits: (c, it) => bagUsed(c.trunk) + ITEM[it.id][2] <= (it === G.carry ? Math.max(ITEM[it.id][2], c.cap) : c.cap),
  put(c, it) { if (!this.fits(c, it)) return this.say('В багажнике нет места'); if (it === G.carry) { G.carry = null; carryMesh(); } else G.bag.splice(G.bag.indexOf(it), 1); c.trunk.push(it); this.again(c); },
  all(c, into) {
    const by = (a, b) => b.v / ITEM[b.id][2] - a.v / ITEM[a.id][2]; let n = 0; if (into) { if (G.carry && this.fits(c, G.carry)) { c.trunk.push(G.carry); G.carry = null; carryMesh(); n++; } for (const it of G.bag.slice().sort(by)) if (this.fits(c, it)) { G.bag.splice(G.bag.indexOf(it), 1); c.trunk.push(it); n++; } }
    else for (const it of c.trunk.slice().sort(by)) if (!ITEM[it.id][4] && bagUsed(G.bag) + ITEM[it.id][2] <= bagCap()) { c.trunk.splice(c.trunk.indexOf(it), 1); G.bag.push(it); n++; }
    c.used = 1; this.fill(c); if (this.on) { this.show(c); if (n) snd.punch(null); this.say(n ? 'Переложено: ' + n : into ? 'В багажнике нет места' : 'Не помещается. Крупный груз бери по одному, в руки'); } else toast(n ? 'В багажник: ' + n : 'Багажник полон'); save();
  },
  say(t) { $('mp').textContent = t; snd.ui(); },
  shut() { const c = this.on; this.on = null; if (c) this.lift(c, 0); player.root.visible = true; document.body.classList.remove('booting'); $('mx').textContent = 'Закрыть'; },
  // камера смотрит в багажник из-за спины героя
  look(dt) {
    const c = this.on; if (!c) return; const s = this.split(c.type).q, S = Math.sin(c.h), C = Math.cos(c.h), L = c.s.L / 2, v = s.k === 'v', bk = L + (v ? 1.9 : 1.1), y = (c.y || 0) + (v ? 1.85 : 1.95); this.k = Math.min(1, (this.k || 0) + dt * 3.5); player.root.visible = false;
    cam.position.set(c.x - S * bk, y, c.z - C * bk); const z = v ? lerp(s.z0, s.z1, .3) : (s.z0 + s.z1) / 2; const nr = innerWidth < innerHeight; cam.lookAt(c.x + S * z, (c.y || 0) + s.y0 + (nr ? -.55 : .12), c.z + C * z); const f = nr ? 74 : 56; if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); FRM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FRU.setFromProjectionMatrix(FRM);
  },
  // нажатие прямо на вещь в багажнике
  tap(e) { const c = this.on; if (!c || e.target.closest('button,section')) return; const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); const L = c.lid ? c.lid.in.children : [], h = r.intersectObjects(L)[0]; let m = h && h.object, d = 46; if (!m) for (const q of L) { const v = q.geometry.boundingBox || q.geometry.computeBoundingBox() || q.geometry.boundingBox, u = v.getCenter(V3()).applyMatrix4(q.matrixWorld).project(cam), k = Math.hypot((u.x + 1) / 2 * innerWidth - e.clientX, (1 - u.y) / 2 * innerHeight - e.clientY); if (k < d) { d = k; m = q; } } if (m) this.take(c, m.userData.it); // мимо тонкой вещи: берём ближайшую под пальцем
  }
};
trunkAct = k => G.carry ? { t: 'Положить в багажник', s: `${ITEM[G.carry.id][0]}, занято ${bagUsed(k.trunk)} из ${k.cap}`, f: () => { TRUNK.lift(k, 1); if (BUMP.load(k)) TRUNK.fill(k); else toast('Груз не влезает. Нужен фургон или пикап'); }, alt: { t: 'Открыть багажник', s: '', f: () => TRUNK.open(k) } } : { t: 'Открыть багажник', s: `${bagUsed(k.trunk)} из ${k.cap}${k.trunk.length ? ', ' + money(bagVal(k.trunk)) : ''}`, f: () => TRUNK.open(k), alt: G.bag.length ? { t: 'Сложить всё', s: '', f: () => { TRUNK.lift(k, 1); TRUNK.all(k, 1); } } : null }; // eslint-disable-line no-func-assign
{
  const c0 = UI.close; UI.close = function () { c0.call(this); if (TRUNK.on) TRUNK.shut(); }; const w0 = FP.view; FP.view = function (aim, dt) { if (!TRUNK.on) return w0.call(this, aim, dt); if (HANDS.arms) HANDS.arms.root.visible = false; TRUNK.look(dt); return true; };
  const v0 = MOOD.view; MOOD.view = function (dt) { v0.call(this, dt); TRUNK.tick(Math.min(dt, .05)); }; $('menu').addEventListener('pointerdown', e => TRUNK.tap(e));
  // у задней стенки любой своей или стоящей машины, в посёлке тоже
  const f0 = findAct; findAct = () => { // eslint-disable-line no-func-assign
    const a = f0(), p = player; if (p.car || p.dead || p.busted || G.act || G.role === 'cop') return a; let b = null, bd = 1.35; for (const k of G.cars) { if (k.ai || k.show || Math.abs(k.v) > .3 || !BUMP.ok(k) || Math.abs(k.x - p.x) > 5) continue; const d = Math.hypot(k.x - Math.sin(k.h) * (k.s.L * .5 + .45) - p.x, k.z - Math.cos(k.h) * (k.s.L * .5 + .45) - p.z); if (d < bd) { bd = d; b = k; } }
    if (!b || a && !(a.low || a.o === b || /багажник|Угнать|Сесть|Машина/.test(a.t))) return a; const t = trunkAct(b); t.o = b; if (!t.alt && b.hp > 0) t.alt = { t: 'Сесть за руль', s: '', f: () => enterCar() }; return t;
  };
}
