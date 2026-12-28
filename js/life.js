'use strict';
/* Живые люди: складки и швы на одежде, карманы, кроссовки, рисунки на футболках, моргание, брови и рот.
   aK вершины: целая часть = что это (0 кожа, 1 глаз, 2 волосы, 3 верх, 4 низ, 5 обувь, 6 вещь), дробная = рисунок */
const LIFE = {
  px: null, X: [['lid', 2], ['jaw', 2], ['brow', 2]],
  part: n => n === 'head' || n === 'leg' || n === 'arm' || n[2] === '_' ? 0 : n === 'eyes' ? 1 : n === 'brow' || n[0] === 'H' ? 2 : n[0] === 'T' ? 3 : n[0] === 'B' ? 4 : 5,
  // рисунок ткани: у прохожего свой, у формы и маски без рисунка
  kind(o, n, R) { const k = this.part(n); if (k === 3) return o.vest || o.badge ? 3.5 : o.hood ? 3.6 : n === 'T_shirt' ? 3.5 : n === 'T_tee' || n === 'T_shorts' || n === 'T_long' ? 3 + (o.pr ?? 0) / 10 : 3; if (k === 4) return n === 'B_suit' || n === 'B_work' ? 4 : o.vest || o.wide ? 4.2 : n === 'B_sport' ? 4.3 : R > .7 && !o.shorts ? 4.2 : 4.1; if (k === 5) return n === 'S_sne' ? 5.1 : 5; return k; },
  tone(V, a, n, ok) { // средний цвет кожи на куске тела: сводим руки и ноги к лицу
    if (!this.px) return null; let r = 0, g = 0, b = 0, c = 0; for (let i = a; i < a + n; i += ok ? 1 : 5) { if (ok && !ok(i)) continue; const x = clamp(V[i * 2] * 512 | 0, 0, 511), y = clamp((1 - V[i * 2 + 1]) * 256 | 0, 0, 255), k = (y * 512 + x) * 4, d = this.px; r += d[k]; g += d[k + 1]; b += d[k + 2]; c++; } return !c ? null : [r / c, g / c, b / c].map(v => Math.pow(v / 255, 2.2));
  },
  patch(M) {
    M.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK;varying float vK;varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK;vR=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vK;varying vec3 vR;
float hh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float rd(vec3 p){float x=vn(p)*2.-1.;return 1.08-sqrt(x*x+.035);}
float gs(float x,float w){x/=w;return exp(-x*x);}
float ln(float d,float w,float a){return 1.-smoothstep(w,w+a,abs(d));}
float bxd(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
vec2 fold(vec3 p,float k){ // x высота складок, y насколько ткань смята
  if(k<3.5){float a=smoothstep(.165,.205,abs(p.x)),b=vn(p*vec3(7.,5.,7.));
    float r1=rd(vec3(p.x*8.,p.y*30.+b*3.,p.z*8.)),r2=rd(vec3(p.x*5.,(p.y-sqrt(p.x*p.x+.004)*.8+p.x*.25)*17.+b*2.5,p.z*6.+3.));
    float s1=.35+gs(p.y-1.13,.08)*1.1,s2=.22+smoothstep(1.16,1.,p.y)*.8+gs(p.y-1.3,.07)*smoothstep(.09,.17,abs(p.x))*.7;return vec2(mix(r2*s2,r1*s1,a),mix(s2,s1,a));}
  float b=vn(p*vec3(9.,6.,9.)),kn=gs(p.y-.5,.09),an=smoothstep(.27,.1,p.y),cr=smoothstep(.74,.87,p.y);
  float r1=rd(vec3(p.x*7.,p.y*25.+b*3.,p.z*8.)),r2=rd(vec3(p.x*5.,(p.y+sqrt(p.x*p.x+.002)*1.3)*20.+b*2.,p.z*5.));float s=.22+kn*.9+an*1.2;return vec2(mix(r1*s,r2*.8,cr),mix(s,.8,cr));}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
float kd=floor(vK+.05),pt=floor(fract(vK+.05)*10.),fw=length(fwidth(vR)),fd=0.,lod=1.-smoothstep(.004,.012,fw);
if(kd==3.||kd==4.){vec3 p=vR,c=diffuseColor.rgb,vc=vColor;float l=dot(vc,vec3(.3,.6,.1)),aa=fw*1.2+.0004,seam=0.;vec3 c2=l<.22?vec3(.82,.78,.68):mix(vc.brg*.75,vec3(.05,.07,.12),.35)*min(1.,dot(c,vec3(.33))/max(dot(vc,vec3(.33)),.01)+.15);
if(kd==3.){float body=step(abs(p.x),.2);
if(pt==1.)c=mix(c,c2,smoothstep(-aa*30.,aa*30.,sin(p.y*92.))*step(.97,p.y));
else if(pt==2.&&p.z>.02){vec2 q=p.xy-vec2(0.,1.26);float d=length(q),k=smoothstep(aa,-aa,d-.072);c=mix(c,mix(vec3(.95,.45,.2),vec3(.98,.8,.3),clamp(q.y*8.+.5,0.,1.)),k*(1.-step(q.y,.0)*step(.55,fract(q.y*52.))));c=mix(c,c2,smoothstep(aa,-aa,abs(q.y+.092)-.005)*step(abs(q.x),.07));}
else if(pt==3.){vec2 u=vec2(p.x+step(p.z,0.)*3.,p.y)*13.,i=floor(u),f=fract(u)-.5;float r=hh(vec3(i,3.)),r2=hh(vec3(i,7.));f-=vec2(r-.5,r2-.5)*.45;float a=atan(f.y,f.x)+r*6.,q=length(f);float pet=smoothstep(.03,-.03,q-(.2+.1*cos(a*5.)));c=mix(c,r>.5?vec3(.95,.9,.8):vec3(.95,.45,.4),pet);c=mix(c,vec3(.98,.75,.2),smoothstep(.02,-.02,q-.06));float lf=smoothstep(.03,-.03,abs(f.y-f.x*.7-.36)-.05)*step(q,.48);c=mix(c,vec3(.12,.36,.2),lf);}
else if(pt==4.)c=mix(c,c2,smoothstep(-aa,aa,p.y-1.24));
else if(pt==5.&&p.z>.02){seam=max(ln(p.x-.016,.001,aa),ln(p.x+.016,.001,aa))*step(p.y,1.36);float yy=fract((p.y-.02)*11.)-.5;c=mix(c,mix(c2,vec3(.9),.5),smoothstep(aa*1.4,-aa,length(vec2(p.x,yy/11.))-.0055));if(p.y<1.4)seam=max(seam,ln(bxd(p.xy-vec2(.088,1.27),vec2(.036,.042)),.0012,aa));}
else if(pt==7.){float yy=fract(p.y*24.),w=smoothstep(.5-aa*24.,.5+aa*24.,yy);c*=mix(.72,1.12,w);c*=1.-.35*w*ln(fract(p.x*20.)-.5,.03,aa*20.);if(p.z>.02)seam=ln(p.x,.0022,aa);}else if(pt==6.&&p.z>.02){float d=max(bxd(p.xy-vec2(0.,1.055),vec2(.125,.062)),(abs(p.x)-.17+(p.y-1.055)*.75));seam=ln(d,.0016,aa);}
}else{vec3 st=mix(c*1.5,vec3(.75,.5,.25),.5*smoothstep(.03,.2,l));float sx=abs(p.x);
if(pt==1.||pt==2.){if(p.z>.02){float d=length(vec2(sx-.17,p.y-1.))-.085;seam=ln(d,.0015,aa)*step(.86,p.y);c=mix(c,st,ln(d+.007,.0008,aa)*step(.86,p.y)*.6*step(.4,fract((p.y+sx)*130.)));seam=max(seam,ln(p.x-.004,.001,aa)*step(.82,p.y));}
else if(p.z<-.02){vec2 q=vec2(sx-.082,p.y-.885);float d=bxd(q,vec2(.043,.05+abs(q.x)*-.35+.008));seam=ln(d,.0014,aa);c=mix(c,st,ln(d+.006,.0008,aa)*.6);}}
if(pt==2.){float side=smoothstep(.04,.05,sx-.107);vec2 q=vec2(vR.z-.01,p.y-.67);float d=bxd(q,vec2(.055,.07));seam=max(seam,ln(d,.002,aa)*side);seam=max(seam,ln(q.y-.035,.0016,aa)*step(d,0.)*side);c*=1.+.1*side*step(d,0.);}
if(pt==3.&&sx>.107){float z=p.z-.0;c=mix(c,vec3(.85),max(ln(z-.012,.004,aa),ln(z+.012,.004,aa))*smoothstep(.03,.05,sx-.107));}}
vec2 fo=fold(p,kd);fd=fo.x*lod-seam*.5;c*=mix(1.,mix(.8,1.07,smoothstep(.0,.75,fo.x/max(fo.y,.1))),lod*min(1.,fo.y*1.2));c*=1.-seam*.5;c*=.96+.08*vn(p*vec3(420.))*lod;diffuseColor.rgb=c;}
if(kd==2.){vec3 p=vR;float s=vn(vec3(p.x*300.,p.y*22.,p.z*300.)),s2=vn(vec3(p.x*70.,p.y*9.,p.z*70.));diffuseColor.rgb*=mix(1.,mix(.62,1.2,s)*mix(.8,1.12,s2),1.-smoothstep(.002,.008,fw));}
if(kd==7.){vec3 p=vR;float a=atan(p.x,p.z-.03)*46.,k=.5+.5*sin(a);diffuseColor.rgb*=mix(1.,.72+.4*k,1.-smoothstep(.002,.006,fw));diffuseColor.rgb+=.012;}
if(kd==1.){diffuseColor.rgb*=.8;vec3 c=diffuseColor.rgb;float w=smoothstep(.04,.16,c.r-c.g);diffuseColor.rgb=mix(c,vec3(.42,.3,.18)*dot(c,vec3(.8,.7,.3)),w*step(c.g,.5));}
if(kd==5.){vec3 p=vR;float sx=abs(p.x),aa=fw+.0005;if(pt==1.){float so=smoothstep(.03+aa,.03-aa,p.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.85,.82),so);diffuseColor.rgb*=1.-ln(p.y-.017,.0012,aa)*.45;float ac=ln(fract((p.z+p.y*.6)*28.)-.5,.16,.08)*step(.0,p.z)*step(p.z,.085)*step(.04,p.y)*step(p.y,.085)*step(.03,abs(sx-.107));vec3 c2=dot(diffuseColor.rgb,vec3(.33))>.3?vec3(.12,.5,.5):vec3(.9);diffuseColor.rgb=mix(diffuseColor.rgb,c2,ac*(1.-so));float la=step(abs(sx-.107),.021)*step(.05,p.z)*step(p.z,.12)*step(.05,p.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92),la*smoothstep(.1,.5,sin(p.z*420.+abs(sx-.107)*160.)));}else diffuseColor.rgb*=1.-.55*smoothstep(.02+aa,.02-aa,p.y);}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(kd==1.)roughnessFactor=.12;else if(kd==0.)roughnessFactor=.52;else if(kd==5.)roughnessFactor=.5;else if(kd==3.||kd==4.)roughnessFactor=.88;else if(kd==2.)roughnessFactor=.46;else if(kd==7.)roughnessFactor=.95;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if((kd==3.||kd==4.)&&lod>0.){vec3 q=-vViewPosition,sX=dFdx(q),sY=dFdy(q),R1=cross(sY,normal),R2=cross(normal,sX);float H=fd*.0075,det=dot(sX,R1)*faceDirection;vec3 gr=sign(det)*(dFdx(H)*R1+dFdy(H)*R2);normal=normalize(abs(det)*normal-gr);}`);
    };
  },
  // глаза, веки, рот и брови: веки натянуты по глазному яблоку, их кость сжата в ресничную линию
  face(P_, N_, C_, V_, J_, W_, K_, I_, J, F, e0, e1, h0, h1, b0, b1, sk, lash, smile) {
    const B = [9, -9, 9, -9, -9]; for (let i = e0; i < e1; i++) { const x = P_[i * 3], y = P_[i * 3 + 1], z = P_[i * 3 + 2]; if (x < 0) continue; B[0] = Math.min(B[0], x); B[1] = Math.max(B[1], x); B[2] = Math.min(B[2], y); B[3] = Math.max(B[3], y); B[4] = Math.max(B[4], z); }
    const cx = (B[0] + B[1]) / 2, cy = (B[2] + B[3]) / 2, r = (B[3] - B[2]) / 2, zf = B[4], hw = (B[1] - B[0]) / 2, n = P_.length / 3, NX = 8, NY = 5, up = .0062, dn = -.0088, L = J.length; if (!(r > 0)) return null;
    for (const s of [-1, 1]) for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, y = lerp(up, dn, j / NY) * (1 - .35 * u * u), x = u * hw * .93, k = Math.max(0, 1 - (x / hw) ** 2 * .62 - (y / r) ** 2 * .7), z = zf - r * (1 - Math.sqrt(k)) + .0011; P_.push(s * cx + x, cy + y, z); const l = Math.hypot(u * .7, y / r, .8); N_.push(u * .7 / l, y / r / l, .8 / l); const q = j === NY ? lash : sk; C_.push(q.r, q.g, q.b); V_.push(.94, .12); J_.push(L, 0, 0, 0); W_.push(1, 0, 0, 0); K_.push(0); }
    for (let s = 0; s < 2; s++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = n + s * (NX + 1) * (NY + 1) + j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; I_.push(a, c, b, b, c, d); }
    const mY = cy - (F ? .0535 : .0575), zc = zf - .1; for (const [a, b] of h0.map((v, i) => [v, h1[i]])) for (let i = a; i < b; i++) { const x = P_[i * 3], y = P_[i * 3 + 1], z = P_[i * 3 + 2], ax = Math.abs(x); if (z < zc) continue; const c = Math.exp(-(((ax - .027) / .012) ** 2 + ((y - mY) / .012) ** 2)); if (smile && z > zf - .045) { P_[i * 3 + 1] += c * .0078 * smile; P_[i * 3] += Math.sign(x) * c * .003 * smile; } const w = smooth(mY + .0008, mY - .0022, y) * smooth(mY - .085, mY - .05, y) * smooth(zc, zc + .055, z) * smooth(.062, .04, ax); if (w > .01) { let k = 0; for (let q = 0; q < 4; q++) if (J_[i * 4 + q] === 2 && W_[i * 4 + q] > W_[i * 4 + k]) k = q; const f = W_[i * 4 + k]; let e = 3; if (k === 3) e = 2; W_[i * 4 + k] = f * (1 - w); W_[i * 4 + e] = f * w; J_[i * 4 + e] = L + 1; } }
    for (let i = b0; i < b1; i++) { J_[i * 4] = L + 2; W_[i * 4] = 1; W_[i * 4 + 1] = W_[i * 4 + 2] = W_[i * 4 + 3] = 0; }
    return [[0, cy + up, zf - .012], [0, mY + .03, zf - .085], [0, cy + .02, zf]];
  },
  tick(p, dt) {
    const f = p.b.lid; if (!f) return; const d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z); if (d > 14 && p.fz) return; p.fz = d > 14; const b = p.b, q = p.fc || (p.fc = { t: rnd(.5, 4), c: 0, m: 0, w: 0, s: 0 });
    if (p.dead) { f.scale.y = 1; b.jaw.rotation.x = .09; return; } q.t -= dt; if (q.t < 0) { q.t = chance(.15) ? .28 : rnd(1.8, 5.5); q.c = .16; } q.c -= dt; const cl = q.c > 0 ? Math.sin(clamp(q.c / .16, 0, 1) * Math.PI) : 0, scare = p.mode === 'hands' || p.mode === 'duck' || p.mode === 'down' || p.scared > 0, mad = p.aim > .3 || p.mode === 'phone' && 0;
    f.scale.y = Math.max(scare ? .02 : mad ? .4 : .27, cl); q.s -= dt; if (q.s < 0) { q.s = rnd(1.5, 5); q.talk = !scare && chance(p.mode === 'phone' ? .95 : p === player ? .08 : .35); } const j = scare ? .1 + Math.sin(G.time * 9 + p.seed * 9) * .02 : q.talk ? Math.max(0, Math.sin(G.time * 11 + p.seed * 20) * .5 + Math.sin(G.time * 7.3) * .5) * .085 : 0; q.m = damp(q.m, j, 18, dt); b.jaw.rotation.x = q.m; q.w = damp(q.w, scare ? .0055 : mad ? -.0042 : q.talk ? Math.sin(G.time * 2.1 + p.seed * 9) * .0022 : 0, 9, dt); b.brow.position.y = b.brow.userData.y + q.w;
  }
};
{ const s0 = Ped.prototype.sync; Ped.prototype.sync = function (dt) { s0.call(this, dt); if (this.root.visible) LIFE.tick(this, dt); }; }
/* прохожих вдвое больше видов: рюкзаки, сумки, наушники, рисунки на футболках */
{
  const dark = s => { const c = col(s); return c.r * .3 + c.g * .6 + c.b * .1 < .27; }; CIVS.forEach((c, i) => { c.pr = [2, 0, 1, 4, 3, 0, 1, 2, 0, 3, 4, 1][i]; if (dark(c.skin) && !dark(c.hair)) c.hair = '#1c1412'; });
  const A = (o, e) => CIVS.push(Object.assign({ sleeve: 0, long: 0, beard: 0, glasses: 0 }, o, e)); const S0 = ['#f0c4a0', '#d99c72', '#c08256', '#9a6240', '#6b4028', '#e8b48c'];
  A({ skin: S0[0], shirt: '#ffffff', pants: '#38506e', hair: '#d0a860', fem: 1, long: 1 }, { pr: 1, tote: '#f0c85a', shoe: '#f4f1ea' }); A({ skin: S0[2], shirt: '#1f9c98', pants: '#d8c39a', hair: '#1c1412', beard: 1 }, { shorts: 1, pr: 3, pack: '#c8452f', shoe: '#ffffff' }); A({ skin: S0[4], shirt: '#ffd23c', pants: '#2b2b30', hair: '#1c1412', fem: 1 }, { pr: 4, head: '#ffffff', shoe: '#ffffff' }); A({ skin: S0[1], shirt: '#2f4a7a', pants: '#8a7a5c', hair: '#6a6a6a' }, { sleeve: 1, top: 'shirt', glasses: 1, old: 1, big: 1 });
  A({ skin: S0[5], shirt: '#ef5f7a', pants: '#f4efe2', hair: '#8a3b22', fem: 1, long: 1 }, { shorts: 1, pr: 2, glasses: 1, shoe: '#f4f1ea' }); A({ skin: S0[3], shirt: '#22282a', pants: '#5c6a4a', hair: '#1c1412' }, { pr: 2, hat: 'cap', hatc: '#e8402c', wide: 1, head: '#22282a', shoe: '#ffffff' }); A({ skin: S0[0], shirt: '#7fc4b4', pants: '#26304a', hair: '#1c1412', fem: 1, tail: 1 }, { sleeve: 1, top: 'shirt', tote: '#7a4a32' }); A({ skin: S0[1], shirt: '#ff8a3c', pants: '#33465e', hair: '#4a2e1c', goat: 1 }, { sleeve: 1, hood: 1, pack: '#2b3b5a', shoe: '#ffffff' });
  A({ skin: S0[4], shirt: '#f4f1ea', pants: '#b09a72', hair: '#1c1412' }, { shorts: 1, pr: 3, hat: 'straw', shoe: '#ffffff' }); A({ skin: S0[2], shirt: '#8f5fc0', pants: '#22282a', hair: '#2a1d14', fem: 1, long: 1 }, { pr: 0, head: '#ef7fa5', shoe: '#ffffff' });
  // деловые люди, рабочие, спортсмены, пожилые, отдыхающие; рост у всех чуть разный
  const M = (o, e) => A(Object.assign({ skin: S0[1], hair: '#2a1d14', shirt: '#ffffff', pants: '#2b2b30' }, o), e || {});
  if (!TOUCH) {
    M({ skin: S0[0], shirt: '#2b3a55', pants: '#2b3a55', hair: '#6a6a6a' }, { sleeve: 1, tie: 1, top: 'suit', shoe: '#1c1412', ht: 1.03 }); M({ skin: S0[4], shirt: '#8a8276', pants: '#8a8276', hair: '#1c1412' }, { sleeve: 1, tie: 1, top: 'suit', goat: 1, buzz: 1, shoe: '#3a2416' }); M({ skin: S0[5], shirt: '#23262c', pants: '#23262c', hair: '#8a3b22', fem: 1 }, { sleeve: 1, tie: 1, top: 'suit', skirt: 1, glasses: 1, tote: '#2b2b30' });
    M({ skin: S0[3], shirt: '#3f6fa8', pants: '#3f6fa8' }, { sleeve: 1, hat: 'cap', hatc: '#e9b32c', must: 1, shoe: '#5a3a24', ht: .98 }); M({ skin: S0[1], shirt: '#5c6a4a', pants: '#5c6a4a', hair: '#8a6236' }, { sleeve: 1, stubble: 1, shoe: '#5a3a24', big: 1 });
    M({ skin: S0[4], shirt: '#e8402c', pants: '#22282a', hair: '#1c1412' }, { tank: 1, shorts: 1, mus: 3, buzz: 1, tat: 2, shoe: '#ffffff', ht: 1.06 }); M({ skin: S0[2], shirt: '#22282a', pants: '#3f7fd0', hair: '#1c1412', fem: 1, tail: 1 }, { shorts: 1, shoe: '#ffffff', head: '#ffffff', ht: .97 });
    M({ skin: S0[0], shirt: '#a9c3c0', pants: '#8a7a5c', hair: '#b8b2a6', fem: 1 }, { sleeve: 1, old: 1, glasses: 1, top: 'jacket', tote: '#8a4a2c', ht: .94 }); M({ skin: S0[3], shirt: '#d8c39a', pants: '#6d5a48', hair: '#9a948a' }, { old: 1, bald: 1, beard: 1, big: 1, sleeve: 1, top: 'shirt', ht: .96 });
    M({ skin: S0[0], shirt: '#6fb7ea', pants: '#d8c39a', hair: '#d0a860' }, { shorts: 1, pr: 3, hat: 'cap', hatc: '#ffffff', pack: '#5c6a4a', big: 1, shoe: '#ffffff' }); M({ skin: S0[4], shirt: '#ffd23c', pants: '#ffffff', hair: '#1c1412', fem: 1 }, { afro: 1, shorts: 1, pr: 1, glasses: 1, shoe: '#ffffff' }); M({ skin: S0[5], shirt: '#22282a', pants: '#3a3f56', hair: '#ff5c8d', fem: 1 }, { sleeve: 1, hood: 1, pr: 0, wide: 1, head: '#22282a', shoe: '#ffffff' });
  }
  CIVS.forEach((c, i) => { c.ht = c.ht || (c.fem ? .955 : 1) + ((i * 37 % 11) / 10 - .5) * .06; c.fs = 'c' + i; });
}
