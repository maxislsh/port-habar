'use strict';
/* План города: три острова, как в ROB RUN. Главная дорога идёт через все три,
   северный мост ведёт с западного сразу в деловой центр. Места заведений повторяют их места на карте оригинала.
   Запад: на севере холмы с виллами, ниже пруд с отелем, магазины, пляж. Середина: участок, больница, галерея. Восток: деловой центр, банк на севере.
   Ось x на восток, z на юг. Дорога 0, тротуары и полы .14. Посёлок стоит отдельно, туда ведут выезды на концах дороги */
const RW = 6, CURB = .14, PROM = 14, MAIN = { z: 140, x0: -446, x1: 440, w: 20 }, NORTH = { z: -144, w: 12 };
const HUB = { x0: -100, x1: 100, z0: -428, z1: -292 };
const ISLES = [{ id: 'west', x0: -386, x1: -176, z0: -252, z1: 304 }, { id: 'mid', x0: -100, x1: 72, z0: -47, z1: 274 }, { id: 'east', x0: 148, x1: 380, z0: -263, z1: 260 }];
const CITY = { x0: -386, x1: 380, z0: -263, z1: 304 }, PIER = { x0: -295, x1: -267, z0: 304, z1: 378 };
const EXITS = [{ n: 'Западный выезд', x: -426, z: 140, at: [-398, 145, Math.PI / 2] }, { n: 'Восточный выезд', x: 420, z: 140, at: [392, 135, -Math.PI / 2] }];
const nearExit = p => dist2(EXITS[0], p) < dist2(EXITS[1], p) ? EXITS[0] : EXITS[1];
/* улицы: v вдоль z, h вдоль x */
const ROADS = [
  ...[-366, -281, -196].map(x => ({ v: 1, k: x, a: -144, b: 238 })), ...[-49, 41, 238].map(z => ({ k: z, a: -366, b: -196 })),
  ...[-80, 52].map(x => ({ v: 1, k: x, a: 41, b: 140 })), { k: 41, a: -80, b: 52 },
  ...[168, 272, 360].map(x => ({ v: 1, k: x, a: -144, b: 240 })), ...[-49, 41, 240].map(z => ({ k: z, a: 168, b: 360 })),
  { k: NORTH.z, a: -366, b: 360 },
  { k: MAIN.z, a: MAIN.x0, b: MAIN.x1, main: 1 }
].map(r => Object.assign(r, { w: r.main ? MAIN.w : RW * 2 }));
const onRoad = (x, z, m = 0) => ROADS.some(r => { const [t, o] = r.v ? [z, x] : [x, z]; return Math.abs(o - r.k) < r.w / 2 + m && t > r.a - r.w / 2 - m && t < r.b + r.w / 2 + m; });
/* кварталы: g = в середине газон */
const BLKS = [
  [-372, -190, -238, -150, 1], [-360, -287, -138, -55, 1], [-275, -202, -138, -55, 1], [-360, -287, -43, 35, 1], [-275, -202, -43, 35, 1], [-360, -287, 47, 130], [-275, -202, 47, 130], [-360, -287, 150, 232, 1], [-275, -202, 150, 232, 1], [-372, -190, 244, 290, 1],
  [-86, 58, -33, 35, 1], [-74, 46, 47, 130, 1], [-86, 58, 150, 260, 1],
  [174, 266, -249, -150], [278, 354, -249, -150], [174, 266, -138, -55], [278, 354, -138, -55], [174, 266, -43, 35], [278, 354, -43, 35], [174, 266, 47, 130], [278, 354, 47, 130], [174, 266, 150, 234], [278, 354, 150, 234, 1]
].map(([x0, x1, z0, z1, g]) => ({ x0, x1, z0, z1, g, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 }));
// пешие проходы у площади банка: машин севернее моста нет
const WALKS = [[162, 174, -249, -150], [266, 278, -249, -150], [354, 366, -249, -150]], POND = { x: -324, z: -97, rx: 25, rz: 16 };
const rectD = (b, x, z) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1));
const blkAt = (x, z) => BLKS.reduce((a, b) => { const d = rectD(b, x, z); return d < a[1] ? [b, d] : a; }, [BLKS[0], 1e9])[0];
const isleOf = (x, z) => ISLES.find(b => rectD(b, x, z) <= 0);
const inTown = (x, z) => [clamp(x, CITY.x0 + 8, CITY.x1 - 8), clamp(z, CITY.z0 + 8, CITY.z1 - 8)];
/* точки по краю квартала с шагом: f(x, z, поворот к улице) */
function kerb(b, o, step, off, f) { for (const [s, l, h] of [[0, b.w, 0], [1, b.d, Math.PI / 2], [2, b.w, Math.PI], [3, b.d, -Math.PI / 2]]) { const n = Math.max(1, Math.round((l - 8) / step)); for (let i = 0; i < n; i++) { const t = ((i + .5) / n - .5) * (l - 8) + off, [x, z] = [[b.x + t, b.z1 - o], [b.x1 - o, b.z + t], [b.x + t, b.z0 + o], [b.x0 + o, b.z + t]][s]; if (onRoad(x + Math.sin(h) * 4, z + Math.cos(h) * 4)) f(x, z, h, i, s); } } }
/* места заведений: [x, z, поворот]. 0 лицом на юг, 1 на восток, 2 на север, 3 на запад */
const SPOT = {
  vil1: [-342, -200, 0], vil2: [-281, -200, 0], vil3: [-220, -200, 0], hot: [-324, 0, 2], gas2: [-252, -2, 0], gem2: [-342, 65, 2], s24: [-308, 65, 2], gun: [-256, 65, 2], apt: [-220, 65, 2], tool2: [-256, 112, 0], volt2: [-220, 112, 0], club: [-338, 176, 2], hot2: [-304, 172, 2], cafe2: [-281, 363, 2],
  conv3: [28, 13, 0], pol: [-48, 98, 0], mus: [-14, 200, 2],
  bank: [220, -195, 0], volt: [196, -75, 0], prod: [296, -75, 0], gas: [198, 81, 2], cafe1: [196, 112, 0], gem: [244, 65, 2], phar2: [244, 112, 0], conv4: [296, 65, 2], gun2: [246, 170, 2], tool1: [296, 170, 2], dock: [200, 208, 1]
};
/* обычные дома: [x, z, ширина, глубина, этажи, фасад, первый этаж с лавками] */
const HOMES = [
  [-254, -114, 20, 16, 4, 'f0'], [-222, -78, 18, 16, 4, 'f2'], [-218, -22, 18, 18, 5, 'f0', 1], [-342, 114, 22, 16, 5, 'f0', 1], [-306, 114, 20, 16, 4, 'f2', 1], [-254, 174, 20, 18, 7, 'f0', 1], [-220, 208, 20, 18, 6, 'f2', 1],
  [36, 230, 18, 16, 4, 'f0'], [-66, 240, 16, 16, 4, 'f2'],
  [190, -231, 20, 20, 14, 'f1', 1], [250, -231, 20, 20, 18, 'f1', 1], [334, -175, 20, 20, 16, 'f1', 1], [332, -227, 26, 20, 6, 'site'], [296, -229, 20, 18, 5, 'f0', 1], [298, -168, 20, 16, 5, 'f2', 1], [244, -83, 22, 22, 20, 'f1', 1], [196, -117, 20, 16, 8, 'f2', 1], [334, -81, 20, 22, 13, 'f1', 1], [334, -119, 20, 16, 5, 'f0', 1],
  [194, -22, 20, 20, 15, 'f1', 1], [251, 14, 22, 18, 7, 'f2', 1], [298, -22, 22, 18, 10, 'f1', 1], [334, 14, 18, 18, 6, 'f0', 1],
  [334, 71, 20, 22, 17, 'f1', 1], [334, 113, 20, 16, 5, 'f2', 1], [196, 166, 22, 16, 5, 'f0', 1], [336, 174, 18, 18, 7, 'f2', 1], [336, 212, 18, 18, 5, 'f0', 1]
];
/* стоянки: [x0, x1, z0, z1] */
const LOTS = [[-264, -240, -88, -62], [-352, -298, 81, 100], [-264, -212, 79, 98], [-264, -240, 196, 226], [6, 50, -27, -3], [-66, -30, 52, 76], [4, 36, 52, 76], [178, 200, -183, -155], [240, 262, -183, -155], [284, 320, -209, -187], [224, 262, -129, -103], [284, 318, -127, -99], [178, 203, 2, 30], [284, 314, 2, 30], [284, 318, 83, 123]], STALL = [];
const FENCES = [['f0', 'fence', -170.2, -168, -Math.PI / 2], ['f1', 'fence', 221, -21.5, 0], ['f2', 'fence', -309, 299, Math.PI], ['f3', 'fence', 253.8, 91, -Math.PI / 2], ['m0', 'smug', 311.8, 16, -Math.PI / 2], ['m1', 'smug', -248, 223.6, Math.PI]];

