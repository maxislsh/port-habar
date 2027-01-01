'use strict';
/* Погоня и перестрелка: у машин роли (хвост, борт, перехват), пешие наряды обходят, прячутся и ищут по секторам.
   Числа нарядов и срок поиска прежние, меняется только поведение */
const CHASE = {
  t: 0, car: [], foot: [],
  tick(dt) {
    if ((this.t -= dt) > 0) return; this.t = .4; const near = (a, b) => dist2(a, player) - dist2(b, player);
    this.car = G.cars.filter(c => c.ai === 'cop' && c.hp > 0 && c.crew && c.crew[0] && !c.crew[0].out && dist2(c, player) < 120).sort(near); this.car.forEach((c, i) => { c.pr = i; if (!c.ps) c.ps = chance(.5) ? 1 : -1; });
    this.foot = G.peds.filter(p => p.role === 'cop' && !p.dead && !p.post && p.al > 0).sort((a, b) => a.seed - b.seed); this.foot.forEach((p, i) => { p.fi = i; });
  },
  // перекрёсток впереди беглеца: туда едет машина перехвата
  ahead() { const c = player.car, S_ = Math.sin(c.h) * Math.sign(c.v || 1), C = Math.cos(c.h) * Math.sign(c.v || 1); let b = -1, s = 1e9; NET.n.forEach((n, i) => { const dx = n.x - c.x, dz = n.z - c.z, f = dx * S_ + dz * C, l = Math.abs(dx * C - dz * S_); if (f < 35 || f > 150) return; const q = f + l * 1.6; if (q < s) { s = q; b = i; } }); return b; },
  // с какого перекрёстка начинать путь: с ближнего или с соседнего, если он по дороге, чтобы не разворачиваться
  start(c, to) { const a = NET.near(c.x, c.z), N = NET.n; let b = a, m = 1e9; for (const i of [a, ...N[a].e]) { const r = NET.route(i, to); let d = Math.hypot(N[i].x - c.x, N[i].z - c.z) + Math.abs(angDiff(c.h, Math.atan2(N[i].x - c.x, N[i].z - c.z))) * 9; for (let k = 1; k < r.length; k++) d += Math.hypot(N[r[k]].x - N[r[k - 1]].x, N[r[k]].z - N[r[k - 1]].z); if (d < m) { m = d; b = i; } } return b; },
  // true: машина ведёт себя по роли, обычная погоня не нужна
  drive(c, dt) {
    const k = player.car; if (!k || !G.last || G.heat <= 0 || c.hp <= 0 || !c.crew || !c.crew[0] || c.crew[0].out || G.immune > G.time || !G.crim) return false; const d = dist2(c, player), v = Math.abs(k.v), S_ = Math.sin(k.h), C = Math.cos(k.h); if (c.pr === undefined) return false;
    if ((c.pr >= 2 && d > 24 || c.pr && d > 48) && d < 110 && v > 7) { // перехват: впереди по дороге, встать поперёк и ждать
      if (c.cut === undefined || c.cutT < G.time) { const n = this.ahead(); c.cutT = G.time + 3; if (n !== c.cut) { c.cut = n; c.rt = null; } } if (c.cut < 0) return false; const n = NET.n[c.cut], e = Math.hypot(n.x - c.x, n.z - c.z); c.siren = true; c.sit = 0;
      if (e < 9) { c.hb = true; c.thr = 0; c.st = Math.abs(c.v) > 4 ? 1 : 0; if (d < 55 && los(c, player, 1.2, 1)) seenBy(c.crew[0]); return true; } if (d < 24) return false; c.hb = false;
      if (!c.rt || c.rk !== c.cut) { c.rk = c.cut; const s = this.start(c, c.cut), r = NET.route(s, c.cut); c.rt = Math.hypot(NET.n[s].x - c.x, NET.n[s].z - c.z) > 12 ? [[NET.n[s].x, NET.n[s].z, s]] : []; for (let i = 0; i < r.length - 1; i++) c.rt.push(...NET.pts(r[i], r[i + 1]).map(p => [...p, r[i + 1]])); c.rt.push([n.x, n.z, c.cut]); } const p = c.rt[0]; if (p && drive(c, dt, p[0], p[1], c.rt.length > 1 ? 24 : 15, true) < 6) { c.rn = p[2]; c.rt.shift(); } return true;
    }
    if (c.cut !== undefined) { c.cut = undefined; c.rt = null; }
    if (d > 34 || v < 4 || !los(c, player, 1.2, 1)) return false; seenBy(c.crew[0]); c.siren = true; c.hb = false; c.sit = 0; c.rt = null;
    const f = (c.x - k.x) * S_ + (c.z - k.z) * C, l = (c.x - k.x) * C - (c.z - k.z) * S_, sd = Math.abs(l) > 1.2 ? Math.sign(l) : c.ps, ram = c.pr === 0 && f > -6.5 && f < 1.5 && Math.abs(l) < 4 && G.noto > 1; // хвост: поравнялся с задним крылом и толкает
    const [a, b, w] = ram ? [1.5, -sd * .6, v + 6] : c.pr === 0 ? [-3, sd * 2, v + (f < -9 ? 9 : 4)] : [7, c.ps * 3.3, v + 7]; drive(c, dt, k.x + S_ * (k.v * .25 + a) + C * b, k.z + C * (k.v * .25 + a) - S_ * b, Math.min(33, w), false); return true;
  },
  // перестрелка: кто-то держит на мушке, кто-то обходит сбоку, раненый уходит за машину
  fight(p, dt) {
    if (p.stun > 0 || p.home || p.post || p.foe && p.foe !== player || !(G.crim && !(G.immune > G.time) && G.role !== 'cop' && !player.dead && !player.busted) || player.car) return false; if (!(G.heat >= 4 || G.shots > G.time - 9 || p.lethal)) return false; if (!(p.al > 0)) return false;
    const see = p.sees(player, 40, 2.4), d = dist2(p, player); if (see) { p.al = 14; seenBy(p); p.lost = 0; } else { p.lost = (p.lost || 0) + dt; if (p.lost > 2.5) { p.fl = null; return false; } } p.mode = null; p.arm(p.swat ? 'smg' : 'pistol'); p.wm.visible = true;
    if (see && COV.seek(p, player, dt)) return true;
    if (!p.fl || p.fl.t < G.time) { const go = p.fi % 2 === 1 && d > 7 && d < 32; if (go && !(p.fl && p.fl.go)) { const a = Math.atan2(p.x - player.x, p.z - player.z) + (p.fi % 4 === 1 ? 1 : -1) * rnd(.9, 1.3), r = clamp(d * .75, 6, 15), q = NAV.near(player.x + Math.sin(a) * r, player.z + Math.cos(a) * r) || [Math.floor((p.x - NAV.x0) * 2), Math.floor((p.z - NAV.z0) * 2)]; p.fl = { go: 1, t: G.time + 3.5, x: NAV.x0 + q[0] / 2 + .25, z: NAV.z0 + q[1] / 2 + .25 }; p.path = null; if (G.time > (CHASE.say || 0)) { CHASE.say = G.time + 9; say(p, pick(['Обхожу!', 'Прикрой, иду сбоку!', 'Захожу с фланга!'])); } } else p.fl = { go: 0, t: G.time + rnd(2.2, 4), s: pick([-1, 0, 1]) }; }
    if (p.fl.go) { p.aim = 0; if (p.go(dt, p.fl.x, p.fl.z, p.swat ? 5 : 4.7, 1)) p.fl.t = 0; return true; } if (!see) { p.aim = 0; p.go(dt, G.last ? G.last.x : player.x, G.last ? G.last.z : player.z, 4.2, 2); return true; }
    if (d > 24) { p.go(dt, player.x, player.z, 4.6); p.look2(player, dt, 14); } else { const a = Math.atan2(player.x - p.x, player.z - p.z) + Math.PI / 2, s = p.bul > 0 ? p.fl.s * .9 : p.fl.s * 2.4; p.move(dt, Math.sin(a) * Math.sign(s), Math.cos(a) * Math.sign(s), Math.abs(s)); } p.fire(player, .36 + G.heat * .03, dt); return true;
  },
  // потеряли: каждый берёт свой сектор вокруг последнего места, круг расширяется, один держит вход
  search(p, dt) {
    const L = G.last; if (!L || !(G.heat > 0) || !(p.al > 0) || p.stun > 0 || p.home || p.post || p.foe && p.foe !== player || RIG.near(p) || DEN.in(L.x, L.z) || G.role === 'cop') return false; const q = G.time - (G.lastT || 0); if (q < 1.2 || p.sees(player, 40, 2.2) && G.crim && !(G.immune > G.time)) { p.sr = null; return false; }
    p.mode = null; p.arm(p.swat ? 'smg' : 'pistol'); p.wm.visible = true; p.al = Math.max(p.al, 2); const n = p.fi || 0; if (!p.sr || p.sr.k !== L.x + L.z) p.sr = { k: L.x + L.z, n: 0, w: 0 }; const R = p.sr;
    if (R.w > 0) { R.w -= dt; p.move(dt, 0, 0, 0); p.face(p.h + Math.sin(G.time * 2.2 + p.seed * 9) * dt * 2.6, dt, 9); p.aim = 1; p.pitch = 0; return true; }
    if (R.x === undefined) { const v = venueAt(L.x, L.z); let x = L.x, z = L.z; if (v && n % 3 === 2) { x = v.fx; z = v.fz; } else if (n || R.n) { const a = n * 2.4 + R.n * 1.9 + p.seed, r = Math.min(26, 3 + R.n * 5 + q * .5); x += Math.sin(a) * r; z += Math.cos(a) * r; } const g = NAV.near(x, z) || NAV.near(p.x, p.z) || [Math.floor((p.x - NAV.x0) * 2), Math.floor((p.z - NAV.z0) * 2)]; R.x = NAV.x0 + g[0] / 2 + .25; R.z = NAV.z0 + g[1] / 2 + .25; R.to = G.time + 9; p.path = null; }
    p.aim = 0; if (p.go(dt, R.x, R.z, R.n ? 3.1 : 4.6, 1.2) || R.to < G.time) { R.x = undefined; R.n++; R.w = rnd(.9, 1.8); } return true;
  }
};
{ const c0 = copCar, a0 = AI.cop, p0 = police; copCar = (c, dt) => { if (CHASE.drive(c, dt)) return; if (!c.rt && G.last && G.heat > 0) c.rn = CHASE.start(c, NET.near(G.last.x, G.last.z)); c0(c, dt); }; AI.cop = (p, dt) => { if (!CHASE.fight(p, dt) && !CHASE.search(p, dt)) a0(p, dt); }; police = dt => { CHASE.tick(dt); p0(dt); }; } // eslint-disable-line no-func-assign
