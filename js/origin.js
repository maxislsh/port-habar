'use strict';
/* Правила по образцу ROB RUN: ключи, дрели, баки, скупщики в городе, чёрный рынок с открытием товаров, обмен, мотель, тюрьма, поездки, банкоматы */
const TOOLS = { pick: 'Отмычка', lom: 'Лом', mini: 'Мини-дрель', drill: 'Большая дрель', cut: 'Стеклорез', jam: 'Глушитель сигнала', dec: 'Дешифратор', tip: 'Наводка хакера' };
const RANKS = [['Бродяга', 0], ['Налётчик', 60000], ['Авторитет', 300000], ['Теневой делец', 1000000], ['Теневой губернатор', 2500000]], RANK = () => RANKS.filter(r => S.earn >= r[1]).pop();
const tool = (k, n = 1) => { S.tools[k] = (S.tools[k] || 0) + n; };

/* ---------- ключи: у каждой комнаты и сейфа свой ---------- */
const KEYP = { conv3: 2100, conv4: 2100, apt: 2570, phar2: 2570, gas: 2400, gas2: 2400, tool1: 3150, tool2: 3150, gun: 4100, gun2: 4100, hot2: 3600, hot3: 3600, vil4: 4320, club: 5820, vil1: 5200, vil3: 4320, hot: 4800, pol: 5400, mus: 5620 }, KEYC = ['vil3', 'hot', 'pol', 'mus']; // цены скупщика; на складе отеля, в участке, хранилище галереи и подвале виллы замок с ключ-картой
const keyName = k => (k[0] === 's' ? 'Ключ от сейфа: ' : KEYC.includes(k.slice(2)) ? 'Ключ-карта: ' : 'Ключ от комнаты: ') + (V_(k.slice(2))?.name || '');
function findKey(v) { const L = []; for (const q of W.venues) { if (q.conts.some(c => c.ks)) L.push('s:' + q.id); if (q.doors.some(d => d.rk)) L.push('r:' + q.id); } const own = v && L.filter(k => k.slice(2) === v.id), fr = l => { const f = l.filter(k => !S.keys[k]); return pick(f.length ? f : l); }, k = own?.length && chance(.35) ? fr(own) : fr(L); S.keys[k] = (S.keys[k] || 0) + 1; toast(keyName(k), 'good'); snd.tone(1500, .1, .1); return k; }

/* ---------- приборы, которые заполняются по ходу дела ---------- */
const GAD = { cam: ['Экшен-камера', 100, 'Снимает каждое дело'], usb: ['Хакерская флешка', 10, 'Заполняется с компьютеров'], box: ['Связка ключей от ячеек', 60, 'Заполняется, когда вскрываешь ячейки в банке'], tab: ['Кодовый планшет', 8, 'Считывает щитки, когда режешь провода'] };
function fill(k, n) { const g = S.gad[k]; if (!g || !g.own) return; g.p += n; if (g.p >= GAD[k][1]) { g.p = 0; g.own--; g.full = (g.full || 0) + 1; toast(GAD[k][0] + ': заполнено', 'good'); snd.tone(880, .2, .15, 'triangle'); } }
const gadAdd = k => { const g = S.gad[k] = S.gad[k] || { own: 0, p: 0, full: 0 }; g.own++; }, gadFull = k => S.gad[k]?.full || 0;
{ const c0 = contAct; contAct = (k, mask) => { const a = c0(k, mask); if (!mask && k.kind === 'drawer' && !k.pc && S.gad.usb?.own && a && !a.alt) a.alt = { t: 'Взломать компьютер', s: 'На флешку', f: () => act(4, 'Копирую данные', () => { k.pc = 1; fill('usb', 2); addNoto(.5); toast('Данные на флешке', 'good'); }) }; return a; }; // eslint-disable-line no-func-assign
  const r0 = restock; restock = v => { r0(v); for (const c of v.conts) c.pc = 0; }; } // eslint-disable-line no-func-assign

/* ---------- дрели: ставишь, она сверлит сама, полиция может снять ---------- */
const RIG = {
  L: [], put(k, o, ven, T, fn) {
    act(k === 'drill' ? 5 : 2.5, k === 'drill' ? 'Ставлю дрель' : 'Ставлю мини-дрель', () => {
      if (!(S.tools[k] > 0) || o.rig) return; S.tools[k]--; this.make(k, o, ven, T * (S.perks.safe ? .75 : 1), fn, Math.atan2(o.x - player.x, o.z - player.z), Math.min(.95, dist2(o, player) * .6), player.y); player.arm(player.w0 || 'fist'); if (k === 'drill' && ven) raise(ven, 'Дрель слышно на весь квартал', 1); toast(k === 'drill' ? 'Дрель работает. Не подпускай полицию' : 'Мини-дрель работает сама', 'good');
    }, { item: 'drill' });
  },
  make(k, o, ven, T, fn, a, d, y0) {
      const x = o.x - Math.sin(a) * d, z = o.z - Math.cos(a) * d, g = new THREE.Group(), s = k === 'drill' ? 1.9 : 1.15; weaponMesh('drill'); const m = new THREE.Mesh(WG.drill, MATS.plain); m.rotation.x = -Math.PI / 2; m.scale.setScalar(s); g.add(m);
      const y = k === 'drill' ? 1.15 : .75; if (k === 'drill') g.add(new THREE.Mesh(mergeGeo([-.3, .3].flatMap(q => [{ g: bx3(.05, 1.15, .05), c: col('#3a4447'), m: mx(q, -.55, -.1, 0, 0, q * .5) }, { g: bx3(.05, 1.15, .05), c: col('#3a4447'), m: mx(q * .6, -.55, -.35, .35) }])), MATS.plain)); g.position.set(x, y0 + y, z); g.rotation.y = a; scene.add(g); this.L.push(o.rig = { k, o, ven, T, t: 0, fn, g, x, z, cop: 0, y: y0 + y, a }); return o.rig;
  },
  drop(r) { scene.remove(r.g); r.o.rig = null; this.L.splice(this.L.indexOf(r), 1); }, clear() { for (const r of this.L.slice()) this.drop(r); },
  near(p) { let b = null, d = 45; for (const r of this.L) { const q = dist2(r, p); if (q < d) { d = q; b = r; } } return b; },
  tick(dt) {
    for (const r of this.L.slice()) { r.t += dt; r.g.position.y = r.y + Math.sin(G.time * 60) * .004; if ((r.n = (r.n || 0) - dt) < 0) { r.n = .15; if (!SFX.B.drill) snd.noise(.16, r.k === 'drill' ? 2200 : 3600, r.k === 'drill' ? .35 : .14, r, 'bandpass', 2000); FX.spark(r.x + Math.sin(r.a) * .5, r.y, r.z + Math.cos(r.a) * .5, 2); }
      if (G.peds.some(p => p.role === 'cop' && !p.dead && !(p.stun > 0) && Math.hypot(p.x - r.x, p.z - r.z) < 2.3)) { if ((r.cop += dt) > 3) { this.drop(r); toast('Полиция сняла дрель', 'hot'); continue; } } else r.cop = 0;
      if (r.t >= r.T) { this.drop(r); snd.tone(300, .4, .3, 'square', 90); toast(r.o.kind === 'safe' ? 'Сейф вскрыт' : 'Дверь поддалась', 'good'); r.fn(); } }
  },
  hud() { const e = $('rigs'), s = this.L.map(r => `<div class="${r.cop ? 'hot' : ''}"><span>${r.cop ? 'Снимают дрель' : r.k === 'drill' ? 'Дрель' : 'Мини-дрель'} ${Math.ceil(r.T - r.t)} с</span><i><u style="width:${(r.t / r.T * 100) | 0}%"></u></i></div>`).join(''); if (this.h !== s) { this.h = s; e.innerHTML = s; } }
};

