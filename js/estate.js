'use strict';
/* Участок: документ и флаг, оранжерея, лаборатория, верстаки, стол коллекций. Районы города: захват и доход */
const FLAG = { m: null, sync() { if (this.m) this.m.visible = !S.plot; } };
/* производство идёт по настоящим часам, поэтому работает и когда игра закрыта */
const MACH = {
  grow: { n: 'Оранжерея', raw: 'seed', rn: 'саженцы', T: 240, out: 'harv', q: 3, w: 'Растёт', d: 'Мешки урожая берёт скупщик в городе' },
  lab: { n: 'Лаборатория', raw: 'reag', rn: 'канистра реагентов', T: 360, out: 'hard', q: 3, w: 'Реактор, затем морозильник', d: 'Кристаллы берёт контрабандист, порошок скупщик' },
  contra: { n: 'Верстак контрабанды', raw: 'kit', rn: 'детали', T: 240, out: 'prem', q: 1, w: 'Собирается', d: 'Премиум-груз забирай в руки и вези контрабандисту' },
  bench: { n: 'Верстак для груза', T: 180, w: 'Вскрывается', d: 'Поднеси ящик или подгони машину с ним' }
}, SETS = [['Обычный набор', ['comic', 'mag', 'perf'], 50000], ['Редкий набор', ['deck', 'disc', 'toy', 'card'], 90000], ['Ювелирный набор', ['ring', 'watch', 'neck', 'dia'], 150000], ['Уникальный набор', ['stat', 'statg', 'deity', 'jag'], 500000]];
const left = m => Math.max(0, m.T - (Date.now() - m.t0) / 1000), machSkip = l => { for (const k in S.m) if (S.m[k]) S.m[k].t0 -= l * 1000; };
function menuMach(k) {
  const M = MACH[k], m = S.m[k], R = [], again = () => menuMach(k); if (m) {
    const s = left(m); if (s > 0) R.push([M.w, `Ещё ${Math.ceil(s / 60)} мин. Идёт и тогда, когда игра закрыта`, null]);
    else if (m.out[0] && ITEM[m.out[0]][2] > 8) R.push(['Забрать: ' + ITEM[m.out[0]][0], 'В руки', () => { if (G.carry) return toast('Руки заняты'); G.carry = { id: m.out[0], v: ITEM[m.out[0]][1] }; carryMesh(); S.m[k] = null; save(); }]);
    else R.push(['Забрать готовое', m.out.map(i => ITEM[i][0]).join(', ') + '. Что не влезет в сумку, ляжет в тайник', () => { for (const i of m.out) { const v = ITEM[i][1]; if (bagUsed(G.bag) + ITEM[i][2] <= bagCap()) G.bag.push({ id: i, v }); else S.stash.push({ id: i, v }); } S.m[k] = null; snd.coin(); save(); again(); }]);
  } else if (k === 'bench') { const cs = G.cars.filter(c => dist2(c, player) < 24 && c.trunk.some(i => i.id === 'crate' || i.id === 'crateX')), src = G.carry && G.carry.id !== 'prem' ? 'hand' : cs[0]; R.push([src ? 'Вскрыть груз' : 'Груза рядом нет', src ? 'Ящик 3 минуты, переносной сейф 6 минут' : 'Привези ящик в багажнике или в руках', () => { let id; if (src === 'hand') { id = G.carry.id; G.carry = null; carryMesh(); } else { const i = src.trunk.findIndex(i => i.id === 'crate' || i.id === 'crateX'); id = src.trunk.splice(i, 1)[0].id; } const x = id === 'crateX', L = [], P = x ? ['dia', 'gold', 'neck', 'watch', 'deity', 'statg'] : ['gpu', 'note', 'disc', 'toy', 'watch', 'neck', 'drone', 'comp']; for (let v = 0; v < (x ? 130000 : 34000);) { const i = pick(P); L.push(i); v += ITEM[i][1]; } S.m[k] = { t0: Date.now(), T: Math.round((x ? 360 : 180) * TK.bench()), out: L }; save(); again(); }, !src]); }
  else { const n = S.raw[M.raw] || 0; R.push([n ? 'Запустить' : 'Нет сырья', n ? `Есть: ${M.rn} × ${n}. Готово через ${String(Math.round(M.T * TK[k]() / 6) / 10).replace('.', ',')} мин` : `Нужно: ${M.rn}. Продаётся на чёрном рынке, ветка «${k === 'contra' ? 'Обстановка' : 'Производство'}»`, () => { S.raw[M.raw]--; S.m[k] = { t0: Date.now(), T: Math.round(M.T * TK[k]()), out: Array(TQ[k]()).fill(M.out) }; save(); again(); }, !n]); }
  if (k === 'lab') { const h = [...G.bag, ...S.stash].filter(i => i.id === 'hard').length; R.push(['Растолочь кристаллы в порошок', h ? `Кристаллов: ${h}. Порошок легче и берёт любой скупщик` : 'Кристаллов нет', () => { for (const l of [G.bag, S.stash]) for (const i of l) if (i.id === 'hard') { i.id = 'pow2'; i.v = ITEM.pow2[1]; } snd.noise(.4, 3000, .3, null); again(); }, !h]); }
  UI.menu(M.n, M.d + '.', R);
}
function menuColl() { const all = () => [...G.bag, ...S.stash], has = i => all().some(q => q.id === i); UI.menu('Стол коллекций', 'Собери набор целиком, и коллекционер заплатит больше, чем скупщик.', SETS.map(([n, L, v], i) => [n + ': ' + money(v), i && !S.up['coll' + (i + 1)] ? `Нужен «${UPS['coll' + (i + 1)][0]}» из дерева прокачки` : L.map(i => ITEM[i][0] + (has(i) ? ' ✓' : '')).join(', '), () => { for (const i of L) { const b = G.bag.findIndex(q => q.id === i); b >= 0 ? G.bag.splice(b, 1) : S.stash.splice(S.stash.findIndex(q => q.id === i), 1); } G.pocket += v; S.earn += v; snd.fanfare(); big(n, '+' + money(v)); save(); menuColl(); }, i > 0 && !S.up['coll' + (i + 1)] || !L.every(has)])); }

