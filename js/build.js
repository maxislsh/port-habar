'use strict';
/* Геометрия мира: материалы, сборка коробок в большие сетки, столкновения, лучи, поиск пути */
const WHITE = col('#fff'), DARK = col('#3a3835'), PG = {}, MATS = {};
let scene, cam, renderer;
function canvasTex(w, h, draw, rep = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
let _glow; const glowTex = () => _glow || (_glow = canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.45)'); q.addColorStop(.6, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }, false));
const mx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz));
const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), bx3 = (a, b, c) => new THREE.BoxGeometry(a, b, c), ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
function mergeGeo(parts) { // [{g,c,m?}] -> одна геометрия с цветами вершин
  const p = [], n = [], c = [], id = [];
  for (const q of parts) {
    const g = q.g; if (q.m) g.applyMatrix4(q.m); const s = p.length / 3, P0 = g.attributes.position, N0 = g.attributes.normal;
    for (let i = 0; i < P0.count; i++) { p.push(P0.getX(i), P0.getY(i), P0.getZ(i)); n.push(N0.getX(i), N0.getY(i), N0.getZ(i)); c.push(q.c.r, q.c.g, q.c.b); }
    if (g.index) for (let i = 0; i < g.index.count; i++) id.push(s + g.index.getX(i)); else for (let i = 0; i < P0.count; i++) id.push(s + i);
  }
  const g = new THREE.BufferGeometry(), A = (k, a) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); A('position', p); A('normal', n); A('color', c); g.setIndex(id); return g;
}