/* ---------- вид: плечо и от первого лица ---------- */
const FP = {
  side: 1, on: false, m: null, w: null,
  keys() { if (hit('KeyX')) this.swap(); if (hit('KeyB')) this.first(); if (hit('KeyZ')) { equip(player.w === 'fist' ? player.w1 || gunList()[1] || 'fist' : 'fist'); snd.ui(); } if (player.w !== 'fist') player.w1 = player.w; },
  swap() { this.side *= -1; snd.ui(); }, first() { if (!FPOK[player.w]) return toast('От первого лица целятся только с длинным стволом'); this.on = !this.on; snd.ui(); },
  cycle() { if (this.on) { this.on = false; this.side = 1; } else if (this.side > 0) this.side = -1; else if (FPOK[player.w]) this.on = true; else this.side = 1; snd.ui(); },
  hud() { UI.show('tView', TOUCH && inp.aim && player.w !== 'fist' && !player.car && !player.dead); },
  view(aim, dt) {
    const p = player, on = aim && this.on && FPOK[p.w]; if (!on) { if (this.m) this.m.visible = false; return false; } if (this.w !== p.w || this.aw !== JSON.stringify(attOf(p.w))) { this.aw = JSON.stringify(attOf(p.w)); if (this.m) cam.remove(this.m); if (!cam.parent) scene.add(cam); this.m = weaponMesh(p.w, 1); this.m.quaternion.setFromAxisAngle(V3(0, 0, 1), Math.PI).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), Math.PI / 2)); cam.add(this.m); this.w = p.w; }
    const cy = Math.cos(CAMR.yaw), sy = Math.sin(CAMR.yaw), cp = Math.cos(CAMR.pitch), sp = Math.sin(CAMR.pitch), y = p.y + (p.duck ? 1.12 : 1.62), sh = G.shake = Math.max(0, G.shake - dt * .8); cam.position.set(p.x + sy * .12, y + rnd(-sh, sh) * .15, p.z + cy * .12); cam.lookAt(p.x + sy * cp * 20, y + sp * 20, p.z + cy * cp * 20); const fv = (innerWidth < innerHeight ? 74 : 58) - (WPN[p.w].zoom || 0); if (Math.abs(cam.fov - fv) > .1) { cam.fov = damp(cam.fov, fv, 12, dt); cam.updateProjectionMatrix(); }
    this.m.visible = true; const r = p.recoil || 0, b = Math.sin(G.time * 9) * .004 * Math.min(1, p.sp); const L = p.rel > 0 ? Math.sin(Math.min(1, p.rel / WPN[p.w].rel) * Math.PI) : 0; const O_ = WP[p.w].a, ce = O_.sc ? 0 : 1 - L, oy = -(O_.o[1] + (OPTC(p) && OPTOK[p.w] ? .031 : .02)); this.m.position.set(lerp(.13, 0, ce) + b * (1 - ce * .7), lerp(-.235, oy, ce) - L * .07, lerp(-.52, -.43, ce) + r * .03); gunParts(this.m, r, p.rel > 0 ? 1 - p.rel / WPN[p.w].rel : -1); if (r > 0) p.recoil = Math.max(0, r - dt * 6); p.root.visible = false; CAMR.d = .3; cam.updateMatrixWorld(); FRM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FRU.setFromProjectionMatrix(FRM); return true;
  }
};
function useMed() { if (!(S.med > 0) || player.hp > 95 || G.act || G.role === 'cop') return; act(3, 'Перевязываюсь', () => { S.med--; player.hp = 100; toast('Здоровье восстановлено', 'good'); }); }

/* ---------- мусорные баки ---------- */
const DUMP = {
  near() { return W.dumps.filter(d => !(d.t > G.time)).sort((a, b) => dist2(a, player) - dist2(b, player))[0] || EXITS[0]; },
  act: d => () => d.t > G.time ? null : { t: 'Обыскать бак', s: 'Можно без маски', f: () => act(2, 'Роюсь в мусоре', () => { d.t = G.time + 240; S.st.dump = (S.st.dump || 0) + 1; snd.noise(.3, 1200, .3, null); let got = 0; if (chance(.75)) { const n = Math.round(rnd(20, 320) / 10) * 10; G.pocket += n; S.earn += n; toast('+' + money(n) + ' наличными', 'cash'); snd.coin(); got = 1; } if (S.st.dump === 2) { S.keys['s:s24'] = (S.keys['s:s24'] || 0) + 1; toast(keyName('s:s24'), 'good'); got = 1; } else if (chance(.22)) { findKey(); got = 1; } if (chance(.5)) { if (!takeItem(pick(['toast', 'toast', 'toast', 'phone', 'phone', 'light', 'note', 'pad', 'neck']))) toast('Сумка полна'); got = 1; } if (!got) toast('Только картон'); jobs(); }) }
};

/* ---------- продажа: скупщики, контрабандист, торговый центр ---------- */
function menuSell(mode, id) {
  if (id) chatTo(id); if (mode === 'center' && !S.plot) return UI.menu('Торговый центр', '«С бездомными не работаю. Купи участок, тогда поговорим. А пока сдавай скупщикам в городе.»', []);
  const ok = i => mode === 'center' || (mode === 'smug') === CARGO.includes(i.id), cs = G.cars.filter(c => c.trunk.length && dist2(c, player) < 26), K = mode === 'fence' ? KN() : mode === 'smug' ? KS() : 1, all = [...G.bag, ...cs.flatMap(c => c.trunk)].filter(ok), sum = l => l.reduce((a, i) => a + i.v, 0) * K, R = [], again = () => menuSell(mode, id), done = v => { v = Math.round(v); G.pocket += v; S.earn += v; S.st.sold += v; snd.coin(); toast('+' + money(v) + ' наличными', 'cash'); jobs(); };
  const show = mode === 'smug' && G.show && G.show.hot && !G.show.gone && dist2(G.show, player) < 26; if (show) R.push(['Сдать машину с выставки', money(180000 * K), () => { if (player.car === G.show) leaveCar(true); G.show.remove(); S.st.show = 1; done(180000 * K); }]);
  if (all.length) R.push(['Сдать всё за ' + money(sum(all)), all.length + ' шт. из сумки' + (cs.length ? ' и багажника' : ''), () => { const v = sum(all), t = cs.flatMap(c => c.trunk).filter(ok); if (t.length) S.st.carHaul += sum(t); G.bag = G.bag.filter(i => !ok(i)); for (const c of cs) c.trunk = c.trunk.filter(i => !ok(i)); done(v); }]); if (G.carry && ok(G.carry)) R.push([ITEM[G.carry.id][0] + ' из рук', money(G.carry.v * K), () => { const v = G.carry.v * K; G.carry = null; carryMesh(); done(v); }]);
  const by = {}; for (const i of all) (by[i.id] = by[i.id] || []).push(i); for (const q in by) R.push([ITEM[q][0] + (by[q].length > 1 ? ' × ' + by[q].length : ''), money(sum(by[q])), () => { const v = sum(by[q]); G.bag = G.bag.filter(i => i.id !== q); for (const c of cs) c.trunk = c.trunk.filter(i => i.id !== q); done(v); again(); }, false, ITEM[q][3]]);
  if (mode !== 'fence') GOODS.shop(R, mode === 'center' ? .9 : 1, again); if (mode !== 'smug') for (const k in S.keys) if (S.keys[k] > 0) { const p = k[0] === 's' ? 500 : KEYP[k.slice(2)] || 2570; R.push([keyName(k) + (S.keys[k] > 1 ? ' × ' + S.keys[k] : ''), money(p * K), () => { S.keys[k]--; done(p * K); again(); }]); }
  UI.menu({ fence: 'Скупщик', smug: 'Контрабандист', center: 'Торговый центр' }[mode], (all.length || G.carry ? '' : mode === 'smug' ? 'Беру только груз: ящики, сейфы, кусты, канистры, кристаллы. ' : 'Пусто? Приходи с товаром. ') + (mode === 'center' ? 'Обычные цены, зато спокойно.' : `Дурная слава ${G.noto} из 5, цена ×${K.toFixed(2).replace('.', ',')}. Цены по уровням: ${(mode === 'fence' ? KNS : [1, 1.05, 1.1, 1.18, 1.25]).map(q => '×' + String(q).replace('.', ',')).join(' ')}. Шанс лишней вещи при обыске: ${Math.round(LUCK[G.noto - 1] * 100)}%.`), R);
}

