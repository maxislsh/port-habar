'use strict';
/* Сохранение где угодно: место, добыча, машины с багажником, обысканные заведения, погоня.
   Само пишется каждые 15 секунд и при уходе со страницы, клавиша K и кнопка в паузе пишут сразу.
   Три ячейки хранят отдельные копии (habar-slot1..3). Состояние вылазки лежит в S.run */
const SAVE = {
  off: 0, at: 0, bad: 0,
  // почему сейчас сохранить нельзя: эти сцены нельзя продолжить с середины
  why() {
    if (!G.on || !player) return 'Сначала войди в игру'; if (this.off || G.over) return 'Неделя закончилась'; if (!S.esc) return 'Сначала выберись из тюрьмы, это пара минут'; if (player.dead) return 'Ты ранен, подожди пару секунд';
    if (player.busted) return 'Сначала разберись с полицейским'; if (G.role === 'cop') return 'Сначала закончи смену'; if (G.raid) return 'Сначала отбей налёт'; return '';
  },
  car(c) { return { type: c.type, color: c.color0, x: c.x, z: c.z, h: c.h, hp: c.hp, own: c.own, rent: c.rent, was: c.was, used: c.used, hot: c.hot, park: c.park, trunk: c.trunk, me: c === player.car ? 1 : 0 }; },
  venue(v) {
    if (!v.robbed && !v.conts.some(c => !c.temp && (!c.full || c.opn || c.L)) && !v.doors.some(d => d.lock0 && !d.lock)) return null; const C = v.conts.filter(c => !c.temp);
    return { id: v.id, ago: v.robbed ? G.time - v.robbed : -1, cut: Math.max(0, v.cut || 0), al: v.alarm ? 1 : 0, n: C.length, c: C.map((c, i) => c.full && !c.opn && !c.L && !c.roll ? null : [i, c.full ? 1 : 0, c.opn ? 1 : 0, c.L || 0, c.roll ? c.look : 0]).filter(Boolean), d: v.doors.map((d, i) => d.lock0 && !d.lock ? i : -1).filter(i => i >= 0) };
  },
  run() {
    const p = player, city = p.z > -280, cars = G.cars.filter(c => !c.gone && !c.ai && !c.own2 && !c.show && (c === p.car || c.own || c.rent || c.was || c.used || c.trunk.length)).sort((a, b) => (b === p.car) - (a === p.car) || (b.own ? 1 : 0) - (a.own ? 1 : 0) || b.trunk.length - a.trunk.length).slice(0, 8);
    return { x: p.x, y: p.y, z: p.z, h: p.h, yaw: CAMR.yaw, hp: p.hp, w: p.w0 || p.w, carry: G.carry || null, city, crim: G.crim ? 1 : 0, done: G.done ? 1 : 0, noto: G.noto, npt: G.npt, heat: G.heat, haul: G.haul || 0, want: G.want || 0, kills: G.kills || 0, cars: cars.map(c => this.car(c)), ven: city ? W.venues.map(v => this.venue(v)).filter(Boolean) : [], tl: RIG.L.map(r => r.k), drop: W.conts.filter(c => c.temp && c.kind === 'crate' && c.full && c.L && c.L.items.length === 1).slice(0, 12).map(c => ({ id: c.L.items[0], x: c.x, y: c.y, z: c.z })) };
  },
  put() { // без надписей: вызывается часто
    if (this.why()) return false; S.seen = this.at = Date.now(); S.bag = G.bag; S.pocket = G.pocket; S.ammo = G.ammo; S.mag = player.mag; S.arm = G.arm || 0; S.run = this.run(); store.set('save', S); this.bad = store.get('save')?.seen === S.seen ? 0 : 1; return !this.bad;
  },
  now() { const w = this.why(); if (w) { toast(w, 'hot'); return false; } if (this.put()) { snd.ui(); toast('Игра сохранена', 'good'); return true; } toast('Браузер не разрешает хранить данные. Проверь, что окно не приватное', 'hot'); return false; },
  // пустить игрока туда, где он остановился; вызывается в конце begin()
  back() {
    const r = S.run, p = player; if (!S.esc || !r || !isFinite(r.x) || !isFinite(r.z)) return false; for (const k of r.tl || []) S.tools[k] = (S.tools[k] || 0) + 1; r.tl = [];
    if (r.city) { cityIn(); Object.assign(G, { haul: r.haul, noto: r.noto || 1, npt: r.npt || 0, want: r.want, kills: r.kills, done: !!r.done, crim: !!r.crim }); for (const q of r.ven || []) this.fill(q); }
    let mine = null; for (const q of r.cars || []) { if (!VT[q.type]) continue; const van = q.type === 'van' && q.own && !q.rent; let c = van && G.cars.find(c => c.own && !c.rent); if (van && !c) continue; if (!c) { const w = G.cars.find(c => !c.ai && Math.hypot(c.x - q.x, c.z - q.z) < 2.5); if (w && w.park && !w.trunk.length) w.remove(); c = new Car(q.type, q.x, q.z, q.h, { color: q.color }); } for (const k of ['own', 'rent', 'was', 'used', 'hot', 'park']) if (q[k]) c[k] = q[k]; Object.assign(c, { x: q.x, z: q.z, h: q.h, hp: Math.min(q.hp, c.max), y: baseH(q.x, q.z), trunk: q.trunk || [] }); c.sync(0); if (q.rent) G.rent = c; if (q.me) mine = c; }
    for (const d of r.drop || []) if (ITEM[d.id]) { G.carry = { id: d.id, v: ITEM[d.id][1] }; Object.assign(p, { x: d.x - Math.sin(p.h) * .9, z: d.z - Math.cos(p.h) * .9, y: d.y }); dropCrate(); }
    Object.assign(p, { x: r.x, z: r.z, y: r.y, h: r.h, vx: 0, vz: 0, hp: clamp(r.hp || 100, 20, 100) }); p.camh = r.h; CAMR.yaw = r.yaw; dressPlayer(); equip(gunList().includes(r.w) && !r.carry ? r.w : 'fist'); if (r.carry && ITEM[r.carry.id]) { G.carry = r.carry; carryMesh(); } pushOut(p, .34, 1.7);
    if (mine && mine.hp > 0) { p.x = mine.x; p.z = mine.z; p.y = mine.y; p.car = p.inCar = mine; scene.remove(p.root); mine.body.add(p.root); seatPlayer(); CAMR.yaw = mine.h; }
    if (r.city && r.heat > 0) { G.heat = r.heat; G.last = { x: p.x, z: p.z }; G.lastT = G.time; G.eta = 8; G.wave = 1; } // погоня продолжится, первый наряд рядом
    return true;
  },
  fill(q) {
    const v = W.venues.find(v => v.id === q.id); if (!v) return; if (q.ago >= 0) v.robbed = G.time - q.ago || -.01; v.cut = q.cut || 0; v.alarm = q.al; const C = v.conts.filter(c => !c.temp);
    if (C.length === q.n) for (const [i, full, opn, L, look] of q.c) { const c = C[i]; if (look) c.look = look; setCont(c, !!full); c.opn = opn; c.L = L || null; if (c.kind === 'crate') c.mesh.visible = !!full; if (c.glass && (L || opn)) c.glass.visible = false; } for (const i of q.d) { const d = v.doors[i]; if (d && d.lock) { d.lock = 0; d.box.soft = 1; NAV.dirty(d.box); } }
  },
  // подпись копии: когда, неделя, деньги, где
  line(s) { const d = new Date(s.seen || Date.now()), z = n => String(n).padStart(2, '0'), r = s.run; return `${z(d.getDate())}.${z(d.getMonth() + 1)}, ${z(d.getHours())}:${z(d.getMinutes())}. День ${s.day}, наличных ${money((s.pocket || 0) + (s.dirty || 0))}, на счёте ${money(s.clean || 0)}. ${r && r.city ? 'В городе' : 'В посёлке'}`; },
  load(s) { this.off = 1; store.set('save', s); location.reload(); },
  slots() { return [1, 2, 3].map(i => store.get('slot' + i, null)); },
  menu(back) {
    const w = this.why(), L = this.slots(); UI.menu('Сохранения', w && G.on ? w + '.' : 'Игра сохраняется сама каждые 15 секунд и когда закрываешь страницу. Ячейки нужны, чтобы вернуться назад.', [...(G.on ? [['Сохранить сейчас', TOUCH ? '' : 'То же самое делает клавиша K', () => { this.now(); }, !!w]] : []),
      ...L.map((s, i) => ['Ячейка ' + (i + 1), s ? this.line(s) : 'Пусто', () => { if (!s) { this.write(i + 1); this.menu(back); } else this.slot(i + 1, s, back); }, !s && !!w]), ['Перенести на другое устройство', 'С компьютера на телефон или обратно', () => MOVEIT.menu(back)], ['Назад', '', () => back && back()]]);
  },
  slot(i, s, back) {
    const w = this.why(); UI.menu('Ячейка ' + i, this.line(s), [['Загрузить', G.on ? 'Игра продолжится с этого места. Текущее место сотрётся' : '', () => this.load(s)], ...(G.on ? [['Записать сюда текущую игру', w || 'Старая запись пропадёт', () => { this.write(i); this.menu(back); }, !!w]] : []), ['Назад', '', () => this.menu(back)]]);
  },
  write(i) { if (this.now()) store.set('slot' + i, S); },
  tick() { if (hit('KeyK')) this.now(); }
};
addEventListener('pagehide', () => { if (G.on) SAVE.put(); });
