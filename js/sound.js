'use strict';
/* Звук: записи из папки snd (CC0) и фразы полиции поверх старого синтезатора snd. Пока запись не загрузилась, играет старый звук.
   SFX: выстрелы, эхо помещений и улиц, стороны, шум города. ENG: моторы. VOX: рация и крики полиции */
const SFX = {
  B: {}, L: {}, t: 0, T: {}, F: ('gun1 gun2 gun3 gun4 gun5 rel1 rel2 rel3 casing siren drill start crash1 crash2 cash unlock horn alarm traffic crowd crick wind rain fridge bird1 bird2 bird3 gull1 gull2 gull3 wave1 wave2 wave3 skid glass0 glass1 glass2 ' + ['concrete', 'grass', 'wood', 'carpet'].flatMap(k => [0, 1, 2].map(i => `st_${k}${i}`)).join(' ') + ' d_rob d_alarm d_shots d_help d_block d_lost d_swat o_see o_help o_away o_foot o_car o_lost c_stop c_hands c_drop c_move c_down m_stop m_right').split(' '),
  LOOP: ['siren', 'traffic', 'crowd', 'crick', 'wind', 'rain', 'fridge', 'skid'],
  init() {
    const c = snd.ctx; if (!c || this.c) return; this.c = c; const G_ = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }; this.G_ = G_;
    // эхо: короткое в комнате, длинное с отскоком от домов на улице
    this.room = G_(0); this.street = G_(0); for (const [g, len, k, lp, pre] of [[this.room, .55, 9, 4200, .004], [this.street, 1.7, 3.6, 2400, .09]]) { const v = c.createConvolver(); v.normalize = false; v.buffer = this.ir(c, len, k, lp, pre); g.connect(v); v.connect(snd.sfx); }
    this.amb = c.createBiquadFilter(); this.amb.type = 'lowpass'; this.amb.frequency.value = 16000; this.amb.Q.value = .3; this.amb.connect(snd.sfx); ENG.init(c); const q = this.F.slice(), next = () => { const f = q.shift(); if (f) fetch(`snd/${f}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(f))).then(a => new Promise((ok, no) => c.decodeAudioData(a, ok, no))).then(b => { this.B[f] = this.LOOP.includes(f) ? this.seam(c, b) : b; }).catch(() => { }).then(next); }; for (let i = 0; i < 4; i++) next();
  },
  ir(c, len, k, lp, pre) {
    const n = Math.round(len * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate), R = seeded(77), a = Math.exp(-TAU * lp / c.sampleRate); let e = 0; for (let h = 0; h < 2; h++) { const d = b.getChannelData(h); let y = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, s = t < pre ? 0 : (R() * 2 - 1) * Math.exp(-k * t); y = s * (1 - a) + y * a; d[i] = y; } if (pre > .05) for (let j = 0; j < 7; j++) { const at = Math.round((pre + R() * .5) * c.sampleRate); for (let i = 0; i < 260 && at + i < n; i++) d[at + i] += (R() * 2 - 1) * .5 * Math.exp(-i / 70) * (1 - j / 9); } for (let i = 0; i < n; i++) e += d[i] * d[i]; }
    const g = 1 / Math.sqrt(e / 2); for (let h = 0; h < 2; h++) { const d = b.getChannelData(h); for (let i = 0; i < n; i++) d[i] *= g; } return b;
  },
  // хвост записи плавно переходит в начало, поэтому петля без щелчка
  seam(c, b) { const n = b.length, f = Math.min(Math.floor(b.sampleRate * .6), n >> 2), o = c.createBuffer(1, n - f, b.sampleRate), s = b.getChannelData(0), d = o.getChannelData(0); for (let i = 0; i < n - f; i++) { const t = i / f * Math.PI / 2; d[i] = i < f ? s[i] * Math.sin(t) + s[n - f + i] * Math.cos(t) : s[i]; } return o; },
  cam: () => typeof cam !== 'undefined' && cam,
  pan(pos) { if (!pos || pos === player || !SFX.cam()) return 0; const e = cam.matrixWorld.elements, x = pos.x - cam.position.x, z = pos.z - cam.position.z, d = Math.hypot(x, z); return d < 1 ? 0 : clamp((x * e[0] + z * e[2]) / d * Math.min(1, d / 6) * .85, -.85, .85); },
  dist: pos => !pos || pos === player || !SFX.cam() ? 0 : Math.max(0, Math.hypot(pos.x - cam.position.x, pos.z - cam.position.z) - 3),
  // выход звука: громкость, глухота от расстояния и стен, сторона, эхо
  out(pos, v, lp = 18000, wet = 1) {
    const c = this.c, d = this.dist(pos), g = this.G_(v), f = c.createBiquadFilter(); f.type = 'lowpass'; let k = Math.min(lp, 800 + 17000 * Math.exp(-d / 55)); if (d > 4 && this.T.v !== venueAt(pos.x, pos.z)) k = Math.min(k, 1500); f.frequency.value = k; g.connect(f); let e = f; if (c.createStereoPanner) { e = c.createStereoPanner(); e.pan.value = this.pan(pos); f.connect(e); } e.connect(snd.sfx); if (wet) { const w = this.G_(wet); f.connect(w); w.connect(this.room); w.connect(this.street); } return g;
  },
  play(n, o = {}) {
    const b = this.B[n], c = this.c; if (!b || !c) return null; const d = this.dist(o.pos), R = o.R || 130, v = (o.v ?? 1) * clamp(1 - d / R, 0, 1) ** 1.7; if (v < .008) return null; const s = c.createBufferSource(), g = this.out(o.pos, v, o.lp, o.wet ?? .5), t = c.currentTime + (o.at || 0) + (o.slow ? d / 340 : 0); s.buffer = b; s.playbackRate.value = o.rate || 1; s.connect(g); if (o.T) { g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + o.T * .4, o.T * .25); } s.start(t); if (o.T) s.stop(t + o.T * 1.8); return s;
  },
  // постоянный звук: громкость, высота, сторона
  loop(n, v, rate = 1, pos, bus) {
    const c = this.c; let l = this.L[n]; if (!l) { if (v < .003 || !this.B[n]) return; const s = c.createBufferSource(), g = this.G_(0), p = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = this.B[n]; s.loop = true; s.connect(g); if (p) { g.connect(p); p.connect(bus || snd.sfx); } else g.connect(bus || snd.sfx); s.start(0, Math.random() * s.buffer.duration); l = this.L[n] = { s, g, p, v: 0 }; }
    if (l.v !== v) { l.v = v; l.g.gain.setTargetAtTime(v, c.currentTime, .12); } l.s.playbackRate.setTargetAtTime(rate, c.currentTime, .08); if (l.p) l.p.pan.setTargetAtTime(this.pan(pos), c.currentTime, .08);
  },
  /* ---------- оружие: [запись, высота, громкость, глухость, низ Гц, сила низа, щелчок, длина] ---------- */
  GUN: { pistol: ['gun3', 1.06, .62, 15000, 150, .32, .3, .5], revolver: ['gun2', .84, .85, 15000, 105, .55, .4, .9], smg: ['gun5', 1.22, .5, 13000, 170, .22, .22, .22], shotgun: ['gun1', .7, 1, 9000, 62, .85, .3, 1.3], autosg: ['gun1', .84, .85, 9500, 74, .62, .25, .55], rifle: ['gun4', .98, .78, 16000, 95, .42, .5, .45], lmg: ['gun4', .78, .85, 11000, 78, .55, .35, .4], dmr: ['gun1', .96, 1, 17000, 70, .75, .75, 1.6], sup: ['gun5', 1.45, .2, 1700, 140, .1, 0, .1] },
  shot(w, pos) {
    const me = pos === player, k = w === 'sup' ? 'sup' : pos && this.GUN[pos.w] ? pos.w : w, q = this.GUN[k]; if (!q || !this.B[q[0]]) return false; const c = this.c, d = this.dist(pos), t = c.currentTime + d / 340, r = rnd(.96, 1.05), R = k === 'sup' ? 45 : 260; if (!this.play(q[0], { pos, v: q[2] * rnd(.9, 1.05), rate: q[1] * r, lp: q[3], T: q[7], R, slow: 1, wet: k === 'sup' ? .15 : .9 })) return true;
    const a = clamp(1 - d / R, 0, 1) ** 1.7, o = c.createOscillator(), g = this.out(pos, 0, 1200, .3); o.frequency.setValueAtTime(q[4] * r, t); o.frequency.exponentialRampToValueAtTime(q[4] * .4, t + .16); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(q[5] * a, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g); o.start(t); o.stop(t + .24);
    if (q[6] && d < 60) { const s = c.createBufferSource(), f = c.createBiquadFilter(), e = this.out(pos, 0, 18000, .4); s.buffer = snd.noiseBuf; f.type = 'highpass'; f.frequency.value = 2600; s.connect(f); f.connect(e); e.gain.setValueAtTime(q[6] * a, t); e.gain.exponentialRampToValueAtTime(.001, t + .035); s.start(t, Math.random()); s.stop(t + .05); }
    if (me && !player.car) { if (k === 'shotgun') this.play('rel1', { v: .5, at: .36, rate: .85, wet: .15 }); if (k !== 'revolver' && chance(k === 'smg' || k === 'lmg' ? .45 : .85)) this.play('casing', { v: .5, at: rnd(.4, .6), rate: k === 'shotgun' || k === 'autosg' ? .7 : rnd(.95, 1.15), wet: .3 }); } return true;
  },
  /* ---------- шаги ---------- */
  floor(p) { if (inJail()) return 'concrete'; if (HOME.at(p.x, p.z)) return 'wood'; const v = venueAt(p.x, p.z, -.1); if (v) return ['hot', 'club', 'villa'].some(q => v.id.startsWith(q)) ? 'carpet' : v.tier < 2 ? 'concrete' : 'wood'; if (p.z < -285) return 'grass'; const b = BLKS.find(b => p.x > b.x0 + 3 && p.x < b.x1 - 3 && p.z > b.z0 + 3 && p.z < b.z1 - 3); return b && b.g && !WALKS.some(q => p.x > q[0] && p.x < q[1] && p.z > q[2] && p.z < q[3]) ? 'grass' : 'concrete'; },
  step(p, run) { return this.play(`st_${this.floor(p)}${Math.random() * 3 | 0}`, { pos: p === player ? null : p, v: (run ? .34 : .17) * (p === player ? 1 : .8), rate: rnd(.92, 1.08), wet: .25, R: 22 }); },
  /* ---------- город вокруг ---------- */
  tick(dt) {
    if (!this.c) { if (snd.ctx) this.init(); return; } if ((this.t -= dt) > 0) { ENG.tick(dt); return; } this.t = .1; const c = this.c, p = player, off = !G.on || G.menu || G.map, q = off ? .35 : 1, v = this.T.v = p ? venueAt(p.x, p.z, -.1) : null, under = p && p.y < -1, inn = !!(v || under || p && (inJail() || DEN.roofed(p.x, p.z))), day = 1 - (W.night || 0), hub = p && p.z < -285, edge = !p || hub ? 99 : shoreEdge(p.x, p.z), S_ = (g, x) => g.gain.setTargetAtTime(x, c.currentTime, .15);
    S_(this.room, inn && !p.car ? .34 : p && p.car ? .06 : 0); S_(this.street, inn ? .03 : hub ? .1 : p && p.car ? .14 : .42); this.amb.frequency.setTargetAtTime(inn ? under ? 220 : 620 : p && p.car ? 1500 : 16000, c.currentTime, .2); if (!p) return; const L = (n, x) => this.loop(n, G.on ? x * q : 0, 1, null, this.amb);
    let near = 0; if (!hub) for (const o of G.peds) if (!o.dead && o !== p && ['walker', 'civ', 'clerk'].includes(o.role) && Math.hypot(o.x - p.x, o.z - p.z) < 26) near++; const rain = MOOD.rain || 0;
    L('traffic', hub ? .015 : lerp(.1, .26, day)); L('crowd', clamp((near - 2) / 12, 0, 1) * .3); L('crick', (hub || edge > 25) && rain < .3 ? (1 - day) * (hub ? .2 : .1) : 0); L('wind', hub ? .2 : clamp(.05 + p.y * .02, .04, .3) + rain * .1); L('rain', rain * .5); this.loop('fridge', v && !(v.cut > 0) && G.on ? .05 * q : 0);
    ENG.tick(0); if (off) { this.loop('siren', 0); this.loop('skid', 0); return; }
    const at = r => { const a = rnd(TAU); return { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r }; }, ev = (n, a, b, f) => { if ((this.T[n] = (this.T[n] ?? rnd(a, b)) - .1) < 0) { this.T[n] = rnd(a, b); f(); } }; if (!inn && !p.car && rain < .4) {
      if (day > .5) ev('bird', 4, 13, () => this.play('bird' + (1 + Math.random() * 3 | 0), { pos: at(rnd(14, 32)), v: .3, rate: rnd(.9, 1.15) })); if (edge < 70 && day > .4) ev('gull', 5, 16, () => this.play('gull' + (1 + Math.random() * 3 | 0), { pos: at(rnd(18, 40)), v: .32, rate: rnd(.9, 1.1) }));
    } if (!inn && edge < 40) ev('wave', 2.4, 4.6, () => this.play('wave' + (1 + Math.random() * 3 | 0), { v: .34 * (1 - edge / 44), rate: rnd(.75, .95), wet: 0, lp: 5000 }));
    for (const r of RIG.L) if ((r.sn = (r.sn || 0) - .1) < 0 && this.play('drill', { pos: r, v: r.k === 'drill' ? .55 : .3, rate: r.k === 'drill' ? .72 : 1.1, wet: .6 })) r.sn = r.k === 'drill' ? 1.4 : 1;
    for (const o of G.peds) if (o !== p && o.sp > 2.4 && !o.dead && Math.abs(o.x - p.x) < 14 && Math.abs(o.z - p.z) < 14 && (o.sq = (o.sq || 0) + o.sp * .1) > 2.3) { o.sq = 0; this.step(o, o.sp > 3); }
    const k = p.car; let sl = 0; if (k) { const s = Math.abs(k.vl) + (k.hb && Math.abs(k.v) > 5 ? 3 : 0) + (k.thr < 0 && k.v > 14 ? 2 : 0); sl = clamp((s - 2) / 5, 0, 1) * clamp(Math.abs(k.v) / 6, 0, 1) * .5; } this.loop('skid', sl, 1); VOX.tick(.1);
  }
};
/* Моторы: такт за тактом из вспышек цилиндров; две записи, для низких и высоких оборотов. Передачи переключаются сами */
const ENG = {
  K: { i4: { a: [0, 1, 2, 3], f: [82, 170, 390, 950], r: .16, idle: 850, red: 6200 }, v8: { a: [0, .42, 1.05, 1.5, 1.94, 2.55, 3, 3.45], f: [58, 124, 260, 700], r: .3, idle: 720, red: 6000 }, dsl: { a: [0, 1, 2, 3], f: [64, 230, 720, 1700], r: .34, idle: 680, red: 4200 } }, T: { van: 'dsl', pickup: 'dsl', swatv: 'dsl', sport: 'v8', low: 'v8', police: 'v8' }, B: {}, V: [], me: null,
  mk(c, q, rpm) {
    const sr = 24000, cyc = 120 / rpm, n = Math.round(24 * cyc * sr), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), R = seeded(31), am = q.a.map(() => 1 + (R() - .5) * q.r * 1.6); for (let k = 0; k < 24; k++) q.a.forEach((o, j) => { const t0 = (k + o / 4) * cyc * sr, a = am[j] * (1 + (R() - .5) * q.r), L = Math.round(.045 * sr); for (let i = 0; i < L; i++) { const t = i / sr; d[(Math.floor(t0) + i) % n] += a * (Math.sin(TAU * q.f[0] * t) * Math.exp(-t * 55) + .7 * Math.sin(TAU * q.f[1] * t) * Math.exp(-t * 90) + .4 * Math.sin(TAU * q.f[2] * t) * Math.exp(-t * 170) + .2 * Math.sin(TAU * q.f[3] * t) * Math.exp(-t * 320) + (R() - .5) * .5 * Math.exp(-t * 240)); } });
    let m = 0, s = 0; for (let i = 0; i < n; i++) m += d[i] / n; for (let i = 0; i < n; i++) { d[i] -= m; s += d[i] * d[i] / n; } s = .2 / Math.sqrt(s); for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * s * 1.3); return b;
  },
  init(c) { this.c = c; for (const k in this.K) this.B[k] = [this.mk(c, this.K[k], 1300), this.mk(c, this.K[k], 3400)]; },
  voice(kind) { const c = this.c, o = SFX.G_(0), f = c.createBiquadFilter(), p = c.createStereoPanner ? c.createStereoPanner() : null; f.type = 'lowpass'; f.frequency.value = 900; const v = { kind, o, f, p, s: [], g: [] }; this.B[kind].forEach((b, i) => { const s = c.createBufferSource(), g = SFX.G_(i ? 0 : 1, f); s.buffer = b; s.loop = true; s.connect(g); s.start(0, Math.random()); v.s.push(s); v.g.push(g); }); f.connect(o); if (p) { o.connect(p); p.connect(snd.sfx); } else o.connect(snd.sfx); return v; },
  drop(v) { v.o.gain.setTargetAtTime(0, this.c.currentTime, .06); for (const s of v.s) s.stop(this.c.currentTime + .4); setTimeout(() => { v.o.disconnect(); v.p?.disconnect(); }, 700); },
  set(v, rpm, load, vol, pos, dop = 1) { const t = this.c.currentTime, x = smooth(1500, 3200, rpm); v.s[0].playbackRate.setTargetAtTime(rpm / 1300 * dop, t, .04); v.s[1].playbackRate.setTargetAtTime(rpm / 3400 * dop, t, .04); v.g[0].gain.setTargetAtTime(Math.cos(x * Math.PI / 2), t, .05); v.g[1].gain.setTargetAtTime(Math.sin(x * Math.PI / 2), t, .05); v.f.frequency.setTargetAtTime(420 + rpm * .32 + load * 1900, t, .07); v.o.gain.setTargetAtTime(vol, t, .06); if (v.p) v.p.pan.setTargetAtTime(SFX.pan(pos), t, .08); },
  gears: [0, .15, .3, .48, .7, 1.05],
  // обороты по скорости; r хранит передачу и обороты машины
  rpm(c, thr, dt) { const q = this.K[this.T[c.type] || 'i4'], s = clamp(Math.abs(c.v) / c.s.max, 0, 1), r = c.eg = c.eg || { g: 0, r: q.idle, cut: 0 }, G_ = this.gears; if (s > G_[r.g + 1] && r.g < 4) { r.g++; r.cut = .16; } else if (r.g && s < G_[r.g] * .86) r.g--; const lo = r.g ? G_[r.g] * .55 : 0, k = clamp((s - lo) / (G_[r.g + 1] - lo), 0, 1), w = q.idle + (q.red - q.idle) * Math.max(r.g ? k * .9 : k * .85, thr * (r.g ? .2 : .3)); r.cut = Math.max(0, r.cut - dt); r.r = damp(r.r, w, r.cut ? 14 : 7, dt); r.l = damp(r.l || 0, r.cut ? 0 : thr, 9, dt); return r; },
  tick(dt) {
    const c = player && player.car, on = G.on && !G.menu && !G.map && c && c.hp > 0; if (this.me && (!on || this.me.car !== c)) { this.drop(this.me); this.me = null; } if (on) { const r = this.rpm(c, Math.abs(c.thr), dt || .001), k = this.T[c.type] || 'i4'; if (!this.me) { this.me = this.voice(k); this.me.car = c; if (Math.abs(c.v) < 1) SFX.play('start', { v: .5, wet: .1, T: 1.6 }); } this.set(this.me, r.r + Math.sin(G.time * 23) * 12, r.l, .2 + r.l * .2 + r.r / 6000 * .08, null); }
    if (dt) return; // чужие машины раз в 0,1 с: три ближайшие едущие
    const M = TOUCH ? 2 : 3, L = G.on && !G.menu && !G.map ? G.cars.filter(o => o !== c && !o.gone && o.hp > 0 && (o.ai && o.ai !== 'block') && Math.abs(o.x - player.x) < 48 && Math.abs(o.z - player.z) < 48).sort((a, b) => dist2(a, player) - dist2(b, player)).slice(0, M) : []; for (const v of this.V.slice()) if (!L.includes(v.car)) { this.drop(v); this.V.splice(this.V.indexOf(v), 1); }
    for (const o of L) { let v = this.V.find(v => v.car === o); if (!v) { v = this.voice(this.T[o.type] || 'i4'); v.car = o; this.V.push(v); } const d = SFX.dist(o), r = this.rpm(o, clamp(o.thr, 0, 1), .1), dv = v.d === undefined ? 0 : clamp((v.d - d) / .1, -40, 40); v.d = d; this.set(v, r.r, r.l * .6, clamp(1 - d / 48, 0, 1) ** 2 * .3 * (SFX.T.v ? .4 : 1), o, 1 + dv / 340 * 1.4); if (o.jam > 3 && !(o.hn > G.time)) { o.hn = G.time + rnd(5, 12); snd.horn(o); } }
  }
};
/* Полиция говорит: d_ диспетчер, o_ наряд по рации, c_ крик вживую, m_ громкоговоритель */
const VOX = {
  q: [], free: 0, sh: 0, mg: 8, was: 0, cd: {}, TX: { c_stop: 'Стоять! Полиция!', c_hands: 'Руки за голову!', c_drop: 'Бросай оружие!', c_move: 'Не двигаться!', c_down: 'На землю! Быстро!' },
  radio(k, wait = 0, cool = 25) { if (OPT.vp === false || !SFX.c || this.cd[k] > G.time || this.q.length > 2) return; this.cd[k] = G.time + cool; this.q.push({ k, t: G.time + wait }); },
  tick(dt) {
    const n = this.q.find(q => q.t <= G.time); if (n && this.free < G.time) { this.q.splice(this.q.indexOf(n), 1); const b = SFX.B[n.k]; if (b && G.time - n.t < 9) { snd.noise(.07, 3200, .12, null, 'bandpass', 2400); SFX.play(n.k, { v: .42, at: .08, wet: .08 }); this.free = G.time + b.duration + .7; } }
    if (G.role === 'cop') return; const hot = G.heat > 0; if (hot && !this.was) { this.radio('o_see', .3); this.radio(player.car ? 'o_car' : 'o_foot', 4); } if (!hot && this.was) { this.q.length = 0; this.radio('o_lost', .2); this.radio('d_lost', 2); } this.was = hot; if (hot && G.time - (G.lastT || 0) > 7) this.radio('o_away', 0, 40); const bl = !!G.block; if (bl && !this.bl) this.radio('d_block', 1); this.bl = bl; const nd = G.need || 0; if (hot && nd > (this.nd || 0) && G.time - (this.h0 || 0) > 20) { this.h0 = G.time; this.radio('o_help', .5, 45); this.radio('d_help', 2, 45); } this.nd = nd;
    if (!hot || player.dead || player.busted) return; if ((this.sh -= dt) < 0) { const p = G.peds.filter(p => p.role === 'cop' && !p.dead && !(p.stun > 0) && p.al > 0 && dist2(p, player) < 24).sort((a, b) => dist2(a, player) - dist2(b, player))[0]; this.sh = .5; if (p && G.crim) { this.sh = rnd(4.5, 8); this.shout(p); } }
    if (player.car && (this.mg -= dt) < 0) { this.mg = 2; const c = G.cars.find(c => c.siren && c.ai === 'cop' && dist2(c, player) < 38); if (c && OPT.vp !== false) { this.mg = rnd(11, 18); SFX.play(chance(.5) ? 'm_stop' : 'm_right', { pos: c, v: .75, wet: .8 }); } }
  },
  shout(p) { const g = player.w !== 'fist' && !player.car, k = pick(g ? ['c_drop', 'c_drop', 'c_stop', 'c_down'] : ['c_stop', 'c_hands', 'c_move', 'c_down']); if (OPT.vp !== false) SFX.play(k, { pos: p, v: .8, wet: .6, R: 45, rate: p.look.fem ? 1.17 : p.swat ? .9 : .96 + (Math.round(p.x * 7) & 3) * .03 }); say(p, this.TX[k]); }
};
/* подключение к старым звукам */
{
  const s0 = snd.shot, n0 = snd.noise, c0 = snd.crash, h0 = snd.horn, k0 = snd.coin, e0 = snd.engine, r0 = snd.siren;
  const at = pos => pos && isFinite(pos.x) && isFinite(pos.z) ? pos : null;
  snd.shot = function (w, pos) { pos = at(pos); if (!(SFX.c && SFX.shot(w, pos))) s0.call(this, w, pos); };
  snd.noise = function (dur, f, v, pos, type, f2) { // стекло: резкий высокий шум заменён записью
    pos = at(pos);
    if (SFX.c && type === 'highpass' && f >= 5200 && v >= .3 && SFX.play('glass' + (Math.random() * 3 | 0), { pos, v: Math.min(1, v * 1.2), rate: rnd(.85, 1.1), wet: .7 })) v *= .35; if (!SFX.c || !pos) return n0.call(this, dur, f, v, pos, type, f2);
    v *= this.vol(pos); if (v < .01) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), q = c.createBiquadFilter(), g = SFX.out(pos, v, 18000, .35); s.buffer = this.noiseBuf; q.type = type || 'lowpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2 || f / 5, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(q); q.connect(g); s.start(t, Math.random()); s.stop(t + dur);
  };
  snd.crash = function (f, pos) { pos = at(pos); if (!(f > 5 && SFX.c && SFX.play(chance(.5) ? 'crash1' : 'crash2', { pos, v: clamp(f / 18, .2, 1), rate: rnd(.88, 1.1), wet: .6 }))) c0.call(this, f, pos); };
  snd.horn = function (pos) { pos = at(pos); if (!(SFX.c && SFX.play('horn', { pos, v: .5, rate: rnd(.85, 1.1), wet: .5 }))) h0.call(this, pos); };
  snd.coin = function () { if (!(SFX.c && (SFX.T.cash > performance.now() || SFX.play('cash', { v: .45, wet: .1 })))) return k0.call(this); if (!(SFX.T.cash > performance.now())) SFX.T.cash = performance.now() + 350; };
  snd.engine = function (...a) { if (!SFX.c) e0.apply(this, a); else if (this.eng) this.set(this.eng, 0); };
  snd.siren = function (v, time) { if (!SFX.c || !SFX.B.siren) return r0.call(this, v, time); r0.call(this, 0, time); let c = null, d = 1e9; if (v > 0) for (const q of G.cars) if (q.siren && q.hp > 0 && q.ai === 'cop' && dist2(q, player) < d) { d = dist2(q, player); c = q; } SFX.loop('siren', G.menu || G.map ? 0 : v * .42 * (SFX.T.v ? .45 : 1), 1, c, SFX.T.v ? SFX.amb : null); };
  snd.alarm = v => { if (!SFX.c || !SFX.play('alarm', { pos: { x: v.x, z: v.z }, v: .5, wet: .5, R: 70 })) snd.tone(980, .22, .05, 'square', 760); };
  const u0 = unlock; unlock = d => { u0(d); SFX.c && SFX.play('unlock', { pos: d, v: .7, wet: .3 }); }; // eslint-disable-line no-func-assign
  const l0 = reload; reload = () => { const r = l0(); if (r && SFX.c) { const T = WPN[player.w].rel; SFX.play('rel3', { v: .6, at: T * .18, wet: .15 }); SFX.play('rel1', { v: .55, at: T * .58, wet: .15 }); SFX.play('rel2', { v: .6, at: T * .8, wet: .15 }); } return r; }; // eslint-disable-line no-func-assign
  const d0 = dispatch; dispatch = (x, z, why, v) => { const was = G.eta > 0; d0(x, z, why, v); if (!was && G.eta > 0) VOX.radio(/выстрел/i.test(why || '') ? 'd_shots' : v ? 'd_rob' : 'd_alarm', .8, 18); }; // eslint-disable-line no-func-assign
  const w0 = spawnUnit; spawnUnit = s => { const r = w0(s); if (r && s) VOX.radio('d_swat', 1, 60); return r; }; // eslint-disable-line no-func-assign
}
