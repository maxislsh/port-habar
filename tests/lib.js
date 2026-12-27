// Общее для тестов: страница без сети, шаги игры вручную. Нужны three r128 (/tmp/t/package/build) и playwright
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const three = fs.readFileSync(process.env.THREE_JS || '/tmp/t/package/build/three.min.js');
exports.open = async (o = {}, save) => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), c = await b.newContext(Object.assign({ viewport: { width: 1120, height: 630 } }, o)), p = await c.newPage(); p.errs = [];
  const log = t => { if (p.errs.length < 12) console.log(t); p.errs.push(t); }; p.on('pageerror', e => log('PAGEERR ' + e.message + (e.stack || '').split('\n').slice(1, 4).join('|'))); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|Failed to load resource/.test(m.text())) log('CON ' + m.text().slice(0, 700)); });
  await p.addInitScript(s => { window.INSTANT = 1; window.STOP = true; if (s && !localStorage.getItem('habar-save')) localStorage.setItem('habar-save', JSON.stringify(s)); }, save === 0 ? null : save || { v: 3, esc: 1, met: 1, acc: 1, plot: 1, debt: 0, job: 11, guns: ['fist', 'pistol'], ammo: { n: 60 }, mag: { pistol: 12 } });
  await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.host === 'cdnjs.cloudflare.com') return r.fulfill({ body: three, contentType: 'text/javascript' }); if (u.host === 'g.test') { const f = path.join(root, u.pathname === '/' ? 'index.html' : u.pathname); return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' }[path.extname(f)] }) : r.fulfill({ status: 404, body: '' }); } return /fonts\./.test(u.host) ? r.continue().catch(() => r.abort()) : r.abort(); });
  await p.goto('http://g.test/'); const t0 = Date.now(); while (!(await p.evaluate('!!window.READY'))) { if (Date.now() - t0 > 60000 || await p.evaluate(() => /Обнови страницу/.test(document.getElementById('sinfo').textContent))) { console.log('НЕ ЗАГРУЗИЛАСЬ', await p.evaluate(() => document.getElementById('sinfo').textContent)); process.exit(1); } await p.waitForTimeout(150); }
  console.log('загрузка', Date.now() - t0, 'мс'); p.play = () => p.evaluate(() => { begin(); });
  p.sim = (s, f, dt = 1 / 30) => p.evaluate(([s, f, dt]) => { const g = f && eval(f), n = Math.round(s / dt); for (let i = 0; i < n; i++) { g && g(i * dt); step(dt); camStep(dt); } view(1 / 60); }, [s, f, dt]);
  p.shot = async n => { await p.evaluate(() => { view(.4); draw(); }); await p.screenshot({ path: `/tmp/t/${n}.jpg`, type: 'jpeg', quality: 82, timeout: 120000 }); }; return { b, p };
};
// помощники внутри страницы: tp, face, use(по подписи), walk(пешком клавишами по пути NAV)
exports.help = p => p.evaluate(() => {
  window.LOG = []; const t0 = toast, b0 = big; toast = (t, c) => { LOG.push('· ' + t); t0(t, c); }; big = (a, b) => { LOG.push('# ' + a + ' | ' + (b || '')); b0(a, b); };
  window.run = (s, f) => { for (let i = 0; i < s * 30; i++) { if (f && f(i / 30)) return i / 30; step(1 / 30); camStep(1 / 30); } return s; };
  window.tp = (x, z, h) => { player.x = x; player.z = z; player.y = floorAt(x, z, 2); player.vx = player.vz = 0; if (h !== undefined) player.h = player.camh = CAMR.yaw = h; run(.1); };
  window.use = (re, alt) => { const a = findAct(); if (!a) return 'нет действия'; const q = alt ? a.alt : a; if (!q || re && !re.test(q.t)) return 'не то: ' + a.t; q.f(); run(35, () => !G.act); return q.t; };
  window.at = o => { const fx = o.fx ?? o.x, fz = o.fz ?? o.z; tp(fx, fz, Math.atan2(o.x - fx, o.z - fz)); };
  window.ven = id => W.venues.find(v => v.id === id); window.shutMenu = () => { if (G.menu) $('mx').click(); };
  window.walk = (x, z, T = 60) => { let L = NAV.find(player.x, player.z, x, z, 400000); if (!L || !L.length) return 'нет пути'; let i = 0, st = 0, lx = player.x, lz = player.z; const t = run(T, () => { const q = L[i]; if (!q) return true; const px = q.x ?? q[0], pz = q.z ?? q[1], d = Math.hypot(px - player.x, pz - player.z); if (d < .5) { i++; return i >= L.length; } CAMR.yaw = Math.atan2(px - player.x, pz - player.z); inp.keys.KeyW = true; inp.keys.ShiftLeft = true; }); inp.keys.KeyW = inp.keys.ShiftLeft = false; return +t.toFixed(1) + 'с, осталось ' + Math.hypot(player.x - x, player.z - z).toFixed(1) + ' м'; };
});