/* ---------- чёрный рынок: сначала открыть товар, потом покупать ---------- */
const gunRow = (g, t, u, c) => [g, t, WPN[g].n, 'Ствол и 30 патронов', u, c, () => !S.guns.includes(g), () => { S.guns.push(g); player.mag[g] = magOf(g); G.ammo.n += 30; }], bagRow = (n, t, u, c) => ['bag' + n, t, 'Сумка на ' + BAGS[n] + ' мест', '', u, c, () => S.bagL < n, () => S.bagL = n], T1_ = (k, t, d, u, c) => [k, t, TOOLS[k], d, u, c, null, () => tool(k)], gd = (k, t, u, c) => ['g' + k, t, GAD[k][0], GAD[k][2], u, c, null, () => gadAdd(k)];
const MARKET = [
  ['ammo', 1, 'Патроны, 30 штук', 'Один запас на все стволы', 0, 200, null, () => G.ammo.n += 30], T1_('pick', 1, 'Тихо открывает один замок', 1500, 99), bagRow(1, 1, 5000, 250), ['med', 1, 'Аптечка', 'Лечит полностью', 1000, 150, null, () => S.med++], T1_('lom', 1, 'Двери ломаются вдвое быстрее', 2500, 400), ['smoke', 1, 'Дымовая граната', 'Полиция теряет тебя в дыму', 3000, 400, null, () => S.smoke = (S.smoke || 0) + 1], ['vest', 1, 'Лёгкий бронежилет', '', 3000, 900, () => !(G.arm > 50), () => G.arm = 60], gunRow('pistol', 1, 0, 1200), gunRow('revolver', 1, 6000, 3000), gunRow('shotgun', 1, 10000, 5500), gunRow('smg', 1, 12000, 6500), gd('cam', 1, 8000, 2000), gd('usb', 1, 8000, 3000), T1_('tip', 1, 'Код для сбоящего банкомата', 4000, 2500), ['deed', 1, 'Документ на участок', 'Отнеси к красному флагу', 25000, 45000, () => !S.plot && !S.deed, () => S.deed = 1],
  T1_('mini', 2, 'Сверлит сейф сама, минуту', 10000, 18000), bagRow(2, 2, 25000, 5000), ['vest2', 2, 'Тяжёлый бронежилет', '', 15000, 4000, () => !(G.arm > 90), () => G.arm = 100], gunRow('rifle', 2, 30000, 18000), gunRow('autosg', 2, 35000, 22000), gd('tab', 2, 20000, 12000),
  bagRow(3, 3, 75000, 20000), gd('box', 3, 40000, 100000), gunRow('lmg', 3, 80000, 60000), gunRow('dmr', 3, 90000, 70000)
];
function menuShop() { } // лавка в баре открывает дерево: js/upgrade.js

/* ---------- подозрительная дверь ---------- */
const BART = [
  ['Большая дрель', { cam: 1, usb: 2, cash: 50000 }, () => tool('drill')], ['ID-карта хранилища', { box: 1 }, () => S.cards.vault = 1], ['ID-карта оружейной', { evid: 20 }, () => S.cards.arms = 1], ['Стеклорез', { tab: 3 }, () => tool('cut')], ['Глушитель сигнала', { cam: 2, tab: 1, cash: 60000 }, () => tool('jam')], ['Дешифратор', { usb: 3, evid: 5 }, () => tool('dec', 3)], ['Мини-дрель', { cam: 1 }, () => tool('mini')], ['Полицейский значок', { evid: 10, cash: 25000 }, () => { S.st.arrests += 3; }, 'Три ареста в личное дело'], ['Тяжёлый бронежилет', { evid: 4 }, () => G.arm = 100]
];
function menuDoor() {
  const cash = G.pocket + S.dirty, has = (k, n) => k === 'cash' ? cash >= n : k === 'evid' ? S.evid >= n : gadFull(k) >= n, nm = { cash: n => money(n), evid: n => 'улики × ' + n, cam: n => 'полная камера × ' + n, usb: n => 'полная флешка × ' + n, box: n => 'полная связка ключей от ячеек × ' + n, tab: n => 'полный планшет × ' + n };
  UI.menu('Подозрительная дверь', 'Щель приоткрылась. «Принёс?»', BART.map(([n, c, f, d]) => [n, (d ? d + '. ' : '') + 'Просит: ' + Object.entries(c).map(([k, q]) => nm[k](q)).join(', ') + (Object.entries(c).every(([k, q]) => has(k, q)) ? '' : '. Не хватает: ' + Object.entries(c).filter(([k, q]) => !has(k, q)).map(([k, q]) => nm[k](k === 'cash' ? q - cash : q)).join(', ')), () => { for (const k in c) k === 'cash' ? payDirty(c[k]) : k === 'evid' ? S.evid -= c[k] : S.gad[k].full -= c[k]; f(); S.st.barter = 1; big(n, 'Обмен состоялся'); snd.fanfare(); jobs(); save(); }, !Object.entries(c).every(([k, q]) => has(k, q))]), { grid: 1 });
}

