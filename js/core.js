'use strict';
/* Порт-Хабар: общие помощники, ввод, звук */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;
function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// цвета задаём как в CSS, а освещение считается в линейном пространстве
const col = h => new THREE.Color(h).convertSRGBToLinear();
const $ = id => document.getElementById(id);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window && !matchMedia('(pointer:fine)').matches;

const store = {
  get(k, d) { try { const v = localStorage.getItem('habar-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('habar-' + k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem('habar-' + k); } catch (e) { } }
};
const OPT = Object.assign({ hi: true, sound: true, music: true, sens: 1 }, store.get('opt', {})); if (!OPT.g2) { OPT.g2 = 1; OPT.hi = true; } // новая графика: один раз включаем красивый режим

/* ---------- ввод ---------- */
const inp = { x: 0, y: 0, run: false, space: false, fire: false, aim: false, dx: 0, dy: 0, keys: {}, hits: {}, wheel: 0, lookT: 0, tx: 0, ty: 0, tGas: false, tBrake: false, tHand: false, tFire: false };
const hit = k => { if (inp.hits[k]) { inp.hits[k] = false; return true; } return false; };
const GAMEKEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
/* KB помнит каждую нажатую клавишу отдельно, поэтому сочетания не мешают друг другу.
   m: свои клавиши (нажатая в ту, которую ждёт игра), d: что сейчас зажато, q: порядок нажатий */
const KB = {
  m: {}, d: {}, q: {}, n: 0, tap: -1,
  c(e) { const k = e.code; return k in this.m ? this.m[k] : k; },
  down(e) { const c = this.c(e); if (!c) return; if (!e.repeat) { inp.hits[c] = true; this.q[c] = ++this.n; } this.d[e.code] = c; inp.keys[c] = true; },
  up(code) { const c = this.d[code]; if (!c) return; delete this.d[code]; inp.keys[c] = Object.values(this.d).includes(c); },
  // отпускание Shift Windows иногда не присылает: сверяемся с самим событием
  mods(e) { if (!e.shiftKey) { this.up('ShiftLeft'); this.up('ShiftRight'); } if (!e.ctrlKey) { this.up('ControlLeft'); this.up('ControlRight'); } },
  // зажаты обе стороны сразу: слушаемся той, что нажата последней
  axis(P, N) { const k = inp.keys, f = L => L.reduce((a, c) => k[c] ? Math.max(a, this.q[c] || 0) : a, -1), a = f(P), b = f(N); return a === b ? 0 : a > b ? 1 : -1; },
  // Shift нажат позже приседания: пора встать и бежать
  stand() { const q = this.q, m = (...L) => Math.max(...L.map(c => q[c] || 0)); return m('ShiftLeft', 'ShiftRight') > m('KeyC', 'ControlLeft'); },
  clear() { this.d = {}; inp.keys = {}; inp.fire = inp.aim = false; this.tap = -1; },
  // нажатия, сделанные в окне или за рулём, не должны срабатывать потом
  drop(L) { if (!L) { inp.hits = {}; this.tap = -1; return; } for (const c in inp.hits) if (L.test(c)) inp.hits[c] = false; }
};
const playing = () => typeof G !== 'undefined' && G.on && !G.menu && !G.map;
addEventListener('keydown', e => {
  const on = playing(), el = document.activeElement, tag = el?.tagName || '';
  // Alt уводит фокус в меню браузера, Ctrl с буквой вызывает его команды: в игре им не место
  if (on ? GAMEKEYS.has(e.code) || e.ctrlKey || e.altKey || /^(Alt|F10)/.test(e.code) : GAMEKEYS.has(e.code) && !/BUTTON|INPUT/.test(tag)) e.preventDefault();
  if (on && tag === 'BUTTON') el.blur();
  if (!/^(Shift|Control)/.test(e.code)) KB.mods(e); KB.down(e);
});
addEventListener('keyup', e => { if (e.code === 'AltLeft' && playing()) e.preventDefault(); KB.up(e.code); });
addEventListener('blur', () => KB.clear());
// Ctrl+W страница отменить не может, но может переспросить
addEventListener('beforeunload', e => { if (playing() && (inp.keys.ControlLeft || inp.keys.ControlRight)) { e.preventDefault(); e.returnValue = ''; } });
function pollInput() {
  const k = inp.keys;
  inp.x = clamp(KB.axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']) + inp.tx, -1, 1);
  inp.y = clamp(KB.axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']) + inp.ty, -1, 1);
  inp.run = !!(k.ShiftLeft || k.ShiftRight) || Math.hypot(inp.tx, inp.ty) > .85;
  inp.space = !!k.Space || inp.tHand;
}

/* ---------- звук: всё синтезируется, файлов нет ---------- */
const snd = {
  ctx: null, noiseBuf: null, 
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = OPT.sound ? .8 : 0;
    const comp = c.createDynamicsCompressor(); this.master.connect(comp); comp.connect(c.destination);
    const b = this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // громкость порознь: эффекты и музыка
    this.sfx = c.createGain(); this.sfx.gain.value = OPT.vs ?? 1; this.sfx.connect(this.master); this.musV = c.createGain(); this.musV.gain.value = OPT.vm ?? 1; this.musV.connect(this.master);
    // двигатель
    this.eng = c.createGain(); this.eng.gain.value = 0;
    const lp = this.engLP = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    this.o1 = c.createOscillator(); this.o1.type = 'sawtooth'; this.o2 = c.createOscillator(); this.o2.type = 'square';
    const g2 = c.createGain(); g2.gain.value = .5; this.eg2 = g2; this.o1.connect(lp); this.o2.connect(g2); g2.connect(lp); lp.connect(this.eng); this.eng.connect(this.sfx);
    this.o1.start(); this.o2.start();
    // визг шин, ветер/прибой, сирена, вертолёт
    this.skid = this.loop('bandpass', 1900, 5); this.surf = this.loop('lowpass', 420, .5); this.heli = this.loop('lowpass', 180, 3); this.rainG = this.loop('highpass', 2400, .3);
    this.sir = c.createGain(); this.sir.gain.value = 0; this.sirO = c.createOscillator(); this.sirO.type = 'triangle'; this.sirO.connect(this.sir); this.sir.connect(this.sfx); this.sirO.start();
    this.mus = c.createGain(); this.mus.gain.value = 0; this.mus.connect(this.musV);
    this.step = 0; this.next = c.currentTime + .1;
  },
  loop(type, f, q) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.sfx); s.start(); return g;
  },
  vol(pos) { if (!pos || typeof cam === 'undefined' || !cam) return 1; const d = Math.hypot(pos.x - cam.position.x, pos.z - cam.position.z); return !(d >= 0) ? 1 : clamp(1 - d / 130, 0, 1) ** 2; },
  noise(dur, f, v, pos, type = 'lowpass', f2) {
    if (!this.ctx) return; v *= this.vol(pos); if (v < .01) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f2 || f / 5, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + dur);
  },
  tone(f, dur, v, type = 'sine', f2, at = 0, out) {
    if (!this.ctx) return; const c = this.ctx, t = at || c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(out || this.sfx); o.start(t); o.stop(t + dur + .02);
  },
  shot(w, pos) { const v = this.vol(pos); if (w === 'sup') { this.noise(.07, 1500, .42, pos, 'lowpass'); this.noise(.03, 5200, .12, pos); this.tone(150, .05, .12 * v, 'sine', 70); } else if (w === 'rifle' || w === 'revolver') { this.noise(w === 'rifle' ? .7 : .35, 3000, 1, pos); this.tone(w === 'rifle' ? 85 : 130, .22, .5 * v, 'square', 35); } else if (w === 'shotgun') { this.noise(.4, 2600, 1, pos); this.tone(110, .2, .5 * v, 'square', 40); } else { this.noise(w === 'smg' ? .12 : .2, 4200, .6, pos); this.tone(190, .09, .3 * v, 'square', 60); } },
  boom(pos) { this.noise(1.6, 900, 1.6, pos, 'lowpass', 40); const v = this.vol(pos); if (v > .02) this.tone(90, .8, v, 'sine', 25); },
  crash(f, pos) { this.noise(.25, 1200 + f * 80, clamp(f / 22, .1, .9), pos); this.noise(.12, 3500, clamp(f / 40, .05, .4), pos, 'bandpass'); },
  punch(pos) { this.noise(.1, 600, .7, pos); },
  horn(pos) { const v = this.vol(pos) * .16; if (v > .01) { this.tone(392, .4, v, 'sawtooth'); this.tone(494, .4, v, 'sawtooth'); } },
  coin() { this.tone(988, .09, .2, 'square'); if (this.ctx) this.tone(1319, .25, .2, 'square', 0, this.ctx.currentTime + .08); },
  ui() { this.tone(620, .06, .12, 'triangle'); },
  fanfare() { if (!this.ctx) return; const t = this.ctx.currentTime; [[0, 392], [.14, 523], [.28, 659], [.42, 784], [.7, 659], [.84, 1047]].forEach(([d, f]) => { this.tone(f, .5, .16, 'sawtooth', 0, t + d); this.tone(f / 2, .5, .14, 'triangle', 0, t + d); }); },
  sad() { if (!this.ctx) return; const t = this.ctx.currentTime; [[0, 330], [.25, 311], [.5, 262], [.8, 196]].forEach(([d, f]) => this.tone(f, .7, .16, 'sawtooth', 0, t + d)); },
  set(g, v, k = .08) { if (this.ctx && g) g.gain.setTargetAtTime(v, this.ctx.currentTime, k); },
  engine(on, rpm, load, bike, V) { // V голос машины: [высота, хрип, глухость, громкость, рокот]
    if (!this.ctx) return; const t = this.ctx.currentTime, q = V || [bike ? 1.6 : 1, .5, 1, 1, 0], f = (V ? 36 + rpm * 122 : (bike ? 62 : 38) + rpm * (bike ? 190 : 118)) * (V ? q[0] : 1) * (1 + (rpm < .15 ? Math.sin(t * 31) * .012 : 0));
    if (this.eg2) this.eg2.gain.setTargetAtTime(.25 + q[1] * .6, t, .1); if (V && !this.rumb && on) this.rumb = this.loop('lowpass', 120, 2); if (this.rumb) this.set(this.rumb, on && V ? q[4] * (.1 + load * .12 + rpm * .06) * (.75 + .25 * Math.sin(t * f * .8)) : 0, .05);
    this.o1.frequency.setTargetAtTime(f, t, .05); this.o2.frequency.setTargetAtTime(f * .502, t, .05);
    this.engLP.frequency.setTargetAtTime((260 + rpm * 900 + load * 700) * q[2], t, .08); this.set(this.eng, on ? (.07 + load * .07) * q[3] : 0);
  },
  siren(v, time) { if (!this.ctx) return; this.set(this.sir, v * .13, .1); this.sirO.frequency.setTargetAtTime(760 + 330 * Math.sin(time * (time % 9 > 6 ? 16 : 3.2)), this.ctx.currentTime, .03); },

  kick(t, v = .7) { this.tone(140, .24, v, 'sine', 42, t, this.mus); },
  drum(t, dur, f, v, type) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(fl); fl.connect(g); g.connect(this.mus); s.start(t, Math.random()); s.stop(t + dur);
  },
  note(m, t, dur, v, type, cut, glide) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), hz = 440 * 2 ** ((m - 69) / 12);
    o.type = type; o.frequency.setValueAtTime(glide ? 440 * 2 ** ((glide - 69) / 12) : hz, t); if (glide) o.frequency.exponentialRampToValueAtTime(hz, t + .07);
    f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .35), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.setTargetAtTime(.0001, t + dur * .7, dur * .15);
    o.connect(f); f.connect(g); g.connect(this.mus); o.start(t); o.stop(t + dur * 1.5);
  }
};
