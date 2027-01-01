'use strict';
/* Стрельба: ноги, дальность, подавление, реакция врага перед первым выстрелом, свист пуль */
const GUNF = {
  // на дальности пуля слабее; дробь теряет силу быстрее
  fall(w, d) { const r = w.rng * (w.pel ? .35 : .55); return d < r ? 1 : lerp(1, w.pel ? .4 : .65, clamp((d - r) / (w.rng - r), 0, 1)); },
  leg(q) { if (q.role === 'hub' || q.inCar) return; q.lame = G.time + 5; if (!q.lameS) { q.lameS = 1; say(q, pick(['Нога!', 'Ай, нога!', 'Задело!'])); } },
  // пуля прошла рядом: враг пригибается и стреляет хуже
  scare(q) { if (q.dead || q.tied || !['cop', 'guard', 'bot', 'raider', 'rguard'].includes(q.role)) return; q.supp = Math.min(2.2, Math.max(0, (q.supp || 0)) + .7); },
  // меткость: увидел, вскинул оружие, навёл; под огнём рука дрожит
  sharp(s, o) { const t = G.time - (s.seeT || 0); return (o === player || o && o.car ? lerp(.35, 1, clamp(t / 1.6, 0, 1)) : 1) * (s.supp > .6 ? .55 : 1) * (s.lame > G.time ? .85 : 1); },
  whiz(x, z, dx, dz) { const a = player.x - x, b = player.z - z, t = a * dx + b * dz, d = Math.abs(a * dz - b * dx); if (t > 0 && d < 1.9 && !player.car) { snd.noise(.07, 4200, .22 * (1 - d / 2.4), { x: x + dx * t, z: z + dz * t }, 'bandpass', 1500); G.shake = Math.max(G.shake, .03); } },
  low() { const p = player, w = WPN[p.w]; return !!w && !w.melee && !(p.rel > 0) && (p.mag[p.w] || 0) <= Math.ceil(magOf(p.w) * .25); }
};
{
  const f0 = Ped.prototype.fire, g0 = Ped.prototype.go, u0 = Ped.prototype.update, t0 = tripTick;
  Ped.prototype.fire = function (o, acc, dt) { // первый выстрел не мгновенный: есть треть секунды, чтобы уйти за угол
    if (G.time - (this.fireT || -9) > 2) { this.seeT = G.time; this.cd = Math.max(this.cd, this.swat ? .28 : rnd(.38, .6)); } this.fireT = G.time; f0.call(this, o, acc, dt); if (this.supp > 1.2 && !this.inCar && this.mode !== 'down') { this.mode = 'duck'; this.sdk = 1; }
  };
  Ped.prototype.go = function (dt, x, z, s, st) { return g0.call(this, dt, x, z, this.lame > G.time ? Math.min(s, 1.9) : s, st); };
  Ped.prototype.update = function (dt) { if (this.supp > 0) this.supp -= dt; if (this.sdk) { this.sdk = 0; if (this.mode === 'duck') this.mode = null; } u0.call(this, dt); };
  tripTick = dt => { t0(dt); const e = $('cross'); e.classList.toggle('head', G.headT > G.time); $('wa').classList.toggle('low', GUNF.low()); }; // eslint-disable-line no-func-assign
}