/* ---------- мотель: долг, отмывка, тайник, рулетка ---------- */
function menuVarya() {
  chatTo('varya'); if (!S.met) { S.met = 1; if (!S.guns.includes('pistol')) { S.guns.push('pistol'); player.mag.pistol = magOf('pistol'); G.ammo.n += 24; } return UI.menu('Тётя Варя', `«Из тюрьмы? Комната твоя, но это в долг: ${money(S.debt)}, и пять процентов в день сверху. Вот пистолет от прошлого жильца, верни городу что должен. Ноутбук в баре, товар сдавай скупщикам в городе.»`, [['Понял', 'Получен пистолет и 24 патрона', () => { jobs(); save(); }]], { lock: true }); }
  const all = G.pocket + S.dirty, j = JOB(), pay = Math.min(S.debt, all + S.clean); UI.menu('Тётя Варя', j ? '«' + j.v + '»' : '«Мне тебя учить больше нечему.»', [
    ...(S.debt > 0 ? [['Вернуть долг: ' + money(S.debt), 'Растёт на 5% в день. Полный расчёт даёт +10 лет к сроку, один раз', () => { const a = Math.min(all, pay); payDirty(a); S.clean -= pay - a; S.debt -= pay; snd.coin(); if (S.debt < 1) { S.debt = 0; if (!S.paidE) { S.paidE = 1; S.years += 10; big('Долг закрыт', '+10 лет к сроку. Пригодятся у татуировщика в тюрьме'); } } jobs(); save(); menuVarya(); }, pay < 1]] : []),
    ['Отмыть наличные', S.acc ? `Четверть Варе. На счёт придёт ${money(all * .75)}` : 'Сначала открой счёт в банке «Мель»', () => { payDirty(all); S.clean += Math.round(all * .75); S.st.wash++; snd.coin(); jobs(); save(); }, all < 1 || !S.acc], ['Переодеться', 'Цвет маски и герой', menuLook], ['Кто в городе главный', `Твой ранг: ${RANK()[0]}`, menuTop],
    ['Сдаться федералам сейчас', `Закончить неделю раньше. Срок: ${sentence()} лет`, () => UI.menu('Точно сдаёшься?', 'Деньги, участок и оружие пропадут. Срок и татуировки останутся.', [['Да, начать новую неделю', '', () => finale()], ['Передумал', '', menuVarya]])]]);
}
const STCAP = () => S.plot ? S.up.rack3 ? 400 : S.up.rack2 ? 260 : S.up.rack ? 180 : 120 : 24, CASHCAP = () => S.plot ? 1e12 : 100000;
function storeRows(back) { // вещи и инструменты в тайнике
  const R = [], n = S.stash.length; if (G.bag.length) R.push(['Сложить сумку в тайник', `${n} из ${STCAP()} занято`, () => { while (G.bag.length && S.stash.length < STCAP()) S.stash.push(G.bag.pop()); back(); }, n >= STCAP()]); if (n) R.push(['Забрать вещи из тайника', `${n} шт. на ${money(bagVal(S.stash))}`, () => { S.stash.sort((a, b) => a.v / ITEM[a.id][2] - b.v / ITEM[b.id][2]); for (let i = S.stash.length - 1; i >= 0; i--) if (!ITEM[S.stash[i].id][4] && bagUsed(G.bag) + ITEM[S.stash[i].id][2] <= bagCap()) G.bag.push(...S.stash.splice(i, 1)); back(); }]);
  GOODS.stash(R, back);
  for (const k of ['drill', 'mini', 'cut', 'jam']) { if (S.tools[k] > 0) R.push([TOOLS[k] + ' × ' + S.tools[k], 'Оставить в тайнике, чтобы не потерять', () => { S.lock[k] = (S.lock[k] || 0) + S.tools[k]; S.tools[k] = 0; back(); }]); else if (S.lock[k] > 0) R.push([TOOLS[k] + ' × ' + S.lock[k], 'Взять с собой', () => { tool(k, S.lock[k]); S.lock[k] = 0; back(); }]); } return R;
}
function menuStash() { const c = CASHCAP(); UI.menu('Тайник в мотеле', `Наличных ${money(S.dirty)} из ${money(c)} возможных.`, [[G.pocket > 0 ? 'Спрятать ' + money(Math.min(G.pocket, c - S.dirty)) : 'Взять ' + money(S.dirty), '', () => { if (G.pocket > 0) { const a = Math.min(G.pocket, c - S.dirty); S.dirty += a; G.pocket -= a; } else { G.pocket = S.dirty; S.dirty = 0; } snd.coin(); save(); menuStash(); }, G.pocket > 0 ? S.dirty >= c : S.dirty <= 0], ['Ноутбук: дерево прокачки', 'Чёрный рынок и всё, что можно изучить', () => UPT.open()], ...storeRows(menuStash)]); }
function menuRoul() {
  const have = G.pocket, sp = (b, pay, win) => { const n = Math.random() * 37 | 0, red = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36].includes(n), c = n ? red ? 'красное' : 'чёрное' : 'зеро', ok = win(n, red); G.pocket += ok ? b * pay : -b; ok ? snd.fanfare() : snd.sad(); big(n + ', ' + c, ok ? 'Выигрыш ' + money(b * pay) : 'Минус ' + money(b)); menuRoul(); }, b = G.bet || 1000;
  UI.menu('Рулетка в баре', `Наличных ${money(have)}. Ставка ${money(b)}.`, [['Красное', 'Платит один к одному', () => sp(b, 1, (n, r) => n && r), have < b], ['Чёрное', 'Платит один к одному', () => sp(b, 1, (n, r) => n && !r), have < b], ['Зеро', 'Платит 35 к одному', () => sp(b, 35, n => !n), have < b], ['Сменить ставку', '', () => { G.bet = { 1000: 5000, 5000: 25000, 25000: 100, 100: 1000 }[b]; menuRoul(); }]]);
}
function menuBank() { UI.menu('Банк «Мель»', `На счёте ${money(S.clean)}. Со счёта платят за участок, взятки и улучшения. Полиция его не тронет.`, [1000, 10000, 100000].map(a => ['Снять ' + money(a), S.clean < a ? 'На счёте столько нет' : 'Наличными', () => { S.clean -= a; G.pocket += a; snd.coin(); menuBank(); }, S.clean < a])); }
/* татуировки: одна надпись из 25 букв и линий, набивают только в тюрьме */
function menuPerks() { chatTo('ink'); const g = S.grade || 0, free = S.years - g, k = PK[Math.ceil((g + 1) / 3) - 1], left = 3 - g % 3; UI.menu('Мастер Игла', `Надпись «Никому не верь», ${g} из 25 частей. Каждая стоит год срока. Свободно лет: ${Math.max(0, free)}.`, [[g >= 25 ? 'Надпись закончена' : 'Набить следующую часть', g >= 24 ? '' : `До «${PERKS[k][0]}» осталось частей: ${left}. ${PERKS[k][1]}`, () => { S.grade = g + 1; if (S.grade % 3 === 0 && PK[S.grade / 3 - 1]) { const q = PK[S.grade / 3 - 1]; S.perks[q] = 1; big(PERKS[q][0], PERKS[q][1]); } snd.fanfare(); save(); menuPerks(); }, g >= 25 || free < 1], ...PK.map((q, i) => [PERKS[q][0] + (S.perks[q] ? ' · набито' : ''), PERKS[q][1] + (S.perks[q] ? '' : `. Часть ${i * 3 + 3}`)])], { grid: 1 }); }

