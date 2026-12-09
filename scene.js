/* VeVuild Technologies — Real-time 3D Valley Scene (Original Dusk Template Palette) */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const GAUGE = 1.9;
const LINES = ['#d8232f', '#f5b915', '#13925a', '#3fa7e0', '#f4f1ea'];
const DUSK = {
  top: '#232a68',
  mid: '#8a5c9c',
  low: '#ffb27a',
  fog: '#c08a97',
  fd: 0.0062,
  sun: '#ffb783',
  si: 3.3,
  dir: [0.86, 0.36, 0.3],
  hs: '#8f8fc4',
  hg: '#7a4a4a',
  hi: 0.95,
  night: 0.5,
  exp: 1,
  snow: '#ffe3d6',
  rock: '#7c6088'
};

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function vn(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.1, y * 2.1) * 0.28 + vn(x * 4.3, y * 4.3) * 0.17;

export function ground(x, z) {
  const bend = Math.sin(z * 0.022) * 14;
  const X = x - bend;
  const r = fbm(x * 0.035 + 9, z * 0.035) - 0.5;
  return 37 * sm(6, 78, -X + r * 34) + 27 * sm(16, 96, X + r * 30) + r * 9 * sm(8, 34, Math.abs(X)) + z * 0.05;
}

export async function build(canvas, opt) {
  const lightMode = Boolean(opt.light);
  const R = new THREE.WebGLRenderer({ canvas, antialias: !lightMode, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = DUSK.exp;
  R.shadowMap.enabled = !lightMode;
  if (!lightMode) R.shadowMap.type = THREE.PCFSoftShadowMap;

  const S = new THREE.Scene();
  const C = new THREE.PerspectiveCamera(32, 1, 0.3, 900);
  S.fog = new THREE.FogExp2(DUSK.fog, DUSK.fd);

  const uN = { value: DUSK.night };
  const sky = {
    uT: { value: new THREE.Color(DUSK.top) },
    uM: { value: new THREE.Color(DUSK.mid) },
    uL: { value: new THREE.Color(DUSK.low) },
    uN,
    uF: { value: new THREE.Color(DUSK.fog) },
    uS: { value: new THREE.Vector3(...DUSK.dir) },
    uSC: { value: new THREE.Color(DUSK.sun) }
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: sky,
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 uT,uM,uL,uS,uSC,uF;uniform float uN;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
      void main(){
        vec3 d=normalize(v);float y=d.y;
        vec3 c=mix(uL,uM,smoothstep(-.02,.16,y));
        c=mix(c,uT,smoothstep(.1,.5,y));
        float s=max(dot(d,normalize(uS)),0.);
        c=mix(uF,c,smoothstep(-.05,.015,y));
        c+=uSC*(pow(s,18.)*.28+pow(s,300.)*.6)*(1.-uN*.7);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });

  const skyM = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), skyMat);
  skyM.frustumCulled = false;
  S.add(skyM);

  const hemi = new THREE.HemisphereLight(DUSK.hs, DUSK.hg, DUSK.hi);
  const sun = new THREE.DirectionalLight(DUSK.sun, DUSK.si);
  if (!lightMode) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 260 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.12;
  }
  S.add(hemi, sun, sun.target);

  /* terrain */
  const segs = lightMode ? 88 : 140;
  const tg = new THREE.PlaneGeometry(420, 420, segs, segs);
  tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, tc = [];
  const colA = new THREE.Color('#8d5a41');
  const colB = new THREE.Color('#c79a75');
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), y = ground(x, z);
    tp.setY(i, y - 0.25);
    const n = fbm(x * 0.16, z * 0.16);
    const c = colA.clone().lerp(colB, n);
    tc.push(c.r, c.g, c.b);
  }
  tg.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3));
  tg.computeVertexNormals();
  const ter = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  ter.receiveShadow = !lightMode;
  S.add(ter);

  /* buildings */
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  const hm = new THREE.MeshStandardMaterial({ roughness: 0.86 });
  hm.onBeforeCompile = s => {
    s.uniforms.uN = uN;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL,vSc,vNo;varying float vSd;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vL=position*vSc;vNo=normal;
        vSd=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL,vSc,vNo;varying float vSd;uniform float uN;float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float em=0.;float cam=length(vViewPosition);float lod=smoothstep(150.,30.,cam);
        if(abs(vNo.y)<.5){
          vec2 q=abs(vNo.x)>.5?vec2(vL.z+vSc.z*.5,vL.y):vec2(vL.x+vSc.x*.5,vL.y);
          float wd=abs(vNo.x)>.5?vSc.z:vSc.x;
          float fh=.72;vec2 c=vec2(wd/max(1.,floor(wd/.56)),fh);vec2 id=floor(q/c),f=fract(q/c)*c;
          float slab=step(f.y,.09);float col=max(step(q.x,.1),step(wd-.1,q.x));
          vec3 conc=vec3(.56,.51,.48);
          float brick=.93+.07*step(.5,fract(q.y*9.))*lod;
          diffuseColor.rgb*=brick;
          diffuseColor.rgb=mix(diffuseColor.rgb,conc,max(slab,col)*step(.18,vSd)*.8);
          float w=step(c.x*.25,f.x)*step(f.x,c.x*.75)*step(.27,f.y)*step(f.y,.66)*step(.2,hh(id+vSd*7.));
          float lit=step(1.-.52*uN,hh(id*1.7+vSd*91.+floor(vNo.xz*3.)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.07,.1),w);
          em=w*lit;
          diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,1.3,vL.y));
        }else if(vNo.y>.5){
          float e=max(step(vSc.x*.5-.1,abs(vL.x)),step(vSc.z*.5-.1,abs(vL.z)));
          vec3 cal=mix(vec3(.5,.5,.5),vec3(.72,.71,.69),vSd);
          cal*=.86+.14*step(.5,fract(vL.x*5.))*lod+.06;
          vec3 tile=mix(vec3(.55,.2,.12),vec3(.7,.32,.18),vSd);
          vec3 con=vec3(.6,.54,.49);
          vec3 r=vSd<.46?cal:(vSd<.74?con:tile);
          diffuseColor.rgb=mix(r,con*.8,e*step(vSd,.9));
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=em*mix(vec3(1.,.42,.1),vec3(1.,.66,.32),fract(vSd*17.+vL.y*.9))*(.4+uN*1.05);`);
  };

  const bricks = ['#b0684c', '#bb7752', '#a35c45', '#c48a66', '#b27550', '#97584a', '#cd9f7a', '#b47f66'].map(c => new THREE.Color(c));
  const paint = ['#e8d9bd', '#d9b04c', '#4f9c8f', '#cfd6dc', '#d9776a', '#7aa5c9', '#b64f7d', '#6fae5c'].map(c => new THREE.Color(c));

  const chunks = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), lamps = [];
  const CELL = lightMode ? 2.45 : 1.78, EXT = lightMode ? 92 : 112;
  for (let i = -EXT; i < EXT; i += CELL) {
    for (let j = -EXT; j < 74; j += CELL) {
      const a = hash(i, j), b = hash(j, i + 3);
      const nb = Math.floor((i + 300) / 26) * 13 + Math.floor((j + 300) / 26);
      const an = (hash(nb, 5) - 0.5) * 0.9;
      const x = i + (a - 0.5) * 0.7, z = j + (b - 0.5) * 0.7;
      const gi = Math.round((i + EXT) / CELL), gj = Math.round((j + EXT) / CELL);
      if (gi % 6 === 0 || gj % 9 === 0) {
        if ((gi + gj) % 3 === 0) lamps.push(x, ground(x, z) + 1.3, z);
        continue;
      }
      const steep = Math.abs(ground(x + 1, z) - ground(x - 1, z)) + Math.abs(ground(x, z + 1) - ground(x, z - 1));
      if (steep > 4.2 + a) continue;
      if (hash(i * 3, j * 7) > 0.955) continue;
      const bowl = Math.max(0, 1 - Math.hypot(x - Math.sin(z * 0.022) * 14, z * 0.5 - 4) / 17);
      const tall = hash(i + 9, j) > 0.86 ? 1.6 : 0;
      const hgt = Math.max(1, Math.round(1 + b * 3.1 + tall + bowl * bowl * (3 + 11 * hash(i, j + 8)))) * 0.72 + 0.12;
      const w = CELL * (0.7 + a * 0.26), d = CELL * (0.7 + b * 0.26);
      const key = Math.floor((x + 200) / 40) + '_' + Math.floor((z + 200) / 40);
      if (!chunks.has(key)) chunks.set(key, []);
      const colr = (hash(i + 1, j + 5) > (bowl > 0.2 ? 0.55 : 0.87) ? paint : bricks)[Math.floor(hash(i, j + 2) * 8)];
      Q.setFromAxisAngle(UP, an);
      chunks.get(key).push([
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, ground(x, z) - steep * 0.5 - 0.2, z),
          Q.clone(),
          new THREE.Vector3(w, hgt + steep * 0.5 + 0.2, d)
        ),
        colr
      ]);
    }
  }

  for (const a of chunks.values()) {
    const m = new THREE.InstancedMesh(box, hm, a.length);
    a.forEach(([mt, c], i) => { m.setMatrixAt(i, mt); m.setColorAt(i, c); });
    m.castShadow = m.receiveShadow = !lightMode;
    m.computeBoundingSphere();
    S.add(m);
  }

  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3));
  const lm = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uN, uP: { value: 1 } },
    vertexShader: 'uniform float uP;varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);f=exp(p.z*.006);gl_PointSize=clamp(uP*120./-p.z,2.2,22.*uP);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float uN;varying float f;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.);gl_FragColor=vec4(vec3(1.,.63,.28)*a*f*uN*2.4,1.);}'
  });
  S.add(new THREE.Points(lg, lm));

  /* distant horizon ridge */
  const ig = new THREE.PlaneGeometry(520, 1, 220, 64), ip = ig.attributes.position, ic = new Float32Array(ip.count * 3);
  const prof = x => {
    const g = (c, w, h) => h * Math.exp(-(Math.abs((x - c) / w) ** 1.5));
    return 10 + Math.max(g(-30, 42, 72), g(22, 32, 60), g(64, 36, 66), g(-100, 50, 30), g(130, 60, 34)) + (vn(x * 0.22, 3) - 0.5) * 5;
  };
  const ridge = (x, y) => {
    let a = 1, t = 0, f = 1;
    for (let o = 0; o < 5; o++) {
      const n = 1 - Math.abs(vn(x * f + o * 7, y * f + o * 3) * 2 - 1);
      t += n * n * a;
      a *= 0.5;
      f *= 2.07;
    }
    return t / 1.94;
  };
  const snowCol = new THREE.Color(DUSK.snow), rockCol = new THREE.Color(DUSK.rock), fogCol = new THREE.Color(DUSK.fog);
  for (let i = 0; i < ip.count; i++) {
    const x = ip.getX(i), t = ip.getY(i) + 0.5, n = ridge(x * 0.038 + t * 0.6, t * 2.2 + x * 0.01);
    const y = -60 + (prof(x + (n - 0.5) * 14 * (1 - t)) + 60) * Math.pow(t, 1.25) + (n - 0.5) * 20 * t * (1 - t) * 2;
    ip.setXYZ(i, x, y, (1 - t) * 80 + n * 22 * (1 - t * 0.7));
    const c = rockCol.clone().lerp(snowCol, sm(0.5, 0.78, y / 62 + n * 0.34));
    c.lerp(fogCol, sm(34, -6, y) * 0.96);
    c.toArray(ic, i * 3);
  }
  ig.setAttribute('color', new THREE.BufferAttribute(ic, 3));
  ig.computeVertexNormals();
  const ridgeMesh = new THREE.Mesh(ig, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, side: 2, flatShading: true }));
  ridgeMesh.material.onBeforeCompile = s => {
    s.uniforms.uF = sky.uF;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;uniform vec3 uF;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uF,smoothstep(38.,-4.,vH)*.97);');
  };
  ridgeMesh.position.set(34, 4, -400);
  ridgeMesh.scale.set(0.86, 0.74, 1);
  S.add(ridgeMesh);

  /* sagging catenary network */
  const line = (pts, cl) => {
    const tw = pts.map(([x, z, c]) => new THREE.Vector3(x, ground(x, z) + c, z));
    return {
      tw,
      cl,
      at(u, off = 0) {
        const k = Math.min(tw.length - 2, Math.max(0, Math.floor(u))), f = u - k;
        const A = tw[k], B = tw[k + 1], L = A.distanceTo(B);
        const p = A.clone().lerp(B, f);
        p.y -= 4 * f * (1 - f) * L * 0.035;
        const dx = B.x - A.x, dz = B.z - A.z, n = Math.hypot(dx, dz);
        p.x += -dz / n * off;
        p.z += dx / n * off;
        p.ang = Math.atan2(-dz, dx);
        return p;
      },
      n: tw.length - 1
    };
  };

  const L = [
    line([[58, 22, 15], [34, 17, 15], [8, 11, 24], [-20, 5, 21], [-46, 0, 17], [-72, -5, 14], [-92, -9, 12]], 0),
    line([[-58, 44, 14], [-26, 22, 18], [2, -8, 28], [22, -36, 18], [44, -62, 16], [60, -90, 14]], 1),
    line([[78, -30, 15], [44, -24, 18], [12, -30, 24], [-22, -38, 18], [-52, -40, 16], [-84, -46, 12]], 2),
    line([[20, 56, 16], [10, 30, 22], [-4, -2, 34], [-10, -34, 22], [0, -70, 20], [14, -100, 20]], 3),
    line([[-78, 24, 12], [-40, 34, 16], [0, 40, 22], [40, 46, 16], [70, 40, 14]], 4)
  ];

  const cabM = new THREE.MeshStandardMaterial({ color: '#20242e', roughness: 0.5, metalness: 0.6 });
  const steel = new THREE.MeshStandardMaterial({ color: '#c9ced6', roughness: 0.45, metalness: 0.5 });

  for (const l of L) {
    for (const o of [-GAUGE, GAUGE]) {
      for (let k = 0; k < l.n; k++) {
        const ps = [];
        for (let i = 0; i <= 16; i++) ps.push(l.at(k + Math.min(0.9999, i / 16), o));
        S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ps), 20, 0.032, 5), cabM));
      }
    }
  }

  const parts = [];
  for (const l of L) {
    l.tw.forEach((p, i) => {
      const a = l.at(Math.min(i, l.n - 0.001)).ang, gy = ground(p.x, p.z) - 1, h = p.y - gy - 0.25;
      const col = new THREE.CylinderGeometry(0.2, 0.5, h, 10);
      col.translate(0, h / 2, 0);
      const arm = new RoundedBoxGeometry(0.34, 0.3, 4.4, 2, 0.1);
      arm.translate(0, h, 0);
      const gs = [col, arm];
      for (const s of [-GAUGE, GAUGE]) {
        const b = new RoundedBoxGeometry(1.7, 0.2, 0.16, 2, 0.06);
        b.translate(0, h + 0.16, s);
        gs.push(b);
        for (let k = -3; k <= 3; k++) {
          const w = new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10);
          w.rotateX(Math.PI / 2);
          w.translate(k * 0.24, h + 0.18, s + 0.02);
          gs.push(w);
        }
        const ld = new THREE.BoxGeometry(0.08, 0.9, 0.08);
        ld.translate(0, h + 0.5, s * 0.9);
        gs.push(ld);
      }
      const top = new THREE.BoxGeometry(0.1, 0.1, 3.8);
      top.translate(0, h + 0.95, 0);
      gs.push(top);
      const g = mergeGeometries(gs.map(x => x.index ? x.toNonIndexed() : x).map(x => { x.deleteAttribute('uv'); return x; }));
      g.rotateY(a);
      g.translate(p.x, gy, p.z);
      parts.push(g);
    });
  }
  const tow = new THREE.Mesh(mergeGeometries(parts), steel);
  tow.castShadow = tow.receiveShadow = !lightMode;
  S.add(tow);

  /* rim hub */
  const st = new THREE.Group();
  const E0 = L[0].tw.at(-1);
  const slab = new THREE.Mesh(new RoundedBoxGeometry(11, 0.7, 8, 4, 0.34), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.5 }));
  slab.position.y = 2.2;
  const hall = new THREE.Mesh(new RoundedBoxGeometry(9, 12, 6.4, 3, 0.3), new THREE.MeshStandardMaterial({ color: '#d8232f', roughness: 0.55 }));
  hall.position.y = -5;
  st.add(slab, hall);
  st.position.set(E0.x - 4, E0.y, E0.z);
  if (!lightMode) st.traverse(o => { o.castShadow = o.receiveShadow = true; });
  S.add(st);

  /* instanced pods */
  const ng = a => mergeGeometries(a.map(g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; }));
  const at = (g, x, y, z) => { g.translate(x, y, z); return g; };
  const Y = -2.5;
  const shell = ng([
    at(new RoundedBoxGeometry(2.06, 0.86, 1.82, 6, 0.3), 0, Y - 0.5, 0),
    at(new RoundedBoxGeometry(1.96, 0.46, 1.72, 6, 0.2), 0, Y + 0.68, 0)
  ]);
  const glass = ng([at(new RoundedBoxGeometry(1.98, 1.02, 1.74, 4, 0.16), 0, Y + 0.16, 0)]);
  const tubeA = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, Y + 0.86, 0),
    new THREE.Vector3(0, Y + 1.25, 0.42),
    new THREE.Vector3(0, Y + 1.8, 0.42),
    new THREE.Vector3(0, -0.2, 0.12),
    new THREE.Vector3(0, 0, 0)
  ]), 26, 0.062, 8);
  const fr = [
    tubeA,
    at(new RoundedBoxGeometry(0.62, 0.16, 0.22, 2, 0.06), 0, 0.02, 0),
    at(new RoundedBoxGeometry(1.1, 0.09, 0.7, 2, 0.04), 0, Y + 0.9, 0),
    at(new RoundedBoxGeometry(1.5, 0.1, 1.2, 2, 0.05), 0, Y - 0.92, 0)
  ];
  for (const x of [-0.9, 0.9]) for (const z of [-0.78, 0.78]) fr.push(at(new RoundedBoxGeometry(0.13, 1, 0.13, 2, 0.04), x, Y + 0.16, z));
  for (const x of [-0.36, 0.36]) for (const z of [-0.865, 0.865]) fr.push(at(new THREE.BoxGeometry(0.045, 0.9, 0.03), x, Y + 0.16, z));
  fr.push(at(new THREE.BoxGeometry(0.03, 0.9, 0.04), 0.985, Y + 0.16, 0), at(new THREE.BoxGeometry(0.03, 0.9, 0.04), -0.985, Y + 0.16, 0));
  for (const z of [-0.62, 0.62]) fr.push(at(new RoundedBoxGeometry(1.5, 0.12, 0.34, 2, 0.05), 0, Y - 0.06, z));
  for (const z of [-0.95, 0.95]) fr.push(at(new RoundedBoxGeometry(1.3, 0.09, 0.12, 2, 0.04), 0, Y - 0.62, z));

  const frame = ng(fr);
  const N = 1 + (lightMode ? 24 : 52);
  const lampG = ng([at(new RoundedBoxGeometry(1.3, 0.05, 0.9, 2, 0.02), 0, Y + 0.44, 0)]);
  const mL = new THREE.MeshStandardMaterial({ color: '#fff0d4', emissive: '#ffcf8c', emissiveIntensity: 1.3 });
  const mS = new THREE.MeshPhysicalMaterial({ roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, metalness: 0 });
  const mG = new THREE.MeshPhysicalMaterial({
    color: '#16233a',
    roughness: 0.04,
    metalness: 0.1,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    clearcoat: 1,
    envMapIntensity: 2.2,
    emissive: '#ffb765',
    emissiveIntensity: 0.08
  });
  const mF = new THREE.MeshStandardMaterial({ color: '#2a2f3a', roughness: 0.42, metalness: 0.75 });

  const IM = [
    new THREE.InstancedMesh(shell, mS, N),
    new THREE.InstancedMesh(glass, mG, N),
    new THREE.InstancedMesh(frame, mF, N),
    new THREE.InstancedMesh(lampG, mL, N)
  ];
  IM.forEach((m, i) => {
    m.castShadow = !lightMode && i !== 1;
    m.frustumCulled = false;
    S.add(m);
  });

  const cabs = [{ l: 0, u0: 0, o: -GAUGE, d: 1, hero: 1 }];
  for (let i = 1; i < N; i++) {
    const l = i % 5, d = Math.floor(i / 5) % 2 ? 1 : -1;
    cabs.push({ l, u0: Math.floor(i / 5) / Math.ceil(N / 5) * L[l].n + (l * 0.13), o: d > 0 ? -GAUGE : GAUGE, d, ph: i });
  }
  cabs.forEach((c, i) => IM[0].setColorAt(i, new THREE.Color(LINES[c.l])));

  const glow = new THREE.PointLight('#ffb870', 10.5, 16, 1.6);
  S.add(glow);

  if (!lightMode) {
    const pmrem = new THREE.PMREMGenerator(R);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(skyM.geometry, skyMat));
    S.environment = pmrem.fromScene(envScene, 0.02, 1, 900).texture;
    S.environmentIntensity = 0.55;
    pmrem.dispose();
  }

  /* camera keys relative to hero pod: [p, dx,dy,dz, lx,ly,lz, fov] */
  const K = opt.keys;
  let W = 1, H = 1, time = 0, p = 0, ptr = [0, 0], ptrT = [0, 0], vel = 0;
  const tall = () => W / H < 0.8;
  function key(q, o) {
    const a = tall() ? K.tall : K.wide;
    let i = 0;
    while (i < a.length - 2 && q > a[i + 1][0]) i++;
    const A = a[i], B = a[i + 1], t = sm(A[0], B[0], q);
    for (let k = 0; k < 7; k++) o[k] = A[k + 1] + (B[k + 1] - A[k + 1]) * t;
    return o;
  }

  const tmp = [], pos = new THREE.Vector3(), look = new THREE.Vector3();
  const dirVec = new THREE.Vector3(...DUSK.dir).normalize();

  function place(dt) {
    time += dt;
    const u = 0.55 + p * (L[0].n - 1.45);
    const hero = L[0].at(u, -GAUGE);
    cabs.forEach((c, i) => {
      const l = L[c.l];
      let q = c.hero ? hero : null, hide = 0;
      if (!q) {
        let v = (c.u0 + c.d * time * 0.03) % l.n;
        if (v < 0) v += l.n;
        if (c.l === 0 && Math.abs(v - u) < (c.o < 0 ? 0.42 : 0.5)) hide = 1;
        q = l.at(v, c.o);
      }
      const sw = Math.sin(time * 0.9 + (c.ph || 0)) * 0.03 + (c.hero ? ptr[0] * 0.05 + vel * 0.05 : 0);
      M.makeRotationFromEuler(new THREE.Euler(0, q.ang, sw, 'YXZ'));
      if (hide) M.scale(new THREE.Vector3(0, 0, 0));
      M.setPosition(q);
      IM.forEach(m => m.setMatrixAt(i, M));
    });
    IM.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    glow.position.set(hero.x - 2.4, hero.y - 1.4, hero.z + 3.4);
    key(p, tmp);
    pos.set(hero.x + tmp[0] + ptr[0] * 0.7, hero.y + tmp[1] - ptr[1] * 0.4, hero.z + tmp[2]);
    look.set(hero.x + tmp[3], hero.y + tmp[4], hero.z + tmp[5]);
    const gy = ground(pos.x, pos.z) + 3.2;
    if (pos.y < gy) pos.y = gy;
    C.position.copy(pos);
    C.lookAt(look);
    if (Math.abs(C.fov - tmp[6]) > 0.01) {
      C.fov = tmp[6];
      C.updateProjectionMatrix();
    }
    skyM.position.copy(pos);
    sun.target.position.set(hero.x, hero.y - 14, hero.z - 8);
    sun.position.copy(sun.target.position).addScaledVector(dirVec, 130);
  }

  return {
    size(w, h) {
      W = w;
      H = h;
      const d = Math.min(1.5, devicePixelRatio || 1);
      R.setPixelRatio(d);
      R.setSize(w, h, false);
      C.aspect = w / h;
      C.updateProjectionMatrix();
      lm.uniforms.uP.value = d;
    },
    ptr(x, y) {
      ptrT = [x, y];
    },
    frame(dt, prog) {
      const pv = p;
      p += (prog - p) * (dt === 0 ? 1 : 1 - Math.exp(-dt * 6));
      vel += ((p - pv) / Math.max(dt, 0.008) * 1.5 - vel) * 0.1;
      vel = Math.max(-1, Math.min(1, vel || 0));
      ptr[0] += (ptrT[0] - ptr[0]) * 0.05;
      ptr[1] += (ptrT[1] - ptr[1]) * 0.05;
      place(dt);
      R.render(S, C);
      return p;
    },
    dispose() {
      R.dispose();
    }
  };
}
