'use strict';
/* Кисти: запястье, пальцы и хват. У каждой руки четыре добавочные кости: w запястье, g пальцы, h их концы, t большой палец.
   grab ставит ладонь в точку мира так, чтобы пальцы легли вокруг предмета, curl сжимает пальцы от -1 (прямые) до 1 (кулак) */
const HQ = Array.from({ length: 6 }, () => new THREE.Quaternion()), HV = Array.from({ length: 12 }, () => new THREE.Vector3()), HM = new THREE.Matrix4(), HM2 = new THREE.Matrix4(), HAXY = new THREE.Vector3(0, 1, 0);
const HANDS = {
  init() { const v0 = FP.view; FP.view = function (aim, dt) { const r = v0.call(this, aim, dt); if (r && this.m) HANDS.first(dt); else if (HANDS.arms) HANDS.arms.root.visible = false; return r; }; },
  LW: .245, // от локтя до запястья
  // точки костей относительно локтя, для правой руки (у левой x с другим знаком)
  PT: { w: [0, -.245, 0], g: [.012, -.335, .008], h: [.033, -.385, .008], t: [.03, -.285, .045] },
  HOL: [.047, .098, .012], FLAT: [.024, .105, .008], // середина кулака и плоская ладонь: внутрь, вдоль, вверх
  /* веса вершин кисти уходят от предплечья к новым костям */
  skin(g) {
    if (g.hk !== undefined) return; const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, J = g.J, n0 = BONES.length + LIFE.X.length; let lo = 0; for (let i = 0; i < P.count; i++) if (P.getX(i) < J[6][0] + .15 && P.getX(i) < 0) lo = Math.min(lo, I.getX(i) === 6 && W.getX(i) > .9 ? P.getY(i) - J[6][1] : 0); const s = g.hk = clamp(lo / -.4035, .8, 1.1);
    for (let i = 0; i < P.count; i++) for (const [f, sd, b] of [[4, -1, n0], [6, 1, n0 + 4]]) {
      let w = 0; for (let k = 0; k < 4; k++) if (I.array[i * 4 + k] === f) w += W.array[i * 4 + k]; const y = (P.getY(i) - J[f][1]) / s; if (w < .3 || y > -.215) continue; const x = (P.getX(i) - J[f][0]) * sd / s, z = (P.getZ(i) - J[f][2]) / s;
      const a = smooth(-.215, -.262, y), th = z > .022 && y > -.352 && x > .015 ? smooth(.018, .05, x) * smooth(.02, .036, z) : 0, q = (1 - th) * smooth(-.318, -.35, y), h = q * smooth(.026, .046, x), R = [[f, 1 - a], [b, a * (1 - th) * (1 - q)], [b + 1, a * (q - h)], [b + 2, a * h], [b + 3, a * th]].sort((u, v) => v[1] - u[1]).slice(0, 4), S = R.reduce((u, v) => u + v[1], 0) || 1; R.forEach(([j, v], k) => { I.array[i * 4 + k] = j; W.array[i * 4 + k] = v / S; });
    }
  },
  // кости кистей в скелет
  rig(B, g) { this.skin(g); const s = g.hk; for (const [f, sd] of [[4, -1], [6, 1]]) { const Q = {}; for (const [n, p] of [['w', 0], ['g', 'w'], ['h', 'g'], ['t', 'w']]) { const o = this.PT[n], c = p ? this.PT[p] : [0, 0, 0], q = Q[n] = new THREE.Bone(); q.position.set((o[0] - c[0]) * sd * s, (o[1] - c[1]) * s, (o[2] - c[2]) * s); q.updateMatrix(); (p ? Q[p] : B[f]).add(q); B.push(q); } } },
  bones(b, B, s) { const n = B.length - 8; b.H = { s, L: { w: B[n], g: B[n + 1], h: B[n + 2], t: B[n + 3], c: 0, d: -1 }, R: { w: B[n + 4], g: B[n + 5], h: B[n + 6], t: B[n + 7], c: 0, d: 1 } }; const hand = new THREE.Group(); this.seat(hand, s); b.H.R.w.add(hand); return hand; },
  seat(h, s) { h.position.set(this.HOL[0] * s, -this.HOL[1] * s - .008, this.HOL[2] * s + .008); },
  curl(p, sd, c) { p.b.H[sd].c = c; },
  /* ладонь в точку T: F куда смотрят пальцы от запястья, N куда смотрит ладонь (в мире) */
  grab(p, sd, T, F, N, hol = this.HOL, k = 1, out = .7) {
    const b = p.b, H = b.H, h = H[sd], d = h.d, s = H.s, f = b['f' + sd], X = HV[0], Y = HV[1], Z = HV[2]; Y.copy(F).normalize().negate(); X.copy(N).addScaledVector(Y, -N.dot(Y)); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize().multiplyScalar(d); Z.crossVectors(X, Y); HM.makeBasis(X, Y, Z); HQ[0].setFromRotationMatrix(HM); // мир: поворот кисти
    HV[3].copy(T).addScaledVector(X, -hol[0] * d * s).addScaledVector(Y, hol[1] * s).addScaledVector(Z, -hol[2] * s); MOVE.reach(p, sd, HV[3], k, out, this.LW * s);
    f.updateWorldMatrix(true, false); f.matrixWorld.decompose(HV[4], HQ[1], HV[5]); HQ[2].copy(HQ[1]).invert().multiply(HQ[0]); let a = 2 * Math.atan2(HQ[2].y, HQ[2].w); if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; a = clamp(a, -2.2, 2.2) * .55; HQ[3].setFromAxisAngle(HAXY, a); f.quaternion.multiply(HQ[3]); HQ[1].multiply(HQ[3]);
    HQ[2].copy(HQ[1]).invert().multiply(HQ[0]); const w = 2 * Math.acos(clamp(Math.abs(HQ[2].w), 0, 1)), m = 1.25; h.w.quaternion.set(0, 0, 0, 1).slerp(HQ[2], (w > m ? m / w : 1) * k); if (k >= 1) h.w.quaternion.normalize(); return HQ[0];
  },
  // правая держит рукоять: X, Y, Z оси оружия в мире, G точка рукояти
  gunR(p, G, X, Y, hand, k = 1, out = 1) { const q = this.grab(p, 'R', G, HV[6].copy(Y).negate(), X, [hand.position.x / p.b.H.s, -hand.position.y / p.b.H.s, hand.position.z / p.b.H.s], k, out); HQ[4].copy(q); this.curl(p, 'R', .9); hand.quaternion.set(0, 0, 0, 1); p.b.H.R.w.updateWorldMatrix(true, false); p.b.H.R.w.matrixWorld.decompose(HV[4], HQ[1], HV[5]); hand.quaternion.copy(HQ[1].invert()).multiply(HQ[4]); p.hq = 1; },
  // левая на цевье или поверх правой; M матрица оружия в мире, o смещение точки
  gunL(p, w, M, o) {
    const g = GRIP[w], e = M.elements, X = HV[7].set(e[0], e[1], e[2]), Y = HV[8].set(e[4], e[5], e[6]), Z = HV[9].set(e[8], e[9], e[10]), sm = w === 'pistol' || w === 'revolver';
    if (sm) { HV[10].set(.026, -.022, -.03).applyMatrix4(M); this.grab(p, 'L', HV[10], HV[11].copy(Y).multiplyScalar(-1).addScaledVector(X, -.45).addScaledVector(Z, -.12), HV[6].copy(X).multiplyScalar(-1), this.HOL, 1, .4); this.curl(p, 'L', .75); return; }
    HV[10].set(g[0], g[1], g[2] + .012); if (o) HV[10].add(o); HV[10].applyMatrix4(M); this.grab(p, 'L', HV[10], HV[11].copy(X).multiplyScalar(-.8).addScaledVector(Y, -.75), HV[6].copy(Z), this.HOL, 1, .7); this.curl(p, 'L', w === 'smg' ? .75 : .6); p.b.H.L.th = -.75;
  },
  // дуга к магазину и обратно: ладонь просто берёт точку
  mag(p, T) { this.curl(p, 'L', .55); MOVE.reach(p, 'L', T, 1); },
  mid(p, sd, v) { const H = p.b.H, h = H[sd]; h.w.updateWorldMatrix(true, false); return v.set(this.HOL[0] * h.d * H.s, -this.HOL[1] * H.s, this.HOL[2] * H.s).applyMatrix4(h.w.matrixWorld); },
  // трубка у уха
  phone(p) {
    const S = Math.sin(p.h), C = Math.cos(p.h), k = p.b.k || 1, h = p.b.H.R; if (!h.ph) { if (!this.pg) this.pg = mergeGeo([{ g: bx3(.009, .15, .072), c: col('#15171b') }, { g: bx3(.002, .138, .064), c: col('#3f6f9a'), m: mx(.0052, 0, 0) }]); h.ph = new THREE.Mesh(this.pg, MATS.plain); h.ph.position.set(.034, -.1, .012); h.w.add(h.ph); }
    this.grab(p, 'R', HV[10].copy(MOVE.at(p, -.115, (p.b.root.position.y / k + .625) * k, .055)), HV[7].set(-S * .3, 1, -C * .3), HV[8].set(C, 0, -S), this.HOL, 1, .5); this.curl(p, 'R', .15); h.ph.visible = true; h.pv = 2;
  },
  pre(p) { const H = p.b.H; if (!H) return; if (H.R.pv && !--H.R.pv) H.R.ph.visible = false; const s = p.sp || 0, m = p.mode, run = s > 3.2 ? .6 : 0; for (const sd of ['L', 'R']) { H[sd].w.quaternion.set(0, 0, 0, 1); H[sd].c = p.punch > 0 || m === 'box' ? 1 : m === 'hands' || m === 'dead' || m === 'down' ? -.55 : m === 'air' ? -.2 : run; } if (p.wm && p.wm.visible) H.R.c = .9; if (m === 'phone') H.R.c = .5; if (p.hand.parent !== H.R.w) H.R.w.add(p.hand); },
  post(p, dt) { const H = p.b.H; if (H) for (const sd of ['L', 'R']) this.bend(H[sd], 1 - Math.exp(-18 * dt)); },
  bend(h, f) { const c = h.v = h.v === undefined ? h.c : h.v + (h.c - h.v) * f, d = h.d; const th = h.th || 0; h.th = 0; if (h.o !== undefined && Math.abs(h.o - c) < .004 && h.u === th) return; h.o = c; h.u = th; h.g.rotation.z = d * (c > 0 ? c * .62 : c * .42); h.h.rotation.z = d * (c > 0 ? c * 1.05 : c * 1.05); h.t.rotation.set(c > 0 ? c * .35 : 0, 0, th ? d * th : d * (c > 0 ? c * .3 : c * .7)); },
  /* груз: где висит и как держат. Коробки обеими руками снизу по бокам, горшок за бока, канистра за ручку сбоку */
  kind: id => /^bush/.test(id) ? 'pot' : /^reag/.test(id) ? 'can' : 'box',
  cargo(m, id) {
    const K = this.kind(id), g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const B = g.boundingBox, k = K === 'can' ? .7 : K === 'pot' ? .74 : .66; m.scale.setScalar(k); const d = B.max.z * k, w = K === 'pot' ? .225 * k : K === 'can' ? 0 : B.max.x * k; const y = K === 'can' ? .8 - .72 * k : K === 'pot' ? .84 : .8, z = K === 'can' ? .06 : .17 + (K === 'pot' ? .26 * k : d); m.userData.c = { K, w, y, z, d, k }; m.position.set(K === 'can' ? -.36 : 0, y, z); m.rotation.y = K === 'can' ? Math.PI / 2 : 0;
  },
  carry(p) {
    const c = p.cm.userData.c; if (!c) return; const b = p.b, y0 = b.root.position.y / (b.k || 1) - .96, q = Math.cos((p.ph || 0) * 2) * Math.min(1, (p.sp || 0) / 4) * .018, S = Math.sin(p.h), C = Math.cos(p.h), L = HV[7], F = HV[8], D = HV[9]; const y = c.y + y0 + q;
    if (c.K === 'can') { const a = Math.sin(p.ph || 0) * Math.min(1, (p.sp || 0) / 4) * .1; p.cm.position.set(-.36, Math.max(.03, y), c.z + a); L.copy(MOVE.at(p, -.36, Math.max(.03, y) + .72 * c.k - .022, c.z + a)); this.grab(p, 'R', L, D.set(S * .06, -1, C * .06), F.set(C, 0, -S), this.HOL, 1, .35); this.curl(p, 'R', 1); return; }
    p.cm.position.set(0, Math.max(.05, y), c.z); const pot = c.K === 'pot', hy = Math.max(.05, y) + (pot ? .2 * c.k : .09), hz = pot ? c.z : c.z - c.d * .25; for (const [sd, d] of [['L', 1], ['R', -1]]) { L.copy(MOVE.at(p, d * c.w, hy, hz)); D.set(-d * C, 0, d * S); this.grab(p, sd, L, F.set(S - d * C * (pot ? .1 : 0), -.18, C + d * S * (pot ? .1 : 0)), D, this.FLAT, 1, .55); this.curl(p, sd, pot ? -.35 : -.8); }
  },
  // руки на руле: без десяти два, в повороте идут за рулём
  drive(p, c) {
    const h = CARS_HW(c); if (!h || p.root.position.x < 0) return; const st = clamp((c.steer || 0) * -1.1, -.9, .9), r = .165, T = HV[7], F = HV[8], N = HV[9]; c.body.updateWorldMatrix(true, false); const M = c.body.matrixWorld;
    for (const [sd, a0] of [['L', .35], ['R', Math.PI - .35]]) { const a = a0 + st, x = Math.cos(a) * r, y = Math.sin(a) * r, d = sd === 'L' ? 1 : -1; T.set(h[0] + x, h[1] + y * .92, h[2] + y * .39).applyMatrix4(M); F.set(-d * .25, .45, .9).transformDirection(M); N.set(-d * .75, -.55, .35).transformDirection(M); this.grab(p, sd, T, F, N, this.HOL, 1, .75); this.curl(p, sd, .85); }
  },
  /* вид от первого лица: те же руки без тела, привязаны к камере и держат ствол из FP */
  arms: null, armKey: null,
  first(dt) {
    const m = FP.m, pl = player; if (!m) return; if (this.armKey !== pl.root) {
      if (this.arms) { cam.remove(this.arms.root); this.arms.root.skeleton.dispose(); this.arms.root.geometry.dispose(); } this.armKey = pl.root; const q = pedMesh(lookOf(G.crim && G.role !== 'cop')), r = q.root, g0 = r.geometry, g = new THREE.BufferGeometry(), I = g0.attributes.skinIndex.array, W = g0.attributes.skinWeight.array, ix = g0.index.array, O = [], n0 = BONES.length + LIFE.X.length, ok = i => { let w = 0; for (let k = 0; k < 4; k++) { const j = I[i * 4 + k]; if (j >= 3 && j <= 6 || j >= n0) w += W[i * 4 + k]; } return w > .6; };
      for (let i = 0; i < ix.length; i += 3) if (ok(ix[i]) && ok(ix[i + 1]) && ok(ix[i + 2])) O.push(ix[i], ix[i + 1], ix[i + 2]); for (const n in g0.attributes) g.setAttribute(n, g0.attributes[n]); g.setIndex(O); r.onBeforeRender = () => {}; r.geometry = g; r.frustumCulled = false; r.castShadow = false; q.sd.visible = false; r.position.set(0, -1.64, .03); r.rotation.y = Math.PI; cam.add(r); this.arms = { root: r, b: q.b, hand: new THREE.Group(), w: null };
    }
    const A = this.arms, w = A.w = pl.w, T = HV[10], a = pl.rel > 0 ? 1 - pl.rel / WPN[w].rel : -1; A.root.visible = true; for (const n of ['aL', 'fL', 'aR', 'fR']) A.b[n].rotation.set(0, 0, 0); for (const sd of ['L', 'R']) A.b.H[sd].w.quaternion.set(0, 0, 0, 1); cam.updateMatrixWorld(); const e = m.matrixWorld.elements;
    this.gunR(A, T.set(e[12], e[13], e[14]), HV[7].set(e[0], e[1], e[2]).normalize(), HV[8].set(e[4], e[5], e[6]).normalize(), this.armH || (this.armH = (() => { const h = new THREE.Group(); this.seat(h, A.b.H.s); return h; })()), 1, 1);
    if (a < 0) this.gunL(A, w, m.matrixWorld); else { const g = GRIP[w], M = MAGP[w] || g, k = smooth(.04, .2, a) * (1 - smooth(.72, .86, a)); T.set(lerp(g[0], M[0], k), lerp(g[1], M[1], k), lerp(g[2], M[2], k)).applyMatrix4(m.matrixWorld); T.lerp(HV[9].set(-.2, -.5, -.25).applyMatrix4(cam.matrixWorld), smooth(.24, .4, a) * (1 - smooth(.5, .7, a))); this.mag(A, T); }
    this.post(A, dt); cam.updateMatrixWorld();
  }
};
const CARS_HW = c => (_geo[c.type] || {}).hw;