/* ---------- общая карта ---------- */
function place(x, z, h) { const p = player, c = p.car; if (c) { Object.assign(c, { x, z, h, v: 0, vl: 0, y: baseH(x, z) }); p.x = x; p.z = z; } else { p.x = x; p.z = z; p.h = h; p.vx = p.vz = 0; p.y = floorAt(x, z, 1); } CAMR.yaw = h; SWIFT.t = 0; PACE.moved(); }
function travel() {
  const car = player.car || G.cars.find(c => (c.used || c.own || c.rent) && !c.gone && dist2(c, player) < 14), go = (x, z, h, f) => () => fade(() => { if (car && !player.car && !f) { car.x = player.x; player.car = null; } place(x, z, h); if (car && !player.car && !f) Object.assign(car, { x: x + 3, z, h, v: 0, y: baseH(x, z) }); f && f(); });
  UI.menu('Куда поехать', car ? 'Машина поедет с тобой.' : 'Пешком. Прокатная машина бесплатно у мотеля.', [['Город: преступником, западный выезд', 'Пляж, отели и виллы. Маску наденешь сам, до неё ты гражданский', go(...EXITS[0].at)], ['Город: преступником, восточный выезд', 'Деловой центр и банк', go(...EXITS[1].at)], ['Город: полицейским', 'Смена начинается в участке', () => { if (G.bag.length || G.pocket > 0) return toast('Сначала спрячь сумку и наличные', 'hot'); if (player.car) leaveCar(true); const h = HA('duty'); go(h.x, h.z, 0, () => { G.inCity = true; startShift(); })(); }], ['Мотель', '', go(-46, -306, Math.PI)], ['Торговый центр и бар', '', go(38, -312, Math.PI)], [S.plot ? 'Своя база' : 'Свободный участок', '', go(PLOT.x, PLOT.z + 21, Math.PI)]]);
}
function rentCar() { let T = []; if (G.rent && !G.rent.gone && (!G.rent.trunk.length || G.rent.hp <= 0 && dist2(G.rent, player) < 24)) { T = G.rent.trunk; if (G.rent === player.car) leaveCar(true); G.rent.remove(); } const c = G.rent = new Car('hatch', HA('rent').x + 4, HA('rent').z + 3, Math.PI / 2, { rent: 1, own: 1, park: 1, color: '#e9e4d8' }); c.trunk = T; c.sync(0); toast('Прокатная машина ждёт', 'good'); }