/* ---------- берег: контур острова; k сжимает пляж там, где напротив другой остров ---------- */
const shoreK = (I, x, z) => clamp(Math.min(...ISLES.filter(q => q !== I).map(q => rectD(q, x, z))) / 320, .18, 1);
const beachAt = (I, s, t, d) => { const [x, z, nx, nz] = [[t, I.z1, 0, 1], [I.x0, t, -1, 0], [I.x1, t, 1, 0], [t, I.z0, 0, -1]][s], k = shoreK(I, x, z); return [x + nx * d * k, z + nz * d * k, k]; };
const beachL = (I, s) => s % 3 ? [I.z0, I.z1] : [I.x0, I.x1];
// дороги, что выходят на берег: x берега -> [ось, половина ширины]
const gates = x => [[MAIN.z, 11.8], ...(x === ISLES[0].x1 || x === ISLES[2].x0 ? [[NORTH.z, 7.8]] : [])];
// чисто ли на песке: не под мостом и не под пирсом
const beachOk = (s, x, z) => (s % 3 === 0 || Math.abs(z - MAIN.z) > 18 && !(Math.abs(z - NORTH.z) < 14 && x > -200 && x < 170)) && !(x > PIER.x0 - 5 && x < PIER.x1 + 5 && z > PIER.z0 - 4 && z < PIER.z1 + 5);
function islePath(I) {
  const { x0, x1, z0, z1 } = I, P = [], N = 9, go = (ax, az, bx, bz, nx, nz) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / 9.5); for (let i = 0; i <= n; i++) P.push([lerp(ax, bx, i / n), lerp(az, bz, i / n), nx, nz]); }, turn = (x, z, a) => { for (let i = 1; i < N; i++) { const t = a + i / N * Math.PI / 2; P.push([x, z, Math.cos(t), Math.sin(t)]); } };
  go(x0, z0, x1, z0, 0, -1); turn(x1, z0, -Math.PI / 2); go(x1, z0, x1, z1, 1, 0); turn(x1, z1, 0); go(x1, z1, x0, z1, 0, 1); turn(x0, z1, Math.PI / 2); go(x0, z1, x0, z0, -1, 0); turn(x0, z0, Math.PI); P.push(P[0]); return P.map(p => [...p, shoreK(I, p[0], p[1])]);
}
const shoreEdge = (x, z) => { const I = isleOf(x, z); return I ? Math.min(x - I.x0, I.x1 - x, z - I.z0, I.z1 - z) : 0; };