/* ---------- материалы ---------- */
function makeMats() {
  const S = o => OPT.hi ? new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .9, metalness: 0, envMapIntensity: .5 }, o)) : (o = Object.assign({ vertexColors: true }, o), delete o.roughness, delete o.metalness, delete o.envMapIntensity, new THREE.MeshLambertMaterial(o));
  const P = (m, k, o) => OPT.hi ? REAL.patch(m, k, o) : m;
  MATS.plain = S({ roughness: .7 }); MATS.wall = P(S({}), 'wall', { sat: .95, dirt: 1 }); MATS.in = P(S({}), 'wall', { sat: 1, a: '.5' }); MATS.road = P(S({ roughness: .95 }), 'asph', { sat: .9 }); MATS.walk = P(S({}), 'walk', { sat: .9 }); MATS.lawn = P(S({}), 'lawn', { sat: 1 });
  MATS.metal = S({ roughness: .35, metalness: .6, envMapIntensity: .9 });
  MATS.tile = S({ roughness: .3, map: canvasTex(256, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 238 + Math.random() * 17 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); } g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.strokeRect(i * 64, -4, 64, 264); g.strokeRect(-4, i * 64, 264, 64); } }) });
  MATS.wood = S({ roughness: .55, map: canvasTex(256, 256, g => { for (let j = 0; j < 8; j++) { const v = 205 + Math.random() * 50 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(0, j * 32, 256, 32); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(60,30,10,${Math.random() * .1})`; g.fillRect(Math.random() * 256, j * 32 + Math.random() * 32, 30 + Math.random() * 120, 1); } g.fillStyle = 'rgba(30,15,5,.5)'; g.fillRect(0, j * 32, 256, 1.5); g.fillRect(Math.random() * 256, j * 32, 1.5, 32); } }) });
  MATS.brick = S({ map: canvasTex(256, 256, g => { g.fillStyle = '#b5aca2'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const v = 200 + Math.random() * 55 | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 14})`; g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } }) });
  // гофрированный металл для складов и контейнеров
  MATS.corr = S({ roughness: .6, metalness: .2, map: canvasTex(128, 128, g => { for (let i = 0; i < 128; i++) { const v = 200 + 50 * Math.sin(i / 128 * TAU * 4) | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i, 0, 1, 128); } }) });
  MATS.glass = new THREE.MeshStandardMaterial({ color: col('#9fc4c8'), transparent: true, opacity: .22, roughness: .05, metalness: .3, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide }); MATS.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  // фасады: клетка 3,2 x 3,2 м, светящиеся окна отдельной картой
  const R = seeded(9), facade = (wall, frame, wide) => {
    const lit = Array.from({ length: 64 }, () => R() < .42 ? ['#ffd59a', '#ffe9c4', '#ffc27a', '#cfe4ff'][R() * 4 | 0] : 0);
    const mk = em => canvasTex(1024, 1024, g => {
      g.fillStyle = em ? '#000' : wall; g.fillRect(0, 0, 1024, 1024);
      if (!em) for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .05})`; g.fillRect(R() * 1024, R() * 1024, 3 + R() * 26, 2 + R() * 8); }
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const x = i * 128, y = j * 128, w = wide ? 112 : 66, h = wide ? 74 : 84, X = x + (128 - w) / 2, Y = y + 20, l = lit[j * 8 + i];
        if (em) { if (l) { g.fillStyle = l; g.fillRect(X + 4, Y + 4, w - 8, h - 8); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(X + 4, Y + 4, w * .22, h - 8); g.fillRect(X + w / 2 - 2, Y, 4, h); } continue; }
        g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(X - 3, Y + h, w + 10, 9); g.fillStyle = frame; g.fillRect(X - 5, Y - 5, w + 10, h + 10);
        const q = g.createLinearGradient(X, Y, X + w * .6, Y + h); q.addColorStop(0, '#6f8d98'); q.addColorStop(.5, '#2c4048'); q.addColorStop(1, '#16232a'); g.fillStyle = q; g.fillRect(X, Y, w, h);
        if (R() < .55) { g.fillStyle = `rgba(${200 + R() * 50 | 0},${190 + R() * 40 | 0},${170 + R() * 40 | 0},.55)`; g.fillRect(X, Y, w * (.16 + R() * .2), h); if (R() < .5) g.fillRect(X + w * .8, Y, w * .2, h); }
        g.fillStyle = frame; g.fillRect(X + w / 2 - 2, Y, 4, h); if (!wide) g.fillRect(X, Y + h * .36, w, 3); g.fillStyle = '#d8d4ca'; g.fillRect(X - 8, Y + h + 3, w + 16, 5);
        if (!wide && R() < .16) { g.fillStyle = '#d4d6d4'; g.fillRect(X + w + 8, Y + h - 30, 22, 26); g.fillStyle = '#8d9290'; g.beginPath(); g.arc(X + w + 19, Y + h - 17, 8, 0, TAU); g.fill(); }
      }
      if (!em && wide) { g.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 128, 0, 3, 1024); g.fillRect(0, i * 128, 1024, 3); } }
    });
    return S({ map: mk(false), emissiveMap: mk(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .8 });
  };
  MATS.f0 = facade('#e6e0d4', '#f3f0e8', false); MATS.f1 = facade('#c9ccc8', '#7f8a8c', true); MATS.f2 = facade('#cdb9a6', '#e9e2d4', false);
}

/* ---------- сборка сеток: материал + клетка мира ---------- */
const MB = new Map(), CH = 64, GRND = { road: 1, walk: 1, brick: 1, sand: 1, rail: 1, lawn: 1 }; let FINE = 0; // FINE: мелкая отделка, издали её не рисуем
function buf(mat, x, z) { const q = GRND[mat] ? 150 : CH, k = mat + (FINE ? '~|' : '|') + Math.floor(x / q) + '|' + Math.floor(z / q); let b = MB.get(k); if (!b) MB.set(k, b = { mat, fine: FINE, p: [], n: [], u: [], c: [], i: [] }); return b; }
const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
/* y: низ. us: метров на повтор текстуры. skip: какие грани не рисовать (строка из x X y Y z Z, заглавная = минус) */
function box(x, y, z, w, h, d, color, mat = 'plain', us = 1, skip = '') {
  const c = typeof color === 'string' ? col(color) : color, g = buf(mat, x, z), hw = w / 2, hh = h / 2, hd = d / 2, cy = y + hh, um = mat[0] === 'f' && mat.length === 2 ? 25.6 : us;
  FACES.forEach((n, f) => {
    if (skip.includes('xXyYzZ'[f])) return; const s = g.p.length / 3, [a, b, e] = n, q = a ? [[0, -1, a], [0, -1, -a], [0, 1, -a], [0, 1, a]] : b ? [[-1, 0, b], [1, 0, b], [1, 0, -b], [-1, 0, -b]] : [[-e, -1, 0], [e, -1, 0], [e, 1, 0], [-e, 1, 0]];
    for (const v of q) {
      const X = a ? a * hw : v[0] * hw, Y = b ? b * hh : v[1] * hh, Z = e ? e * hd : v[2] * hd; g.p.push(x + X, cy + Y, z + Z); g.n.push(a, b, e);
      const k = b || h < 1.4 ? 1 : Y < 0 ? .8 : 1; g.c.push(c.r * k, c.g * k, c.b * k); // у земли темнее, как в тени
      if (um === 25.6) { const L = a ? d : w, N = mat === 'f3' ? 1 : Math.max(1, Math.round(L / 3.2)), R = mat === 'f3' ? 1 : Math.max(1, Math.round(h / 3.2)), s = Math.abs(Math.round(x * 3 + z * 7 + f * 5)) % 8; g.u.push((((a ? Z * -a : X * e) / L + .5) * N + s) / 8, ((Y + hh) / h * R + (s * 3) % 8) / 8); } else g.u.push((a ? z + Z : x + X) / um, (b ? z + Z : cy + Y) / um);
    }
    g.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  });
}
function geoAt(g0, m, color, mat = 'plain') { const g = g0.clone().applyMatrix4(m), c = typeof color === 'string' ? col(color) : color, P = g.attributes.position, N = g.attributes.normal, b = buf(mat, m.elements[12], m.elements[14]), s = b.p.length / 3, C = g.attributes.color; for (let i = 0; i < P.count; i++) { b.p.push(P.getX(i), P.getY(i), P.getZ(i)); b.n.push(N.getX(i), N.getY(i), N.getZ(i)); C && !color ? b.c.push(C.getX(i), C.getY(i), C.getZ(i)) : b.c.push(c.r, c.g, c.b); b.u.push(P.getX(i), P.getY(i)); } if (g.index) for (let i = 0; i < g.index.count; i++) b.i.push(s + g.index.getX(i)); else for (let i = 0; i < P.count; i++) b.i.push(s + i); }
const GROUND = () => [MATS.road, MATS.walk, MATS.lawn, MATS.sand]; // земля рисуется после домов и машин: закрытое ими не закрашивается дважды
function flushWorld() {
  for (const b of MB.values()) { const g = new THREE.BufferGeometry(), A = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); A('position', b.p, 3); A('normal', b.n, 3); A('color', b.c, 3); A('uv', b.u, 2); g.setIndex(b.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, MATS[b.mat]); m.castShadow = !['glass', 'rail', 'glow', 'neon', 'road', 'walk', 'lawn', 'sand'].includes(b.mat); m.receiveShadow = b.mat !== 'glow'; m.matrixAutoUpdate = false; if (b.mat === 'glass') m.renderOrder = 3; if (GROUND().includes(m.material)) m.renderOrder = 1; scene.add(m); W.meshes.push(m); b.mesh = m; if (b.fine) { m.fine = 1; if (TOUCH) m.castShadow = false; const s = g.boundingSphere; SWIFT.L.push({ m, x: s.center.x, z: s.center.z, R: s.radius + (TOUCH ? 34 : 120), on: true }); } }
  MB.clear();
}

/* ---------- мир: столкновения ---------- */
const W = { boxes: [], hash: new Map(), stamp: 0, lamps: [], meshes: [], doors: [], venues: [], dumps: [], houses: [], ladders: [], atms: [], conts: [], cams: [], signs: [], grounds: [], night: 0, lampM: [] };
const HK = (a, b) => (a + 200) * 1000 + b + 200;
/* o.see: сквозь это видно и камера проходит; o.low: пули летят поверх */
function solid(x, y, z, w, h, d, o = {}) { const b = Object.assign({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2, q: 0 }, o); hashBox(b); return b; }
function hashBox(b) { for (let i = Math.floor(b.x0 / 8); i <= Math.floor(b.x1 / 8); i++) for (let j = Math.floor(b.z0 / 8); j <= Math.floor(b.z1 / 8); j++) { const k = HK(i, j); let l = W.hash.get(k); if (!l) W.hash.set(k, l = []); l.push(b); } W.boxes.push(b); }
function dropBox(b) { for (let i = Math.floor(b.x0 / 8); i <= Math.floor(b.x1 / 8); i++) for (let j = Math.floor(b.z0 / 8); j <= Math.floor(b.z1 / 8); j++) { const l = W.hash.get(HK(i, j)), q = l ? l.indexOf(b) : -1; if (q >= 0) l.splice(q, 1); } const q = W.boxes.indexOf(b); if (q >= 0) W.boxes.splice(q, 1); }
function boxesNear(x, z, r, out = []) { const s = ++W.stamp; for (let i = Math.floor((x - r) / 8); i <= Math.floor((x + r) / 8); i++) for (let j = Math.floor((z - r) / 8); j <= Math.floor((z + r) / 8); j++) { const l = W.hash.get(HK(i, j)); if (l) for (const b of l) if (b.q !== s) { b.q = s; if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) out.push(b); } } return out; }
// высота земли и того, на чём можно стоять
function baseH(x, z) { for (const g of W.grounds) if (x > g[0] && x < g[1] && z > g[2] && z < g[3]) return g[4]; return 0; }
function floorAt(x, z, y) { let h = baseH(x, z); for (const b of boxesNear(x, z, .05)) if (b.y1 > h && b.y1 <= y + .45 && !b.wall) h = b.y1; return h; }
function pushOut(o, r, H, step = .45) { // круг против коробок
  let hitB = null; for (let k = 0; k < 2; k++) for (const b of boxesNear(o.x, o.z, r)) {
    if (o.y + step >= b.y1 || o.y + H <= b.y0) continue; const px = clamp(o.x, b.x0, b.x1), pz = clamp(o.z, b.z0, b.z1); let dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
    if (d > r) continue; hitB = b; if (d > 1e-4) { o.x = px + dx / d * r; o.z = pz + dz / d * r; } else { const l = o.x - b.x0, R = b.x1 - o.x, t = o.z - b.z0, u = b.z1 - o.z, m = Math.min(l, R, t, u); if (m === l) o.x = b.x0 - r; else if (m === R) o.x = b.x1 + r; else if (m === t) o.z = b.z0 - r; else o.z = b.z1 + r; }
  } return hitB;
}
/* луч по коробкам; возвращает расстояние. skip(b) пропускает */
function ray(ox, oy, oz, dx, dy, dz, max, skip) {
  let best = max, bb = null; const s = ++W.stamp, n = Math.ceil(max / 4); let lk = null;
  for (let i = 0; i <= n; i++) {
    const t0 = Math.min(i * 4, max); if (t0 > best + 8) break; const X = ox + dx * t0, Z = oz + dz * t0, a = Math.floor(X / 8), c = Math.floor(Z / 8);
    for (let ii = -1; ii <= 1; ii++) for (let jj = -1; jj <= 1; jj++) {
      if (ii && Math.abs((X / 8 - a) - (ii > 0 ? 1 : 0)) > .5 || jj && Math.abs((Z / 8 - c) - (jj > 0 ? 1 : 0)) > .5) continue; const l = W.hash.get(HK(a + ii, c + jj)); if (!l) continue;
      for (const b of l) { if (b.q === s) continue; b.q = s; if (skip && skip(b)) continue; let t = 0, T = best; const S = (o, d, p, q) => { if (Math.abs(d) < 1e-7) { if (o < p || o > q) T = -1; return; } let u = (p - o) / d, v = (q - o) / d; if (u > v) { const w = u; u = v; v = w; } if (u > t) t = u; if (v < T) T = v; }; S(ox, dx, b.x0, b.x1); S(oy, dy, b.y0, b.y1); S(oz, dz, b.z0, b.z1); if (t <= T && t < best) { best = t; bb = b; } }
    }
  } ray.b = bb; return best;
}
const opaque = b => b.see, solidB = b => b.ghost;
function los(a, b, ha = 1.55, hb = 1.3) { const dx = b.x - a.x, dy = b.y + hb - a.y - ha, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-4; return ray(a.x, a.y + ha, a.z, dx / d, dy / d, dz / d, d, opaque) >= d - .02; }

/* ---------- путь пешком: сетка 0,5 м, клетки считаются по мере надобности ---------- */
const NAV = {
  x0: -446, z0: -432, w: 1776, h: 1820, g: null, left: 0, stamp: null, G: null, F: null, n: 0,
  init() { const n = this.w * this.h; this.g = new Uint8Array(n); this.st = new Uint32Array(n); this.G = new Float32Array(n); this.F = new Int32Array(n); },
  free(i, j) { if (i < 0 || j < 0 || i >= this.w || j >= this.h) return false; const k = j * this.w + i; let v = this.g[k]; if (!v) { const x = this.x0 + i / 2 + .25, z = this.z0 + j / 2 + .25, y = baseH(x, z); v = 1; for (const b of boxesNear(x, z, .35)) if (b.y1 > y + .45 && b.y0 < y + 1.6 && !b.soft) { v = 2; break; } this.g[k] = v; } return v === 1; },
  dirty(b) { for (let i = Math.floor((b.x0 - 1 - this.x0) * 2); i <= (b.x1 + 1 - this.x0) * 2; i++) for (let j = Math.floor((b.z0 - 1 - this.z0) * 2); j <= (b.z1 + 1 - this.z0) * 2; j++) if (i >= 0 && j >= 0 && i < this.w && j < this.h) this.g[j * this.w + i] = 0; },
  near(x, z) { const i = Math.floor((x - this.x0) * 2), j = Math.floor((z - this.z0) * 2); if (this.free(i, j)) return [i, j]; let f = null; const y = baseH(x, z) + 1.35; for (let r = 1; r < 7; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && this.free(i + a, j + b)) { const dx = this.x0 + (i + a) / 2 + .25 - x, dz = this.z0 + (j + b) / 2 + .25 - z, d = Math.hypot(dx, dz); if (ray(x, y, z, dx / d, 0, dz / d, d) >= d - .01) return [i + a, j + b]; f = f || [i + a, j + b]; } return f; },
  clear(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .22); for (let k = 0; k <= n; k++) { const t = n ? k / n : 0; if (!this.free(Math.floor((lerp(ax, bx, t) - this.x0) * 2), Math.floor((lerp(az, bz, t) - this.z0) * 2))) return false; } return true; },
  find(ax, az, bx, bz, lim = 16000) {
    if (Math.hypot(bx - ax, bz - az) < 45 && this.clear(ax, az, bx, bz)) return [[bx, bz]]; const A = this.near(ax, az), B = this.near(bx, bz); if (!A || !B) return null; const w = this.w, s = ++this.n, st = this.st, G = this.G, F = this.F, T = B[1] * w + B[0], S = A[1] * w + A[0], H = [], hh = k => { const dx = Math.abs(k % w - B[0]), dz = Math.abs((k / w | 0) - B[1]); return (Math.max(dx, dz) + .41 * Math.min(dx, dz)) * 1.15; };
    const push = (f, k) => { let i = H.length; H.push([f, k]); while (i) { const p = i - 1 >> 1; if (H[p][0] <= f) break; H[i] = H[p]; i = p; } H[i] = [f, k]; }, pop = () => { const r = H[0], l = H.pop(); if (H.length) { let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[i] = H[c]; i = c; } H[i] = l; } return r; };
    st[S] = s; G[S] = 0; F[S] = -1; push(hh(S), S); let n = 0, best = S, bh = hh(S);
    while (H.length && n++ < lim) { const [f, k] = pop(); if (k === T) { best = T; break; } if (f > G[k] + hh(k) + .01) continue; const h = hh(k); if (h < bh) { bh = h; best = k; } const i = k % w, j = k / w | 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b || !this.free(i + a, j + b) || a && b && (!this.free(i + a, j) || !this.free(i, j + b))) continue; const q = k + b * w + a, g = G[k] + (a && b ? 1.414 : 1); if (st[q] === s && G[q] <= g + .001) continue; st[q] = s; G[q] = g; F[q] = k; push(g + hh(q), q); } }
    const P = []; for (let k = best; k >= 0; k = F[k]) P.push([this.x0 + k % w / 2 + .25, this.z0 + (k / w | 0) / 2 + .25]); P.reverse(); const O = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = Math.min(P.length - 1, i + 40); while (j > i + 1 && !this.clear(...P[i], ...P[j])) j--; O.push(P[j]); i = j; } O.shift(); if (best === T) O.push([bx, bz]); return O.length ? O : null;
  }
};