/* ---------- город: события ---------- */
const ORIG = {
  tick(dt) {
    RIG.tick(dt); TERR.tick(dt); const A = G.atm; if (G.want && G.crim && !(G.immune > G.time)) { G.last = { x: player.x, z: player.z }; if (G.heat) G.lastT = G.time; else if (!(G.eta > 0) && !(G.need > 0)) { G.heat = 1; G.need = 1; G.lastT = G.time; } }
    if (A) { if (A.st && A.ot > 0 && (A.ot -= dt) <= 0) { snd.fanfare(); toast('Банкомат открылся. Забирай', 'good'); } if ((A.t -= dt) <= 0) { G.atm = null; toast('Банкомат снова работает'); } } else if (player.z > -280 && G.role !== 'cop' && S.st.trips > 0 && (G.atmT = (G.atmT ?? rnd(50, 110)) - dt) < 0) { G.atmT = rnd(200, 320); G.atm = { a: pick(W.atms), t: 110 }; big('Сбой банкомата', 'Жёлтая точка на карте. Нужна наводка хакера'); feed('город', 'сбоит банкомат'); }
    if (G.jl && player.z < -440) { UI.show('mark', !G.jl.d); }
  },
  leave() { fade(() => { place(2.9, -300, Math.PI); cityOut(); }); },
  enter() { fade(() => place(...EXITS[0].at)); },
  atm: a => () => { const A = G.atm; if (!A || A.a !== a || G.role === 'cop') return null; if (!G.crim) return { t: 'Сбоящий банкомат', s: 'Сначала надень маску', f: needMask }; if (!A.st) return T_('tip') ? { t: 'Ввести код хакера', s: 'Откроется через 7 секунд', f: () => act(2, 'Ввожу код', () => { S.tools.tip--; A.st = 1; A.ot = 7; }) } : no('Сбоящий банкомат', 'Нужна наводка хакера с чёрного рынка'); if (A.ot > 0) return no('Банкомат перезагружается', Math.ceil(A.ot) + ' с'); return { t: 'Забрать наличные', f: () => act(3, 'Сгребаю купюры', () => { G.atm = null; takeCash(rnd(9000, 22000)); addNoto(6); fill('cam', 10); dispatch(a.x, a.z, 'Сработал датчик банкомата'); }) }; },
  show() { if (S.showD === S.day || G.show && !G.show.gone) return; const v = V_('hot'), [x, z] = v.s.p(-8, -3.4), c = G.show = new Car('sport', x, z, Math.PI / 2, { show: 1, park: 1, color: '#c9a24a' }); c.sync(0); },
  showAct() { const c = G.show; if (!c || c.gone || !c.show || G.role === 'cop') return null; if (!G.crim) return { t: 'Выставочная машина', s: 'Сначала надень маску', f: needMask }; return T_('jam') ? { t: 'Подключить глушитель сигнала', s: 'Узнает весь город', f: () => act(6, 'Глушу сигнализацию', () => { S.tools.jam--; c.show = 0; c.hot = 1; c.used = 1; S.showD = S.day; G.want = 1; addNoto(20); raise(V_('hot'), 'Угнана машина с выставки', 1); big('Машина твоя', 'Гони к контрабандисту'); }) } : no('Выставочная машина', 'Нужен глушитель сигнала, меняют у подозрительной двери'); },
  jail() { const j = G.jl, p = player; p.x = j.x; p.z = j.z; p.y = 0; p.h = Math.PI; CAMR.yaw = Math.PI; },
  begin() { if (S.esc && S.queue > 0 && S.seen) washTick(clamp((Date.now() - S.seen) / 1000, 0, 28800)); if (!S.esc) { equip('fist'); big('Тюрьма «Волнорез»', S.season > 1 ? `Неделя ${S.season}. Мастер Игла ждёт в соседней камере` : 'За плакатом что-то есть'); } FLAG.sync(); }
};
/* тюрьма: блок с камерами, за плакатом дыра */
function jailCell(s, u, i) {
  const Y = '#e9e6da', G_ = '#6d8f86', M = '#5b666a', B = (a, v, y, w, h, d, c, m = 'plain') => s.box(u + a, v, y, w, h, d, c, m);
  // крашеный низ стен с тёмной полосой
  for (const [a, v, w, d] of [[-1.89, 11.75, .02, 4.4], [1.89, 11.75, .02, 4.4], [0, 13.87, 3.8, .02]]) { B(a, v, 0, w, 1.35, d, G_, 'in'); B(a * .998, v - (w > 1 ? .004 : 0), 1.35, w, .05, d, '#33514b'); B(a * .995, v - (w > 1 ? .01 : 0), 0, w, .1, d, '#3d4548'); }
  // двухъярусная койка
  for (const a of [-1.82, -.94]) for (const v of [11.55, 13.7]) B(a, v, 0, .055, 1.85, .055, M, 'metal');
  for (const [y, q] of [[.38, i % 2 ? '#7a8f63' : '#51718a'], [1.32, '#8a7a5a']]) { for (const a of [-1.82, -.94]) B(a, 12.62, y, .05, .07, 2.12, M, 'metal'); for (const v of [11.55, 13.7]) B(-1.38, v, y, .86, .07, .05, M, 'metal'); B(-1.38, 12.62, y + .06, .84, .13, 2.06, Y); B(-1.38, 12.3, y + .1, .87, .115, 1.42, q); B(-1.38, 11.98 + .92, y + .195, .86, .025, .2, '#f3efe4'); B(-1.38, 13.42, y + .19, .6, .1, .36, '#fbf8ef'); }
  for (let k = 0; k < 4; k++) B(-.94, 11.8, .3 + k * .3, .03, .03, .42, M, 'metal'); B(-.94, 11.6, 0, .035, 1.75, .035, M, 'metal'); B(-.94, 12, 0, .035, 1.75, .035, M, 'metal');
  s.sol(u - 1.38, 12.62, 0, .95, 1.85, 2.2);
  // стальной унитаз с раковиной, зеркало, полка
  B(1.45, 13.55, 0, .5, .95, .55, '#a9b2b6', 'metal'); B(1.45, 13.4, .95, .52, .05, .5, '#c4ccd0', 'metal'); B(1.45, 13.36, .985, .34, .02, .28, '#4a5357', 'metal'); B(1.45, 13.62, 1, .04, .16, .04, '#d5dcdf', 'metal'); B(1.45, 13.52, 1.13, .04, .03, .2, '#d5dcdf', 'metal'); B(1.45, 13.08, 0, .34, .4, .46, '#a9b2b6', 'metal'); B(1.45, 13.08, .4, .4, .03, .5, '#c4ccd0', 'metal'); s.sol(u + 1.45, 13.35, 0, .5, 1, .9);
  B(1.45, 13.85, 1.45, .46, .58, .03, '#8a9498', 'metal'); B(1.45, 13.83, 1.49, .38, .5, .02, '#cfe0e4', 'metal'); B(1.78, 12.1, 1.55, .22, .035, .8, '#8a6a42', 'wood'); for (let k = 0; k < 5; k++) B(1.78, 11.85 + k * .075, 1.585, .15, .2 + k % 3 * .025, .055, ['#a5412f', '#2f5f7a', '#d9a83a', '#4c7a4a', '#7a3f6a'][k]); B(1.78, 12.38, 1.585, .08, .1, .08, '#e4e9ea');
  // окно под потолком: дневной свет через решётку
  const w = i === 2 ? 1.05 : .1; B(w, 13.86, 2.2, 1.04, .66, .03, '#565f63', 'metal'); B(w, 13.84, 2.26, .92, .54, .02, '#cfeaff', 'glow'); for (let k = 0; k < 5; k++) B(w - .36 + k * .18, 13.81, 2.24, .03, .58, .03, '#2f3639', 'metal'); B(w, 13.8, 2.51, .94, .03, .03, '#2f3639', 'metal');
  // зарубки дней
  for (let k = 0; k < 17; k++) { const q = k / 5 | 0, n = k % 5; if (n < 4) B(1.876, 11.02 - q * .3 + n * .045, 1.5, .012, .15, .012, '#4a4f4c'); }
  s.sign(String(11 + i), u + 1.5, 2.72, .5, '#e9c23a', '#1c1f23', { v: 9.42 });
}
function jailHall(s) {
  const G_ = '#6d8f86', B = (u, v, y, w, h, d, c, m = 'plain') => s.box(u, v, y, w, h, d, c, m);
  for (const [u, v, w, d] of [[-11.86, 4.75, .02, 9.4], [11.86, 4.75, .02, 9.4], [0, .14, 23.7, .02]]) { B(u, v, 0, w, 1.35, d, G_, 'in'); B(u * .9992, v + (w > 1 ? .006 : 0), 1.35, w, .05, d, '#33514b'); }
  // стальная дверь блока с окошком
  B(0, .2, 0, 2.3, 2.45, .1, '#3a4447', 'metal'); B(0, .26, .05, 1.95, 2.25, .06, '#7f8d92', 'metal'); B(0, .3, 1.5, .5, .4, .03, '#ffe9b8', 'glow'); for (const a of [-.12, 0, .12]) B(a, .33, 1.48, .025, .44, .02, '#2f3639', 'metal'); B(.72, .33, 1.02, .1, .26, .07, '#e9c23a', 'metal'); for (const y of [.35, 1.15, 2]) for (const a of [-.88, .88]) B(a, .31, y, .07, .07, .03, '#4a5357', 'metal');
  // столы с лавками, привинчены к полу
  for (const u of [-6, 0, 6]) { B(u, 5, .72, 2, .06, .85, '#9aa5a9', 'metal'); B(u, 5, 0, .16, .72, .16, '#5b666a', 'metal'); B(u, 5, 0, .6, .03, .6, '#5b666a', 'metal'); for (const q of [-.85, .85]) { B(u, 5 + q, .42, 1.9, .05, .32, '#7f8d92', 'metal'); for (const a of [-.7, .7]) B(u + a, 5 + q, 0, .06, .42, .06, '#5b666a', 'metal'); } s.sol(u, 5, 0, 2, .8, 2); B(u - .5, 4.9, .78, .42, .025, .3, '#c96a3a'); B(u - .55, 4.9, .805, .15, .05, .15, '#f3efe4'); B(u + .45, 5.1, .78, .08, .11, .08, '#e4e9ea'); }
  // пост охраны
  B(10.4, 2.2, 0, 1.6, .75, .7, '#5b4429', 'wood'); B(10.4, 2.2, .75, 1.7, .04, .8, '#7a5c3a', 'wood'); s.sol(10.4, 2.2, 0, 1.7, .8, .8); B(10.1, 2.05, .79, .06, .14, .06, '#22282a'); B(10.1, 2.05, .9, .52, .34, .04, '#22282a'); B(10.1, 2.08, .92, .47, .29, .02, '#8fd8e8', 'glow'); B(10.75, 2.2, .79, .3, .02, .22, '#f3efe4'); B(10.9, 2, .79, .09, .1, .09, '#a5412f');
  // трубы, короба ламп, камера
  for (const [v, r, c] of [[.55, .12, '#a4adb0'], [.85, .08, '#a5412f']]) B(0, v, 3.12, 23.6, r, r, c, 'metal'); for (let u = -10; u <= 10; u += 4) B(u, .7, 3.1, .06, .28, .6, '#4a5357', 'metal');
  B(11.5, 9, 2.8, .12, .12, .3, '#e4e9ea'); B(11.5, 8.82, 2.82, .09, .09, .06, '#15181a'); for (const u of [-8, -4, 4, 8]) { B(u, .15, 1.75, .6, .8, .02, '#f3efe4'); B(u, .165, 2.3, .5, .14, .01, u % 8 ? '#a5412f' : '#2f5f7a'); for (let k = 0; k < 4; k++) B(u - .04 * (k % 2), .165, 1.86 + k * .09, .42 - .08 * (k % 2), .03, .01, '#7a807c'); }
}
// плакат: закат над морем, за ним дыра
function jailPoster(x, z) {
  const t = canvasTex(512, 704, (g, w, h) => {
    g.fillStyle = '#f7efdc'; g.fillRect(0, 0, w, h); g.save(); g.beginPath(); g.rect(24, 24, w - 48, h - 170); g.clip(); const q = g.createLinearGradient(0, 24, 0, 400); q.addColorStop(0, '#2b3f86'); q.addColorStop(.5, '#e2607a'); q.addColorStop(1, '#ffd06a'); g.fillStyle = q; g.fillRect(0, 0, w, 400);
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(300, 340, 74, 0, TAU); g.fill(); const e = g.createLinearGradient(0, 380, 0, 560); e.addColorStop(0, '#f39a5c'); e.addColorStop(.3, '#2f8fa8'); e.addColorStop(1, '#125a78'); g.fillStyle = e; g.fillRect(0, 380, w, 200); g.fillStyle = 'rgba(255,240,190,.8)'; for (let i = 0; i < 14; i++) { const k = 130 - i * 8; g.fillRect(300 - k / 2 + Math.sin(i * 2.3) * 14, 388 + i * 10, k, 3.4); }
    g.fillStyle = '#e8c58a'; g.beginPath(); g.moveTo(0, 560); g.quadraticCurveTo(170, 480, 420, 560); g.lineTo(0, 560); g.fill(); g.strokeStyle = '#241a2c'; g.fillStyle = '#241a2c'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(108, 540); g.quadraticCurveTo(120, 360, 188, 210); g.stroke(); for (let i = 0; i < 9; i++) { const a = -2.9 + i * .37 + (i > 4 ? .3 : 0), l = 128; const X = 188 + Math.cos(a) * l, Y = 210 + Math.sin(a) * l * .55 + 46; g.beginPath(); g.moveTo(188, 206); g.quadraticCurveTo(188 + Math.cos(a) * l * .6, 206 + Math.sin(a) * l * .8 - 26, X, Y); g.quadraticCurveTo(188 + Math.cos(a) * l * .5, 206 + Math.sin(a) * l * .55 + 6, 188, 206); g.fill(); } g.restore();
    g.fillStyle = '#d13f4e'; g.font = '900 74px "Roboto Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('МОРЕ ЖДЁТ', w / 2, 628); g.fillStyle = '#2b3f86'; g.font = '700 27px "Roboto Condensed", Arial, sans-serif'; g.fillText('КУРОРТ  ПОРТ-ХАБАР', w / 2, 670); g.strokeStyle = 'rgba(80,60,40,.18)'; g.lineWidth = 2; for (const y of [235, 470]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 3); g.stroke(); } g.beginPath(); g.moveTo(256, 0); g.lineTo(253, h); g.stroke();
  }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.7), new THREE.MeshStandardMaterial({ map: t, roughness: .75, envMapIntensity: .3 })); m.position.set(x, 1.05, z + .05); m.receiveShadow = true; scene.add(m); return m;
}
// в блоке без окон наружу город и пустыня не рисуются
const inJail = () => player && !S.esc && player.z < -540;
function buildJail() {
  const s = new Site(0, -560, 0, 24, 14); s.y = 0; s.ven = { doors: [], conts: [], npcs: [], cams: [] }; W.grounds.push([-13, 13, -568, -552, 0]); const w = ['#8f9a94', 'in'], T = '#b7bdb4'; s.box(0, 7, -.12, 24, .13, 14, '#6f756f', 'tile', 2.4); s.box(0, 7, 3.4, 24, .3, 14, '#a5aaa2', 'in'); s.sol(0, 7, 3.4, 24, .3, 14, { wall: 1 });
  s.wall('u', 0, -12, 12, 3.4, w, INW(T)); s.wall('u', 14, -12, 12, 3.4, w, INW(T), [], .24, 1); s.wall('v', -12, 0, 14, 3.4, w, INW(T)); s.wall('v', 12, 0, 14, 3.4, w, INW(T), [], .24, 1); s.box(0, 6.9, .001, 24, .015, .25, '#e9c23a');
  for (let i = 0; i < 6; i++) { const u = -10 + i * 4; if (i) s.wall('v', u - 2, 9.5, 14, 3.4, INW(T), INW(T), [], .2); const open = i === 2 || i === 3; for (let k = 0; k < 14; k++) { const q = -1.86 + k * .286; if (open && q > -.7 && q < .7) continue; s.box(u + q, 9.5, 0, .045, 2.5, .045, '#3a4447', 'metal'); } s.box(u, 9.5, 2.5, 4, .9, .1, T, 'in'); s.box(u, 9.5, 1.2, open ? 0.01 : 4, .06, .06, '#3a4447', 'metal'); if (open) { s.sol(u - 1.35, 9.5, 0, 1.25, 3, .12); s.sol(u + 1.35, 9.5, 0, 1.25, 3, .12); } else s.sol(u, 9.5, 0, 4, 3, .12); jailCell(s, u, i); }
  jailHall(s);
  for (const u of [-8, 0, 8]) { s.lamp(u, 5, 3.4, '#eef4e8', 2.4, .3); } s.lamp(-2, 12, 3.4, '#ffe9c0', .6, .3); s.lamp(2, 12, 3.4, '#ffe9c0', .6, .3); s.sign('БЛОК Б', 0, 2.9, 3, '#17324d', '#fff', { v: .16, a: Math.PI });
  const [x, z] = s.p(-2.1, 13.8), post = jailPoster(x, z), hg = new THREE.CircleGeometry(.62, 26), hole = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: 0x0a0d0d })); for (let i = 1; i < hg.attributes.position.count; i++) { const k = .84 + (i * 37 % 11) * .022; hg.attributes.position.setXY(i, hg.attributes.position.getX(i) * k, hg.attributes.position.getY(i) * k); } hole.position.set(x, .95, z + .03); hole.scale.set(1, 1.25, 1); hole.visible = false; scene.add(hole); const [px, pz] = s.p(-1.7, 11), jl = G.jl = { x: px, z: pz, post, hole, d: 0 };
  HX.acts.push({ x, z: z + .8, r: 1.9, id: 'hole', a: () => jl.d ? { t: 'Лезть в дыру', s: 'Обратно не вернёшься', f: () => act(2.5, 'Ползу', () => fade(() => { S.esc = 1; dressPlayer(); place(-50, -307, Math.PI); player.h = Math.PI; big('Свобода', 'Мотель «У Вари». Денег нет, зато есть долг'); jobs(); hubPeople(); save(); })) } : { t: 'Сорвать плакат', f: () => act(1.6, 'Срываю', () => { jl.d = 1; post.visible = false; hole.visible = true; snd.noise(.4, 3000, .3, null, 'highpass'); toast('За плакатом дыра', 'good'); }) } });
  const [ix, iz] = s.p(2.2, 12), [ax, az] = s.p(-9.6, 11.4), [bx, bz] = s.p(9.4, 11.6), [gx, gz] = s.p(9, 3); hubNpc('ink', 'Мастер Игла', { skin: '#9a6240', shirt: '#d9742e', pants: '#d9742e', jail: 1, bald: 1, beard: 1, tank: 1, tat: 1, mus: 2 }, ix, iz, 0, null, () => ({ t: 'Татуировки', s: 'Мастер Игла', f: menuPerks })); const nn = () => null; hubNpc('in1', '', { skin: '#e2ac88', shirt: '#d9742e', pants: '#d9742e', jail: 1, hair: '#4a2e1c', sleeve: 1 }, ax, az, .4, null, nn); hubNpc('in2', '', { skin: '#c08256', shirt: '#d9742e', pants: '#d9742e', jail: 1, buzz: 1, beard: 1, sleeve: 1 }, bx, bz, -.3, null, nn); hubNpc('in3', '', { skin: '#d99c72', shirt: '#5a6b72', pants: '#2b2b30', hat: 'cap', hatc: '#2b3b46', sleeve: 1 }, gx, gz, 2.6, null, nn);
}
/* прилавки в городе: фургоны скупщиков и контрабандиста */
function buildOrig() {
  W.dumps.forEach(d => HX.acts.push({ x: d.x, z: d.z, r: 2.3, a: DUMP.act(d) }));
  for (const [id, type, x, z, h, clr] of FENCES.map(([id, k, x, z, h]) => [id, k, x, z, h, k === 'fence' ? '#2f6f5a' : '#1c1f23'])) {
    const Y = baseH(x, z), g = CARB.build('van'), H = h + Math.PI / 2, q = (u, v) => [x + Math.cos(h) * u + Math.sin(h) * v, z - Math.sin(h) * u + Math.cos(h) * v], M = (u, y, v, k = 1) => { const [a, b] = q(u, v); return mx(a, Y + y, b, 0, H, 0, k, k, k); }; geoAt(g.paint, M(0, 0, 0, 1.08), clr); geoAt(g.det, M(0, 0, 0, 1.08), null); if (g.glass) geoAt(g.glass, M(0, 0, 0, 1.08), null); for (const a of [1, -1]) for (const b of [1, -1]) geoAt(g.wheel, M(a * 1.6, g.wr, b * 1), null); const sd = Math.abs(Math.sin(h)) > .5; solid(x, Y, z, sd ? 2.2 : 5.4, 2.6, sd ? 5.4 : 2.2); const [tx, tz] = q(0, 2.2); const t = mx(tx, Y + .45, tz, 0, h); geoAt(bx3(2.6, .9, .7), t, '#5b4429', 'wood'); solid(tx, Y, tz, sd ? .7 : 2.6, .9, sd ? 2.6 : .7); const [sx, sz] = q(0, 1.25); signAt(type === 'fence' ? '$  СКУПКА' : 'ГРУЗ', sx, Y + 2.72, sz, h, 3, type === 'fence' ? '#2f9f6f' : '#a3431c', '#fff', null); W.lamps.push({ x: tx, y: Y + 2.5, z: tz, c: col('#ffe0b0'), on: 1, st: 1 });
    const [nx, nz] = q(0, 1.45); hubNpc(id, type === 'fence' ? 'Скупщик' : 'Контрабандист', { skin: pick(['#e2ac88', '#c08256', '#9a6240']), shirt: type === 'fence' ? '#a8703a' : '#3a4a5c', pants: '#2b2b30', hair: '#1c1412', beard: 1, sleeve: 1, hat: type === 'fence' ? undefined : 'cap', hatc: '#1c2a2c', glasses: type === 'fence' ? 1 : 0 }, nx, nz, h, null, () => null); const n = HUBN[HUBN.length - 1], A = HX.acts[HX.acts.length - 1]; n.lab = type === 'fence' ? ['$', '#1fae7c'] : ['Груз', '#a3431c']; [A.x, A.z] = q(0, 3); A.r = 3.2; A.a = () => G.role === 'cop' ? null : G.crim ? { t: type === 'fence' ? 'Продать товар' : 'Сдать груз', s: `Цена ×${(type === 'fence' ? KN() : KS()).toFixed(2).replace('.', ',')}`, f: () => menuSell(type, id) } : { t: type === 'fence' ? 'Скупщик' : 'Контрабандист', s: '«Без маски не разговариваю»', f: needMask };
  }
  // банкоматы
  for (const [id, u] of [['s24', 6.2], ['apt', 6.2], ['prod', -6.2], ['hot', 5], ['volt', 8.4], ['cafe1', -6.2], ['gem2', 6.2]]) { const v = V_(id), [x, z] = v.s.p(u, -.55), h = v.s.h(0), a = { x, z }; geoAt(mergeGeo([{ g: bx3(.85, 1.75, .6), c: col('#2c5f8a'), m: mx(0, .875, 0) }, { g: bx3(.5, .34, .03), c: col('#9fe6ff'), m: mx(0, 1.32, .31) }, { g: bx3(.4, .06, .1), c: DARK, m: mx(0, .92, .32) }, { g: bx3(.85, .22, .62), c: col('#e9c23a'), m: mx(0, 1.85, 0) }]), mx(x, CURB, z, 0, h, 0), null); solid(x, CURB, z, .8, 2, .8); W.atms.push(a); HX.acts.push({ x, z, r: 2, a: ORIG.atm(a) }); }
  // стойка банка
  { const v = V_('bank'), [x, z] = v.s.p(0, 10.2); HX.acts.push({ x, z, r: 2.4, id: 'bankacc', a: () => G.crim || G.role === 'cop' || v.alarm ? null : S.acc ? { t: 'Счёт в банке', s: money(S.clean), f: menuBank } : { t: 'Открыть счёт', s: 'Нужно быть без маски', f: () => act(2, 'Заполняю анкету', () => { S.acc = 1; big('Счёт открыт', 'Отмытые деньги теперь в безопасности'); snd.fanfare(); jobs(); }) } }); }
  HX.acts.push({ get x() { return G.show ? G.show.x : 1e5; }, get z() { return G.show ? G.show.z : 1e5; }, r: 2.6, id: 'show', a: () => ORIG.showAct() });
  // мотель и бар
  HX.acts.push({ x: HOME.MT.p(1.35, 7)[0], z: HOME.MT.p(1.35, 7)[1], r: 1.6, id: 'bed0', a: () => ({ t: 'Поспать', s: 'Комната 4. До утра или до вечера', f: menuSleep }) }, { x: HOME.MT.p(-3, 5.6)[0], z: HOME.MT.p(-3, 5.6)[1], r: 1.6, id: 'stash0', a: () => ({ t: 'Тайник в мотеле', s: 'Наличные, вещи, инструменты', f: menuStash }) }, { x: -30, z: -317.6, r: 2.2, id: 'sdoor', a: () => ({ t: 'Постучать', s: 'Подозрительная дверь', f: menuDoor }) });
  geoAt(cyl(1.05, 1.05, .1, 28), mx(58.6, .92, -316), '#2f6f4a'); geoAt(cyl(.42, .42, .08, 24), mx(58.3, 1.0, -316.1), '#7a2f1c'); geoAt(cyl(.12, .3, .9, 14), mx(58.6, .45, -316), '#5b3f2a'); geoAt(new THREE.TorusGeometry(.42, .03, 8, 28), mx(58.3, 1.04, -316.1, Math.PI / 2), '#e9c23a'); solid(58.6, 0, -316, 1.8, 1, 1.8); HX.acts.push({ x: 58.6, z: -316, r: 2.4, id: 'roul', a: () => ({ t: 'Рулетка', s: 'Ставки наличными', f: menuRoul }) });
  geoAt(bx3(.7, 1.5, .4), mx(-42, .75, -314), '#2c5f8a', 'metal'); geoAt(bx3(.5, .4, .04), mx(-42, 1.1, -313.79), '#9fe6ff', 'glow'); solid(-42, 0, -314, .7, 1.6, .5); signAt('ПРОКАТ', -42, 2, -313.9, 0, 1.6, '#2c5f8a', '#fff', null); HX.acts.push({ x: -42, z: -313, r: 2, id: 'rent', a: () => G.rent && !G.rent.gone && G.rent.hp > 0 && dist2(G.rent, player) < 20 ? null : { t: 'Взять прокатную машину', s: 'Бесплатно', f: rentCar } });
  // ключи от сейфов и комнат
  for (const v of W.venues) { if (!['bank', 'pol', 'tool1', 'tool2', 'gun2'].includes(v.id) && !v.conts.some(c => c.ks)) { const c = v.conts.find(c => c.kind === 'safe' && !c.big); if (c) c.ks = 1; } }
  buildJail(); buildEstate();
}
{ const b0 = buildHub; buildHub = () => { b0(); buildOrig(); }; // eslint-disable-line no-func-assign
  const i0 = cityIn; cityIn = () => { i0(); ORIG.show(); if (S.showD === S.day - 1 && G.show?.hot) G.show = null; if (G.role === 'cop') G.botT = 1e9; }; // eslint-disable-line no-func-assign
  const o0 = cityOut; cityOut = w => { o0(w); G.atm = null; G.atmT = null; TERR.cap = null; }; // eslint-disable-line no-func-assign
  const d0 = newDay; newDay = () => { d0(); if (S.debt > 0) S.debt = Math.round(S.debt * 1.05 / 10) * 10; TERR.day(); }; } // eslint-disable-line no-func-assign
