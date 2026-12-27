'use strict';
/* Напарник Лёха Тень: замена живой группе */
/* ---------- напарник: идёт рядом, держит людей на прицеле, вяжет, отстреливается, несёт часть добычи ---------- */
const MATE = {
  p: null, cost: 4000, look: () => ({ skin: '#c08256', shirt: '#5a6b72', pants: '#2b2b30', shoe: '#e9e4d8', sleeve: 1, hood: '#4a585e', hair: '#1c1412', beard: 1, mask: G.crim && player.z > -285 ? '#e9c23a' : undefined, glove: 1 }),
  menu() { chatTo('lyoha'); const have = G.pocket + S.dirty; UI.menu('Лёха Тень', S.mate ? '«Я в деле. Поехали, пока не передумал.»' : '«Держу людей, вяжу, стреляю, если надо. И сумка у меня своя.»', S.mate ? [] : [['Взять на вылазку за ' + money(this.cost), have < this.cost ? 'Не хватает: у тебя ' + money(have) : 'Ещё 6 мест под добычу. До возвращения в посёлок', () => { payDirty(this.cost); S.mate = 1; snd.coin(); this.join(player.x + 1.2, player.z + 1); save(); }, have < this.cost]]); },
  join(x, z) { for (const q of G.peds.slice()) if (q.hid === 'lyoha') q.remove(); const p = this.p = new Ped(this.look(), x, z, player.h, 'mate'); pushOut(p, .35, 1.7); p.hp = p.max = 220; p.arm('smg'); p.msk = G.crim; toast('Лёха идёт с тобой', 'good'); },
  bag() { return this.p && !this.p.dead ? 6 : 0; },
  dress(p) { const m = pedMesh(this.look()), w = p.w; p.root.parent?.remove(p.root); p.root.skeleton?.dispose(); Object.assign(p, { root: m.root, b: m.b, hand: m.hand, sd: m.sd, wm: null, msk: G.crim }); scene.add(p.root); p.arm(w); if (p.inCar) { const c = p.inCar; p.inCar = null; this.sit(p, c); } },
  sit(p, c) { p.inCar = c; p.mode = 'sit'; p.aim = 0; scene.remove(p.root); c.body.add(p.root); p.root.position.set(-.4, seatY(c), -.1 + (c.type === 'van' ? 1.1 : 0)); p.root.rotation.y = 0; p.root.visible = true; p.sd.visible = false; if (p.wm) p.wm.visible = false; },
  out(p) { const c = p.inCar; p.inCar = null; c.body.remove(p.root); scene.add(p.root); p.sd.visible = true; p.mode = null; if (p.wm) p.wm.visible = true; p.x = c.x - Math.cos(c.h) * (c.s.w + .7); p.z = c.z + Math.sin(c.h) * (c.s.w + .7); p.y = c.y; pushOut(p, .35, 1.7); p.path = null; },
  tick(dt) {
    let p = this.p; if (!S.mate) return; if (!p) { if (G.role !== 'cop') this.join(player.x + 1.2, player.z + 1); return; } if (G.role === 'cop') { p.remove(); this.p = null; return; }
    if (p.gone) { this.p = null; return; } if (p.dead) { if (!p.told) { p.told = 1; S.mate = 0; if (p.inCar) this.out(p); toast('Лёху подстрелили. Его часть сумки пропала', 'hot'); while (bagUsed(G.bag) > bagCap() && G.bag.length) G.bag.pop(); G.lyo = G.time + 90; this.p = null; } return; }
    if (p.msk !== G.crim) this.dress(p); if (!p.inCar && p.root.visible && Math.hypot(p.x - cam.position.x, p.z - cam.position.z) < 1.1) p.root.visible = false; if (p.inCar) { p.x = p.inCar.x; p.z = p.inCar.z; p.y = p.inCar.y; if (player.car !== p.inCar) this.out(p); else pose(p, dt); return; }
    if (player.car && dist2(p, player) < 5) { this.sit(p, player.car); return; } const d = dist2(p, player); if (d > 45 || player.car && d > 16) { p.x = player.x - Math.sin(player.camh || 0) * 3; p.z = player.z - Math.cos(player.camh || 0) * 3; p.y = floorAt(p.x, p.z, player.y + .5); pushOut(p, .35, 1.7); p.path = null; }
  },
  foe(p) { if (p.ft > G.time && p.tg && !p.tg.dead && !p.tg.gone && !p.tg.tied) return p.tg; p.ft = G.time + .3; let b = null, bd = 32; for (const q of G.peds) { if (q.dead || q.inCar || q.tied) continue; const bad = q.role === 'cop' && (q.lethal || G.heat >= 3 && q.al > 0) || q.role === 'guard' && q.al > 0 && G.crim || q.role === 'raider' || q.role === 'bot' && (q.mad || q.foe === player) || q.role === 'rguard' && q.al > 0; if (!bad) continue; const d = dist2(p, q); if (d < bd && los(p, q)) { bd = d; b = q; } } return p.tg = b; }
};
AI.mate = (p, dt) => {
  if (p.inCar) return; p.mode = null; const f = MATE.foe(p); if (f) { G.hold = null; p.move(dt, 0, 0, 0); p.fire(f, .42, dt); return; } p.aim = 0;
  // люди в заведении: сначала прицел, потом верёвка
  if (threat(p)) { const v = venueAt(player.x, player.z, .5), q = v && G.peds.filter(q => (q.role === 'clerk' || q.role === 'civ') && q.ven === v && !q.dead && !q.tied && dist2(q, player) < 14).sort((a, b) => (b.role === 'clerk') - (a.role === 'clerk') || dist2(a, p) - dist2(b, p))[0]; if (q) { const see = los(p, q); G.hold = see && dist2(p, q) < 12 ? q : null; if (dist2(p, q) < 1.9 && q.mode === 'hands') { p.move(dt, 0, 0, 0); p.mode = 'work'; p.tt = (p.tt || 0) + dt; if (p.tt > 1.8) { p.tt = 0; q.tied = 1; q.mode = 'duck'; say(p, pick(['Сиди тихо', 'Готово', 'Не дёргайся'])); } return; } p.go(dt, q.x, q.z, 3.2, 1.3); if (G.hold) { p.aim = 1; p.pitch = 0; } return; } } G.hold = null;
  const d = dist2(p, player); if (d > 2.6) p.go(dt, player.x, player.z, d > 6 ? 6 : 3.2, 2.2); else { p.move(dt, 0, 0, 0); if (d < 1) { const a = Math.atan2(p.x - player.x, p.z - player.z) || 1; p.move(dt, Math.sin(a), Math.cos(a), 1.5); } }
};
{ const p0 = pointed; pointedBy = p => p0(p) || G.hold === p && threat(p); const b0 = bagCap0; bagCapBy = () => b0() + MATE.bag(); }

{ const b0 = buildHub; buildHub = () => { b0(); hubNpc('lyoha', 'Лёха Тень', MATE.look(), -13, -331, .6, null, () => S.mate ? null : { t: 'Взять напарника', s: 'Лёха Тень', f: () => MATE.menu() }); }; // eslint-disable-line no-func-assign
  const h0 = hubPeople; hubPeople = () => { h0(); if (S.mate || G.lyo > G.time) for (const p of G.peds.slice()) if (p.hid === 'lyoha') p.remove(); }; // eslint-disable-line no-func-assign
  const o0 = cityOut; cityOut = w => { const had = S.mate && MATE.p && !MATE.p.dead; if (S.mate) { S.mate = 0; if (MATE.p) { if (MATE.p.inCar) MATE.out(MATE.p); MATE.p.remove(); MATE.p = null; } } o0(w); if (had) toast('Лёха отработал и ушёл отдыхать'); }; // eslint-disable-line no-func-assign
}
