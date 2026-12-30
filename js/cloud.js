'use strict';
/* Перенос игры между устройствами: сжатый код текстом и, если страница открыта под аккаунтом Claude, личное облако.
   Код: PH1.<сумма>.<данные>, z сжат deflate, j без сжатия. Облако: документ data/users/<id>/port, виден только хозяину */
const MOVEIT = {
  db: null, ref: null, cloud: null, busy: 0, sent: 0, st: '',
  sum(t) { let h = 7; for (let i = 0; i < t.length; i++) h = Math.imul(h, 31) + t.charCodeAt(i) | 0; return (h >>> 0).toString(36); },
  b64(u) { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  un64(t) { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; },
  async pipe(u, T) { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer()); },
  async pack(s) { const u = new TextEncoder().encode(JSON.stringify(s)); let k = 'j', d = u; if (window.CompressionStream) try { d = await this.pipe(u, CompressionStream); k = 'z'; } catch (e) { d = u; } const t = k + this.b64(d); return `PH1.${this.sum(t)}.${t}`; },
  async open(code) { // код могли вставить с пробелами и переносами из мессенджера
    const m = String(code).replace(/\s+/g, '').match(/PH1\.([0-9a-z]+)\.([zj])([\w-]+)/); if (!m) throw new Error('Это не код игры. Он начинается с PH1.'); if (this.sum(m[2] + m[3]) !== m[1]) throw new Error('Код скопирован не целиком. Скопируй его ещё раз'); let u = this.un64(m[3]); if (m[2] === 'z') { if (!window.DecompressionStream) throw new Error('Этот браузер слишком старый для кода. Обнови систему'); u = await this.pipe(u, DecompressionStream); }
    const s = JSON.parse(new TextDecoder().decode(u)); if (!s || typeof s !== 'object' || !(s.v >= 3) || !Array.isArray(s.guns) || !s.st) throw new Error('В коде нет сохранения этой игры'); return s;
  },
  // что переносим: свежая запись, а если сейчас сохранить нельзя, последняя удачная
  cur() { if (G.on) SAVE.put(); return store.get('save', null); },
  /* ---------- облако ---------- */
  async link() {
    if (this.ref) return true; if (!window.claude || !window.claude.use) return false; try { const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); const id = db && user && await user.id(); if (!id) return false; this.ref = db.doc('data/users/' + id + '/port'); return true; } catch (e) { return false; }
  },
  async peek() { if (!await this.link()) return null; const q = await this.ref.get(); return this.cloud = q.exists ? q.data() : null; },
  async push(quiet) {
    if (this.busy) return false; const s = this.cur(); if (!s) { if (!quiet) toast('Сохранять пока нечего', 'hot'); return false; } this.busy = 1; try { if (!await this.link()) throw new Error('нет облака'); const code = await this.pack(s); await this.ref.set({ code, seen: s.seen || Date.now(), line: SAVE.line(s) }); this.cloud = { code, seen: s.seen, line: SAVE.line(s) }; this.sent = s.seen; if (!quiet) toast('Игра в облаке. Открой её на другом устройстве', 'good'); return true; } catch (e) { if (!quiet) toast('Облако не ответило. Перенеси игру кодом', 'hot'); return false; } finally { this.busy = 0; }
  },
  // включённая синхронизация: раз в две минуты и при уходе со страницы
  tick() { if (OPT.cloud && G.on && SAVE.at && Date.now() - (this.lt || 0) > 120000) { this.lt = Date.now(); if (SAVE.at !== this.sent) this.push(1); } },
  async start() { if (!OPT.cloud) return; try { const c = await this.peek(), me = store.get('save', null); if (c && !G.on && (!me || c.seen > (me.seen || 0) + 5000)) { const e = $('sinfo'), b = document.createElement('button'); b.className = 'lnk'; b.id = 'bCloud'; b.textContent = 'Продолжить с другого устройства. ' + c.line; b.onclick = () => this.take(c.code); e.after(b); } } catch (e) { void e; } },
  async take(code) { try { SAVE.load(await this.open(code)); } catch (e) { this.st = e.message || 'Код не подошёл'; toast(this.st, 'hot'); this.enter(code); } },
  /* ---------- окна ---------- */
  back: null,
  menu(back) {
    if (back !== undefined) this.back = back; const can = !!(window.claude && window.claude.use), has = !!store.get('save'), R = []; if (can) R.push(['Отправить в облако', 'Потом открой игру на другом устройстве под тем же аккаунтом и нажми «Забрать из облака»', () => { toast('Отправляю…'); this.push().then(ok => { if (ok) { OPT.cloud = 1; store.set('opt', OPT); } }); }, !has && !G.on], ['Забрать из облака', this.cloud ? this.cloud.line : 'Текущая игра на этом устройстве заменится', () => this.fetch()], ['Отправлять автоматически', OPT.cloud ? 'Включено: раз в две минуты' : 'Выключено', () => { OPT.cloud = OPT.cloud ? 0 : 1; store.set('opt', OPT); this.menu(); }]);
    R.push(['Показать код', 'Скопируй и перешли себе любым мессенджером', () => this.show(), !has && !G.on], ['Ввести код', 'С другого устройства', () => this.enter()], ['Назад', '', () => SAVE.menu(this.back)]); UI.menu('Перенос игры', can ? 'Через облако проще. Код пригодится, если облако недоступно.' : 'Скопируй код на одном устройстве и вставь на другом.', R);
  },
  async fetch() { UI.menu('Облако', 'Ищу сохранение…', [['Назад', '', () => this.menu()]]); let c = null, no = 0; try { c = await this.peek(); if (!this.ref) no = 1; } catch (e) { no = 1; } if (!G.menu || $('mt').textContent !== 'Облако') return; if (no || !c) UI.menu('Облако', no ? 'Облако сейчас недоступно. Перенеси игру кодом.' : 'В облаке пока пусто. На другом устройстве открой «Сохранения», «Перенести» и «Отправить в облако».', [['Назад', '', () => this.menu()]]); else UI.menu('Забрать игру?', c.line, [['Загрузить', 'Игра на этом устройстве заменится. Ячейки останутся', () => { OPT.cloud = 1; store.set('opt', OPT); this.take(c.code); }], ['Назад', '', () => this.menu()]]); },
  field(v, ro) { const t = document.createElement('textarea'); t.id = 'code'; t.value = v; t.readOnly = ro; t.rows = 5; t.spellcheck = false; t.autocapitalize = 'off'; t.setAttribute('autocomplete', 'off'); t.setAttribute('aria-label', 'Код игры'); for (const k of ['keydown', 'keyup', 'keypress']) t.addEventListener(k, e => { if (e.code !== 'Escape') e.stopPropagation(); }); $('ml').prepend(t); return t; },
  async show() {
    const s = this.cur(); if (!s) return; const code = await this.pack(s); UI.menu('Код игры', `${SAVE.line(s)}. На другом устройстве: «Загрузить», «Перенести», «Ввести код».`, []); const t = this.field(code, true), b = document.createElement('button'); b.innerHTML = '<span><b>Скопировать</b></span>'; b.onclick = () => { const done = ok => { b.querySelector('b').textContent = ok ? 'Скопировано' : 'Выдели код и скопируй вручную'; }; t.focus(); t.select(); t.setSelectionRange(0, code.length); let old = false; try { old = document.execCommand('copy'); } catch (e) { old = false; } if (old) done(true); else if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => done(true), () => done(false)); else done(false); }; const n = document.createElement('button'); n.innerHTML = '<span><b>Назад</b></span>'; n.onclick = () => this.menu(); $('ml').append(b, n);
  },
  enter(old) {
    UI.menu('Ввести код', this.st || 'Вставь код целиком. Игра на этом устройстве заменится, ячейки останутся.', []); this.st = ''; const t = this.field(old || '', false), b = document.createElement('button'); b.innerHTML = '<span><b>Загрузить</b></span>'; b.onclick = () => { snd.ui(); this.take(t.value); }; const n = document.createElement('button'); n.innerHTML = '<span><b>Назад</b></span>'; n.onclick = () => this.menu(); $('ml').append(b, n); if (!TOUCH) t.focus();
  }
};
addEventListener('load', () => MOVEIT.start()); document.addEventListener('visibilitychange', () => { if (document.hidden && OPT.cloud && G.on && SAVE.at !== MOVEIT.sent) MOVEIT.push(1); });
{ const n0 = SAVE.now; SAVE.now = function () { const r = n0.call(this); if (r && OPT.cloud) MOVEIT.push(1); return r; }; const t0 = SAVE.tick; SAVE.tick = function () { t0.call(this); MOVEIT.tick(); }; }
