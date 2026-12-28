'use strict';
/* Поверхности из фотосканов (data/photo*.js, собирает tools/photo.py), фасады с рельефом и комнатами за стеклом.
   Текстуры подставляются, когда набор загрузился; до этого серые заглушки */
const SURF = {
  U: {}, wet: { value: 0 }, ng: { value: 0 }, day: { value: 1 }, M: {}, sky: { value: null },
  init() {
    const g = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1), k = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); g.needsUpdate = k.needsUpdate = true; this.sky.value = k;
    for (const n of ['asphalt', 'plaster', 'brick', 'conc', 'pave', 'floor', 'grass', 'wood', 'metal', 'cloth']) this.U[n] = { c: { value: g }, b: { value: g }, m: { value: V3(.21, .21, .21) } };
    (REAL.wait = REAL.wait || []).push(this.load());
  },
  async load() {
    try {
      await new Promise((ok, no) => { const s = document.createElement('script'); s.src = OPT.hi && !TOUCH ? 'data/photo.js' : 'data/photo-s.js'; s.onload = ok; s.onerror = no; document.body.append(s); }); const D = window.PHOTOD; window.PHOTOD = null;
      const T = (b, rep) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = TOUCH ? 4 : 8; } else { t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.needsUpdate = true; ok(t); }; i.onerror = no; i.src = 'data:image/webp;base64,' + b; });
      await Promise.all([...Object.keys(this.U).map(async n => { const u = this.U[n], d = D[n]; [u.c.value, u.b.value] = await Promise.all([T(d.c, 1), T(d.b, 1)]); u.m.value.set(...d.m); }), T(D.sky).then(t => { this.sky.value = t; })]);
    } catch (e) { console.warn('фотоповерхности не загрузились', e); }
  },
  // s: повторов на метр, k: сила рисунка, n: рельеф, ra: разброс блеска, real: цвет с фотографии, wet: мокнет под дождём
  patch(m, name, o = {}) {
    const u = this.U[name], f = v => (+v).toFixed(3); m.onBeforeCompile = s => { this.hook(s, u, o); };
    m.customProgramCacheKey = () => 'surf' + name + JSON.stringify(o); void f; return m;
  },
  hook(s, u, o) {
    const f = v => (+v).toFixed(3); Object.assign(s.uniforms, { pc: u.c, pn: u.b, pm: u.m, wet: this.wet, ng: this.ng, day: this.day });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=position;vWn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp,vWn;uniform sampler2D pc,pn;uniform vec3 pm;uniform float wet,ng,day;vec3 sN;float sH,sP,sG;
vec2 sU(out vec3 T,out vec3 B){vec3 a=abs(vWn);if(a.y>.6){T=vec3(1.,0.,0.);B=vec3(0.,0.,1.);return vWp.xz;}B=vec3(0.,1.,0.);if(a.x>a.z){T=vec3(0.,0.,1.);return vWp.zy;}T=vec3(1.,0.,0.);return vWp.xy;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{sG=0.;sP=0.;vec3 T,B;vec2 q=sU(T,B)${o.rot ? '.yx' : ''},p=q*${f(o.s || .4)};vec3 c=texture2D(pc,p).rgb,n=texture2D(pn,p).rgb,lo=texture2D(pn,q.yx*${f((o.s || .4) * .117)}+.37).rgb;
${o.real ? 'c=pow(c,vec3(2.2))/pm;' : 'c=c*c*4.;'}c=mix(vec3(1.),c,${f(o.k ?? 1)})*(1.+(lo.z-.5)*${f(o.lo ?? .45)});sH=n.z;sN=(T*(n.x*2.-1.)+B*(n.y*2.-1.))*${f(o.n ?? .9)}${o.rot ? '' : ''};
${o.dirt ? 'if(abs(vWn.y)<.5){float g=texture2D(pn,vec2(q.x*.35,q.y*.02)).z;c*=1.-smoothstep(.45,.8,g)*.07;c*=mix(.84,1.,smoothstep(0.,1.1+lo.z*1.4,vWp.y));}' : ''}
${o.walk ? 'if(vWn.y>.5){vec2 g=abs(fract(q/2.)-.5);float e=smoothstep(.488,.497,max(g.x,g.y));c*=1.-e*.45;c*=1.+(fract(sin(dot(floor(q/2.),vec2(12.99,78.23)))*43758.5)-.5)*.2;c*=1.-smoothstep(.5,.78,texture2D(pn,q*.043).z)*.26;c*=1.-smoothstep(.6,.75,texture2D(pn,q*.31+.3).z)*.12;}' : ''}
${o.road ? `if(vWn.y>.5){float z=length(vViewPosition);vec2 g=q+(lo.xy-.5)*1.6;vec2 a=q/vec2(7.,5.),i=floor(a),e=abs(fract(a)-.5);float r=fract(sin(dot(i,vec2(41.3,289.1)))*43758.5),r2=fract(r*57.3);if(r<.16){vec2 s=vec2(.16+r2*.2,.14+fract(r2*9.)*.24);float in_=step(e.x,s.x)*step(e.y,s.y),ed=max(abs(e.x-s.x)<.006&&e.y<s.y?1.:0.,abs(e.y-s.y)<.008&&e.x<s.x?1.:0.);c*=mix(1.,.72,in_)*(1.-ed*.35);}
if(z<60.){vec2 k=g*.42,ci=floor(k),cf=fract(k);float c1=9.,c2=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 o=vec2(float(x),float(y)),h=fract(sin(vec2(dot(ci+o,vec2(127.1,311.7)),dot(ci+o,vec2(269.5,183.3))))*43758.5);float l=length(o+h-cf);if(l<c1){c2=c1;c1=l;}else c2=min(c2,l);}float cr=(1.-smoothstep(.006,.022+z*.0007,c2-c1))*smoothstep(.5,.62,texture2D(pn,q*.013+.4).z)*(1.-smoothstep(25.,60.,z));c*=1.-cr*.55;sN*=1.-cr;}
c*=1.-smoothstep(.62,.8,texture2D(pn,q*.05).z)*.28;}` : ''}
diffuseColor.rgb*=clamp(c,.12,2.6);${o.wet ? 'if(vWn.y>.5&&wet>0.){float w=texture2D(pn,q*.021).z*.62+texture2D(pn,q.yx*.0083+.2).z*.38;sP=smoothstep(.66-wet*.16,.74-wet*.16,w-(n.z-.5)*.10)*wet;diffuseColor.rgb*=mix(1.-wet*.42,.36,sP);sN*=1.-sP*.97;}' : ''}}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(roughness+(.5-sH)*${f(o.ra ?? .25)},.05,1.);${o.wet ? 'if(wet>0.&&vWn.y>.5)roughnessFactor=mix(mix(roughnessFactor,.42,wet),.05,sP);' : ''}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(sN*smoothstep(110.,10.,length(vViewPosition)),0.)).xyz);');
  },
  /* фасад: 8 × 8 клеток по 3,2 м. В картинке цвет стены и рам, прозрачность = стекло; высота даёт рельеф; за стеклом комната */
  facade(name, wall, frame, kind, shade) {
    const R = seeded(9 + kind * 7), N = 1024, C = 128, rc = [], h = document.createElement('canvas'); h.width = h.height = N; const H = h.getContext('2d'), hh = v => `rgb(${v},${v},${v})`; H.fillStyle = hh(128); H.fillRect(0, 0, N, N);
    const map = canvasTex(N, N, g => {
      g.fillStyle = wall; g.fillRect(0, 0, N, N); const F = (x, y, w, q, c, z) => { g.fillStyle = c; g.fillRect(x, y, w, q); if (z !== undefined) { H.fillStyle = hh(z); H.fillRect(x, y, w, q); } };
      for (let j = 0; j < 8; j++) {
        if (kind === 0) { F(0, j * C + C - 9, N, 9, '#d9d3c5', 168); F(0, j * C + C - 2, N, 2, '#8d877a', 120); }
        if (kind === 1) { F(0, j * C + 104, N, 24, '#eef0ee', 150); F(0, j * C + 102, N, 2, '#6d7678', 90); F(0, j * C + 126, N, 2, '#7d8688', 90); }
        for (let i = 0; i < 8; i++) {
          const x = i * C, y = j * C; let w, q, Y; if (kind === 0) { w = 62; q = 84; Y = y + 20; } else if (kind === 1) { w = 118; q = 78; Y = y + 20; } else if (kind === 2) { w = i % 2 ? 78 : 48; q = 88; Y = y + 18; } else if (kind === 4) { w = 46; q = 84; Y = y + 24; } else if (kind === 5) { w = 106; q = 98; Y = y + 8; } else { w = 120; q = 104; Y = y + 8; }
          const X = x + (C - w) / 2; if (kind === 0) { F(X - 9, Y - 9, w + 18, q + 16, '#f4f1e9', 160); F(X - 12, Y - 14, w + 24, 7, '#e6e1d4', 190); } if (kind === 2) { F(X - 5, Y - 12, w + 10, 9, '#b98f78', 150); }
          if (kind === 4) { for (const sx of [X - 27, X + w + 5]) { F(sx, Y - 2, 22, q + 4, shade, 168); for (let k = 0; k < 9; k++) F(sx + 3, Y + 4 + k * 9, 16, 3, 'rgba(0,0,0,.28)', 140); } F(X - 6, Y - 13, w + 12, 8, '#f4f1e9', 175); }
          if (kind === 5) { F(x, y, 7, C, '#ffffff', 190); F(x, y + 110, C, 18, '#ffffff', 175); F(x, y + 108, C, 2, '#8a8f92', 90); }
          if (kind < 3 || kind === 4) { g.fillStyle = 'rgba(0,0,0,.16)'; const rn = g.createLinearGradient(0, Y + q, 0, Y + q + 34); rn.addColorStop(0, 'rgba(30,26,20,.28)'); rn.addColorStop(1, 'rgba(30,26,20,0)'); g.fillStyle = rn; g.fillRect(X - 2, Y + q + 6, w + 4, Math.min(30, y + C - Y - q - 6)); }
          F(X - 3, Y - 3, w + 6, q + 6, frame, 100); H.fillStyle = hh(52); H.fillRect(X, Y, w, q);
          g.clearRect(X, Y, w, q); const M = (a, b, c, d) => F(a, b, c, d, frame, 84);
          if (kind === 0) { M(X + w / 2 - 2, Y, 4, q); M(X, Y + q * .3, w, 3); } else if (kind === 1) { M(X + w * .33 - 1, Y, 3, q); M(X + w * .67 - 1, Y, 3, q); M(X, Y + q * .72, w, 2); } else if (kind === 2) { M(X + w / 2 - 2, Y, 4, q); if (w > 60) M(X, Y + q * .5, w, 3); } else if (kind === 4) { M(X + w / 2 - 1.5, Y, 3, q); M(X, Y + q * .4, w, 3); M(X, Y + q * .7, w, 2); } else if (kind === 5) { M(X + w * .5 - 2, Y, 4, q); M(X, Y + q * .8, w, 3); } else { M(X + w / 2 - 1, Y, 3, q); F(X, Y + q - 12, w, 12, shade, 110); }
          if (kind === 0 || kind === 2 || kind === 4) { F(X - 10, Y + q + 3, w + 20, 6, '#ddd8cc', 215); } rc.push(0); void R;
        }
      }
    }); map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = TOUCH ? 4 : 8;
    const src = H.getImageData(0, 0, N, N).data, nm = canvasTex(N, N, g => { const im = g.createImageData(N, N), d = im.data, A = (x, y) => src[((y & N - 1) * N + (x & N - 1)) * 4]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; d[k] = clamp(128 + (A(x - 1, y) - A(x + 1, y)) * 1.1, 0, 255); d[k + 1] = clamp(128 + (A(x, y + 1) - A(x, y - 1)) * 1.1, 0, 255); d[k + 2] = 210; d[k + 3] = 255; } g.putImageData(im, 0, 0); }); nm.encoding = THREE.LinearEncoding;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, normalMap: nm, normalScale: new THREE.Vector2(1, 1), roughness: .86, metalness: 0, emissive: 0xffffff }), u = this.U[name]; m.customProgramCacheKey = () => 'facade' + kind;
    m.onBeforeCompile = s => {
      this.hook(s, u, { s: name === 'brick' ? .42 : .3, n: name === 'brick' ? .8 : .45, k: name === 'brick' ? .9 : .4, lo: .1 });
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 tx=mapTexelToLinear(texture2D(map,vUv));float gl=1.-smoothstep(.35,.65,tx.a);diffuseColor.rgb*=tx.rgb/max(tx.a,.05);diffuseColor.a=1.;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.06,gl);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,gl);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.33,.40)*(.28+.72*day),gl);sN*=1.-gl;')
        .replace('#include <emissivemap_fragment>', `{totalEmissiveRadiance=vec3(0.);if(gl>.01){vec2 g=vUv*8.,id=floor(g),p=fract(g);vec3 V=normalize(vWp-cameraPosition),N=floor(vWn+.5),T=abs(N.x)>.5?vec3(0.,0.,-N.x):vec3(N.z,0.,0.);vec3 d=vec3(dot(V,T),V.y,max(-dot(V,N),.02));
vec4 r=fract(sin(vec4(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3)),dot(id,vec2(419.2,371.9)),dot(id,vec2(93.7,227.1)))+dot(floor(vWn*2.+.5),vec3(3.1,5.7,9.3)))*43758.5453);
float dep=${kind === 1 ? '.95' : kind === 3 ? '.5' : '.75'};vec3 o=vec3(p,0.),t=(vec3(step(0.,d.x),step(0.,d.y),dep)-o)/(d+sign(d)*1e-4);float k=min(t.x,min(t.y,t.z));vec3 q=o+d*k;
vec3 wc=mix(vec3(.62,.55,.45),mix(vec3(.42,.52,.55),vec3(.68,.62,.55),r.y),step(.4,r.x)),c;
if(t.z<t.x&&t.z<t.y){c=wc*.85;vec2 e=q.xy;${kind === 3 ? 'float ty=floor(r.y*3.99);vec3 hu=.55+.45*cos(6.283*(r.x+vec3(0.,.33,.67)));if(ty<.5){float sy=fract(e.y*5.),sx=floor(e.x*26.);if(e.y<.82&&e.y>.1){c=vec3(.16,.13,.1);float a=fract(sin(sx*7.3+floor(e.y*5.)*3.7+r.x*40.)*917.3);if(sy>.14&&sy<.45+a*.4&&fract(e.x*26.)>.12)c=.5+.45*cos(6.283*(a*3.+vec3(0.,.33,.67)));}}else if(ty<1.5){c=mix(vec3(.86,.78,.68),hu,.25);vec2 m=vec2(fract(e.x*2.)-.5,e.y);float a=fract(sin(floor(e.x*2.)*9.1+r.z*31.)*417.3);vec3 k=.55+.4*cos(6.283*(a+vec3(0.,.33,.67)));if(length((m-vec2(0.,.78))*vec2(1.25,1.))<.062)c=vec3(.93,.88,.8);if(abs(m.x)<.13-.05*smoothstep(.5,.6,m.y)*step(m.y,.64)+.0&&m.y>.42&&m.y<.7)c=k;if(abs(m.x)<.1&&m.y>.1&&m.y<=.42&&abs(m.x)>.012)c=k.zxy*.6;if(e.y<.1)c=vec3(.95,.92,.86);}else if(ty<2.5){c=vec3(.42,.27,.17);float ry=fract(e.y*4.5);vec2 g2=vec2(fract(e.x*8.)-.5,(ry-.42)*.9);float a=fract(sin(floor(e.x*8.)*7.7+floor(e.y*4.5)*3.1)*517.);if(e.y<.86){if(ry<.12)c=vec3(.9,.84,.74);else if(length(g2)<.34)c=mix(vec3(.93,.62,.3),mix(vec3(.98,.86,.66),hu,.6),step(.5,a))*(1.15-.6*length(g2-vec2(-.1,.1)));}}else{c=mix(vec3(.93,.9,.84),hu,.18);float q1=sin(e.x*23.+r.z*9.)*.5+.5,q2=sin(e.x*57.)*.5+.5;if(e.y<.3+.22*q1*q2)c=mix(vec3(.2,.42,.2),vec3(.5,.72,.3),q2);if(e.y<.16)c=vec3(.75,.42,.3);if(abs(e.y-.72)<.13&&abs(fract(e.x*2.)-.5)<.3)c=hu;}' : 'if(e.x>.18+r.y*.3&&e.x<.5+r.y*.3&&e.y>.45&&e.y<.78)c=mix(vec3(.12,.16,.2),vec3(.5,.32,.2),r.z);if(e.y<.38&&e.x>.55-r.z*.4&&e.x<.95-r.z*.3)c=vec3(.2,.13,.09)*(1.+r.w);'}}
else if(t.y<t.x)c=d.y>0.?vec3(.8,.78,.72):vec3(.3,.22,.15);else c=wc*.68;c*=mix(1.,.45,q.z/dep);
float lt=step(${kind === 3 ? '.25' : kind === 1 ? '.52' : '.58'},r.w);vec3 lc=mix(vec3(1.,.72,.42),mix(vec3(1.,.86,.66),vec3(.72,.86,1.),step(.6,r.y)),r.x);float lamp=smoothstep(.34,.02,length(q.xy-vec2(.5,1.)))*1.6+.75;
${kind !== 3 ? `float cu=step(.45,r.z);vec2 w=abs(p-.5);float cw=${kind === 1 || kind === 5 ? '0.' : '.10+.12*r.x'};if(cu>.5){vec2 a=o.xy+d.xy*(.05/d.z);float e=${kind === 1 || kind === 5 ? 'step(1.-r.x*.75,a.y+.08)' : 'step(abs(abs(a.x-.5)-.27),cw)'};float f=.8+.2*sin(${kind === 1 || kind === 5 ? 'a.y*170.' : 'a.x*120.'});vec3 cc=mix(vec3(.78,.74,.66),vec3(.55,.42,.36),step(.7,r.y));c=mix(c,cc*f*1.15,e);lamp=mix(lamp,.8,e);}` : ''}
float fw=max(fwidth(g.x),fwidth(g.y));c=mix(c,wc*.5,smoothstep(.25,.6,fw));float fr=.45+.55*pow(1.-d.z,3.);
totalEmissiveRadiance=c*gl*(day*.3*(1.-.5*fr)+lt*ng*lc*lamp*${kind === 3 ? '1.5' : '1.15'}+.012);}}`);
    }; return m;
  }
};
/* новые материалы ложатся поверх прежних */
{ const m0 = makeMats; makeMats = () => { m0(); SURF.init(); if (!OPT.hi) return; const S = (n, o, p) => SURF.patch(new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .85, metalness: 0 }, p)), n, o); // eslint-disable-line no-func-assign
  MATS.road = S('asphalt', { s: .32, n: 1.1, wet: 1, road: 1, real: 1, k: .8, lo: .35 }, { roughness: .92 }); MATS.walk = S('conc', { s: .3, n: .5, wet: 1, walk: 1, lo: .22, k: .8 }, { roughness: .88 }); MATS.lawn = S('grass', { s: .42, n: 1.1, real: 1, k: 1, lo: .9 }, { roughness: .95 });
  MATS.wall = S('plaster', { s: .34, n: .45, dirt: 1, k: .5, lo: .12 }, { roughness: .88 }); MATS.in = S('plaster', { s: .4, n: .3, k: .32, lo: .1 }, { roughness: .8 }); MATS.brick = S('brick', { s: .42, n: .9, dirt: 1 }, { roughness: .88 });
  MATS.wood = S('floor', { s: .5, n: .5, ra: .5, lo: .3 }, { roughness: .42 }); MATS.tile = SURF.tile(); { const c = MATS.corr; MATS.corr = S('metal', { s: .5, n: .3, k: .8, dirt: 1 }, { roughness: .5, metalness: .35, map: c.map }); }
  MATS.f0 = SURF.facade('plaster', '#ece6da', '#f6f4ee', 0); MATS.f1 = SURF.facade('conc', '#c4c8c6', '#2b3336', 1); MATS.f2 = SURF.facade('brick', '#d9c2ae', '#efe9dc', 2); MATS.f3 = SURF.facade('conc', '#20282b', '#20282b', 3, '#20282b'); }; }
SURF.tile = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: 0 }), u = SURF.U.conc; m.customProgramCacheKey = () => 'tile'; m.onBeforeCompile = s => { SURF.hook(s, u, { s: .5, n: .06, k: .3, lo: .2, ra: .2 }); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n{vec3 T,B;vec2 q=sU(T,B)/.6,e=abs(fract(q)-.5),i=floor(q);float w=fwidth(q.x)+fwidth(q.y),j=smoothstep(.485-w*.5,.497,max(e.x,e.y))*smoothstep(.6,.1,w),h=fract(sin(dot(i,vec2(12.99,78.23)))*43758.5);diffuseColor.rgb*=(1.-j*.5)*(.93+h*.1);roughnessFactor=mix(roughnessFactor+h*.1,.8,j);}'); }; return m; };
