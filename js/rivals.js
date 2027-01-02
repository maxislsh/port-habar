'use strict';
/* Соперники как живые игроки: приезжают на машине, грабят по-настоящему, требуют сумку, торгуются, помнят обиды и мстят.
   S.rel[ник] от -3 (враг) до 3 (друг). Характер: a наглый, t торгаш, q тихий, f свой парень */
const STY = { 'Тихий_Омут': 'q', vasya_3000: 'f', 'КотБаюн': 't', Zloy_Bobr: 'a', 'ПапаКарло': 't', NePalites: 'q', 'Бабуля88': 'a', mr_Lom: 'a', 'Шпрота': 'f', 'КапитанНемо': 't' };
const LINES = {
  hi: { a: ['Чего вылупился?', 'Это моя точка!'], t: ['Есть товар, подойди', 'Стой, поторгуем!'], q: ['Я тебя не видел', 'Мимо иди'], f: ['Здорово! Не стреляй', 'О, свои!'] },
  chat: { a: ['кто на районе главный? я', 'кого грабануть? хотя вас всех', 'видел вас, фраера'], t: ['продам дрель, недорого', 'беру часы и кольца, пишите', 'меняю ключи на патроны'], q: ['тихо сегодня', 'не шумите, работать мешаете', 'щиток, касса, мост. всё просто'], f: ['всем удачной смены!', 'кто на банк? я за рулём', 'осторожно, у моста менты'] },
  rob: ['Сумку на землю! Пять секунд!', 'Делись или ложись!', 'Бросай сумку, быстро!'], hunt: ['Нашёл! Помнишь меня?', 'Это тебе за прошлый раз!', 'Верни моё!'], ok: ['Умница. Свободен', 'Приятно иметь дело'], pity: ['Всё, всё! Забирай!', 'Не стреляй, отдаю!'], help: ['Прикрываю!', 'Держись, я тут!'], thx: ['Спасибо, не забуду', 'Должен буду!']
};
const FACE = [0, 2, 4, 6, 8, 10, 2, 8, 0, 6]; // внешность по нику
const RIV = {
  hunt: [], tags: {}, last: null, chT: 25,
  rel: n => (S.rel = S.rel || {})[n] || 0,
  add(n, d) { const o = this.rel(n), v = S.rel[n] = clamp(o + d, -3, 3); if (d < 0 && v <= -2 && !this.hunt.some(h => h.n === n)) { this.hunt.push({ n, t: rnd(70, 150) }); toast(n + ' запомнил тебя', 'hot'); } if (d > 0 && o < 2 && v >= 2) toast(n + ' теперь за тебя', 'good'); },
  alive() { return G.peds.filter(p => p.role === 'bot' && p.pl && !p.dead); },
  free() { const b = new Set(this.alive().map(p => p.nick)); return BOTN.filter(n => !b.has(n) && !(this.jail && this.jail[n] > G.time)); },
  look: n => Object.assign({}, CIVS[FACE[BOTN.indexOf(n)]], { mask: MASKS[BOTN.indexOf(n) % MASKS.length], glove: 1, sleeve: 1 }),
  bare: n => CIVS[FACE[BOTN.indexOf(n)]],
  make(n, x, z, o) { const p = new Ped(this.look(n), x, z, 0, 'bot'); pushOut(p, .35, 1.7); Object.assign(p, { nick: n, pl: 1, crim: 1, sty: STY[n], items: [], cash: Math.round(rnd(4, 30)) * 100, bad: 0, job: 'go', val: 1500, brv: rnd(), hp: 130, max: 130 }, o); p.arm(p.sty === 'q' ? 'pistol' : pick(S.day > 3 ? ['smg', 'shotgun', 'rifle', 'pistol'] : ['pistol', 'pistol', 'smg', 'shotgun'])); this.acts(p); return p; },
  goal(near) { const l = W.venues.filter(v => v.id !== 'pol' && !v.robbed && !v.alarm && !(near ? 0 : v.live) && !this.alive().some(p => p.v === v)); if (!l.length) return null; return near ? l.sort((a, b) => dist2(a, player) - dist2(b, player))[0] : pick(l); },
  spawn(o = {}) { // приезжает на своей машине издалека
    const n = o.n || pick(this.free()); if (!n) return null; const near = o.near, v = o.v || (o.hunt ? null : this.goal(near)); if (!v && !o.hunt) return null; const T = v ? { x: v.fx, z: v.fz } : player;
    const L = NET.n.map((q, i) => ({ q, i, d: dist2(q, player), e: Math.hypot(q.x - T.x, q.z - T.z) })).filter(q => street(q.i) && q.d > (near ? 60 : 75) && q.d < 210 && !G.cars.some(c => dist2(c, q.q) < 12) && !visible({ x: q.q.x, z: q.q.z, y: 0 })).sort((a, b) => a.e - b.e), s = L[Math.min(L.length - 1, Math.random() * 3 | 0)]; if (!s) return null;
    const p = this.make(n, s.q.x + 2.5, s.q.z, { v, hunt: o.hunt ? 1 : 0, job: 'drive', to: T }), r = NET.route(s.i, NET.near(T.x, T.z)), nx = NET.n[r[1] ?? NET.n[s.i].e[0]], c = p.ride = new Car(pick(['sedan', 'low', 'sport', 'pickup', 'hatch']), s.q.x, s.q.z, Math.atan2(nx.x - s.q.x, nx.z - s.q.z), { ai: 'bot', bot: p, v: 5 }); this.path(c, T.x, T.z, r); MATE.sit(p, c); p.root.position.x = .4; return p;
  },
  path(c, x, z, r) { r = r || NET.route(NET.near(c.x, c.z), NET.near(x, z)); c.rt = []; for (let i = 0; i < r.length - 1; i++) c.rt.push(...NET.pts(r[i], r[i + 1])); c.goal = [x, z]; },
  out(p) { const c = p.ride; if (p.inCar) MATE.out(p); if (c && !c.gone) { c.ai = null; c.thr = 0; c.v = 0; c.used = 0; c.park = 1; c.bot = p; } p.job = p.hunt ? 'hunt' : p.job === 'drive' ? 'go' : p.job; p.path = null; },
  car(c, dt) { // водитель-бот
    const p = c.bot; if (!p || p.gone || p.dead || c.hp <= 0) { c.thr = 0; if (p && p.inCar === c && !p.dead) { this.out(p); p.ride = null; } else c.ai = null; return; }
    p.x = c.x; p.z = c.z; p.y = c.y; const g = c.goal, d = Math.hypot(g[0] - c.x, g[1] - c.z); c.life = (c.life || 0) + dt; if (p.hunt && dist2(c, player) < 24 && !player.car) { c.hb = true; if (Math.abs(c.v) < 2) this.out(p); return; }
    if (p.job === 'away') { if (dist2(c, player) > 95 && !visible(c)) { this.gone(p); return; } if (!c.rt.length) { const o = NET.n.filter((q, i) => street(i)).sort((a, b) => dist2(b, player) - dist2(a, player))[Math.random() * 4 | 0]; this.path(c, o.x, o.z); if (!c.rt.length) c.rt.push([o.x, o.z]); } } else if (d < 15 || !c.rt.length || c.life > 45) { c.thr = 0; c.hb = true; c.st = 0; if (Math.abs(c.v) < 1.5) { c.hb = false; this.out(p); } return; }
    const q = c.rt[0]; c.hb = false; if (q && drive(c, dt, q[0], q[1], p.job === 'away' ? 17 : 13, 2) < 4.5) c.rt.shift();
  },
  gone(p) { // уехал с добычей
    const v = p.cash + bagVal(p.items); const q = S.top.find(q => q.n === p.nick); if (q) q.w += v; if (v > 6000) feed(p.nick, 'вывез ' + money(v)); if (p.ride && p.ride.ai === 'bot') p.ride.remove(); p.remove();
  },
  worth: p => p.cash + bagVal(p.items),
  acts(p) { // что можно сделать с соперником рядом
    HX.acts.push({ bot: p, r: 2.6, get x() { return p.x; }, get z() { return p.z; }, a: () => {
      if (p.dead || p.gone || p.inCar || G.role === 'cop' || p.mad) return null; if (p.dem > 0) return { t: 'Отдать сумку', s: money(G.pocket + bagVal(G.bag)), f: () => this.give(p) };
      if (p.hands > 0) return { t: 'Забрать всё', s: money(this.worth(p)) + ', он запомнит', f: () => act(1.2, 'Обыскиваю', () => this.strip(p)), alt: { t: 'Отпустить', s: 'Он будет должен', f: () => { p.hands = 0; p.mode = null; p.job = 'leave'; p.path = null; p.spared = 1; say(p, pick(LINES.thx)); this.add(p.nick, 2); snd.ui(); } } };
      return { t: 'Поговорить', s: p.nick, f: () => this.talk(p) }; } });
    HX.acts.push({ bot: p, r: 9, get x() { return p.dem > 0 ? player.x + (p.x - player.x) * .05 : 1e6; }, get z() { return p.dem > 0 ? player.z + (p.z - player.z) * .05 : 1e6; }, a: () => p.dem > 0 && !p.dead ? { t: 'Отдать сумку', s: `${p.nick} выстрелит через ${Math.ceil(p.dem)} с`, f: () => this.give(p) } : null });
  },
  give(p) { p.items.push(...G.bag); p.cash += G.pocket; const v = G.pocket + bagVal(G.bag); G.bag = []; G.pocket = 0; p.dem = 0; p.bad = 0; p.aim = 0; p.robbed = 1; p.job = 'leave'; p.path = null; say(p, pick(LINES.ok)); snd.noise(.2, 900, .4, null); toast('Минус ' + money(v) + '. Догони и отбери', 'hot'); feed(p.nick, 'отобрал сумку: ' + money(v)); G.want1 = p; },
  strip(p) { if (p.dead || p.gone) return; this.loot(p.cash, p.items); p.cash = 0; p.items = []; p.hands = 0; p.job = 'leave'; p.path = null; p.stripped = 1; this.add(p.nick, -2); addNoto(1); S.st.bots = (S.st.bots || 0) + 1; feed('Ты', 'обобрал ' + p.nick); G.want1 = null; },
  loot(cash, items) { if (cash > 0) takeCash(cash); let left = 0; for (const i of items) if (!takeItem(i.id, i.v)) left++; if (left) toast('Не влезло предметов: ' + left, 'hot'); return left; },
  talk(p) {
    p.wait = 6; const r = this.rel(p.nick), R = [], k = r > 1 ? .75 : r < 0 ? 1.3 : 1; if (r < 0) { const c = 4000 * -r; R.push(['Загладить обиду за ' + money(c), 'Перестанет искать тебя', () => { G.pocket -= c; p.cash += c; S.rel[p.nick] = 0; this.hunt = this.hunt.filter(h => h.n !== p.nick); say(p, 'Забыли'); snd.coin(); }, G.pocket < c]); }
    else { const it = (n, d, c, f) => { c = Math.round(c * k / 50) * 50; R.push([n, d + money(c), () => { G.pocket -= c; p.cash += c; f(); snd.coin(); toast(n, 'good'); this.talk(p); }, G.pocket < c]); }; it('Купить 3 отмычки', '', 450, () => tool('pick', 3)); it('Купить 30 патронов', '', 250, () => G.ammo.n += 30); it('Купить аптечку', '', 250, () => S.med++); if (p.sty === 't' || r > 1) it('Купить мини-дрель', 'Одна в запасе. ', 9000, () => tool('mini')); if (p.key === undefined) p.key = 1; if (p.key && p.sty !== 'a') it('Купить ключ', 'Какой достанется. ', 700, () => { p.key = 0; findKey(); });
      const s = Math.round(bagVal(G.bag) * (p.sty === 't' || r > 1 ? .95 : .8)); if (G.bag.length) R.push(['Продать ему всю сумку', money(s) + ' наличными', () => { p.items.push(...G.bag); G.bag = []; takeCash(s); this.add(p.nick, 1); }]);
      if (p.v && !p.v.alarm && p.job !== 'leave' && !p.pact) R.push(['Предложить дело вместе', 'Обчистите место вдвоём. Он не нападёт', () => { if (r >= 0 && (p.sty !== 'a' || chance(.4))) { p.pact = 1; say(p, 'Договорились. ' + p.v.name); this.add(p.nick, 1); } else say(p, 'Я работаю один'); }]); }
    UI.menu(p.nick, r < -1 ? '«Ты мне должен»' : r < 0 ? '«Чего надо?»' : r > 1 ? '«Для тебя дешевле»' : '«Говори быстро»', R);
  },
  shotBy(p) { if (p.pl && p.dem > 0) p.dem = 0; if (p.hands > 0) { p.hands = 0; } if (!p.bad) { p.bad = 1; this.add(p.nick, p.robbed ? -.5 : -1); } p.pact = 0; p.wait = 0; },
  won(p) { // бот застрелил игрока
    const v = G.pocket + bagVal(G.bag); feed(p.nick, 'уложил тебя' + (v ? ' и забрал ' + money(v) : '')); p.items.push(...G.bag); p.cash += G.pocket; p.bad = 0; p.hunt = 0; p.job = 'leave'; p.path = null; p.aim = 0; S.rel[p.nick] = Math.max(0, this.rel(p.nick)); this.hunt = this.hunt.filter(h => h.n !== p.nick);
  },
  tag(p) { // ник над головой
    if (!p.tg_) { let t = this.tags[p.nick]; if (!t) t = this.tags[p.nick] = canvasTex(256, 56, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = '700 30px "Roboto Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,20,22,.85)'; g.strokeText(p.nick, w / 2, h / 2, w - 12); g.fillStyle = '#fff'; g.fillText(p.nick, w / 2, h / 2, w - 12); }, false); p.tg_ = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); p.tg_.scale.set(1.28, .28, 1); p.tg_.position.y = 2.12; p.root.add(p.tg_); }
    const d = dist2(p, player); p.tg_.visible = !p.dead && !p.inCar && d < 24; const r = this.rel(p.nick); p.tg_.material.color.set(p.bad || p.hunt || r <= -2 ? 0xff6f9f : r >= 2 ? 0x7df0c0 : 0xffffff);
  },
  tick(dt) {
    if (HX.acts.length > 60 || (this.gc = (this.gc || 5) - dt) < 0) { this.gc = 5; for (const c of G.cars) if (c.bot && c.park && !c.ai && c !== player.car && (c.bot.gone || c.bot.dead)) { c.park = 0; c.bot = null; } HX.acts = HX.acts.filter(a => !a.bot || !a.bot.gone && !a.bot.dead); }
    for (const c of G.cars.slice()) if (c.ai === 'bot') this.car(c, dt); for (const p of G.peds) if (p.nick && (p.role === 'bot' || p.role === 'pal')) this.tag(p);
    if (G.role === 'cop' || !S.esc) return; if ((this.chT -= dt) < 0) { this.chT = rnd(28, 65); const n = pick(BOTN); feed(n + ':', pick(LINES.chat[STY[n]])); }
    if (player.z < -285) return; for (const h of this.hunt.slice()) if ((h.t -= dt) < 0) { if (this.alive().length > 2) { h.t = 20; continue; } if (this.spawn({ n: h.n, hunt: 1 })) { this.hunt.splice(this.hunt.indexOf(h), 1); big(h.n + ' ищет тебя', 'Старые счёты. Отбейся, откупись или уезжай'); snd.tone(200, .5, .2, 'sawtooth', 120); } else h.t = 6; }
    // пока грабишь, на шум может заехать кто-то ещё
    const v = venueAt(player.x, player.z, 1); if (v && G.crim && v.robbed && !v.gk && v.id !== 'pol') { v.gk = 1; if (chance(.45) && this.alive().length < 2 && S.st.trips > 0) { this.gate = { v, t: rnd(6, 20) }; } } if (this.gate && (this.gate.t -= dt) < 0) { const g = this.gate; this.gate = null; if (venueAt(player.x, player.z, 3) === g.v) this.spawn({ v: g.v, near: 1 }); }
  }
};
/* ---------- поведение ---------- */
{ const b0 = AI.bot; AI.bot = (p, dt) => {
  if (p.pl && p.inCar) return; if (!p.pl) return b0(p, dt);
  // смена полицейского: соперник становится обычным грабителем, ему нужны место и дорога отхода
  if (G.role === 'cop') { if (!p.ct_) { p.ct_ = 1; p.v = p.v || RIV.goal(1) || W.venues[0]; if (!p.exit) { const n = NET.near(p.x, p.z), e = NET.n[NET.n[n].e[0]]; p.exit = [e.x, e.z]; } p.phase = p.job === 'go' && p.v ? 0 : 2; p.c = p.c && p.c.fx !== undefined ? p.c : null; p.dem = 0; p.hunt = 0; p.bad = 0; p.path = null; p.val = Math.max(1500, RIV.worth(p)); } return b0(p, dt); }
  if (p.ct_) { p.ct_ = 0; p.job = 'leave'; p.path = null; p.hands = 0; } p.mode = null; const d = dist2(p, player), r = RIV.rel(p.nick), can = !player.dead && !player.busted && G.role !== 'cop', see = can && d < 34 && los(p, player), rich = G.pocket + bagVal(G.bag);
  if (p.hp < 45 && !p.gaveUp && p.hitBy === player && d < 14 && !p.hunt && p.brv < .6) { p.gaveUp = 1; p.hands = 12; p.bad = 0; p.dem = 0; p.aim = 0; say(p, pick(LINES.pity)); }
  if (p.hands > 0) { p.mode = 'hands'; p.aim = 0; p.move(dt, 0, 0, 0); p.look2(player, dt); if ((p.hands -= dt) <= 0) { p.hands = 0; p.job = 'leave'; p.path = null; } return; }
  // под прицелом вплотную может сдаться
  if (see && !p.bad && !p.hunt && d < 9 && G.crim && (inp.aim || player.aimT > 0) && player.w !== 'fist' && AIMT.t === p) { p.br = (p.br || 0) + dt; p.move(dt, 0, 0, 0); p.look2(player, dt); if (p.br > 1.1 && !p.tr) { p.tr = 1; if (p.brv < (p.sty === 'a' ? .3 : .62)) { p.hands = 12; say(p, pick(LINES.pity)); } else { p.bad = 1; RIV.add(p.nick, -.5); } } if (!p.tr) return; } else p.br = 0;
  // друг прикрывает
  let foe = p.foe && !p.foe.dead && !p.foe.gone && p.foe !== player && dist2(p, p.foe) < 32 ? p.foe : null; if (!foe && (r >= 2 || p.pact) && d < 26 && G.hurtBy && !G.hurtBy.dead && !G.hurtBy.gone && G.hurtBy !== p && G.time - G.hurtAt < 5 && los(p, G.hurtBy)) { foe = p.foe = G.hurtBy; if (!p.hlp) { p.hlp = 1; say(p, pick(LINES.help)); } }
  if (p.hunt && see && d < 26 && !p.bad) { p.bad = 1; say(p, pick(LINES.hunt)); } if ((p.bad || p.hunt) && see) foe = player;
  if (p.dem > 0) { p.dem -= dt; p.aim = 1; p.look2(player, dt, 14); if (d > 5) p.go(dt, player.x, player.z, 3.4, 4); else p.move(dt, 0, 0, 0); if (rich < 500 || d > 26 || !can) { p.dem = 0; p.aim = 0; } else if (p.dem <= 0) { p.bad = 1; say(p, 'Сам напросился!'); } return; }
  if (foe && COV.seek(p, foe, dt)) return;
  if (foe) { if (los(p, foe) && dist2(p, foe) < 30) { p.fire(foe, .25 + S.day * .012, dt); const w = Math.sin(G.time * .9 + p.seed * 9) > 0 ? 1 : -1, a = p.h + Math.PI / 2 * w, q = dist2(p, foe); p.move(dt, Math.sin(a) + (q > 16 ? Math.sin(p.h) : 0), Math.cos(a) + (q > 16 ? Math.cos(p.h) : 0), 1.9); p.ls = 0; } else { p.aim = 0; p.go(dt, foe.x, foe.z, 4.6, 2); if ((p.ls = (p.ls || 0) + dt) > 14) { p.foe = null; p.bad = 0; } } return; } p.aim = 0;
  if (p.hunt) { if (!can || (p.hl = (p.hl || 0) + dt) > 75 || player.z < -280) { p.hunt = 0; p.job = 'leave'; feed(p.nick + ':', 'ещё встретимся'); return; } p.go(dt, player.x, player.z, player.car ? 4.6 : 5.4, 3); return; } if (p.bad) { if ((p.ls = (p.ls || 0) + dt) > 14) p.bad = 0; p.go(dt, player.x, player.z, 4.4, 3); return; }
  // встреча: поздоровается, предложит сделку или потребует сумку
  if (see && d < 13 && !p.met) { p.met = 1; say(p, pick(LINES.hi[r >= 2 ? 'f' : p.sty])); const greed = (p.sty === 'a' ? .75 : p.sty === 'q' ? .25 : p.sty === 't' ? .12 : .04) + (r < 0 ? .3 : 0); if (!p.pact && r < 2 && !p.spared && !p.stripped && G.crim && !player.car && (rich > 3000 || G.carry) && chance(greed)) { p.dem = 6; say(p, pick(LINES.rob)); snd.tone(260, .3, .2, 'square', 180); return; } if (p.sty === 't' && chance(.6)) p.wait = 7; }
  if (p.wait > 0) { p.wait -= dt; p.move(dt, 0, 0, 0); if (d < 12) p.look2(player, dt, 5); return; }
  // дело: сосуды по одному, добыча настоящая
  if (p.job === 'go') { if (!p.v) { p.job = 'leave'; return; } if (p.v.alarm && !p.in && !p.pact) { p.v = RIV.goal(); p.path = null; if (!p.v) p.job = 'leave'; return; }
    if (!p.c || !p.c.full) { p.c = p.v.conts.filter(c => c.full && !c.rig && c.tier < 4 && !['safe', 'gold', 'boxes', 'ex', 'crate'].includes(c.kind) && p.v.doors.every(q => !q.lock || !q.staff || Math.hypot(q.x - c.x, q.z - c.z) > .1) && !(p.skip || []).includes(c)).sort((a, b) => dist2(a, p) - dist2(b, p))[0]; p.path = null; p.ct = 0; if (!p.c || (p.n || 0) > 5 || p.items.length > 9) { p.job = 'leave'; return; } }
    p.ct += dt; if (p.go(dt, p.c.fx, p.c.fz, 3.4, 1.1)) { p.in = 1; p.mode = 'work'; p.wt = (p.wt || 0) + dt; p.look2(p.c, dt); if (p.wt > 2.4) { p.wt = 0; p.n = (p.n || 0) + 1; const L = p.c.L || rollLoot(p.c); p.cash += L.cash; for (const i of L.items) if (!ITEM[i][4]) p.items.push({ id: i, v: Math.round(ITEM[i][1] * rnd(.94, 1.06) / 10) * 10 }); if (p.c.glass) { snd.noise(.4, 6000, .5, p.c, 'highpass', 2500); FX.glass(p.c.x, p.c.y + 1, p.c.z, .5); } setCont(p.c, false); p.c.L = null; p.v.robbed = p.v.robbed || G.time; p.v.byBot = 1; if (p.n === 1) feed(p.nick, 'взялся за «' + p.v.name.replace(/.*«|»/g, '') + '»'); if (p.n === 3 && p.sty !== 'q') raise(p.v, 'Шумит ' + p.nick, 1); p.c = null; } } else if (p.ct > 16) { (p.skip = p.skip || []).push(p.c); p.c = null; } return; }
  // уход: к своей машине, без неё пешком
  const c = p.ride && !p.ride.gone && p.ride !== player.car && p.ride.hp > 0 && !p.ride.ai && dist2(p.ride, p) < 90 ? p.ride : null; if (p.ride && p.ride === player.car && !p.sto) { p.sto = 1; p.bad = 1; say(p, 'Моя тачка!'); RIV.add(p.nick, -1); return; }
  if (c) { if (p.go(dt, c.x + Math.cos(c.h) * 1.5, c.z - Math.sin(c.h) * 1.5, 4.6, 1.3)) { c.ai = 'bot'; c.park = 0; c.life = 0; p.job = 'away'; c.rt = []; c.goal = [0, 0]; c.trunk = []; MATE.sit(p, c); p.root.position.x = .4; } } else { if (!p.ex) p.ex = pick(NET.n.filter((q, i) => street(i) && dist2(q, player) > 60)) || nearExit(p); if (p.go(dt, p.ex.x + 9, p.ex.z + 11, 4.4, 4) || d > 75 && !visible(p)) RIV.gone(p); }
}; }
{ const s0 = spawnBot; spawnBot = (v, mark) => v || mark ? s0(v, mark) : RIV.spawn(); // eslint-disable-line no-func-assign
  const d0 = botDown; botDown = (p, by) => { if (!p.pl || G.role === 'cop') return d0(p, by); p.val = p.cash; const it = p.items; p.items = []; d0(p, by); const b = G.drops[G.drops.length - 1]; b.items = it; b.v = p.cash; b.nick = p.nick; if (by === player) { RIV.add(p.nick, p.hunt || p.robbed ? 1 : -2); if (G.want1 === p) G.want1 = null; const q = S.top.find(q => q.n === p.nick); if (q) q.w *= .85; } }; // eslint-disable-line no-func-assign
  const t0 = takeDrop; takeDrop = b => { if (b.items && b.items.length) { const L = b.items, k = L.filter(i => !takeItem(i.id, i.v)); b.items = k; if (k.length) { if (b.v) { takeCash(b.v); b.v = 0; } return toast('Сумка полна, осталось предметов: ' + k.length, 'hot'); } } if (b.v > 0) t0(b); else { G.drops.splice(G.drops.indexOf(b), 1); scene.remove(b.m); if (WPN[b.w] && b.w !== 'fist') { if (S.guns.includes(b.w)) G.ammo.n += 15; else giveGun(b.w); } } }; // eslint-disable-line no-func-assign
  const h0 = AIH.hurt; AIH.hurt = (p, by) => { h0(p, by); if (p.pl && by === player && G.role !== 'cop') RIV.shotBy(p); };
  const p0 = hurtPlayer; hurtPlayer = (n, by) => { if (by && by.role) { G.hurtBy = by; G.hurtAt = G.time; } const was = player.dead, keep = by && by.pl && { p: G.pocket, b: G.bag }; p0(n, by); if (!was && player.dead && keep) RIV.won(by); }; // eslint-disable-line no-func-assign
  const c0 = cityIn; cityIn = () => { c0(); for (const v of W.venues) v.gk = 0; for (const n of BOTN) if (RIV.rel(n) <= -2 && !RIV.hunt.some(h => h.n === n) && chance(.5)) RIV.hunt.push({ n, t: rnd(40, 130) }); }; // eslint-disable-line no-func-assign
  const o0 = cityOut; cityOut = w => { o0(w); RIV.gate = null; for (const c of G.cars.slice()) if (c.ai === 'bot') c.remove(); for (const p of G.peds.slice()) if (p.pl && p.z > -285) p.remove(); }; // eslint-disable-line no-func-assign
  const b1 = bots; bots = dt => { b1(dt); RIV.tick(dt); }; // eslint-disable-line no-func-assign
}
/* ---------- соперники отдыхают в посёлке без масок ---------- */
AI.pal = (p, dt) => { if (dist2(p, player) < 4) { p.move(dt, 0, 0, 0); p.look2(player, dt, 5); p.mode = null; if (!p.met) { p.met = 1; say(p, pick(LINES.hi[p.sty])); } return; } if (p.wt > 0) { p.wt -= dt; p.move(dt, 0, 0, 0); p.mode = p.idl; return; } p.mode = null; if (!p.g || p.go(dt, p.g[0], p.g[1], 1.4, .8) || (p.gt = (p.gt || 0) + dt) > 25) { p.gt = 0; p.g = [rnd(-46, 16), rnd(-344, -308)]; p.wt = rnd(5, 16); p.idl = pick(['phone', 'chat', null]); p.path = null; } };
{ const h0 = hubPeople; hubPeople = () => { h0(); if (!S.esc) return; const k = G.peds.filter(p => p.role === 'pal'); if (k.length) return; for (const n of BOTN.slice().sort(() => Math.random() - .5).slice(0, 3)) { const p = new Ped(RIV.bare(n), rnd(-40, 10), rnd(-340, -316), rnd(TAU), 'pal'); pushOut(p, .35, 1.7); Object.assign(p, { nick: n, sty: STY[n], items: [], cash: 0, wt: rnd(9), max: 1e9, hp: 1e9 }); HX.acts.push({ bot: p, r: 2.4, get x() { return p.x; }, get z() { return p.z; }, a: () => p.gone ? null : { t: 'Поговорить', s: n, f: () => RIV.talk(p) } }); } }; } // eslint-disable-line no-func-assign
