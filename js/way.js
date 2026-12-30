'use strict';
/* Куда ехать: метка, дорога до неё на карте и миникарте, список мест на клавише N.
   Своя метка важнее задания. Дорога по улицам идёт по сети NET, пешком вблизи и в посёлке по NAV */
const WAY = {
  goal: null, path: [], len: 0, t: 0, px: 1e9, pz: 1e9, key: '', pick: null, turn: '',
  set(t, x, z, k) { this.goal = { t, x, z, k: k || 0 }; S.way = this.goal; this.key = ''; this.pick = null; snd.ui(); toast('Веду: ' + t, 'good'); },
  clear(done) { if (!this.goal) return; if (done) { toast('Ты на месте: ' + this.goal.t, 'good'); snd.tone(880, .12, .12, 'triangle'); } this.goal = null; S.way = null; this.key = ''; },
  // куда вести прямо сейчас, если цель на другой стороне пустыни
  via(t) { const p = player; if (p.z > -280 && t.z < -285) { const e = nearExit(p); return [e.x, e.z]; } if (p.z < -285 && t.z > -285) return [0, -291]; return [t.x, t.z]; },
  // ближайшая точка на улице: [длина до неё, начало, конец, x, z]
  foot(x, z) { let b = null; NET.n.forEach((A, i) => { for (const j of A.e) if (j > i) { const B = NET.n[j], dx = B.x - A.x, dz = B.z - A.z, t = clamp(((x - A.x) * dx + (z - A.z) * dz) / (dx * dx + dz * dz), 0, 1), X = A.x + dx * t, Z = A.z + dz * t, d = Math.hypot(X - x, Z - z); if (!b || d < b[0]) b = [d, i, j, X, Z]; } }); return b; },
  street(x, z, X, Z) {
    const a = this.foot(x, z), b = this.foot(X, Z), n = NET.n; if (!a || !b) return [[x, z], [X, Z]]; const end = [[b[3], b[4]], [X, Z]]; if (a[1] === b[1] && a[2] === b[2]) return [[x, z], [a[3], a[4]], ...end];
    const D = n.map(() => 1e9), P = n.map(() => -1), U = n.map(() => 0), l = (i, p, q) => Math.hypot(n[i].x - p, n[i].z - q); D[a[1]] = l(a[1], a[3], a[4]); D[a[2]] = l(a[2], a[3], a[4]);
    for (; ;) { let k = -1; for (let i = 0; i < n.length; i++) if (!U[i] && D[i] < 1e9 && (k < 0 || D[i] < D[k])) k = i; if (k < 0) break; U[k] = 1; for (const e of n[k].e) { const d = D[k] + l(k, n[e].x, n[e].z); if (d < D[e]) { D[e] = d; P[e] = k; } } }
    let k = D[b[1]] + l(b[1], b[3], b[4]) < D[b[2]] + l(b[2], b[3], b[4]) ? b[1] : b[2]; const r = []; for (; k >= 0; k = P[k]) r.push([n[k].x, n[k].z]); return [[x, z], [a[3], a[4]], ...r.reverse(), ...end];
  },
  find(x, z, X, Z) {
    const hub = z < -285, d = Math.hypot(X - x, Z - z); if (d < 4) return [];
    if (!player.car && (hub || d < 70)) { const L = NAV.find(x, z, X, Z, hub ? 40000 : 12000), e = L && L[L.length - 1]; if (e && Math.hypot(e[0] - X, e[1] - Z) < 4) return [[x, z], ...L]; } return hub ? [[x, z], [X, Z]] : this.street(x, z, X, Z);
  },
  // поворот впереди, для машины
  next() {
    const L = this.path, c = player.car; if (!c || L.length < 3) return ''; let s = 0; for (let i = 1; i < L.length - 1; i++) { s += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (s > 160) return ''; const a = Math.atan2(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]), b = Math.atan2(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]), q = angDiff(a, b); if (Math.abs(q) > .6 && s > 12) return (s < 25 ? 'сейчас' : `через ${Math.round(s / 10) * 10} м`) + (Math.abs(q) > 2.4 ? ' разворот' : q > 0 ? ' налево' : ' направо'); } return '';
  },
  tick(dt) {
    if (hit('KeyN')) return this.menu(); const g = this.goal, p = player; if (g) { if (g.k === 'car') { const c = this.car(); if (!c) return this.clear(); if (c === p.car) return this.clear(); g.x = c.x; g.z = c.z; } if (Math.hypot(g.x - p.x, g.z - p.z) < (p.car ? 13 : 4)) this.clear(1); }
    if ((this.t -= dt) > 0) return; this.t = .5; const t = UI.target(); if (!t) { this.path = []; this.turn = ''; this.key = ''; return; } const [X, Z] = this.via(t), k = Math.round(X) + ',' + Math.round(Z) + (p.car ? 'c' : ''); if (k === this.key && Math.hypot(p.x - this.px, p.z - this.pz) < 3) { this.turn = this.next(); return; }
    this.key = k; this.px = p.x; this.pz = p.z; this.path = this.find(p.x, p.z, X, Z); this.len = this.path.reduce((s, q, i, L) => i ? s + Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) : 0, 0); this.turn = this.next();
  },
  draw(g, k, ox, oz, w) { const L = this.path; if (L.length < 2) return; g.lineJoin = g.lineCap = 'round'; for (const [c, W_] of [['#fff', w * 1.9], ['#ff2e7e', w]]) { g.strokeStyle = c; g.lineWidth = W_; g.beginPath(); L.forEach(([x, z], i) => i ? g.lineTo((x - ox) * k, (z - oz) * k) : g.moveTo((x - ox) * k, (z - oz) * k)); g.stroke(); } },
  /* ---------- места ---------- */
  near(L) { return L.slice().sort((a, b) => dist2(a, player) - dist2(b, player))[0]; },
  car() { return this.near(G.cars.filter(c => !c.gone && c.hp > 0 && !c.ai && (c.own || c.rent || c.used || c.was) && !c.own2)); },
  go(k) {
    const h = (id, t) => { const a = HA(id); if (a) this.set(t, a.x, a.z); }, f = s => { const q = this.near(FENCES.filter(f => f[1] === s).map(f => HA(f[0])).filter(Boolean)); if (q) this.set(s === 'fence' ? 'Скупщик' : 'Контрабандист', q.x, q.z); };
    if (k === 'fence' || k === 'smug') f(k); else if (k === 'varya') h('varya', 'Тётя Варя'); else if (k === 'bar') h('shurup', 'Чёрный рынок'); else if (k === 'flag') h('flag', 'Свободный участок'); else if (k === 'base') h('stash', 'Своя база'); else if (k === 'door') h('sdoor', 'Подозрительная дверь'); else if (k === 'bank') this.venue(V_('bank')); else if (k === 'exit') { const e = nearExit(player); this.set('Выезд из города', e.x, e.z); } else if (k === 'car') { const c = this.car(); if (c) this.set('Твоя машина', c.x, c.z, 'car'); } else if (k === 'raw') return;
  },
  venue(v) { this.set(v.name, v.fx, v.fz); },
  // где бывает сырьё для станка: ближайшее место, где этот груз лежит чаще всего
  raw(ids) { const L = W.venues.filter(v => v.conts.some(c => c.roll && c.roll.L.some(q => ids.includes(q[0])))); return L.length ? this.near(L.filter(v => !v.robbed).length ? L.filter(v => !v.robbed) : L) : null; },
  row(k, d) { return [{ varya: 'Показать дорогу: тётя Варя', bank: 'Показать дорогу: банк «Мель»', fence: 'Показать дорогу: скупщик', flag: 'Показать дорогу: участок' }[k], d || '', () => this.go(k)]; },
  menu() {
    if (G.role === 'cop' || G.raid || !S.esc) return; const j = JOB(), m = j && j.m(), hub = player.z < -285, R = []; if (this.goal) R.push(['Убрать метку', 'Сейчас: ' + this.goal.t, () => this.clear()]); if (m && this.goal) R.push(['Задание: ' + j.t, typeof j.d === 'function' ? j.d() : j.d, () => { this.clear(); toast('Веду к заданию', 'good'); }]);
    R.push(['Скупщик', 'Ближайший. Берёт почти всё', () => this.go('fence')], ['Контрабандист', 'Ближайший. Ящики, сейфы, сырьё, угнанная машина', () => this.go('smug')]); if (!hub) R.push(['Выезд из города', 'За ним розыск снимут', () => this.go('exit')]); if (this.car() && this.car() !== player.car) R.push(['Твоя машина', '', () => this.go('car')]);
    R.push(['Банк «Мель»', S.acc ? 'Снять со счёта' : 'Открыть счёт, без маски', () => this.go('bank')], ['Тётя Варя', 'Отмыть наличные, вернуть долг', () => this.go('varya')], ['Чёрный рынок', 'Ноутбук в баре: оружие, инструменты, документы', () => this.go('bar')], ['Подозрительная дверь', 'Дрель, стеклорез, карты за заполненную технику', () => this.go('door')], S.plot ? ['Своя база', '', () => this.go('base')] : ['Свободный участок', S.deed ? 'Документ у тебя, осталось занять' : 'Нужен документ с чёрного рынка', () => this.go('flag')]);
    R.push(['Что ограбить', 'Все заведения по уровню', () => this.rob()], ['Сырьё для станков', 'Кусты, канистры, контрабанда', () => this.raws()]); UI.menu('Куда ехать', 'Дорога появится на карте и миникарте. Ещё можно нажать любую точку на карте.', R, { grid: 1 });
  },
  rob() { const L = W.venues.filter(v => v.id !== 'pol').sort((a, b) => a.tier - b.tier || dist2(a, player) - dist2(b, player)); UI.menu('Что ограбить', 'Чем выше уровень, тем больше добычи и охраны.', [...L.map(v => [v.name, `Уровень ${v.tier}. ${player.z > -285 ? Math.round(dist2(v, player)) + ' м' : ''}${v.robbed ? '. Недавно вынесли' : ''}`, () => this.venue(v)]), ['Назад', '', () => this.menu()]], { grid: 1 }); },
  raws() { const Q = [['Куст для оранжереи', MACH.grow.raw], ['Канистра реагентов', MACH.lab.raw], ['Контрабандный груз', MACH.contra.raw]].map(([t, r]) => [t, this.raw(r)]).filter(q => q[1]); UI.menu('Сырьё для станков', 'Веду туда, где оно бывает. Лежит не каждый раз: загляни в подсобку.', [...Q.map(([t, v]) => [t, v.name, () => this.venue(v)]), ['Назад', '', () => this.menu()]]); },
  /* ---------- выбор на большой карте ---------- */
  tap(x, y) {
    const q = (UI.mapL || []).map(q => [Math.hypot(q[1] - x, q[2] - y), q]).sort((a, b) => a[0] - b[0])[0], { k, ox, oz } = UI.mapView(), on = q && q[0] < 34, X = on ? q[1][1] : x, Y = on ? q[1][2] : y; this.pick = { t: on ? q[1][0] : 'Точка на карте', x: (X - innerWidth / 2) / k + ox, z: (Y - innerHeight / 2) / k + oz };
    if (on && q[1][3]) { this.pick.x = q[1][3].fx; this.pick.z = q[1][3].fz; } const pk = this.pick; UI.openMap(true, 1); this.pick = pk; UI.mapHint(on ? q[1] : [pk.t]); this.btn();
  },
  same() { const p = this.pick, g = this.goal; return p && g && Math.hypot(p.x - g.x, p.z - g.z) < 3; },
  btn() { const e = $('mapw'), p = this.pick || this.goal && this.goal; e.hidden = !G.map || !p || G.role === 'cop' || !S.esc; e.textContent = !this.pick && this.goal || this.same() ? 'Убрать метку' : 'Вести сюда'; },
  press() { const p = this.pick; if (!p || this.same()) { this.clear(); this.pick = null; } else this.set(p.t, p.x, p.z); this.t = 0; this.tick(0); UI.openMap(true, 1); }
};
{
  const t0 = UI.target; UI.target = function () { return WAY.goal && !G.raid && G.role !== 'cop' ? WAY.goal : t0.call(this); };
  const m0 = UI.mark; UI.mark = function () { m0.call(this); if (WAY.turn && !$('mark').hidden) this.set('markd', $('markd').textContent.split(' · ')[0] + ' · ' + WAY.turn); };
  const o0 = UI.openMap; UI.openMap = function (on, keep) {
    if (on && !keep) { WAY.pick = null; WAY.t = 0; WAY.key = ''; WAY.tick(0); } o0.call(this, on, keep); $('mapn').hidden = !on || G.role === 'cop' || !S.esc; WAY.btn(); if (!on || !WAY.pick) return;
    const p = WAY.pick, { k, ox, oz } = this.mapView(), g = $('bigmap').getContext('2d'), x = innerWidth / 2 + (p.x - ox) * k, y = innerHeight / 2 + (p.z - oz) * k; g.strokeStyle = '#17191b'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 17, 0, TAU); g.stroke(); g.strokeStyle = '#c6f022'; g.lineWidth = 3; g.stroke();
  };
  UI.mapTap = (x, y) => WAY.tap(x, y); $('mapw').onclick = () => WAY.press(); $('mapn').onclick = () => { UI.openMap(false); WAY.menu(); };
}
