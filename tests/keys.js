// Одновременные клавиши: настоящие нажатия и касания, игра идёт сама
const { open, help } = require('./lib');
(async () => {
  let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log(v ? 'да ' : 'НЕТ', n, x === undefined ? '' : JSON.stringify(x)); };
  const pc = async () => {
    const { b, p } = await open({ viewport: { width: 640, height: 360 } }); await p.play(); await help(p);
    await p.evaluate(() => { G.peds.slice().forEach(q => q !== player && q.remove()); window.reset = () => { KB.clear(); KB.drop(); player.duck = false; player.vy = 0; MOVE.sl = 0; tp(-42, -330, 0); run(.6); }; });
    const K = p.keyboard, st = f => p.evaluate(f), seq = async (...L) => { for (const k of L) await (k[0] === '-' ? K.up(k.slice(1)) : K.down(k)); };
    const io = () => st(() => { pollInput(); return [inp.x, inp.y, inp.run, inp.space]; }), eq = (a, c) => JSON.stringify(a) === JSON.stringify(c);
    await seq('KeyW', 'KeyD', 'ShiftLeft', 'Space'); let r = await io(); ok('W+D+Shift+Пробел вместе', eq(r, [1, 1, true, true]), r);
    await seq('-KeyD'); r = await io(); ok('D отпущена, остальные держатся', eq(r, [0, 1, true, true]), r);
    await seq('KeyS'); r = await io(); ok('W и S: последняя главнее', r[1] === -1, r); await seq('-KeyS'); r = await io(); ok('S отпущена, снова вперёд', r[1] === 1, r);
    await seq('KeyA', 'KeyD'); r = await io(); ok('A и D: последняя главнее', r[0] === 1, r); await seq('ArrowUp', '-KeyW'); r = await io(); ok('W отпущена, стрелка держит ход', r[1] === 1, r);
    await seq('-ArrowUp', '-KeyA', '-KeyD', '-ShiftLeft', '-Space'); r = await io(); ok('всё отпущено', eq(r, [0, 0, false, false]), r);
    // на ходу: каждое действие при зажатых W и Shift
    const go = async (n, key, f, v) => { await st(() => { reset(); }); await seq('KeyW', 'ShiftLeft'); await st(() => run(.6)); await K.press(key); const a = await st(f); ok(n, v(a), a); await seq('-KeyW', '-ShiftLeft'); };
    await go('бег и прыжок', 'Space', () => { run(.1); return [player.vy !== 0, +player.sp.toFixed(1)]; }, a => a[0] && a[1] > 3);
    await go('бег и подкат', 'KeyC', () => { run(.1); return [MOVE.sl, player.sp, player.vy, player.y, player.duck]; }, a => a[0] > 0);
    await go('бег и смена оружия', 'Digit2', () => { const w = player.w; run(.2); const a = [w, player.w]; equip('fist'); return a; }, a => a[1] === 'pistol');
    await go('бег и маска', 'KeyF', () => { const c = G.crim; run(.1); const n = G.crim; if (n !== c) G.crim = c; return [c, n, LOG.slice(-1)]; }, a => a[0] !== a[1] || a[2].length > 0);
    await st(() => reset()); await K.press('KeyC'); await st(() => run(.2)); const d0 = await st(() => player.duck); await seq('ShiftLeft', 'KeyW'); r = await st(() => { run(.8); return [player.duck, +player.sp.toFixed(1)]; }); ok('из приседа Shift+W поднимает и бежит', d0 && !r[0] && r[1] > 3.5, r); await seq('-ShiftLeft', '-KeyW');
    // щелчок короче кадра
    r = await st(() => { reset(); tp(-42, -200, 0); equip('pistol'); player.mag.pistol = 12; run(.6); inp.fire = true; KB.tap = performance.now(); inp.fire = false; run(.2); const a = 12 - player.mag.pistol; run(1); return [a, 12 - player.mag.pistol]; }); ok('щелчок между кадрами: ровно один выстрел', r[0] === 1 && r[1] === 1, r);
    // сочетания с Ctrl и Alt не уходят браузеру
    await st(() => { window.PD = []; addEventListener('keydown', e => PD.push([e.code, e.defaultPrevented])); });
    await seq('ControlLeft'); for (const k of ['KeyR', 'KeyF', 'KeyS', 'KeyD', 'KeyE', 'KeyG']) await K.press(k); await seq('-ControlLeft', 'AltLeft', '-AltLeft'); r = await st(() => PD.filter(q => !q[1] && q[0] !== 'ControlLeft')); ok('Ctrl с буквами и Alt остаются в игре', !r.length, r);
    // потерянное отпускание Shift
    await st(() => { reset(); dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', shiftKey: true })); }); await seq('KeyW'); r = await io(); ok('залипший Shift снимается', r[2] === false && r[1] === 1, r); await seq('-KeyW');
    // нажатое в окне не срабатывает после закрытия
    r = await st(() => { reset(); UI.pause(1); run(.1); return !!G.menu; }); await K.press('Space'); await K.press('KeyF'); r = await st(() => { const c = G.crim; UI.close(); run(.1); return [player.vy, c === G.crim]; }); ok('нажатия в меню не копятся', r[0] === 0 && r[1], r);
    // за рулём: газ, поворот и ручник вместе, потом выход без лишнего прыжка
    await st(() => { reset(); const c = new Car('sedan', player.x + 2, player.z, 0, { own2: 1 }); window.CR = c; run(.2); }); await K.press('KeyG'); r = await st(() => { run(.5); return !!player.car; }); ok('сел в машину', r); await seq('KeyW', 'KeyD', 'Space'); r = await st(() => { run(.1); const c = player.car; return c && [c.thr, c.st, c.hb]; }); ok('газ, руль и ручник вместе', eq(r, [1, 1, true]), r); await seq('-KeyW', '-KeyD', '-Space');
    ok('ошибок нет', !p.errs.length, p.errs); await b.close();
  };
  const ph = async () => {
    const { b, p } = await open({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); await p.play(); await help(p); const c = await p.context().newCDPSession(p);
    await p.evaluate(() => { tp(-42, -330, 0); run(.2); view(1 / 60); window.N = {}; for (const id of ['a1', 'weap']) { const e = document.getElementById(id), f = e.onclick; e.hidden = false; e.onclick = v => { N[id] = (N[id] || 0) + 1; f(v); }; } });
    const box = await p.evaluate(() => { const r = document.getElementById('weap').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), T = (type, L) => c.send('Input.dispatchTouchEvent', { type, touchPoints: L.map(([x, y, id]) => ({ x, y, id })) });
    await T('touchStart', [[120, 250, 0]]); await T('touchMove', [[120, 200, 0]]); await T('touchStart', [[120, 200, 0], [...box, 1]]); const ty = await p.evaluate(() => inp.ty); await T('touchEnd', []); await p.waitForTimeout(450);
    let r = [await p.evaluate(() => N.weap), ty]; ok('телефон: кнопка вторым пальцем при зажатом джойстике', r[0] === 1 && r[1] > .8, r);
    await p.touchscreen.tap(...box); await p.waitForTimeout(100); r = await p.evaluate(() => N.weap); ok('телефон: одиночное касание считается один раз', r === 2, r); ok('телефон: ошибок нет', !p.errs.length, p.errs); await b.close();
  };
  await Promise.all([pc(), ph()]); console.log(bad ? 'не прошло ' + bad : 'всё прошло', 'ошибок 0'); process.exit(bad ? 1 : 0);
})();
