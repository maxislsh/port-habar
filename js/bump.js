'use strict';
const VER = 'Обновление 28.12, 14:40'; // видно на входе и в паузе: по нему ясно, свежая ли страница открыта
document.getElementById('ver').textContent = VER;
/* Твёрдые машины: пешеход упирается в кузов, может запрыгнуть на капот и крышу; боты обходят машину по борту; камера не заезжает внутрь кузова */
const BUMP = {
  T: {}, STEP: .45,
  // карта высот кузова по его же сетке: клетка 10 см, x поперёк, z вдоль
  top(type) {
    let t = this.T[type]; if (t) return t; const s = VT[type], g = carGeo(type), w = s.w, l = s.L / 2, nx = Math.ceil(w * 20) + 1, nz = Math.ceil(l * 20) + 1, H = new Float32Array(nx * nz);
    for (const q of [g.paint, g.det]) {
      const P = q.attributes.position, I = q.index, n = I ? I.count : P.count, v = i => { const k = I ? I.getX(i) : i; return [(P.getX(k) + w) * 10, P.getY(k), (P.getZ(k) + l) * 10]; };
      for (let i = 0; i < n; i += 3) {
        const a = v(i), b = v(i + 1), c = v(i + 2), D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(D) < 1e-6) continue;
        for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= Math.min(nx - 1, Math.max(a[0], b[0], c[0])); x++) for (let z = Math.max(0, Math.ceil(Math.min(a[2], b[2], c[2]))); z <= Math.min(nz - 1, Math.max(a[2], b[2], c[2])); z++) {
          const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / D, e = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / D; if (u < -.001 || e < -.001 || u + e > 1.001) continue; const y = u * a[1] + e * b[1] + (1 - u - e) * c[1]; if (y > H[z * nx + x]) H[z * nx + x] = y;
        }
      }
    }
    // стёкла в сетке стоят отдельно: лобовое, крыша и заднее достраиваются по размерам кузова
    for (let z = 0; z < nz; z++) { const q = z / 10 - l, y = q > s.zf || q < s.zr ? 0 : q > s.rf ? lerp(s.roof, s.hood, (q - s.rf) / (s.zf - s.rf)) : q < s.rr ? lerp(s.roof, s.trunk, (s.rr - q) / (s.rr - s.zr)) : s.roof - .02; if (y) for (let x = 0; x < nx; x++) if (Math.abs(x / 10 - w) < w * .84) H[z * nx + x] = Math.max(H[z * nx + x], y); }
    const low = Math.min(s.hood, s.trunk), m = nx >> 1; let z0 = nz, z1 = 0; for (let z = 0; z < nz; z++) if (H[z * nx + m] > low + .35) { z0 = Math.min(z0, z); z1 = z; }
    return this.T[type] = { H, nx, nz, w, l, low, roof: s.roof, z0: z0 / 10 - l, z1: z1 / 10 - l };
  },
  // от человека до борта, и груз из рук в багажник
  gap(c, p) { const S = Math.sin(c.h), C = Math.cos(c.h), dx = p.x - c.x, dz = p.z - c.z; return Math.hypot(Math.max(0, Math.abs(dx * C - dz * S) - c.s.w), Math.max(0, Math.abs(dx * S + dz * C) - c.s.L / 2)); },
  load(c) { if (bagUsed(c.trunk) + ITEM[G.carry.id][2] > Math.max(ITEM[G.carry.id][2], c.cap)) return false; c.trunk.push(G.carry); c.used = 1; G.carry = null; carryMesh(); snd.punch(null); toast('Груз в багажнике', 'good'); return true; },
  ok: c => !c.s.bike && !c.s.heli && !c.s.boat && !c.gone,
  // машина и точка в её осях
  at(x, z, r, f) { for (const c of G.cars) { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5 || !this.ok(c)) continue; const S = Math.sin(c.h), C = Math.cos(c.h), a = dx * C - dz * S, b = dx * S + dz * C; if (Math.abs(a) < c.s.w + r && Math.abs(b) < c.s.L / 2 + r) f(c, a, b, S, C); } },
  h(c, a, b) { const t = this.top(c.type), x = Math.round((a + t.w) * 10), z = Math.round((b + t.l) * 10); return x < 0 || z < 0 || x >= t.nx || z >= t.nz ? 0 : t.H[z * t.nx + x]; },
  floor(x, z, y, h) { this.at(x, z, 0, (c, a, b) => { const t = this.h(c, a, b) + (c.y || 0); if (t > .5 && t > h && t <= y + this.STEP) { h = t; this.on = c; } }); return h; },
  // вытолкнуть человека из кузова
  push(p, dt, dx, dz, speed) {
    let hit = null; this.at(p.x, p.z, .32, (c, a, b, S, C) => {
      if (c === p.car || c === p.inCar) return; const t = this.top(c.type), y = p.y - (c.y || 0) + (p.vy ? .3 : this.STEP); if (y >= t.roof) return; const up = y >= t.low, w = up ? t.w * .84 : t.w, z0 = up ? t.z0 : -t.l, z1 = up ? t.z1 : t.l, r = up ? .2 : .32;
      const qx = clamp(a, -w, w), qz = clamp(b, z0, z1), ex = a - qx, ez = b - qz, d = Math.hypot(ex, ez); if (d >= r) return; let nx, nz, k;
      if (d > 1e-4) { nx = ex / d; nz = ez / d; k = r - d; } else { const L = [a + w, w - a, b - z0, z1 - b], i = L.indexOf(Math.min(...L)); nx = i === 0 ? -1 : i === 1 ? 1 : 0; nz = i === 2 ? -1 : i === 3 ? 1 : 0; k = L[i] + r; }
      const X = nx * C + nz * S, Z = nz * C - nx * S; p.x += X * k; p.z += Z * k; hit = c; const vn = p.vx * X + p.vz * Z; if (vn < 0) { p.vx -= X * vn; p.vz -= Z * vn; }
      // бот идёт вдоль борта к ближнему углу; если упёрся, пробует другую сторону
      if (p !== player && speed > .3 && dx * X + dz * Z < -.2) { if (p.bpc !== c || !(p.bpt > G.time)) { const q = dx * Z - dz * X, m = nx ? (b > 0 ? 1 : -1) * (nx > 0 ? -1 : 1) : (a > 0 ? 1 : -1) * (nz > 0 ? 1 : -1); p.bps = Math.abs(q) > .25 ? Math.sign(q) : m; p.bpc = c; } p.bpt = G.time + .6; p.x += Z * p.bps * speed * .8 * dt; p.z -= X * p.bps * speed * .8 * dt; }
    }); return hit;
  },
  // сколько камере можно отъехать назад, не попав в чужую машину
  cam(x, y, z, dx, dy, dz, max) { if (!G.cars.some(c => c !== player.car && Math.abs(c.x - x) < 9 && Math.abs(c.z - z) < 9)) return max; for (let d = .2; d < max; d += .12) { let in_ = 0; const Y = y + dy * d; this.at(x + dx * d, z + dz * d, .12, (c, a, b) => { if (c !== player.car && Y < this.h(c, clamp(a, -c.s.w * .8, c.s.w * .8), clamp(b, -c.s.L * .45, c.s.L * .45)) + (c.y || 0) + .12) in_ = 1; }); if (in_) return Math.max(.25, d - .12); } return max; }
};
{ const f0 = floorAt; floorAt = (x, z, y) => BUMP.floor(x, z, y, f0(x, z, y)); // eslint-disable-line no-func-assign
  const m0 = Ped.prototype.move; Ped.prototype.move = function (dt, dx, dz, speed) {
    if (this.inCar || this.car) return m0.call(this, dt, dx, dz, speed);
    if (this.y > .5 && !this.vy) { BUMP.on = null; BUMP.floor(this.x, this.z, this.y - .3, 0); const c = BUMP.on; if (c && c.v) { this.x += Math.sin(c.h) * c.v * dt; this.z += Math.cos(c.h) * c.v * dt; } } // едет на крыше
    m0.call(this, dt, dx, dz, speed); if (this.bpg > G.time) return; if (!BUMP.push(this, dt, dx, dz, speed)) { this.bpq = 0; return; } pushOut(this, .34, 1.7, .4);
    if (this !== player && speed > .3) { this.bpq = (this.bpq || 0) + dt; if (this.bpq > 2.2 && !(this.bpf > G.time)) { this.bps = -this.bps; this.bpf = G.time + 3; } if (this.bpq > 7) { this.bpq = 0; this.bpg = G.time + 1.5; } }
  }; }
