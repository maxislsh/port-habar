// Первое ограбление по шагам и разбор после неудачи, новичок без оружия
const { open, help } = require('./lib'); (async () => {
  const { b, p } = await open({ viewport: { width: 900, height: 500 } }, { v: 3, esc: 1, met: 1, guns: ['fist'], ammo: { n: 0 }, mag: {}, job: 3, debt: 15000 }); await p.play(); await help(p); let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log((v ? 'да  ' : 'НЕТ ') + n, typeof x === 'string' ? x : JSON.stringify(x)); }, e = f => p.evaluate(f); let r;
  const od = () => e(() => { run(.1); view(1 / 60); const t = UI.target(); return [$('objt').textContent, $('objd').textContent, t ? [t.x | 0, t.z | 0] : null]; });
  await e(() => { S.job = JOBS.findIndex(j => j.t.startsWith('Зайди в')); const v = ven('s24'); tp(v.fx, v.fz - 40); }); r = await od(); ok('издалека обычное задание', !/Шаг/.test(r[1]), r);
  await e(() => { const v = ven('s24'); tp(v.fx, v.fz - 2); }); r = await od(); ok('шаг 1, маска и щиток', /Шаг 1.*щиток/.test(r[1]), r); await p.shot('fi1');
  await e(() => { const v = ven('s24'); setMask(true); tp(v.fuse.x, v.fuse.z + .8); run(.2); window.A = findAct()?.t; v.cut = 150; tp(v.fx, v.fz - 1.5); }); r = await od(); ok('шаг 2, внутрь', /Шаг 2.*внутрь/.test(r[1]), r);
  await e(() => { const v = ven('s24'), k = v.conts.find(c => c.kind === 'reg'); const c = v.ppl.find(q => q.role === 'clerk'); c.tied = 1; at(k); }); r = await od(); ok('шаг 3, касса', /Шаг 3.*касс/.test(r[1]), r); await p.shot('fi2');
  await e(() => { const v = ven('s24'); takeCont(v.conts.find(c => c.kind === 'reg')); }); r = await od(); ok('шаг 4, полки', /Шаг 4/.test(r[1]), r);
  await e(() => { const v = ven('s24'); G.haul = 2990; raise(v, 'Продавец нажал кнопку', 1); G.haul = 3100; S.job = 5; }); r = await e(() => { const s = FIRST.step(); return [s[0], s[1], !!s[2]]; }); ok('шаг 5, уходить', r[0] === 5 && r[2], r);
  r = await e(() => { G.god = 0; hurtPlayer(999, { role: 'guard', x: player.x + 2, z: player.z }); run(5); return [player.z | 0, !!FIRST.pend]; }); await p.waitForTimeout(700); r = await e(() => { run(3); return [G.menu, $('mt').textContent, $('ml').textContent]; }); ok('разбор после смерти', r[0] === 1 && /Что пошло/.test(r[1]) && /охранник/.test(r[2]) && /кнопку/.test(r[2]), r); await p.shot('fi3');
  r = await e(() => { shutMenu(); OPT.deb = 5; FIRST.note('dead'); return FIRST.pend; }); ok('пять раз и хватит', r === null);
  console.log('не прошло', bad, 'ошибок', p.errs.length); await b.close(); })();
