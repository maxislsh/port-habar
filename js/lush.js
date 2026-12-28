'use strict';
/* Живая зелень и даль: карта газонов, густая трава вокруг игрока, клумбы, сухая трава в пустыне, башни на том берегу.
   Трава целиком считается видеокартой: пучки стоят сеткой S × S м и переезжают вслед за камерой, где расти, говорит карта газонов */
const LUSH = {
  X0: -400, Z0: -440, W: 1600, H: 1520, K: 2, top: null, type: null, tx: null, g: null, U: null,
  // карта сверху: что лежит выше всего у земли. 1 газон, 2 песок посёлка, 0 всё остальное
  mark(x, y, z, w, h, d, c, mat) {
    if (y > CURB + .6 || y + h < -.02 || x < this.X0 - 40 || x > 440) return; const t = this.top || (this.top = new Float32Array(this.W * this.H).fill(-9), this.type = new Uint8Array(this.W * this.H), this.top), y1 = y + h, k = mat === 'lawn' ? 1 : mat === 'sand' && y1 === 0 ? 2 : mat === 'walk' && y1 >= CURB - .001 && y1 < CURB + .06 && Math.min(w, d) > 6 ? 3 : 0, m = k ? 0 : .1, K = this.K;
    const i0 = Math.max(0, Math.ceil((x - w / 2 - m - this.X0) * K - .5)), i1 = Math.min(this.W - 1, Math.floor((x + w / 2 + m - this.X0) * K - .5)), j0 = Math.max(0, Math.ceil((z - d / 2 - m - this.Z0) * K - .5)), j1 = Math.min(this.H - 1, Math.floor((z + d / 2 + m - this.Z0) * K - .5));
    for (let j = j0; j <= j1; j++) for (let i = i0, a = j * this.W + i0; i <= i1; i++, a++) if (y1 >= t[a]) { t[a] = y1; this.type[a] = k; }
  },
  at(x, z) { const i = Math.floor((x - this.X0) * this.K), j = Math.floor((z - this.Z0) * this.K); return i < 0 || j < 0 || i >= this.W || j >= this.H ? 0 : this.type[j * this.W + i]; },
  // вокруг точки на r метров один и тот же грунт
  open(x, z, r, k = 1) { if (this.at(x, z) !== k) return false; for (let a = 0; a < 8; a++) if (this.at(x + Math.cos(a * .785) * r, z + Math.sin(a * .785) * r) !== k) return false; return true; },
  /* ---------- листья полосками: [угол, длина, ширина, подъём, прогиб, цвет у корня, цвет кончика] ---------- */
  blades(L, seg = 4, keel = 0) {
    const P = [], N = [], C = [], I = [], A = new THREE.Color(), B = new THREE.Color(); for (const [a, len, w, up, dr, c0, c1, r0 = 0, x0 = 0, z0 = 0] of L) {
      const s = P.length / 3, ca = Math.cos(a), sa = Math.sin(a), row = keel ? 3 : 2; A.copy(c0); B.copy(c1); let d = r0, y = 0; for (let k = 0; k <= seg; k++) {
        const t = k / seg, e = up - dr * t; if (k) { d += Math.cos(e) * len / seg; y += Math.sin(e) * len / seg; } const q = w * (keel ? Math.sin(Math.min(1, t * 2.2 + .55) * 1.57) * (1 - t ** 3) : 1 - t * .92), nx = -Math.sin(e) * ca, ny = Math.max(.25, Math.cos(e)), nz = -Math.sin(e) * sa;
        for (let j = 0; j < row; j++) { const o = row === 3 ? j - 1 : j * 2 - 1; P.push(x0 + ca * d - sa * q * o, y - (row === 3 && !o ? q * .45 : 0), z0 + sa * d + ca * q * o); const v = [nx * .6 + sa * o * .35, ny, nz * .6 - ca * o * .35], l = Math.hypot(...v); N.push(v[0] / l, v[1] / l, v[2] / l); const m = t ** .8, f = row === 3 && !o ? .82 : 1; C.push(lerp(A.r, B.r, m) * f, lerp(A.g, B.g, m) * f, lerp(A.b, B.b, m) * f); }
        if (k) for (let j = 0; j < row - 1; j++) { const b = s + (k - 1) * row + j, c = b + row; I.push(b, c, b + 1, b + 1, c, c + 1, b, b + 1, c, b + 1, c + 1, c); }
      }
    } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
  },
  /* ---------- клумбы: по краям газонов, подальше от дверей, люков и всего, что нажимается ---------- */
  busy(x, z) { const n = (q, r) => Math.hypot(q.x - x, q.z - z) < r; return W.doors.some(d => n(d, 4)) || W.dumps.some(d => n(d, 3)) || W.ladders.some(d => n(d, 3)) || HX.acts.some(a => n(a, 3)) || FENCES.some(f => Math.hypot(f[2] - x, f[3] - z) < 8) || W.venues.some(v => Math.hypot(v.fx - x, v.fz - z) < 5 || v.fuse && n(v.fuse, 3) || v.vent && Math.hypot(v.vent.X - x, v.vent.Z - z) < 3.5) || boxesNear(x, z, 1).some(b => b.y1 > .4 && b.y0 < 2); },
  beds() {
    const R = seeded(2611), r = (a, b) => a + R() * (b - a), put = (k, x, z, s) => (TREES[k] = TREES[k] || []).push(mx(x, CURB - .04, z, 0, r(0, 6), 0, s, s * r(.8, 1.15), s)); let n = 0; for (const b of BLKS) for (let x = b.x0 + 5; x < b.x1 - 4; x += 8.5) for (let z = b.z0 + 5; z < b.z1 - 4; z += 8.5) {
      const X = x + r(-2.6, 2.6), Z = z + r(-2.6, 2.6), edge = !this.open(X, Z, 4.5); if (R() < (edge ? .3 : .68) || !this.open(X, Z, 1.3) || this.busy(X, Z)) continue; n++; const kind = R(), a0 = r(0, 6), m = TOUCH ? 4 : 7; for (let k = 0; k < m; k++) {
        const a = a0 + k * 2.4, d = k ? .55 + Math.sqrt(k / m) * 1.5 : 0, px = X + Math.cos(a) * d * 1.25, pz = Z + Math.sin(a) * d; if (this.at(px, pz) !== 1) continue; if (kind < .34) k ? put(k % 3 ? 'bush' : 'rbush', px, pz, r(.55, .9)) : prop('agave', px, pz, r(0, 6), CURB, r(1.1, 1.4)); else if (kind < .67) prop(k % 3 ? 'flowbed' : 'agavep', px, pz, r(0, 6), CURB, r(.8, 1.15)); else k < 3 ? prop('agavep', px, pz, r(0, 6), CURB, r(.9, 1.3)) : k % 2 ? put('rbush', px, pz, r(.45, .7)) : prop('flowbed', px, pz, r(0, 6), CURB, r(.8, 1.1)); } }
    this.plaza(R, r, put); this.n = n; if (OPT.hi && PROPS.bushr) { for (const m of PROPS.bushr) (TREES.rbush = TREES.rbush || []).push(m); delete PROPS.bushr; } // красные кусты теперь с листьями
  },
  // пустые площади: каменные вазоны-скамьи с пальмой и зеленью; обойти можно с любой стороны
  plaza(R, r, put) {
    let n = 0; for (const b of BLKS) for (let x = b.x0 + 9; x < b.x1 - 8; x += 13) for (let z = b.z0 + 9; z < b.z1 - 8; z += 13) {
      const l = R() < .5, w = l ? 4.6 : 2, d = l ? 2 : 4.6; if (!this.open(x, z, 4.4, 3) || this.busy(x, z) || boxesNear(x, z, 5).some(q => q.y1 > .3) || W.venues.some(v => Math.hypot(v.fx - x, v.fz - z) < 9) || STALL.some(q => Math.hypot(q[0] - x, q[1] - z) < 6)) continue; n++;
      box(x, CURB, z, w, .46, d, '#d9d0c0', 'wall', 3); box(x, CURB + .46, z, w + .16, .07, d + .16, '#8f6a50', 'wood', 1.2); box(x, CURB + .5, z, w - .5, .05, d - .5, '#5a4030', 'sand', 1, 'Y'); solid(x, CURB, z, w + .16, .55, d + .16, { see: 1 });
      const at = (t, o) => l ? [x + t, z + o] : [x + o, z + t], T = (k, t, o, s) => { const [a, c] = at(t, o); (TREES[k] = TREES[k] || []).push(mx(a, CURB + .48, c, 0, r(0, 6), 0, s, s, s)); }, F = (k, t, o, s) => { const [a, c] = at(t, o); prop(k, a, c, r(0, 6), CURB + .54, s); }; T(n % 3 ? 'palm' : 'tree', 0, 0, n % 3 ? r(.7, .9) : .72); for (const s of [-1, 1]) { F('flowbed', s * 1.75, r(-.3, .3), .95); T(R() < .5 ? 'bush' : 'rbush', s * 1.1, r(-.35, .35), .55); F('agavep', s * .55, .4, .6); }
    } this.pz = n; void put;
  },
  /* ---------- трава вокруг игрока ---------- */
  grass() {
    if (!OPT.hi || !this.type) return; const S = TOUCH ? 22 : 34, N = TOUCH ? 2200 : 9000, R = seeded(77), t = this.tx = new THREE.DataTexture(this.type.map(v => v * 100), this.W, this.H, THREE.LuminanceFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true;
    const P = [], C = [], I = [], nb = TOUCH ? 3 : 4; for (let b = 0; b < nb; b++) { const a = b / nb * TAU + R(), ca = Math.cos(a), sa = Math.sin(a), ox = ca * .07, oz = sa * .07, s = P.length / 3, le = .55 + R() * .45, w = .016 + R() * .01, q = a + 1.3, cw = Math.cos(q) * w, sw = Math.sin(q) * w; for (const [y, l, k] of [[0, 0, 1], [.55, .16, .75], [1, .5, 0]]) for (const e of k ? [-1, 1] : [0]) { P.push(ox + ca * l * le * .5 + cw * k * e, y * le, oz + sa * l * le * .5 + sw * k * e); C.push(y, y, y); } I.push(s, s + 1, s + 2, s + 1, s + 3, s + 2, s + 2, s + 3, s + 4); }
    const g = this.g = new THREE.InstancedBufferGeometry(), o = new Float32Array(N * 4); for (let i = 0; i < N; i++) { o[i * 4] = R() * S; o[i * 4 + 1] = R() * S; o[i * 4 + 2] = R(); o[i * 4 + 3] = R(); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.setIndex(I); g.instanceCount = N; this.N = N;
    const U = this.U = { gm: { value: t }, gp: { value: new THREE.Vector2() }, gt: TREE.t, gy: { value: 0 } }, m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aO;uniform sampler2D gm;uniform vec2 gp;uniform float gt;`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(aO.z-.5,2.4,aO.w-.5));')
        .replace('#include <begin_vertex>', `const float S=${S.toFixed(1)};vec2 w=aO.xy+S*floor((gp-aO.xy)/S+.5);float ty=floor(texture2D(gm,(w-vec2(${this.X0}.,${this.Z0}.))/vec2(${this.W / this.K}.,${this.H / this.K}.)).r*2.55+.5),dw=distance(w,gp),fd=1.-smoothstep(S*.36,S*.5,dw);
float pt=sin(w.x*.31+sin(w.y*.23)*2.)*sin(w.y*.37+1.)*.5+.5,hh=ty<.5?0.:ty<1.5?(.07+.09*aO.z+.09*pt*aO.w):(aO.w>.8?.28+.45*aO.z:(aO.w>.62?.12:0.));hh*=fd;float an=aO.z*39.,cn=cos(an),sn=sin(an),sp=ty>1.5?1.5:.95;hh*=step(ty,2.5);
vec3 transformed=vec3(position.x*cn-position.z*sn,0.,position.x*sn+position.z*cn)*sp*step(.001,hh);transformed.xz*=.75+hh*1.4;transformed.y=position.y*hh;float wv=sin(gt*1.6+w.x*.5+w.y*.35)*.5+sin(gt*3.7+w.x*1.3+aO.z*6.)*.25;transformed.xz+=vec2(.8,.5)*wv*hh*.35*position.y*position.y;transformed+=vec3(w.x,ty<1.5?${(CURB + .02).toFixed(3)}:0.,w.y);
vec3 lo=ty<1.5?vec3(.052,.078,.024):vec3(.36,.21,.075),hi=ty<1.5?mix(vec3(.12,.185,.045),vec3(.25,.255,.08),aO.w*.55+pt*.3):mix(vec3(.72,.5,.2),vec3(.55,.42,.17),aO.z);vColor.rgb=mix(lo,hi,position.y);`);
      s.fragmentShader = s.fragmentShader.replace(/\( ?gl_FrontFacing ?\)/g, '(true)');
    }; const M = this.m = new THREE.Mesh(g, m); M.frustumCulled = false; M.receiveShadow = true; M.matrixAutoUpdate = false; M.renderOrder = 1; scene.add(M);
  },
  /* ---------- башни на том берегу: этажи, освещённая сторона, дымка, ночью окна ---------- */
  far() {
    const s = SUN.sk; if (!s || !OPT.hi) return; const u = this.F = { hor: { value: null }, top: { value: null }, sd: { value: null }, sc: { value: null }, ng: { value: 0 }, rn: { value: 0 } }, k = sky.material.uniforms; for (const q of ['hor', 'top', 'sd', 'sc']) u[q] = k[q]; s.material = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: 'attribute vec3 color;varying vec3 p,n,c;void main(){p=position;n=normal;c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p,n,c;uniform vec3 hor,top,sd,sc;uniform float ng,rn;float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}void main(){vec3 N=normalize(n);float a=dot(p.xz,vec2(-N.z,N.x)),v=1.-step(.5,abs(N.y));vec2 g=vec2(a/5.2,p.y/3.8),i=floor(g),f=fract(g),fw=fwidth(g);float aa=clamp(1.6-max(fw.x,fw.y)*2.2,0.,1.),w=v*step(4.,p.y)*mix(.5,step(.16,f.x)*step(f.x,.86)*step(.24,f.y)*step(f.y,.84),aa);
float r=h(floor(c.rg*97.)+i*.137),b=h(floor(c.rr*53.)+3.),l=max(dot(N,normalize(sd)),0.);vec3 al=mix(vec3(.74,.70,.66),mix(vec3(.80,.62,.52),vec3(.52,.60,.66),step(.55,b)),step(.3,b))*c;vec3 s=al*(hor*.42+top*.16+sc*l*.62*(1.-ng));s=mix(s,mix(top,hor,.55)*(.35+.5*r),w*.62);
float hz=mix(.40,.38,ng)+rn*.25;hz=clamp(hz+.22*(1.-smoothstep(0.,60.,p.y)),0.,.96);s=mix(s,hor*mix(.94,.62,ng),hz);s+=w*step(mix(1.,.7,ng),r)*mix(vec3(1.,.72,.38),vec3(.75,.88,1.),step(.93,r))*ng*(.35+.5*h(i+7.))*(1.-rn*.5);gl_FragColor=vec4(s,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}` }); s.layers.set(0);
  },
  tick() { const n = W.night; if (this.F) { this.F.ng.value = n; this.F.rn.value = MOOD.rain; } if (this.g) { const f = cam.getWorldDirection(TV5), S = TOUCH ? 7 : 11, l = Math.hypot(f.x, f.z) || 1; this.U.gp.value.set(cam.position.x + f.x / l * S, cam.position.z + f.z / l * S); this.g.instanceCount = PACE.weak || LENS.lv < 2 ? this.N * .5 | 0 : this.N; this.m.visible = LENS.lv > 0 && cam.position.y < 26; } }
};
Object.assign(PGEO, {
  // агава: мясистые листья с жёлобом, светлая кромка
  agave: () => { const n = TOUCH ? 10 : 15, L = [], a = col('#3f6b45'), b = col('#a9bf78'), c = col('#d8c874'); for (let k = 0; k < n; k++) { const t = k / n; L.push([k * 2.4, 1.0 - t * .22, .085, .35 + t * 1.1, .25 - t * .2 + (k % 3) * .12, a, k % 4 ? b : c, .04]); } return LUSH.blades(L, 3, 1); },
  // метёлки: высокая трава дугами
  agavep: () => { const R = seeded(19), n = TOUCH ? 12 : 24, L = [], a = col('#5c6b35'), b = [col('#c9b56a'), col('#a8ad5c'), col('#e0c98a')]; for (let k = 0; k < n; k++) L.push([k * 2.4, .65 + R() * .5, .018, 1.05 + R() * .45, 1.1 + R() * 1.1, a, b[k % 3], R() * .1]); return LUSH.blades(L, 3); },
  // цветы: зелень и яркие головки
  flowbed: () => { const R = seeded(23), n = TOUCH ? 9 : 17, L = [], F = [], g0 = col('#2f5a2c'), g1 = col('#7fa14c'), K = [col('#f0567a'), col('#ffb03a'), col('#fff3da'), col('#d64a9a')]; for (let k = 0; k < n; k++) { const a = k * 2.4, d = Math.sqrt(k / n) * .42, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .11 + R() * .12; for (let j = 0; j < 2; j++) L.push([a + j * 2.6, .2 + R() * .1, .035, .9, .8, g0, g1, 0, x, z]); F.push({ g: new THREE.OctahedronGeometry(.045, 0).scale(1, .6, 1), c: K[k * 7 % 4], m: mx(x, h, z) }, { g: new THREE.CylinderGeometry(.004, .006, h, 3, 1, true), c: g0, m: mx(x, h / 2, z) }); } const f = mergeGeo(F); return mergeGeo2(LUSH.blades(L, 2), f); },
  dry: () => { const R = seeded(12), n = TOUCH ? 14 : 20, L = [], a = col('#7d5f30'), b = [col('#e6c981'), col('#d3ab5c'), col('#f0dca0'), col('#b89a55')]; for (let k = 0; k < n; k++) L.push([k * 2.4 + R(), .4 + R() * .45, .017, .95 + R() * .55, .5 + R() * .8, a, b[k % 4], R() * .12]); return LUSH.blades(L, 2); }
});
// две готовые геометрии с цветами вершин в одну
function mergeGeo2(a, b) { const g = new THREE.BufferGeometry(), n = a.attributes.position.count; for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.Float32BufferAttribute([...a.attributes[k].array, ...b.attributes[k].array], 3)); g.setIndex([...a.index.array, ...Array.from(b.index.array, i => i + n)]); return g; }
Object.assign(SUN.walk, { '#c9bfa8': '#b9a98e', '#efe9da': '#cfc4b0', '#c4b9a4': '#c79384' });
{
  const b0 = box; box = (x, y, z, w, h, d, c, mat, us, skip) => { b0(x, y, z, w, h, d, c, mat, us, skip); if (!SUN.mute) LUSH.mark(x, y, z, w, h, d, c, mat === 'lawn' && c === '#8a8f5f' ? 'sand' : mat); }; // eslint-disable-line no-func-assign
  const u0 = buildHub; buildHub = () => { u0(); LUSH.beds(); }; // eslint-disable-line no-func-assign
  const f0 = flushProps; flushProps = () => { f0(); LUSH.grass(); LUSH.far(); LUSH.top = null; }; // eslint-disable-line no-func-assign
  const a0 = AIR.tick; AIR.tick = function (dt) { a0.call(this, dt); LUSH.tick(); };
}
