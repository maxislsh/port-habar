'use strict';
/* Материалы мира: попиксельный свет, рельеф и зернистость поверхностей, стёкла с отражением.
   Детальные текстуры лежат в data/: R,G — наклон, B — яркость. Собирает tools/textures.py */
const REAL = {
  T: {}, H: {}, L: {}, on: false,
  tex(n) { if (this.T[n]) return this.T[n]; const t = this.T[n] = new THREE.Texture(), i = new Image(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 4, 4); t.image = c; t.needsUpdate = true; this.wait = this.wait || []; this.wait.push(new Promise(r => { i.onload = () => { t.image = i; t.needsUpdate = true; r(); }; i.onerror = r; })); i.src = TEXD[n]; return t; },
  // k: wall — стены и предметы, road, walk, land — рельеф, lawn
  patch(m, k, o = {}) {
    const S = this, tx = { wall: ['plaster'], road: ['asphalt'], asph: ['asphalt'], walk: ['plaster'], lawn: ['grass'], land: ['grass', 'sand', 'rock'], bark: ['bark'] }[k];
    m.onBeforeCompile = s => {
      tx.forEach((n, i) => s.uniforms['dt' + i] = { value: S.tex(n) }); s.uniforms.sat = { value: o.sat ?? .8 };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vWn;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWp=transformed;vWn=normal;\n#ifdef USE_INSTANCING\nvWp+=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2])*.37;\n#endif');
      const one = 'vec4 tri(sampler2D t,vec3 p,vec3 n,float s){vec3 a=abs(n);a=pow(a,vec3(6.));a/=a.x+a.y+a.z;vec3 q=vec3(0.),d=vec3(0.);if(a.y>.02){vec3 c=texture2D(t,p.xz*s).rgb-.5;q+=c.z*a.y;d+=vec3(c.x,0.,c.y)*a.y;}if(a.x>.02){vec3 c=texture2D(t,p.zy*s).rgb-.5;q+=c.z*a.x;d+=vec3(0.,c.y,c.x)*a.x;}if(a.z>.02){vec3 c=texture2D(t,p.xy*s).rgb-.5;q+=c.z*a.z;d+=vec3(c.x,c.y,0.)*a.z;}return vec4(d,q.x);}\n';
      const body = {
        wall: `vec4 q=tri(dt0,vWp,vWn,${o.s || '.33'}),q2=tri(dt0,vWp,vWn,.047);D=q.xyz;float am=${o.a || '1.'};A=(1.+q.w*1.5*am)*(1.+q2.w*1.3*am);${o.dirt ? 'float up=1.-abs(vWn.y);A*=1.-up*.3*smoothstep(1.8,0.,vWp.y)*(.6+q2.w*3.);A*=1.-up*.12*smoothstep(.0,.16,texture2D(dt0,vec2((vWp.x+vWp.z)*.21,vWp.y*.012)).b-.5);' : ''}`,
        road: `vec3 a=texture2D(dt0,vWp.xz*.43).rgb-.5,b=texture2D(dt0,vWp.zx*.061).rgb-.5;D=vec3(a.x,0.,a.y);float lm=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));float pt=smoothstep(.2,.42,lm);A=1.+a.z*2.2+b.z*1.6;vec3 bs=vec3(.105,.104,.108);diffuseColor.rgb=mix(bs*(.8+lm*2.),diffuseColor.rgb*mix(1.,.86,step(0.,b.z)),pt*(.9-.75*smoothstep(.0,.13,a.z+b.z*.7)));`,
        asph: 'vec3 a=texture2D(dt0,vWp.xz*.43).rgb-.5,b=texture2D(dt0,vWp.zx*.061).rgb-.5;D=vec3(a.x,0.,a.y);A=(1.+a.z*2.2+b.z*1.6)*.8;',
        walk: 'vec4 q=tri(dt0,vWp,vWn,.45);vec3 b=texture2D(dt0,vWp.zx*.04).rgb-.5;D=q.xyz*.9;A=(1.+q.w*2.)*(1.+b.z*2.2);float sp=smoothstep(.16,.24,texture2D(dt0,vWp.xz*.11+.3).b-.5);A*=1.-sp*.25;',
        lawn: 'vec3 a=texture2D(dt0,vWp.xz*.62).rgb-.5,b=texture2D(dt0,vWp.zx*.1).rgb-.5;D=vec3(a.x,0.,a.y)*1.5;A=(.92+a.z*2.6)*(1.+b.z*1.1);diffuseColor.rgb*=mix(vec3(1.14,1.,.72),vec3(.86,1.,.9),clamp(.5+b.z*3.,0.,1.));',
        land: 'float lg=smoothstep(.0,.035,diffuseColor.g-max(diffuseColor.r*.94,diffuseColor.b)),st=smoothstep(.9,.72,vWn.y);vec3 a=texture2D(dt0,vWp.xz*.5).rgb-.5,b=texture2D(dt1,vWp.xz*.3).rgb-.5,m2=texture2D(dt1,vWp.zx*.021).rgb-.5;vec4 r=tri(dt2,vWp,vWn,.09);vec3 dg=mix(b,a*1.4,lg);D=mix(vec3(dg.x,0.,dg.y),r.xyz*1.7,st);A=mix(1.+dg.z*mix(1.8,2.3,lg),1.+r.w*4.,st)*(1.+m2.z*2.4);'
      }[k === 'bark' ? 'wall' : k];
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vWn;uniform float sat;' + tx.map((n, i) => `uniform sampler2D dt${i};`).join('') + '\n' + one)
        .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 D=vec3(0.);float A=1.;{float gy=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(gy),diffuseColor.rgb,sat);${body}}\n#ifdef USE_NORMALMAP\nfloat gls=texture2D(metalnessMap,vUv).b;D*=1.-gls;A=mix(A,1.,gls);\n#endif\ndiffuseColor.rgb*=clamp(A,.25,1.7);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(D*${(o.n ?? 1.1).toFixed(2)}*smoothstep(90.,12.,length(vViewPosition)),0.)).xyz);`);
    };
    m.customProgramCacheKey = () => 'real' + k + JSON.stringify(o); return m;
  },
  std(L, o) { const m = new THREE.MeshStandardMaterial(Object.assign({ map: L.map, emissiveMap: L.emissiveMap, vertexColors: L.vertexColors, roughness: .92, metalness: 0, envMapIntensity: .55 }, o)); m.emissive.copy(L.emissive); m.emissiveIntensity = L.emissiveIntensity; m.color.copy(L.color); return m; },
};