/* Подсказка у машины: E сажает за руль и высаживает, если рядом нет другого дела; иначе посадка на Q. G работает как раньше */
{ const f0 = findAct; findAct = () => { // eslint-disable-line no-func-assign
  const p = player, a = f0(); if (p.dead || p.busted || G.act) return a; if (p.car) return a || (!TOUCH && Math.abs(p.car.v) < 1.5 ? { t: 'Выйти из машины', s: '', f: () => leaveCar() } : null);
  if (a && a.alt) return a; const c = nearCar(), w = c ? null : G.cars.find(q => q.hp <= 0 && !q.ai && BUMP.gap(q, p) < 1.2);
  if (w && !a) return w.rent && p.z < -285 ? { t: 'Заменить прокатную', s: 'Эта сломалась, вторая тоже бесплатно', f: rentCar, o: w } : { t: 'Машина сломалась', s: 'На ней уже не уехать', f: () => toast('Машина сломалась, нужна другая'), o: w };
  if (!c || Math.abs(c.v) > 2) return a; const mine = c.own || c.own2 || c.rent || c.was, b = { t: mine ? 'Сесть за руль' : 'Угнать машину', s: G.carry ? 'Груз ляжет в багажник' : c.rent ? 'Прокатная' : c.drv ? 'Внутри водитель' : '', f: () => enterCar(), o: c }; if (a) { a.alt = b; return a; } return b;
}; }
