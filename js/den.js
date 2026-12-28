'use strict';
/* Места скупщиков и контрабандистов, как в ROB RUN: подвал в туннеле, подземная парковка А-5, спуск под набережную, фургон на песке, крытые стоянки.
   Подвал лежит только под глухим домом, поэтому у каждой точки карты один уровень земли, и пути NAV, пули и камера работают без второго слоя */
const DEN = {
  Y: -2.3, H: .95, // пол подвала (выше воды) и низ дома над ним
  // r: комната [x0, x1, z0, z1]; ways: спуски {r, d: куда вниз, st: ступени}; up: этажи дома сверху
  L: [
    { id: 'f1', r: [208, 234, -26, 12], ways: [{ r: [215, 226, 12, 30], d: 'z-' }, { r: [218, 222, -38, -26], d: 'z+', st: 1 }], up: 5, mat: 'f1' },
    { id: 'f3', r: [228, 257, 82, 99], ways: [{ r: [211, 228, 87, 95], d: 'x+' }, { r: [246, 250, 75.5, 82], d: 'z+', st: 1 }], up: 0 },
    { id: 'f2', r: [-328, -304, 283, 302], ways: [{ r: [-321, -311, 268.5, 283], d: 'z+' }, { r: [-342, -328, 292, 296], d: 'x+', st: 1 }], up: 0, kiosk: 1 }
  ],
  // спуск на песок восточного берега холмов: дощатый сход через проём в парапете
  sand: { x0: -176, x1: -166.5, z0: -196, z1: -160, gate: -178, w: 7 },
  // крытые стоянки: крыша на столбах, глухая стена за фургоном
  roofs: [{ r: [283, 315, 1, 31], wall: 'x' }, { r: [-265, -239, 195, 227], wall: 'z' }],
  holes: [],
  in(x, z, m = 0) { return this.L.some(c => [c.r, ...c.ways.map(w => w.r)].some(r => x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m)); },
  // под крышей ли: дождь не идёт, камера ближе
  roofed(x, z) { return [...this.L.map(c => c.r), ...this.roofs.map(c => c.r)].some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]); },
  // высота на спуске: ровный уклон от тротуара до пола
  slope([x0, x1, z0, z1], d) { const Y = this.Y; return (x, z) => { const t = d === 'z-' ? (z1 - z) / (z1 - z0) : d === 'z+' ? (z - z0) / (z1 - z0) : d === 'x+' ? (x - x0) / (x1 - x0) : (x1 - x) / (x1 - x0); return lerp(CURB, Y, clamp(t, 0, 1)); }; },
  // песок: те же высоты, что у берега в sunny.js; первые четыре метра идёт сход
  sandY(x, z) { const S = this.sand, d = (x - S.x0) / shoreK(ISLES[0], S.x0, z), D = [0, 5, 12, 20, 27], y = [-.75, -.8, -1.05, -1.55, -2.1]; let i = 0; while (i < 3 && d > D[i + 1]) i++; const s = lerp(y[i], y[i + 1], clamp((d - D[i]) / (D[i + 1] - D[i]), 0, 1)); return Math.abs(z - S.gate) < S.w / 2 ? Math.max(s, lerp(CURB, -.95, clamp((x - S.x0) / 4, 0, 1))) : s; },
  init() { // дыры в мостовой: до сборки земли
    this.holes = this.L.flatMap(c => [c.r, ...c.ways.map(w => w.r)]); const cut = (q, h) => { const [a, b, c, d] = q, [x0, x1, z0, z1] = h; if (x1 <= a || x0 >= b || z1 <= c || z0 >= d) return [q]; const R = [], p = Math.max(c, z0), s = Math.min(d, z1); if (z0 > c) R.push([a, b, c, z0]); if (z1 < d) R.push([a, b, z1, d]); if (x0 > a) R.push([a, x0, p, s]); if (x1 < b) R.push([x1, b, p, s]); return R; };
    this.cut = q => this.holes.reduce((L, h) => L.flatMap(p => cut(p, h)), [q]);
  },
  wall(x0, x1, z0, z1, y0, y1, c = '#a39c8e', m = 'wall') { box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, m, 3); solid((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, { wall: 1 }); },
  cellar(c) {
    const { Y, H } = this, [x0, x1, z0, z1] = c.r, T = .4, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, B = Y - .3; W.grounds.unshift([x0, x1, z0, z1, Y]); TOWN.slab(x0, x1, z0, z1, B, .3, '#7d7a74', 'road', 6, '', 1);
    // стены с проёмами под спуски
    for (const [d, v, k, a, b] of [['z+', 0, z0, x0, x1], ['z-', 0, z1, x0, x1], ['x+', 1, x0, z0, z1], ['x-', 1, x1, z0, z1]]) { const w = c.ways.find(q => q.d === d), g = w ? v ? [w.r[2], w.r[3]] : [w.r[0], w.r[1]] : null, s = d[1] === '+' ? -1 : 1; for (const [p, q] of g ? [[a, g[0]], [g[1], b]] : [[a, b]]) if (q - p > .05) { const l = [k, k + s * T].sort((m, n) => m - n); v ? this.wall(l[0], l[1], p, q, B, H) : this.wall(p, q, l[0], l[1], B, H); } }
    // потолок, балки, столбы, лампы
    box(xc, H - .05, zc, x1 - x0, .06, z1 - z0, '#7c7870', 'in', 3); for (let z = z0 + 3; z < z1; z += 5.5) box(xc, H - .42, z, x1 - x0, .38, .4, '#8d877b', 'wall', 3);
    const y = H, fl = c.up ? c.up * 3.2 : c.kiosk ? 2.6 : 3; solid(xc, y, zc, x1 - x0 + .8, fl, z1 - z0 + .8, { wall: 1 });
    if (c.up) { box(xc, y, zc, x1 - x0 + .8, .5, z1 - z0 + .8, '#8a8274', 'wall', 3); box(xc, y + .5, zc, x1 - x0 + .6, fl - .5, z1 - z0 + .6, '#fff', c.mat, 1, 'Y'); box(xc, y + fl, zc, x1 - x0 + 1.1, .35, z1 - z0 + 1.1, '#7d766a', 'wall', 3); facadeBits(xc, zc, x1 - x0 + .6, z1 - z0 + .6, c.up, y + .5, c.mat, '#fff'); const s = new Site(xc, z0, 2, x1 - x0, z1 - z0); s.y = y + fl + .35; roofBits(new Site(xc, zc, 0, x1 - x0, z1 - z0), s.y, x1 - x0, z1 - z0); }
    else { box(xc, y, zc, x1 - x0 + .8, fl, z1 - z0 + .8, c.kiosk ? '#3f9db0' : '#b9b09d', 'wall', 3); box(xc, y + fl, zc, x1 - x0 + 1.6, .3, z1 - z0 + 1.6, c.kiosk ? '#f3e7cc' : '#7d766a', 'wall', 3); const n = Math.round((x1 - x0) / 5); for (let i = 0; i < n; i++) for (const s of [-1, 1]) box(lerp(x0, x1, (i + .5) / n), y + .5, zc + s * ((z1 - z0) / 2 + .44), 3.4, fl - 1, .08, c.kiosk ? '#f3e7cc' : '#5b6266', c.kiosk ? 'wall' : 'corr', 1.6); }
    for (const w of c.ways) this.way(w, H);
    return this;
  },
  way(w, H) { // спуск: пол, подпорные стенки с парапетом, проём
    const { Y } = this, [x0, x1, z0, z1] = w.r, v = w.d[0] === 'z', L = v ? z1 - z0 : x1 - x0, W_ = v ? x1 - x0 : z1 - z0, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, f = this.slope(w.r, w.d), D = CURB - Y, B = Y - .3, T = .3, up = CURB + 1; W.grounds.unshift([x0, x1, z0, z1, f]);
    if (w.st) { const n = Math.ceil(D / .19), q = L / n; for (let i = 0; i < n; i++) { const t = (i + .5) * q, X = v ? xc : w.d === 'x+' ? x0 + t : x1 - t, Z = v ? w.d === 'z+' ? z0 + t : z1 - t : zc, h = CURB - (i + .5) * D / n; box(X, B, Z, v ? W_ : q + .02, h - B, v ? q + .02 : W_, i % 2 ? '#b8b0a0' : '#aaa292', 'wall', 3); } }
    else { const a = Math.atan2(D, L), l = Math.hypot(D, L), y = (CURB + Y) / 2 - .1; geoAt(v ? bx3(W_, .2, l) : bx3(l, .2, W_), v ? mx(xc, y, zc, w.d === 'z+' ? a : -a) : mx(xc, y, zc, 0, 0, w.d === 'x+' ? -a : a), '#7a7873', 'plain'); for (let i = 1; i < L / 2.6; i++) { const t = i * 2.6, X = v ? xc : w.d === 'x+' ? x0 + t : x1 - t, Z = v ? w.d === 'z+' ? z0 + t : z1 - t : zc; geoAt(v ? bx3(W_ - 1.6, .02, .3) : bx3(.3, .02, W_ - 1.6), v ? mx(X, f(X, Z) + .02, Z, w.d === 'z+' ? a : -a) : mx(X, f(X, Z) + .02, Z, 0, 0, w.d === 'x+' ? -a : a), '#e9c23a'); } }
    if (v) { this.wall(x0 - T, x0, z0, z1, B, up); this.wall(x1, x1 + T, z0, z1, B, up); } else { this.wall(x0, x1, z0 - T, z0, B, up); this.wall(x0, x1, z1, z1 + T, B, up); }
  },
  beach() { // голубая хижина под соломой, сход, кусты
    const S = this.sand, g = (x, z) => this.sandY(x, z), za = S.z0, zb = S.z1; W.grounds.unshift([S.x0, S.x1, za, zb, g]);
    geoAt(bx3(Math.hypot(4, 1.1), .14, S.w - .4), mx(S.x0 + 2, (CURB - .95) / 2 - .06, S.gate, 0, 0, -Math.atan2(1.09, 4)), '#b98a5c', 'wood'); for (const s of [-1, 1]) for (const k of [0, 2, 4]) box(S.x0 + k, -1.4, S.gate + s * (S.w / 2 - .1), .14, 2.3 - k * .25, .14, '#8a6a42', 'wood', 2);
    // край, дальше которого вода: канат на столбиках
    for (let z = za; z <= zb; z += 4) box(S.x1 + .1, -1.9, z, .16, 1.5, .16, '#a5814f', 'wood', 2); box(S.x1 + .1, -.62, (za + zb) / 2, .06, .06, zb - za, '#efe6d2', 'wall'); solid(S.x1 + .3, -3, (za + zb) / 2, .4, 8, zb - za, { see: 1 }); for (const z of [za, zb]) { solid((S.x0 + S.x1) / 2, -3, z, S.x1 - S.x0 + 1, 8, .4, { see: 1 }); for (let x = S.x0 + 1; x < S.x1; x += 2.8) box(x, -1.9, z, .16, 1.5, .16, '#a5814f', 'wood', 2); }
    const hx = -170.6, hz = -188, hy = g(hx, hz) - .15; box(hx, hy, hz, 4.2, 2.7, 4.6, '#3f9fc4', 'wood', 2); solid(hx, hy, hz, 4.2, 5, 4.6, { wall: 1 }); box(hx - 2.12, hy + .1, hz, .06, 2.1, 1.1, '#f3e7cc', 'wood', 2); geoAt(new THREE.ConeGeometry(4.3, 2, 4).rotateY(Math.PI / 4), mx(hx, hy + 3.6, hz), '#c9a25c', 'wood'); geoAt(new THREE.ConeGeometry(3.4, 1.9, 4).rotateY(Math.PI / 4), mx(hx, hy + 4.2, hz), '#d9b56c', 'wood');
    for (const [x, z, s] of [[-167.8, -194, 1], [-174.6, -193.5, 1.2], [-174.4, -163, 1.1], [-168, -161.8, .9]]) geoAt(ico(1, 1), mx(x, g(x, z) + .35, z, 0, x, 0, s, s * .8, s), '#5f8a3f', 'plain');
  },
  roof({ r: [x0, x1, z0, z1], wall }) { // крытая стоянка: по столбам, стена с ромбом
    const xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, H = CURB + 3.5; box(xc, H, zc, w + .6, .5, d + .6, '#b3ab9c', 'wall', 3); solid(xc, H, zc, w + .6, .5, d + .6, { wall: 1 }); box(xc, H - .04, zc, w, .05, d, '#8a8478', 'in', 3); for (const [a, b, e, f] of [[xc, z0, w, .25], [xc, z1, w, .25], [x0, zc, .25, d], [x1, zc, .25, d]]) box(a, H + .5, b, e + .5, .8, f + .3, '#a39b8b', 'wall', 3);
    for (let x = x0 + .5; x <= x1 - .4; x += (w - 1) / 3) for (const z of [z0 + .5, zc, z1 - .5]) { box(x, CURB, z, .55, 3.5, .55, '#c9c0ae', 'wall', 3); box(x, CURB, z, .6, 1, .6, '#e9c23a', 'wall', 3); solid(x, CURB, z, .55, 3.5, .55); }
    if (wall === 'x') { this.wall(x1 - .1, x1 + .2, z0, z1, CURB, H, '#8f8778', 'brick'); } else this.wall(x0, x1, z1 - .1, z1 + .2, CURB, H, '#8f8778', 'brick');
    const D = (s, c, o) => wall === 'x' ? geoAt(bx3(.04, s, s), mx(x1 - .13 - o, CURB + 1.8, z0 + 8, Math.PI / 4), c) : geoAt(bx3(s, s, .04), mx(x0 + 7, CURB + 1.8, z1 - .13 - o, 0, 0, Math.PI / 4), c); D(1.7, '#f2ead6', 0); D(1.35, '#1f8aa0', .02); D(.7, '#f2ead6', .04); for (let x = x0 + 6; x < x1; x += 10) W.lamps.push({ x, y: H - .3, z: zc, c: col('#fff0cc'), on: 1, st: 1 }); signAt('P  КРЫТАЯ СТОЯНКА', xc, H + .9, wall === 'x' ? z1 + .32 : z0 - .32, wall === 'x' ? 0 : Math.PI, 6, '#2c5f8a', '#ffffff', null, { h: .7 });
  },
  build() {
    for (const c of this.L) this.cellar(c); this.beach(); for (const r of this.roofs) this.roof(r); const { Y } = this, lamp = (x, z, c = '#ffdca0', k) => { box(x, this.H - .5, z, 1.2, .08, .18, c, 'glow'); W.lamps.push({ x, y: .35, z, c: col(c), on: 1, st: 1, k }); };
    // туннель под конторой: темно, катушки кабеля и поддоны
    const reel = (x, z, s = 1, h = 0) => { geoAt(mergeGeo([-1, 1].map(q => ({ g: cyl(.95, .95, .1, 22).rotateZ(Math.PI / 2), c: col('#a5814f'), m: mx(q * .5, .95, 0) })).concat([{ g: cyl(.62, .62, .92, 18).rotateZ(Math.PI / 2), c: col('#26302f'), m: mx(0, .95, 0) }])), mx(x, Y, z, 0, h, 0, s, s, s), null); solid(x, Y, z, 1.7 * s, 1.9 * s, 1.7 * s); }, pal = (x, z, n, h = 0) => { for (let i = 0; i < n; i++) geoAt(bx3(1.2, .13, 1), mx(x, Y + .08 + i * .16, z, 0, h + i * .06, 0), i % 2 ? '#a5814f' : '#8f6e42', 'wood'); solid(x, Y, z, 1.2, n * .16, 1.1); };
    for (const [x, z, h] of [[210.4, -8, .2], [210.6, -5.6, 1.4], [231.6, -16, 0], [231.4, 5, .8]]) reel(x, z, 1, h); for (const [x, z, n] of [[210.4, 2, 6], [212, 4.2, 3], [231.4, -11.6, 7], [231, 8.4, 4], [229.8, -23.6, 5]]) pal(x, z, n); lamp(220.5, 6, '#ffb45c'); lamp(212, -16, '#ffb45c'); for (const x of [212, 229]) for (const z of [-20, -8, 4]) { box(x + (x < 220 ? 2 : -2), Y, z, .6, 3.25, .6, '#8d877b', 'wall', 3); solid(x + (x < 220 ? 2 : -2), Y, z, .6, 3.25, .6); }
    signAt('ТУННЕЛЬ', 220.5, 1.45, 12.75, 0, 5, '#2b3033', '#ffd23c', null, { h: .8 });
    // подземная парковка: разметка, А-5
    for (let x = 233; x < 256; x += 3.2) box(x, Y, 96.4, .12, .012, 4.8, '#e8e4d6'); for (const x of [237, 249]) { box(x, Y, 90.5, .6, 3.25, .6, '#c9c0ae', 'wall', 3); box(x, Y, 90.5, .64, 1, .64, '#e9c23a', 'wall', 3); solid(x, Y, 90.5, .6, 3.25, .6); } for (const x of [233, 243, 253]) lamp(x, 88.5, '#eef4e8'); signAt('А-5', 256.92, -.5, 88, -Math.PI / 2, 3, '#e9c23a', '#17191b', null, { h: 1.4 }); signAt('P  ПОДЗЕМНАЯ', 227.5, 1.8, 91, -Math.PI / 2, 5, '#2c5f8a', '#ffffff', null, { h: .9 }); signAt('ВЫХОД', 248, .55, 82.05, 0, 2, '#1f6f4a', '#ffffff', null, { h: .45 });
    // под набережной
    lamp(-316, 287, '#ffdca0'); lamp(-309, 296, '#ffdca0'); pal(-326, 285, 4); pal(-306, 285.4, 6); signAt('СПУСК К ВОДЕ', -316, 1.5, 282.5, Math.PI, 5, '#1f8aa0', '#ffffff', null, { h: .8 });
  }
};
{ const b0 = baseH; baseH = (x, z) => { const h = b0(x, z); return typeof h === 'function' ? h(x, z) : h; }; } // eslint-disable-line no-func-assign
{ const s0 = TOWN.slab; DEN.init(); TOWN.slab = function (x0, x1, z0, z1, y, h, c, mat, us, skip, raw) { if (raw || y < -.6) return s0.call(this, x0, x1, z0, z1, y, h, c, mat, us, skip); for (const q of DEN.cut([x0, x1, z0, z1])) s0.call(this, ...q, y, h, c, mat, us, skip); }; }
