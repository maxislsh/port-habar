'use strict';
/* Большие вызовы в смене полицейского: банда сверлит хранилище или сейф. Снять дрель, задержать банду, закрыть хранилище.
   В оригинале: дрель 5 000, дрель хранилища 50 000, закрыть хранилище 100 000 на весь наряд. Здесь ты один, поэтому за хранилище платят треть */
const BIG = {
  PAY: { drill: 5000, vdrill: 17000, close: 33000 }, AT: ['bank', 'gem', 'hot', 'mus'], b: null,
  spot(v) { const d = v.id === 'bank' && v.doors.find(q => q.card === 'drill'); return d || v.conts.filter(c => c.kind === 'safe').sort((a, b) => b.tier - a.tier)[0]; },
  start(id) {
    const s = G.shift, v = id ? V_(id) : pick(this.AT.map(V_).filter(q => q && Math.hypot(q.x - player.x, q.z - player.z) > 70)); if (!s || !v) return false; restock(v); const o = this.spot(v), vk = o.kind === 'vault', i = v.s.p(-7.5, 22.4);
    const P = vk ? { x: i[0], z: i[1] } : { x: o.fx, z: o.fz }; for (const d of v.doors) if (d.lock && d.kind !== 'vault') unlock(d); v.alarm = 1; v.robbed = G.time; const B = this.b = { v, o, vk, st: 'drill', t: 0, pay: 0, g: [] };
    const a = Math.atan2(o.x - P.x, o.z - P.z); B.rig = RIG.make('drill', o, v, vk ? 120 : 90, () => this.opened(), a, .8, floorAt(P.x, P.z, 1)); const C = v.conts.filter(c => c.full && (vk ? c.kind === 'gold' : c !== o)), n = vk ? 4 : 3;
    for (let k = 0; k < n; k++) { const p = spawnBot(v, 1), L = vk ? [[-8, 20], [-9, 25], [-11, 15], [-3, 7]][k] : null, q = L ? v.s.p(...L) : [P.x - Math.sin(a) * (1 + k * 1.6), P.z - Math.cos(a) * (1 + k * 1.6)]; if (!p) continue; p.x = q[0]; p.z = q[1]; p.y = floorAt(p.x, p.z, 1); pushOut(p, .35, 1.7); p.gng = k + 1; p.hp = p.max = 130; p.arm(k ? pick(['smg', 'rifle', 'shotgun']) : 'pistol'); p.brave = k && chance(.5) ? 1 : 0; p.val = Math.round(rnd(7000, 13000) / 100) * 100; p.c = C[k % C.length] || { fx: v.fx, fz: v.fz }; p.phase = 1; p.wt = 9; p.h = a + Math.PI + k; B.g.push(p); }
    s.lb = s.n; big('Большое ограбление', `${v.name}: ${vk ? 'сверлят хранилище' : 'сверлят сейф'}. Вооружены, их ${B.g.length}`); feed('Дежурный', 'всем нарядам: ' + v.name); snd.tone(880, .15, .2, 'square'); snd.tone(660, .3, .2, 'square'); return true;
  },
  opened() { const B = this.b; if (!B) return; B.rig = null; B.st = 'run'; if (B.vk) unlock(B.o); else setCont(B.o, false); for (const p of B.g) { p.phase = 1; p.wt = rnd(7, 12); } big(B.vk ? 'Хранилище вскрыто' : 'Сейф вскрыт', 'Банда уходит к выезду. Перехвати'); },
  pay(n, t) { G.shift.pay += n; this.b.pay += n; toast(`${t}: +${money(n)}`, 'good'); snd.coin(); },
  alive() { return this.b.g.filter(p => !p.dead && !p.gone && !p.done); },
  act() { // что полицейский может сделать с дрелью и дверью
    const B = this.b; if (!B || G.role !== 'cop') return null;
    if (B.rig) return { t: 'Снять дрель', s: money(B.vk ? this.PAY.vdrill : this.PAY.drill), f: () => act(3, 'Снимаю дрель', () => { if (this.b !== B || !B.rig) return; RIG.drop(B.rig); B.rig = null; B.st = 'run'; for (const p of B.g) { p.phase = 2; p.path = null; } this.pay(B.vk ? this.PAY.vdrill : this.PAY.drill, 'Дрель снята'); }) };
    if (B.vk && !B.o.lock) return this.alive().some(p => dist2(p, B.o) < 25) ? { t: 'Закрыть хранилище', s: 'Сначала убери банду отсюда', f: () => snd.ui() } : { t: 'Закрыть хранилище', s: money(this.PAY.close), f: () => act(3, 'Закрываю хранилище', () => { if (this.b !== B || B.o.lock) return; const d = B.o; d.lock = 1; d.ta = 0; d.a = 0; d.g.rotation.y = d.base; if (d.in === 0) { hashBox(d.box); d.in = 1; } d.box.soft = 0; NAV.dirty(d.box); this.pay(this.PAY.close, 'Хранилище закрыто'); }) };
    return null;
  },
  tick(dt) {
    const B = this.b, s = G.shift, L = this.alive(); B.t += dt; s.t = 6; for (const p of B.g) if (p.esc && !p.sd) { p.sd = 1; toast('Один ушёл с добычей', 'hot'); }
    const near = L.sort((a, b) => dist2(a, player) - dist2(b, player))[0], open = B.vk && !B.o.lock; s.tg = near || (B.rig || open ? { x: B.rig ? B.rig.x : B.o.x, z: B.rig ? B.rig.z : B.o.z } : null);
    s.txt = B.rig ? `${B.v.name}: сними дрель, осталось ${Math.ceil(B.rig.T - B.rig.t)} с. Их ${L.length}` : L.length ? `Банда уходит, осталось ${L.length}` : open ? 'Закрой хранилище' : ''; if (!L.length && !B.rig && (!open || B.t > 420)) this.end(1);
  },
  end(ok) { const B = this.b, s = G.shift; if (!B) return; this.b = null; if (B.rig) RIG.drop(B.rig); for (const p of B.g) if (!p.gone && !p.dead && !p.done) p.remove(); B.v.alarm = 0; if (s) { s.tg = null; s.txt = ''; s.t = 9; s.lb = s.n; } if (ok) big('Вызов закрыт', B.pay ? 'За дрель и хранилище: ' + money(B.pay) : 'Осмотр окончен'); },
  init() { HX.acts.push({ id: 'big', r: 2.3, get x() { const B = BIG.b; return B ? B.rig ? B.rig.x : B.o.x : 1e6; }, get z() { const B = BIG.b; return B ? B.rig ? B.rig.z : B.o.z : 1e6; }, a: () => BIG.act() }); }
};
/* eslint-disable no-func-assign */
{ const t0 = shiftTick; shiftTick = dt => { const s = G.shift; if (!s) return; if (!BIG.on) { BIG.on = 1; BIG.init(); } if (BIG.b) return BIG.tick(dt); if (!s.tg && s.t - dt < 0 && s.n > (s.lb || 0) && chance(.45) && BIG.start()) return; t0(dt); };
  const e0 = endShift; endShift = d => { BIG.end(); e0(d); };
  const b0 = AI.bot; AI.bot = (p, dt) => { // пока дрель работает, банда стоит на местах
    const B = BIG.b; if (p.gng && B && B.st === 'drill' && !p.hands && !p.giveUp) { p.phase = 1; p.wt = 9; if (!(dist2(p, player) < 30 && los(p, player))) { p.aim = 0; p.mode = p.gng === 1 ? 'duck' : null; p.move(dt, 0, 0, 0); if (p.gng > 1) p.h += Math.sin(G.time * .5 + p.seed * 9) * dt * .5; return; } } b0(p, dt); };
}
