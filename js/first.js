'use strict';
/* Первые полчаса: первое ограбление по шагам (в строке задания и меткой) и разбор после смерти или ареста.
   Новых правил нет, игра только подсказывает, что делать прямо сейчас */
const FIRST = {
  why: '', by: '', pend: null,
  on() { return G.on && S.esc && !S.st.sold && !(S.st.left > 0) && (S.st.trips || 0) < 4 && G.role !== 'cop' && player.z > -280; },
  place() { const v = venueAt(player.x, player.z, 9); return v && !['pol', 'bank'].includes(v.id) ? v : null; },
  // [шаг, текст, куда]
  step() {
    if (!this.on()) return null; const v = this.place(); if (!v || !G.crim && v.id !== 's24') return null; const inn = venueAt(player.x, player.z) === v, K = (k, t) => TOUCH ? t : k, full = (G.haul || 0) >= 3000 || bagUsed(G.bag) >= bagCap() - 1, out = nearExit(player), gun = player.w !== 'fist' || S.guns.length > 1;
    if (v.alarm && (full || G.heat > 0 && G.time - G.lastT < 3)) return [5, 'Уходи к выезду, наряд рядом', out]; if (full) return [5, 'Добычи хватит. Уходи, пока тихо', v.alarm ? out : null];
    if (!G.crim) return v.fuse && !(v.cut > 0) ? [1, `Осмотрись, надень маску (${K('клавиша F', 'кнопка с маской')}) и обрежь щиток сбоку дома`, v.fuse] : [1, `Надень маску: ${K('клавиша F', 'кнопка с маской')}`, null];
    if (!v.alarm && v.fuse && !(v.cut > 0) && !inn && !v.robbed) return [1, 'Обрежь щиток сбоку дома: камеры и сигнализация замолчат', v.fuse]; if (!inn && !v.robbed) return [2, 'Теперь внутрь', { x: v.fx, z: v.fz }];
    const c = (v.ppl || []).find(p => p.role === 'clerk' && !p.dead && !p.tied && !p.gone); if (inn && c && !v.alarm && dist2(c, player) < 16) { if (c.mode === 'hands') return [2, 'Подойди и свяжи продавца', c]; if (gun) return [2, `Держи продавца на прицеле: ${K('правая кнопка мыши', 'кнопка с глазом')}`, c]; if (!v.robbed) return [2, 'Без оружия продавец вызовет полицию. После звонка у тебя около сорока секунд', null]; }
    const L = v.conts.filter(k => k.full && !k.temp && k.mesh.visible !== false && !(k.kind === 'safe')), reg = L.find(k => k.kind === 'reg'), n = reg || L.sort((a, b) => dist2(a, player) - dist2(b, player))[0], t = v.alarm && G.eta > 0 ? `Наряд через ${Math.ceil(G.eta)} с. ` : '';
    return n ? [reg ? 3 : 4, t + (reg ? 'Забери деньги из кассы' : `Собирай с полок и из ящиков: ${money(Math.min(3000, G.haul || 0))} из ${money(3000)}`), n] : [5, t + 'Здесь пусто. Уходи', v.alarm ? out : null];
  },
  TIP: { guard: 'Охранник стреляет по маске. Зайди сзади и оглуши его или обойди', cop: 'Полиция теряет тебя, если какое-то время не видит. Уходи до её приезда, прячься за углом или на крыше', bot: 'Соперники тоже охотятся за добычей. Не носи всё с собой: складывай в багажник', raider: 'Налётчиков встречай из укрытия' },
  WHY: [[/кнопку/, 'Продавца держи на прицеле или свяжи, тогда кнопку никто не нажмёт'], [/витрина|стекло|колпак/i, 'Стекло бьётся громко. Витрину тихо открывает отмычка'], [/выстрел/i, 'Выстрелы слышат все. Без нужды не стреляй'], [/Прохожий|позвонил/, 'Испуганный человек звонит в полицию. Не показывай маску и оружие раньше времени'], [/амер/, 'Камеру ослепляет щиток снаружи дома']],
  note(kind) { if (G.role === 'cop' || (OPT.deb || 0) >= 5 || player.z < -280) return; const w = this.WHY.find(q => q[0].test(this.why)); this.pend = { t: 1.4, kind, why: this.why, by: this.by, tip: [this.TIP[this.by], w && w[1]].filter(Boolean) }; },
  tick(dt) {
    const q = this.pend; if (!q || G.menu || G.fading || G.map || player.dead || player.busted || player.z > -285 || (q.t -= dt) > 0) return; this.pend = null; OPT.deb = (OPT.deb || 0) + 1; store.set('opt', OPT); const who = { guard: 'охранник', cop: 'полиция', bot: 'соперник', raider: 'налётчик', rguard: 'охрана соперника' }[q.by], R = [[q.kind === 'dead' ? 'Тебя подстрелили' : 'Тебя арестовали', q.kind === 'dead' && who ? 'Стрелял: ' + who : '']]; if (q.why) R.push(['Из-за чего тревога', q.why]);
    for (const t of q.tip.length ? q.tip : ['Бери меньше и уходи раньше: тихое дело без тревоги лучше полной сумки']) R.push(['Совет', t]); R.push(['Дома всё цело', 'Деньги в тайнике и на счёте не пропадают']); UI.menu('Что пошло не так', '', R);
  }
};
{
  const r0 = raise, d0 = dispatch, h0 = hurtPlayer, a0 = afterDeath, c0 = cityIn, t0 = tripTick, L0 = loseLoot; let dead = 0;
  raise = (v, why, call) => { const a = v.alarm; r0(v, why, call); if (!a && v.alarm && why && !FIRST.why) FIRST.why = why; }; dispatch = (x, z, why, v) => { if (why && !FIRST.why && G.role !== 'cop') FIRST.why = why; d0(x, z, why, v); }; // eslint-disable-line no-func-assign
  hurtPlayer = (n, by) => { if (by && by.role) FIRST.by = by.role; h0(n, by); }; cityIn = () => { FIRST.why = FIRST.by = ''; c0(); }; // eslint-disable-line no-func-assign
  afterDeath = () => { FIRST.note('dead'); dead = 1; a0(); dead = 0; }; loseLoot = () => { if (!dead && player.busted) { FIRST.by = 'cop'; FIRST.note('bust'); } L0(); }; // eslint-disable-line no-func-assign
  tripTick = dt => { t0(dt); FIRST.tick(dt); }; // eslint-disable-line no-func-assign
  for (const t of ['Зайди в «24 часа» и надень маску', 'Набери добычи на $3\u00a0000']) { const j = JOBS.find(j => j.t === t), d = j.d, m = j.m; j.d = () => { const s = FIRST.cur = FIRST.step(); return s ? `Шаг ${s[0]} из 5. ${s[1]}` : typeof d === 'function' ? d() : d; }; j.m = () => { const s = FIRST.step(); return s ? s[2] : m(); }; }
  const j = JOBS.find(j => j.t === 'Продай товар скупщику'), d = j.d, m = j.m, hot = () => G.crim && G.done; j.d = () => hot() ? 'В маске скупщик не говорит, а снять её уже нельзя. Выезжай из города, там маска снимется' : d; j.m = () => hot() && player.z > -280 ? nearExit(player) : m();
}