/* ---------- сборка ---------- */
const TOWN = {
  // большие плоскости режем на куски, чтобы видеокарта пропускала то, что не в кадре
  slab(x0, x1, z0, z1, y, h, c, mat, us, skip) { const a = Math.max(1, Math.round((x1 - x0) / 40)), b = Math.max(1, Math.round((z1 - z0) / 40)), w = (x1 - x0) / a, d = (z1 - z0) / b; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) box(x0 + (i + .5) * w, y, z0 + (j + .5) * d, w, h, d, c, mat, us, skip); },
  pad(x0, x1, z0, z1, c) { W.grounds.push([x0, x1, z0, z1, CURB]); this.slab(x0, x1, z0, z1, 0, CURB, c, 'walk', 1, 'Y'); },
  lawn(x0, x1, z0, z1) { this.slab(x0, x1, z0, z1, CURB, .045, '#6f9a4f', 'lawn', 4, 'xXYzZ'); },
  path(x0, x1, z0, z1, c = '#c9bfa8') { this.slab(x0, x1, z0, z1, CURB, .052, c, 'walk', 2, 'Y'); },
  tar(x0, x1, z0, z1) { this.slab(x0, x1, z0, z1, CURB, .045, '#5d6163', 'road', 6, 'Y'); },
  line(x, z, w, d, y = .005, c = '#e8e4d6') { box(x, y, z, w, .012, d, c, 'plain', 1, 'xXYzZ'); },
  lot([x0, x1, z0, z1]) { // ряды мест вдоль длинных сторон, посередине проезд
    this.tar(x0, x1, z0, z1); const u = x1 - x0 >= z1 - z0, L = u ? x1 - x0 : z1 - z0, D = u ? z1 - z0 : x1 - x0, n = Math.floor((L - 1) / 3), at = (t, o) => u ? [x0 + t, z0 + o] : [x0 + o, z0 + t], m = (L - n * 3) / 2;
    for (const s of [0, 1]) for (let i = 0; i <= n; i++) { const [X, Z] = at(m + i * 3, s ? D - 2.6 : 2.6); this.line(X, Z, u ? .12 : 5, u ? 5 : .12, CURB + .047); if (i < n) { const [a, b] = at(m + i * 3 + 1.5, s ? D - 2.8 : 2.8); if (!FENCES.some(f => Math.hypot(f[2] - a, f[3] - b) < 8)) STALL.push([a, b, (u ? 0 : Math.PI / 2) + (s ? 0 : Math.PI)]); } }
  },
  rail(x, z, w, d) { box(x, CURB, z, w, .36, d, '#f1e8d8', 'wall', 3); const l = Math.max(w, d), u = w > d; box(x, CURB + .36, z, u ? w : .03, .5, u ? .03 : d, '#ffffff', 'rail'); for (let q = -l / 2; q <= l / 2; q += 2.5) box(x + (u ? q : 0), CURB + .36, z + (u ? 0 : q), .12, .54, .12, '#fbf7ee', 'wall'); box(x, CURB + .9, z, w + (w < 1 ? .15 : 0), .12, d + (d < 1 ? .15 : 0), '#b9ae98', 'wall', 3); solid(x, 0, z, w, 6, d, { see: 1 }); },
  // парапет по сегментам: gap = проём под мост или пирс
  rails(I) {
    const cut = (a, b, g) => { const L = [], R = []; for (const [p, q] of g || []) { L.push([a, p]); a = q; } L.push([a, b]); for (const [p, q] of L) { const n = Math.ceil((q - p) / 60); for (let i = 0; i < n; i++) R.push([lerp(p, q, i / n), lerp(p, q, (i + 1) / n)]); } return R; };
    for (const x of [I.x0, I.x1]) { const G = gates(x).concat(x === DEN.sand.x0 ? [[DEN.sand.gate, DEN.sand.w / 2]] : []).map(([z, h]) => [z - h, z + h]).sort((p, q) => p[0] - q[0]); for (const [a, b] of cut(I.z0, I.z1, G)) { this.rail(x, (a + b) / 2, .5, b - a); box(x, -5, (a + b) / 2, .4, 5.1, b - a, '#8f8878', 'brick', 3); } for (const [p, q] of G) box(x, -5, (p + q) / 2, .4, 4.4, q - p + .4, '#8f8878', 'brick', 3); }
    for (const z of [I.z0, I.z1]) for (const [a, b] of cut(I.x0, I.x1, I.id === 'west' && z === I.z1 ? [[PIER.x0, PIER.x1]] : null)) { this.rail((a + b) / 2, z, b - a, .5); box((a + b) / 2, -5, z, b - a, 5.1, .4, '#8f8878', 'brick', 3); }
  },
  ground() {
    for (const I of ISLES) {
      const { x0, x1, z0, z1 } = I, c = '#c4b9a4', P = PROM; this.slab(x0, x1, z0, z1, -.5, .5, '#5d6163', 'road', 6, 'xXYzZ');
      this.pad(x0, x1, z0, z0 + P, c); this.pad(x0, x1, z1 - P, z1, c); for (const [a, b, e] of [[x0, x0 + P, x0], [x1 - P, x1, x1]]) { let t = z0 + P; for (const [z, h] of gates(e).sort((p, q) => p[0] - q[0])) { this.pad(a, b, t, z - h + 1.8, c); t = z + h - 1.8; } this.pad(a, b, t, z1 - P, c); } this.rails(I);
    }
    for (const q of WALKS) this.pad(...q, '#c4b9a4');
    for (const b of BLKS) { this.pad(b.x0, b.x1, b.z0, b.z1, '#b9b4a8'); this.slab(b.x0 + 3, b.x1 - 3, b.z0 + 3, b.z1 - 3, CURB, .02, b.g ? '#6f9a4f' : '#8d8a82', b.g ? 'lawn' : 'road', 4, 'xXYzZ'); }
  },
  marks() { // разметка, переходы, пальмы на разделительной полосе
    const half = (n, v) => ROADS.filter(r => !!r.v !== !!v && Math.abs((r.v ? n.x : n.z) - r.k) < .1 && (r.v ? n.z : n.x) >= r.a - .1 && (r.v ? n.z : n.x) <= r.b + .1).reduce((m, r) => Math.max(m, r.w / 2), 0);
    NET.n.forEach((A, i) => { for (const j of A.e) { if (j < i) continue; const B = NET.n[j], v = Math.abs(A.x - B.x) < .1, [p, q] = v ? [A, B].sort((a, b) => a.z - b.z) : [A, B].sort((a, b) => a.x - b.x), t0 = v ? p.z : p.x, t1 = v ? q.z : q.x, k = v ? A.x : A.z, mn = !v && k === MAIN.z, ha = half(p, v), hb = half(q, v), a = t0 + (ha ? ha + 5 : 0), b = t1 - (hb ? hb + 5 : 0), L = (t, o, l, w, y) => this.line(v ? k + o : t, v ? t : k + o, v ? w : l, v ? l : w, y);
      for (const [h, t, s, n] of [[ha, t0, 1, p], [hb, t1, -1, q]]) if (h && n.e.length > 2) for (let o = -(mn ? 9 : 4.8); o <= (mn ? 9 : 4.8); o += 1.2) L(t + s * (h + 2.6), o, 2.6, .6);
      if (!mn) { for (let t = a + 1; t < b; t += 5) L(t, 0, 2.4, .16); continue; }
      for (const s of [-1, 1]) for (let t = a + 1; t < b; t += 6) L(t, s * 5.6, 2.8, .16); const isl = isleOf((t0 + t1) / 2, k); if (!isl) { for (const s of [-.2, .2]) L((a + b) / 2, s, b - a, .14); continue; }
      const m0 = Math.max(a + 1, isl.x0 + 2), m1 = Math.min(b - 1, isl.x1 - 2); if (m1 - m0 < 8) continue; W.grounds.push([m0, m1, k - 1.2, k + 1.2, CURB]); this.slab(m0, m1, k - 1.2, k + 1.2, 0, CURB, '#e4ddd0', 'walk', 1, 'Y'); this.slab(m0 + .3, m1 - .3, k - .9, k + .9, CURB, .02, '#6f9a4f', 'lawn', 2, 'xXYzZ'); const n = Math.max(1, Math.round((m1 - m0) / 11)); for (let c = 0; c < n; c++) { const X = lerp(m0, m1, (c + .5) / n); tree('tree', X, k, rm(1, 1.25)); } } });
  },
  lamp(x, z, h, sol = 1) { prop('lamp', x, z, h); if (sol) solid(x, 0, z, .22, 5, .22, { see: 1 }); W.lamps.push({ x: x + Math.sin(h) * 1.5, y: 5.2, z: z + Math.cos(h) * 1.5, c: col('#ffdca0'), on: 1, st: 1 }); },
  street() { // фонари, урны, гидранты, светофоры
    for (const b of BLKS) { let k = 0; kerb(b, .8, 26, 0, (x, z, h) => { if (W.venues.some(v => Math.abs(Math.sin(h)) < .5 && Math.abs(v.x - x) < 4 && v.s.rot === (h ? 2 : 0) && blkAt(v.x, v.z) === b)) x += 9; this.lamp(x, z, h); if (k++ % 2) { const [X, Z] = [x + Math.cos(h) * 3, z - Math.sin(h) * 3]; prop('bin', X, Z); } }); if (onRoad(b.x0 + 9, b.z0 - 4)) prop('hyd', b.x0 + 9, b.z0 + 1.4); for (const [x, z, h] of [[b.x1 - 1, b.z1 - 1, Math.PI], [b.x0 + 1, b.z0 + 1, 0]]) if (onRoad(x + (h ? 5 : -5), z) && onRoad(x, z + (h ? 5 : -5))) { prop('light', x, z, h); solid(x, 0, z, .2, 3, .2, { see: 1 }); } }
    // набережные: пальмы, скамейки лицом к морю, фонари
    for (const I of ISLES) for (let s = 0; s < 4; s++) { const [a, b] = beachL(I, s), n = Math.round((b - a - 20) / 13); for (let i = 0; i < n; i++) { const t = lerp(a + 10, b - 10, (i + .5) / n), [x, z] = [[t, I.z1 - 5], [I.x0 + 5, t], [I.x1 - 5, t], [t, I.z0 + 5]][s]; if (s % 3 && gates(s === 1 ? I.x0 : I.x1).some(([k, h]) => Math.abs(z - k) < h + 5) || s === 0 && x > PIER.x0 - 3 && x < PIER.x1 + 3 && I.id === 'west' || DEN.in(x, z, 3) || I.id === 'west' && s === 2 && Math.abs(z - DEN.sand.gate) < 8 || FENCES.some(f => Math.hypot(f[2] - x, f[3] - z) < 7)) continue; if (i % 2) tree(i % 3 ? 'pine' : 'tree', x, z); else prop('bench', x, z, [0, -Math.PI / 2, Math.PI / 2, Math.PI][s]); if (i % 4 === 1) { const h = [Math.PI, Math.PI / 2, -Math.PI / 2, 0][s]; this.lamp(x + (s % 3 ? 0 : 5), z + (s % 3 ? 5 : 0), h); } } }
  },
  fountain(x, z) {
    geoAt(cyl(5, 5.2, .6, 32), mx(x, CURB + .3, z), '#d8cfbc', 'wall'); geoAt(cyl(4.6, 4.6, .06, 32), mx(x, CURB + .62, z), '#4fa8b4', 'metal'); geoAt(cyl(.5, .9, 2.4, 16), mx(x, CURB + 1.4, z), '#b9ae98', 'wall'); geoAt(mergeGeo([{ g: new THREE.TorusGeometry(.9, .16, 10, 26), c: col('#c98a3a') }, { g: cyl(.12, .12, 3), c: col('#c98a3a'), m: mx(0, -.6, 0) }, { g: bx3(1.8, .2, .2), c: col('#c98a3a'), m: mx(0, .3, 0) }, { g: new THREE.TorusGeometry(1.2, .16, 8, 20, Math.PI), c: col('#c98a3a'), m: mx(0, -.9, 0, 0, 0, Math.PI) }]), mx(x, CURB + 4.6, z), null, 'metal'); solid(x, CURB, z, 8, 1, 8, { see: 1 });
  },
  bench(x, z, h) { prop('bench', x, z, h); solid(x, CURB, z, 1, .6, 1); },
  pool(x, z, w, d) { box(x, CURB, z, w + 5, .056, d + 5, '#efe9da', 'walk', 2, 'Y'); box(x, CURB, z, w + .8, .07, d + .8, '#fbf7ee', 'wall', 3); box(x, CURB, z, w, .08, d, '#3fb8c4', 'metal'); for (let q = -w / 2 + 1; q < w / 2; q += 3.2) for (const s of [-1, 1]) prop('loung', x + q, z + s * (d / 2 + 1.5), s > 0 ? Math.PI : 0, CURB + .02); for (const a of [-1, 1]) for (const b of [-1, 1]) prop(a * b > 0 ? 'umb' : 'umc', x + a * w / 3, z + b * (d / 2 + 1.7), 0, CURB); },
  court(x, z, w, d, c) { box(x, CURB, z, w + 3, .036, d + 3, '#3f7f78', 'plain', 1, 'Y'); box(x, CURB, z, w, .044, d, c, 'plain', 1, 'Y'); const L = (a, b, e, f) => this.line(x + a, z + b, e, f, CURB + .046, '#ffffff'); for (const s of [-1, 1]) { L(0, s * d / 2, w, .1); L(s * w / 2, 0, .1, d); } L(0, 0, .1, d); },
  places() { // дворы, парки, площади
    for (const l of LOTS) this.lot(l);
    // дорожка от каждого входа к тротуару
    for (const v of W.venues) { if (/^vil/.test(v.id)) continue; const b = blkAt(v.fx, v.fz), s = v.s; if (rectD(b, v.x, v.z) > 0) continue; const [ox, oz] = s.p(0, -1), e = s.rot === 0 ? b.z1 - 3 - oz : s.rot === 2 ? oz - b.z0 - 3 : s.rot === 1 ? b.x1 - 3 - ox : ox - b.x0 - 3; if (e < 1) continue; const [cx, cz] = s.p(0, -1 - e / 2), [a, d] = s.dim(Math.min(s.w, 13), e + 1); v.id.startsWith('gas') || v.id === 'dock' || this.path(cx - a / 2, cx + a / 2, cz - d / 2, cz + d / 2); }
    // виллы: общий проезд
    this.tar(-369, -193, -174, -162); this.tar(-287, -275, -162, -150); for (const x of [-342, -281, -220]) this.tar(x - 3.4, x + 3.4, -178, -174);
    this.court(-222, -116, 24, 11, '#c9704a'); box(-222, CURB, -116, .06, 1, 11.6, '#fbf7ee', 'rail'); solid(-222, CURB, -116, .1, 1, 11, { see: 1 });
    // пруд, который огибает дорога к северному мосту: песок, вода, мостки, пальмы кругом
    { const { x, z } = POND, e = (r, y, c, m) => geoAt(cyl(r, r, .1, 48).scale(1.55, 1, 1), mx(x, CURB + y, z), c, m); e(17.6, .03, '#e9d3a2', 'walk'); e(16, .06, '#3fa9b8', 'metal'); for (const [w, d] of [[48, 9], [40, 18], [28, 26]]) solid(x, CURB, z, w, .5, d, { see: 1 }); for (let k = 0; k < 14; k++) { const a = (k + .5) / 14 * Math.PI * 2; if (k % 3 === 2) this.bench(x + Math.cos(a) * 30, z + Math.sin(a) * 21.5, Math.atan2(-Math.cos(a), -Math.sin(a))); else tree(k % 4 ? 'tree' : 'pine', x + Math.cos(a) * 32, z + Math.sin(a) * 24); } this.path(-360 + 3, -290, -62, -59); this.path(-357, -290, -135, -132); }
    this.court(302, 211, 26, 15, '#3f6fa8'); for (const s of [-1, 1]) { const X = 302 + s * 13.6; box(X, CURB, 211, .16, 3.2, .16, '#3a4447', 'metal'); box(X - s * .5, CURB + 2.6, 211, .06, 1.1, 1.8, '#fbf7ee', 'plain'); geoAt(new THREE.TorusGeometry(.23, .02, 6, 18), mx(X - s * .8, CURB + 2.95, 211, Math.PI / 2), '#e8552c'); solid(X, 0, 211, .2, 3, .2, { see: 1 }); }
    // отель: круг перед входом, бассейн для второго
    this.tar(-352, -296, -40.5, -13.5); geoAt(cyl(7, 7, .1, 36), mx(-324, CURB + .06, -27.5), '#e4ddd0', 'wall'); this.fountain(-324, -27.5); this.pool(-322, 211, 22, 9);
    this.tar(-270, -234, 4, 32); this.tar(182, 214, 50, 75); this.tar(214, 263, 186, 231);
    // главный пляжный бульвар и вход на пирс
    this.path(-290, -272, 245, 290); for (const x of [-350, -330, -310, -252, -232, -212]) { this.path(x - 1.2, x + 1.2, 247, 290); } this.path(-369, -193, 265, 268); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { tree('tree', -281 + s * 11, 251 + k * 15); this.bench(-281 + s * 7.6, 258 + k * 13, -s * Math.PI / 2); }
    // парк середины
    { const x = -44, z = 1; this.path(-83, -8, z - 2.5, z + 2.5); this.path(x - 2.5, x + 2.5, -30, 32); this.path(x - 9, x + 9, z - 9, z + 9); this.fountain(x, z); for (let k = 0; k < 26; k++) { const u = rm(-36, 32), v = rm(-28, 28); if (Math.abs(u) < 5 || Math.abs(v) < 5 || Math.hypot(u, v) < 13) continue; tree(k % 3 ? 'tree' : 'pine', x + u, z + v); } for (const [u, v, h] of [[3.4, 16, -1.57], [-3.4, 16, 1.57], [3.4, -16, -1.57], [-3.4, -16, 1.57], [16, 3.4, 3.14], [-16, 3.4, 3.14]]) this.bench(x + u, z + v, h); }
    // больница
    { const x = 20, z = 94; house(x, z, 36, 22, 4, 'f1', '#fff'); box(x, CURB, z + 11.4, 12, 3.4, .5, '#eef4f4', 'wall', 3); box(x, CURB, z + 11.7, 5, 2.6, .1, '#2a4a5a', 'metal'); box(x, CURB + 3.4, z + 13, 14, .3, 4.6, '#e8402c', 'wall', 3); for (const s of [-6, 6]) { box(x + s, CURB, z + 14.6, .3, 3.4, .3, '#fbf7ee', 'wall'); solid(x + s, CURB, z + 14.6, .3, 3, .3); } signAt('БОЛЬНИЦА', x, CURB + 4.6, z + 11.3, 0, 9, '#ffffff', '#d9302a', null); for (const [w, h] of [[3.4, 1.1], [1.1, 3.4]]) box(x + 13, CURB + 9 - h / 2, z + 11.2, w, h, .3, '#d9302a', 'glow'); this.path(4, 36, 105, 127); this.tar(8, 32, 112, 124); }
    // участок: площадка у входа, сад галереи
    for (const u of [-74, -26]) for (const v of [166, 234]) for (let k = 0; k < 4; k++) tree(k % 2 ? 'pine' : 'tree', u + rm(-7, 7), v + rm(-9, 9)); this.path(-34, 6, 153, 185); this.path(-83, 55, 221, 225); for (const x of [-46, 18]) this.path(x - 2, x + 2, 153, 257); this.path(-46, 18, 168, 172); geoAt(cyl(9, 9, .1, 40).scale(1.35, 1, 1), mx(-64, CURB + .03, 200), '#efe9da', 'walk'); geoAt(cyl(8.2, 8.2, .1, 40).scale(1.35, 1, 1), mx(-64, CURB + .05, 200), '#4fa8b4', 'metal'); solid(-64, CURB, 200, 18, .5, 12, { see: 1 });
    [['#d9402e', 34, 166], ['#e9c23a', 40, 196], ['#2f7f8f', 32, 210]].forEach(([c, x, z], k) => { box(x, CURB, z, 3, .6, 3, '#efe9da', 'wall', 3); solid(x, CURB, z, 3, 3, 3); if (k === 0) geoAt(new THREE.TorusGeometry(1.5, .32, 14, 36), mx(x, CURB + 2.3, z, 0, .5), c, 'metal'); else if (k === 1) for (let q = 0; q < 5; q++) geoAt(bx3(1.6 - q * .2, .6, 1.6 - q * .2), mx(x, CURB + .9 + q * .62, z, 0, q * .4), c, 'metal'); else { geoAt(new THREE.SphereGeometry(1.1, 20, 14), mx(x, CURB + 1.7, z), c, 'metal'); geoAt(new THREE.SphereGeometry(.6, 16, 12), mx(x, CURB + 3.2, z), '#ffd23c', 'metal'); } });
    // площадь банка
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) tree('tree', 220 + s * 17, -176 + k * 9); this.bench(220 + s * 13, -171, -s * Math.PI / 2); this.bench(220 + s * 13, -161, -s * Math.PI / 2); } this.path(203, 237, -180, -153);
    // зелень вдоль домов: газоны с пальмами в каменных кварталах
    for (const [x0, x1, z0, z1] of [[-358, -288, 73, 80], [-273, -204, 73.4, 78], [-324, -318, 53, 75], [-242, -234, 53, 77], [178, 262, -217, -212], [282, 316, -185, -180], [212, 220, -121, -61], [312, 320, -89, -61], [178, 206, -40, -34], [318, 324, -38, 0], [214, 222, 100, 127], [309, 317, 53, 79], [178, 210, 176, 188], [224, 236, 156, 182], [314, 322, 156, 186]]) { this.lawn(x0, x1, z0, z1); const u = x1 - x0 > z1 - z0, l = u ? x1 - x0 : z1 - z0; for (let t = 5; t < l - 3; t += 11) { const X = u ? x0 + t : (x0 + x1) / 2, Z = u ? (z0 + z1) / 2 : z0 + t; if (!boxesNear(X, Z, 1.4).some(b => b.y1 > .4)) tree('tree', X, Z); } }
    // деревья на газонах, где свободно
    for (const b of BLKS) if (b.g) for (let k = 0; k < b.w * b.d / 420; k++) { const x = rm(b.x0 + 6, b.x1 - 6), z = rm(b.z0 + 6, b.z1 - 6); if (this.free(x, z, 3)) tree(k % 3 ? 'tree' : 'pine', x, z); }
  },
  // не занято ли место домом, стоянкой, дорожкой ко входу
  busy: [[-352, -296, -42, -12], [-270, -234, 2, 34], [-335, -309, 202, 220], [-290, -272, 244, 290], [-54, -34, -9, 11], [4, 36, 104, 128], [-34, 6, 152, 186], [-78, -50, 188, 212], [28, 46, 160, 214], [-236, -208, -124, -108], [-356, -292, -124, -70], [286, 318, 202, 220], [-370, -192, -176, -160], [-289, -273, -164, -150], [214, 264, 186, 232], [182, 214, 49, 77]],
  free(x, z, r) { return !DEN.in(x, z, r + 1) && !boxesNear(x, z, r).some(b => b.y1 > .4) && ![...LOTS, ...this.busy].some(q => x > q[0] - 1.5 && x < q[1] + 1.5 && z > q[2] - 1.5 && z < q[3] + 1.5) && !W.venues.some(v => { const [a, b] = v.s.p(0, -9); return Math.abs(x - (v.fx + a) / 2) < (v.s.rot % 2 ? 7 : 6) && Math.abs(z - (v.fz + b) / 2) < (v.s.rot % 2 ? 6 : 7); }); },
  dumps() { // баки у глухих стен домов и у чёрных ходов
    const put = (x, z) => { if (W.dumps.some(d => Math.hypot(d.x - x, d.z - z) < 16) || boxesNear(x, z, 1.5).some(b => b.y1 > .3) || W.doors.some(d => Math.hypot(d.x - x, d.z - z) < 3) || W.venues.some(v => Math.hypot(v.fx - x, v.fz - z) < 7 || v.fuse && Math.hypot(v.fuse.x - x, v.fuse.z - z) < 2.6)) return; W.dumps.push({ x, z, h: 0 }); prop('dump', x, z, 0); solid(x, CURB, z, 1.9, 1.2, 1.1); };
    for (const v of W.venues) if (!/^vil|cafe2/.test(v.id)) for (const u of [3, -3, 0]) put(...v.s.p(u, v.s.d + 1.9)); for (const h of W.houses) { const b = blkAt(h.x, h.z), s = b.z > h.z ? 1 : -1; put(h.x + h.w / 4, h.z + s * (h.d / 2 + 1.8)); }
  },
  bridge(x0, x1, c, end, z = MAIN.z, H = 11.8) { // настил, тротуары, стальные арки
    const L = x1 - x0, xc = (x0 + x1) / 2; this.slab(x0, x1, z - H, z + H, -.8, .8, '#63676a', 'road', 6);
    for (const s of [-1, 1]) { const Z = z + s * (H - .9), B = z + s * H; W.grounds.push([x0 - 2, x1 + 2, Math.min(Z - .9, Z + .9), Math.max(Z - .9, Z + .9), .2]); box(xc, 0, Z, L, .2, 1.8, '#a9a598', 'walk', 1, 'Y'); box(xc, 0, B, L, 1.1, .16, c, 'metal'); solid(xc, 0, B, L, 6, .3, { see: 1 }); const n = Math.max(1, Math.round(L / 60)), w = L / n; for (let k = 0; k < n; k++) { const m = x0 + (k + .5) * w, R = 14, Y = t => 1 + 9 * (1 - t * t); for (let i = 0; i < R; i++) { const a = i / R * 2 - 1, b = (i + 1) / R * 2 - 1, X0 = m + a * w / 2, X1 = m + b * w / 2, l = Math.hypot(X1 - X0, Y(b) - Y(a)); geoAt(bx3(l + .1, .55, .5), mx((X0 + X1) / 2, (Y(a) + Y(b)) / 2, B, 0, 0, Math.atan2(Y(b) - Y(a), X1 - X0)), c, 'metal'); if (i) box(X0, 1, B, .1, Y(a) - 1, .1, '#e9e4d8', 'metal'); } } for (let X = x0; X <= x1; X += L / Math.max(2, Math.round(L / 30))) box(X, -6, z + s * (H - 2.8), 1.6, 5.6, 1.6, '#b9ae98', 'wall', 3); for (let X = x0 + 8; X < x1; X += 24) this.lamp(X, Z + s * .3, s > 0 ? Math.PI : 0, 0); }
    if (end) { const X = end < 0 ? x0 : x1; solid(X, 0, z, .4, 6, 24, { see: 1 }); for (const s of [-1, 1]) box(X - end * 12, 0, z + s * 11.2, .5, 7, .5, '#3a4a4c', 'metal'); box(X - end * 12, 6.2, z, .4, 1.8, 23, '#1f6f4a', 'metal'); signAt(end < 0 ? 'ОТМЕЛЬ  ←  ВЫЕЗД' : 'ВЫЕЗД  →  ОТМЕЛЬ', X - end * 12.3, 7.1, z, end < 0 ? Math.PI / 2 : -Math.PI / 2, 12, '#1f6f4a', '#ffffff', null, { h: 1.3 }); }
  },
  pier() {
    const { x0, x1, z0, z1 } = PIER, x = (x0 + x1) / 2, z = (z0 + z1) / 2, L = z1 - z0; W.grounds.push([x0, x1, z0 - 1, z1, CURB]); this.slab(x0, x1, z0, z1, CURB - .5, .5, '#b98a5c', 'wood', 2.2); for (const X of [x0, x1]) this.rail(X, z, .3, L); this.rail(x, z1, x1 - x0, .3); for (let Z = z0 + 4; Z < z1; Z += 9) for (const X of [x0 + 1, x, x1 - 1]) box(X, -6, Z, .6, 5.7, .6, '#6f5236', 'wood', 2);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const Z = z0 + 8 + k * 11, X = x + s * 11.6; if (k % 2) { prop(s > 0 ? 'umb' : 'umc', X, Z, 0, CURB); geoAt(cyl(.5, .5, .06, 18), mx(X, CURB + .76, Z), '#fbf7ee'); solid(X, CURB, Z, .9, .8, .9); } else { this.bench(X, Z, s * Math.PI / 2); this.lamp(X - s * .2, Z + 4, -s * Math.PI / 2); } }
  }
};
function buildCity() {
  TOWN.ground(); TOWN.marks(); for (const [x, z, w, d, n, m, sh] of HOMES) house(x, z, w, d, n, m, '#fff', sh || 0); TOWN.places(); TOWN.street(); yard(); TOWN.dumps();
  const x = [MAIN.x0, ...ISLES.flatMap(I => [I.x0, I.x1]), MAIN.x1]; [['#b5563f', -1], ['#2f8f8a', 0], ['#b5563f', 0], ['#2f8f8a', 1]].forEach(([c, e], k) => TOWN.bridge(x[k * 2], x[k * 2 + 1], c, e)); TOWN.bridge(ISLES[0].x1, ISLES[2].x0, '#2f8f8a', 0, NORTH.z, 7.8); TOWN.pier(); DEN.build(); litter();
}
