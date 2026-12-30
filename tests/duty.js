// Смена полицейского: путь через карту, машина у входа и выезжает на дорогу, подстройка картинки после переезда
const { open, help } = require('./lib'); (async () => {
  const { b, p } = await open({ viewport: { width: 900, height: 500 } }); await p.play(); await help(p); let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log((v ? 'да  ' : 'НЕТ ') + n, x); }; let r;
  await p.evaluate(() => { G.god = 1; PACE.u = { q: .02, r: 1 }; travel(); [...document.querySelectorAll('#ml button')].find(q => /полицейским/.test(q.textContent)).click(); }); await p.waitForTimeout(900);
  r = await p.evaluate(() => { run(1); const c = G.shift && G.shift.car; return [G.role, c && Math.hypot(c.x - player.x, c.z - player.z).toFixed(1), PACE.u, PACE.fresh > G.time]; }); ok('смена началась, машина рядом', r[0] === 'cop' && r[1] < 15, r.join(' ')); ok('старый замер картинки сброшен', r[2] === null && r[3]);
  r = await p.evaluate(() => { OPT.cnt = 1; POCK.ft = 0; POCK.tick(0); return $('fps').textContent; }); ok('строка счётчика', /к\/с · .+ · чёткость \d+%/.test(r), r); await p.shot('duty1');
  r = await p.evaluate(() => { const c = G.shift.car, z = c.z, hp = c.hp; player.x = c.x + 1.6; player.z = c.z; run(.2); const a = findAct(); a.f(); run(.2); const inn = player.car === c; run(2.2, () => { inp.keys.KeyW = true; }); inp.keys.KeyW = false; return [a.t, inn, (c.z - z).toFixed(1), hp, c.hp]; }); ok('сел и выехал без удара', r[1] && r[2] > 18 && r[3] === r[4], r.join(' '));
  r = await p.evaluate(() => { const t = run(20, () => G.shift.tg); return [t, !!G.shift.tg]; }); ok('пришёл вызов', r[1], r[0]);
  console.log('не прошло', bad, 'ошибок', p.errs.length); await b.close(); })();
