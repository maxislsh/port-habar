'use strict';
/* Сырьё для станков: кусты и канистры лежат в заведениях, каждый раз в других местах. В сумку не лезут: в руках до машины, дальше в багажнике.
   Контрабандный груз продают контрабандисты, торговый центр и человек у мотеля, ещё он бывает в порту. */
const GOODS = {
  B: [['bush', 6], ['bushE', 3], ['bushL', 1]], R: [['reag', 4], ['reagQ', 1]], QB: [['bushE', 3], ['bushL', 2]], QR: [['reagQ', 1], ['reag', 1]], C: [['contr', 1]], P: 7500,
  put(s, u, v, p, L) { const c = s.loot('crate', u, v, 0, { tier: 2, look: L[0][0], roll: { p, L } }); this.roll(c); return c; },
  roll(c) { const q = c.roll, on = chance(q.p); if (on) { let k = Math.random() * q.L.reduce((a, b) => a + b[1], 0), id = q.L[0][0]; for (const [i, w] of q.L) if ((k -= w) <= 0) { id = i; break; } c.look = id; } c.L = null; setCont(c, on); c.mesh.visible = on; },
  // лавки: снаряжение, оружие, аптеки держат кусты, магазины и отель канистры, кафе и то и другое; за запертой дверью лучше и чаще
  shopSpots(s, look, o) {
    const b = ['tools', 'gun', 'pharm'].includes(look), r = ['shop', 'hotel'].includes(look), f = look === 'cafe'; if (!b && !r && !f) return; this.put(s, 6.3, 9.5, .35, b ? this.B : this.R); if (!b) this.put(s, 5.6, 9.6, .3, this.R); this.put(s, 2.5, 11.2, .4, b || f ? this.B : this.R); if (o.rk) { this.put(s, 3.9, 11.1, .75, b ? this.QB : this.QR); }
  },
  spots() { // отдельные здания
    const at = (id, L) => { const v = V_(id); if (v) for (const [u, w, p, l] of L) this.put(v.s, u, w, p, l); };
    at('gun', [[6.2, 9, .35, this.B], [2.4, 10.3, .75, this.QB]]); for (const g of ['gas', 'gas2']) at(g, [[-5.4, 6.3, .4, this.R], [4.6, 7.6, .7, this.QR], [2.7, 9.5, .35, this.B]]); at('hot', [[11.6, 18.4, .7, this.QB], [10, 23.2, .5, this.QB], [12.3, 10.2, .35, this.R]]); at('vil3', [[.9, 15.8, .7, [['bushL', 1]]]]); at('dock', [[1.4, 17.4, .6, this.C], [-1.4, 17.4, .6, this.C], [3.4, 17.6, .4, this.C]]);
  },
  /* откуда станок берёт сырьё: руки, багажник рядом, тайник */
  src(L) { for (const id of L) { if (G.carry && G.carry.id === id) return { id, w: 'в руках', take: () => { G.carry = null; carryMesh(); } }; const c = G.cars.find(c => dist2(c, player) < 26 && c.trunk.some(i => i.id === id)); if (c) return { id, w: 'в багажнике', take: () => c.trunk.splice(c.trunk.findIndex(i => i.id === id), 1) }; if (S.stash.some(i => i.id === id)) return { id, w: 'в тайнике', take: () => S.stash.splice(S.stash.findIndex(i => i.id === id), 1) }; } return null; },
  grow() { S.m.grow = { t0: Date.now(), T: Math.round(MACH.grow.T * TK.grow()), out: Array(TQ.grow()).fill('harv') }; },
  rows(k, M, R, again) {
    const q = this.src(M.raw), wh = { grow: 'Кусты бывают в аптеках, снаряжении, оружейных, кафе и отеле', lab: 'Канистры бывают в магазинах, на заправках, в кафе и отелях', contra: 'Продают контрабандисты, торговый центр и Кирза у мотеля. Бывает в порту' }[k], T = String(Math.round(M.T * TK[k]() / 6) / 10).replace('.', ',');
    R.push([q ? { grow: 'Посадить: ', lab: 'Залить: ', contra: 'Перепаковать: ' }[k] + ITEM[q.id][0].toLowerCase() : 'Нужен ' + M.rn, q ? `Лежит ${q.w}. Готово через ${T} мин` : wh + '. Привези в руках или в багажнике', () => { q.take(); if (k === 'grow') { S.bush = q.id; this.grow(); } else { S.m[k] = { t0: Date.now(), T: Math.round(M.T * TK[k]()), out: Array(TQ[k]() + (q.id === 'reagQ' ? 1 : 0)).fill(M.out) }; } S.st.raw = 1; save(); again(); }, !q].map((x, i) => i === 0 && !q && k === 'lab' ? 'Нужна канистра реагентов' : x));
    if (!q) { const v = WAY.raw(M.raw); if (v) R.push(['Показать, где взять', v.name, () => WAY.venue(v)]); }
  },
  better(R, again) { const o = MACH.grow.raw, i = S.bush ? o.indexOf(S.bush) : 9, q = this.src(o.slice(0, Math.min(3, i))); if (S.bush) R.push([ITEM[S.bush][0], `Растёт заново сам. Мешков за раз: ${TQ.grow()}`, null]); if (q) R.push(['Посадить вместо него: ' + ITEM[q.id][0].toLowerCase(), 'Даёт больше мешков. Рост начнётся сначала', () => { q.take(); S.bush = q.id; this.grow(); save(); again(); }]); },
  stash(R, back) { // крупный груз в тайнике
    const full = S.stash.length >= STCAP(); if (G.carry) R.push(['Поставить в тайник: ' + ITEM[G.carry.id][0].toLowerCase(), 'Станки берут сырьё и отсюда', () => { S.stash.push(G.carry); G.carry = null; carryMesh(); save(); back(); }, full]);
    const cs = G.cars.filter(c => c.trunk.length && dist2(c, player) < 26), n = cs.reduce((a, c) => a + c.trunk.length, 0); if (n) R.push(['Разгрузить машину в тайник', `Вещей в багажнике: ${n}`, () => { for (const c of cs) while (c.trunk.length && S.stash.length < STCAP()) S.stash.push(c.trunk.pop()); save(); back(); }, full]);
    if (!G.carry) for (const id of [...new Set(S.stash.filter(i => ITEM[i.id][4]).map(i => i.id))]) R.push([`${ITEM[id][0]} × ${S.stash.filter(i => i.id === id).length}`, 'Взять в руки', () => { G.carry = S.stash.splice(S.stash.findIndex(i => i.id === id), 1)[0]; carryMesh(); save(); }]);
  },
  shop(R, k, again) { const c = Math.round(this.P * k / 50) * 50, have = G.pocket + (player.z < -285 ? S.dirty : 0); R.push(['Купить контрабандный груз', `${money(c)}. ${G.carry ? 'Сначала освободи руки' : have < c ? 'Не хватает наличных: ' + money(c - have) : 'Для верстака на участке, выдают в руки'}`, () => { if (player.z < -285) payDirty(c); else G.pocket -= c; G.carry = { id: 'contr', v: ITEM.contr[1] }; carryMesh(); snd.coin(); save(); }, !!G.carry || have < c]); void again; }
};
{
  const b0 = buildVenues; buildVenues = () => { b0(); GOODS.spots(); }; // eslint-disable-line no-func-assign
  const r0 = restock; restock = v => { r0(v); for (const c of v.conts) if (c.roll) GOODS.roll(c); else if (c.kind === 'crate') c.mesh.visible = true; }; // eslint-disable-line no-func-assign
  const i0 = cityIn; cityIn = () => { i0(); for (const v of W.venues) if (!v.robbed) for (const c of v.conts) if (c.roll) GOODS.roll(c); }; // eslint-disable-line no-func-assign
  const h0 = buildHub; buildHub = () => { h0(); hubNpc('kirza', 'Кирза', { skin: '#c08256', shirt: '#5d4a3a', pants: '#2b2b30', hair: '#1c1412', stubble: 1, hat: 'cap', hatc: '#4a3626' }, -72, -312.2, 0, null, () => ({ t: 'Купить груз', s: 'Кирза, контрабанда', f: () => GOODS.menu() })); }; // eslint-disable-line no-func-assign
  GOODS.menu = () => { chatTo('kirza'); const R = []; GOODS.shop(R, 1); UI.menu('Кирза', '«Что в ящиках, не спрашивай. Перепакуешь на верстаке, контрабандист в городе возьмёт впятеро дороже.»', R); };
  // руки одни: с грузом оружие убрано, достал ствол и груз на земле
  const c0 = carryMesh; carryMesh = () => { c0(); if (G.carry) { if (!player.wc) player.wc = player.w0 || player.w; if (player.w !== 'fist') player.arm('fist'); player.w0 = 'fist'; } else if (player.wc) { const w = player.wc; player.wc = null; if (!player.dead) { player.arm(w); player.w0 = w; } } }; // eslint-disable-line no-func-assign
  const e0 = equip; equip = g => { if (G.carry && !player.car && G.role !== 'cop') { dropCrate(); toast('Груз на земле: руки заняты оружием'); } e0(g); }; // eslint-disable-line no-func-assign
  const l0 = SHELF.loot; SHELF.loot = function (v) { const L = l0.call(this, v), k = [...new Set(v.conts.filter(c => c.roll).map(c => /^bush/.test(c.roll.L[0][0]) ? 'bush' : c.roll.L[0][0] === 'contr' ? 'contr' : 'reag'))]; return [...k, ...L].slice(0, 5); };
}
// прежнее сырьё с рынка превращается в настоящий груз в тайнике
if (S.raw) { for (const [a, b] of [['seed', 'bush'], ['reag', 'reag'], ['kit', 'contr']]) for (let n = S.raw[a] || 0; n > 0; n--) S.stash.push({ id: b, v: ITEM[b][1] }); S.raw = {}; if (S.m.grow && !S.bush) S.bush = 'bush'; }