/* ---------- районы ---------- */
const TERR = {
  P: [[-300, -156, 'Холмы'], [228, -162, 'Деловой центр'], [-32, 163, 'Пальмы'], [-281, 258, 'Пляж']], cap: null, fl: [], inc: 0,
  dots(f) { this.P.forEach(([x, z, n], i) => f(x, z, S.terr[i] ? '#7df0c0' : '#8b5cf6', n + (S.terr[i] ? ', твой' : ''), 4)); },
  act: i => () => { if (G.role === 'cop' || S.terr[i] || TERR.cap) return null; const n = TERR.P[i][2]; if (!G.crim) return { t: 'Район: ' + n, s: 'Сначала надень маску', f: needMask }; return { t: 'Захватить район: ' + n, s: 'Продержись 45 секунд у флага', f: () => { TERR.cap = { i, t: 45, L: [] }; big('Захват: ' + n, 'Держись у флага. Чужая группа уже едет'); addNoto(5); } }; },
  tick(dt) {
    const n = S.terr.filter(Boolean).length; if (n && (this.inc += dt) > 60) { this.inc = 0; const v = n * 2500; S.dirty = Math.min(CASHCAP(), S.dirty + v); feed('Районы', 'заведения заплатили ' + money(v)); } const c = this.cap; if (!c) return; const [x, z, nm] = this.P[c.i], d = Math.hypot(player.x - x, player.z - z); if (d > 26 || player.dead || !G.crim) { this.cap = null; toast('Захват сорван', 'hot'); return; } const t0 = c.t; c.t -= dt; if (Math.ceil(c.t / 5) !== Math.ceil(t0 / 5)) toast(`Захват: ${Math.ceil(c.t)} с`);
    if (t0 > 38 && c.t <= 38 || t0 > 18 && c.t <= 18) for (let k = 0; k < 2; k++) { const v = W.venues.filter(v => v.id !== 'pol').sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0], p = spawnBot(v); if (!p) continue; const a = rnd(TAU); [p.x, p.z] = inTown(x + Math.sin(a) * 24, z + Math.cos(a) * 24); pushOut(p, .35, 1.7); p.mad = 1; p.tst = 1; p.val = 3000; p.c = { fx: x, fz: z }; p.phase = 0; }
    if (c.t <= 0) { S.terr[c.i] = 1; this.cap = null; this.sync(); snd.fanfare(); big(nm + ' теперь твой', 'Заведения платят $2 500 в минуту'); S.st.terr = 1; }
  },
  day() { S.terr.forEach((v, i) => { if (v && chance(.3)) { S.terr[i] = 0; feed(pick(BOTN), 'отбил район ' + this.P[i][2]); } }); this.sync(); }, sync() { this.fl.forEach((m, i) => m.material.color.copy(col(S.terr[i] ? '#7df0c0' : '#8b5cf6'))); }
};
function buildEstate() {
  const s = new Site(PLOT.x, PLOT.z, 0, PLOT.w, PLOT.d), at = (k, u, v, r = 2.2) => { const [x, z] = s.p(u, v); HX.acts.push({ x, z, r, id: 'm_' + k, a: () => S.plot && S.up[k] ? { t: k === 'coll' ? 'Стол коллекций' : MACH[k].n, s: k === 'coll' ? '' : S.m[k] ? left(S.m[k]) > 0 ? `Ещё ${Math.ceil(left(S.m[k]) / 60)} мин` : 'Готово' : 'Простаивает', f: () => k === 'coll' ? menuColl() : menuMach(k) } : null }); }; at('grow', 10, 27.6); at('lab', -13.6, 12.6); at('contra', -13.4, 6.6); at('bench', 12, 12.6); at('coll', 12, 7.6);
  const f = (x, z, c) => { geoAt(cyl(.05, .05, 4.4, 8), mx(x, 2.2, z), '#c9ccd0', 'metal'); const m = new THREE.Mesh(bx3(1.5, .85, .04), new THREE.MeshLambertMaterial({ color: col(c) })); m.position.set(x + .8, 3.9, z); m.castShadow = true; scene.add(m); return m; };
  const [x, z] = s.p(4, 3); FLAG.m = f(x, z, '#e0262e'); HX.acts.push({ x, z, r: 2.6, id: 'flag', a: () => S.plot ? null : S.deed ? { t: 'Занять участок', s: 'Документ при тебе', f: () => act(2, 'Подписываю', () => { S.plot = 1; S.deed = 0; FLAG.sync(); snd.fanfare(); big('Участок твой', 'Тайник, стол отмывки и место под производство'); hubPeople(); jobs(); save(); }) } : no('Свободный участок', 'Нужен документ на землю с чёрного рынка') });
  TERR.P.forEach(([x, z], i) => { TERR.fl.push(f(x, z, '#8b5cf6')); solid(x, 0, z, .3, 4, .3, { see: 1 }); HX.acts.push({ x, z, r: 2.6, a: TERR.act(i) }); }); TERR.sync();
}
