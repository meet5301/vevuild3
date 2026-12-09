/* VeVuild Technologies — High-Efficiency 3D Sector Network, 3D Databases & Tech Stack */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DUSK = {
  top: '#232a68',
  mid: '#8a5c9c',
  low: '#ffb27a',
  fog: '#4a3670',
  fd: 0.0048,
  sun: '#ffb783',
  si: 2.8,
  dir: [0.84, 0.42, 0.34],
  hs: '#a59ee0',
  hg: '#281f4d',
  hi: 1.15,
  exp: 1.06,
  crest: '#ffb27a',
  ridge: '#2c2966'
};

const SECTOR_COLORS = ['#f5b915', '#ffb27a', '#d8232f', '#3fa7e0', '#13925a'];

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

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.48)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTechBadgeTexture(kind, label, accent) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');

  // Rounded dark indigo glass card
  const r = 34, w = 236, h = 236, x0 = 10, y0 = 10;
  ctx.beginPath();
  ctx.roundRect(x0, y0, w, h, r);
  const bg = ctx.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0, 'rgba(22, 27, 74, 0.94)');
  bg.addColorStop(1, 'rgba(13, 16, 44, 0.96)');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accent;
  ctx.stroke();

  // Soft top corner highlight
  const glow = ctx.createRadialGradient(128, 92, 6, 128, 92, 95);
  glow.addColorStop(0, accent + '44');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fill();

  ctx.save();
  ctx.translate(128, 102);
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'react') {
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.ellipse(0, 0, 50, 19, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'next') {
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18, 22);
    ctx.lineTo(-18, -22);
    ctx.lineTo(22, 26);
    ctx.moveTo(18, -22);
    ctx.lineTo(18, 4);
    ctx.stroke();
  } else if (kind === 'node') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      const px = Math.cos(a) * 44, py = Math.sin(a) * 44;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.font = '700 28px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JS', 0, 2);
  } else if (kind === 'python') {
    // Interlocking geometric Python brackets
    ctx.beginPath();
    ctx.roundRect(-34, -36, 44, 34, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-20, -22, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3fa7e0';
    ctx.fillStyle = '#3fa7e0';
    ctx.beginPath();
    ctx.roundRect(-10, 2, 44, 34, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(20, 22, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'ts') {
    ctx.beginPath();
    ctx.roundRect(-40, -34, 80, 68, 12);
    ctx.stroke();
    ctx.font = '800 34px Sora, Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TS', 0, 3);
  } else if (kind === 'docker') {
    // Container blocks + wave
    for (const [bx, by] of [[-24, -18], [-4, -18], [16, -18], [-14, 0], [6, 0]]) {
      ctx.fillRect(bx, by, 16, 14);
    }
    ctx.beginPath();
    ctx.moveTo(-40, 22);
    ctx.quadraticCurveTo(0, 36, 40, 18);
    ctx.stroke();
  } else if (kind === 'api') {
    // Braces & pulse
    ctx.font = '700 42px Sora, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('{ }', 0, 0);
  } else if (kind === 'cloud') {
    ctx.beginPath();
    ctx.arc(-18, 6, 18, Math.PI * 0.5, Math.PI * 1.6);
    ctx.arc(4, -8, 22, Math.PI * 1.05, Math.PI * 1.95);
    ctx.arc(24, 6, 16, Math.PI * 1.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.stroke();
  } else if (kind === 'k8s') {
    // Heptagon helm wheel
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7 - Math.PI / 2;
      const px = Math.cos(a) * 38, py = Math.sin(a) * 38;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      ctx.moveTo(0, 0);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (kind === 'db') {
    for (const dy of [-24, 0, 24]) {
      ctx.beginPath();
      ctx.ellipse(0, dy, 38, 13, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(17, 20, 47, 0.9)';
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-38, -24);
    ctx.lineTo(-38, 24);
    ctx.moveTo(38, -24);
    ctx.lineTo(38, 24);
    ctx.stroke();
  } else {
    // AI / Cloud neural nodes
    const pts = [[-30, -14], [0, -32], [30, -14], [-20, 22], [20, 22]];
    ctx.lineWidth = 4;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.lineTo(pts[j][0], pts[j][1]);
        ctx.globalAlpha = 0.45;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Label
  ctx.font = '700 28px Sora, Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3e3';
  ctx.fillText(label, 128, 204);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export async function build(canvas, opt) {
  const lightMode = Boolean(opt.light);
  const R = new THREE.WebGLRenderer({
    canvas,
    antialias: !lightMode,
    powerPreference: 'high-performance',
    stencil: false
  });
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = DUSK.exp;
  R.shadowMap.enabled = false; // Zero shadow-pass overhead; lighting & emissive carry contrast cleanly

  const S = new THREE.Scene();
  const C = new THREE.PerspectiveCamera(34, 1, 0.5, 850);
  S.fog = new THREE.FogExp2(DUSK.fog, DUSK.fd);

  const sky = {
    uT: { value: new THREE.Color(DUSK.top) },
    uM: { value: new THREE.Color(DUSK.mid) },
    uL: { value: new THREE.Color(DUSK.low) },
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
    fragmentShader: `varying vec3 v;uniform vec3 uT,uM,uL,uS,uSC,uF;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
      void main(){
        vec3 d=normalize(v);float y=d.y;
        vec3 c=mix(uL,uM,smoothstep(-.02,.16,y));
        c=mix(c,uT,smoothstep(.1,.5,y));
        float s=max(dot(d,normalize(uS)),0.);
        c=mix(uF,c,smoothstep(-.05,.018,y));
        c+=uSC*(pow(s,18.)*.25+pow(s,260.)*.5);
        vec3 g=floor(d*190.);
        float st=step(.9972,h(g))*smoothstep(.14,.45,y);
        c+=st*h(g+3.)*vec3(1.,.94,.86)*.75;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });

  const skyM = new THREE.Mesh(new THREE.SphereGeometry(680, 24, 16), skyMat);
  skyM.frustumCulled = false;
  S.add(skyM);

  const hemi = new THREE.HemisphereLight(DUSK.hs, DUSK.hg, DUSK.hi);
  const sun = new THREE.DirectionalLight(DUSK.sun, DUSK.si);
  S.add(hemi, sun, sun.target);

  /* Theme-matched Dusk Terrain with crisp lightweight coordinate grid (no fwidth overhead) */
  const segs = lightMode ? 56 : 96;
  const tg = new THREE.PlaneGeometry(400, 400, segs, segs);
  tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, tc = [];
  const colDeep = new THREE.Color('#11142f');
  const colMid = new THREE.Color('#232a68');
  const colCrest = new THREE.Color('#643f7d');

  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), y = ground(x, z);
    tp.setY(i, y - 0.25);
    const elev = sm(0, 36, y);
    const n = fbm(x * 0.14, z * 0.14);
    const c = colDeep.clone().lerp(colMid, sm(0.15, 0.85, n * 0.45 + elev * 0.68));
    c.lerp(colCrest, sm(0.55, 1.0, elev) * 0.58);
    tc.push(c.r, c.g, c.b);
  }
  tg.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3));
  tg.computeVertexNormals();

  const terMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.22,
    flatShading: true
  });
  terMat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 cell=abs(fract(vW.xz*.125)-.5);
        float gx=smoothstep(.465,.498,cell.x);
        float gz=smoothstep(.465,.498,cell.y);
        float gline=max(gx,gz);
        float fade=smoothstep(175.,22.,length(vViewPosition));
        totalEmissiveRadiance+=vec3(1.,.72,.48)*gline*.28*fade;`);
  };
  S.add(new THREE.Mesh(tg, terMat));

  /* 1. Sleek Glowing Tech Pillars & Light Beams filling the dusk valley (2 draw calls total) */
  const pillarGeo = new THREE.CylinderGeometry(0.42, 0.68, 1, 6);
  pillarGeo.translate(0, 0.5, 0);
  const pillarMat = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.7 });
  pillarMat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vPy,vSd;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPy=position.y;
        vSd=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPy,vSd;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float topGlow=smoothstep(.85,1.,vPy);
        float band=step(.91,fract(vPy*3.8+vSd*2.))*step(.2,vPy);
        vec3 acc=vSd<.34?vec3(.96,.725,.08):vSd<.68?vec3(1.,.7,.48):vSd<.85?vec3(.25,.65,.88):vec3(.84,.14,.18);
        totalEmissiveRadiance+=acc*(topGlow*1.35+band*.65);`);
  };

  const pillarPalette = ['#11142f', '#191e4a', '#232a68', '#332b6c', '#48306a'].map(c => new THREE.Color(c));
  const pillarMats = [];
  const pillarCols = [];
  const beamGeo = new THREE.CylinderGeometry(0.06, 0.14, 1, 8, 1, true);
  beamGeo.translate(0, 0.5, 0);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, depthWrite: false });
  const beamMats = [];
  const beamCols = [];

  const nodePositions = [];
  const ringMatrices = [];
  const ringColors = [];
  const CELL = lightMode ? 6.2 : 4.6, EXT = lightMode ? 94 : 114;
  const ringGeo = new THREE.RingGeometry(0.45, 0.72, 6);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide
  });
  const circuitPalette = ['#f5b915', '#ffb27a', '#3fa7e0', '#d8232f', '#13925a'].map(c => new THREE.Color(c));
  const dummyMat = new THREE.Matrix4();
  const qRot = new THREE.Quaternion(), upVec = new THREE.Vector3(0, 1, 0);

  for (let i = -EXT; i < EXT; i += CELL) {
    for (let j = -EXT; j < 72; j += CELL) {
      const a = hash(i, j), b = hash(j, i + 3);
      const x = i + (a - 0.5) * 1.8, z = j + (b - 0.5) * 1.8;
      const gy = ground(x, z);

      if (hash(i * 2.3, j * 5.1) > 0.65) {
        nodePositions.push(x, gy + 0.7 + a * 5.6, z);
      }

      if (hash(i * 1.7, j * 3.9) < 0.35) {
        ringMatrices.push(dummyMat.clone().makeTranslation(x, gy + 0.25, z));
        ringColors.push(circuitPalette[Math.floor(hash(i + 1, j + 2) * circuitPalette.length)]);
      }

      /* Distribute sleek glowing tech pillars across the valley & ridges */
      if (hash(i * 3.1, j * 2.7) > 0.44) continue;
      const steep = Math.abs(ground(x + 1, z) - ground(x - 1, z)) + Math.abs(ground(x, z + 1) - ground(x, z - 1));
      if (steep > 4.6) continue;

      const hgt = 2.0 + b * 5.8 + (hash(i + 7, j) > 0.78 ? 4.8 : 0);
      const rad = 0.55 + a * 0.72;
      qRot.setFromAxisAngle(upVec, a * Math.PI);
      pillarMats.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, gy - 0.4, z),
          qRot.clone(),
          new THREE.Vector3(rad, hgt, rad)
        )
      );
      pillarCols.push(pillarPalette[Math.floor(hash(i + 1, j + 4) * pillarPalette.length)]);

      if (hash(i + 5, j + 9) > 0.72) {
        const bh = 8 + a * 12;
        beamMats.push(
          new THREE.Matrix4().compose(
            new THREE.Vector3(x, gy + hgt - 0.5, z),
            qRot.clone(),
            new THREE.Vector3(1, bh, 1)
          )
        );
        beamCols.push(circuitPalette[Math.floor(hash(i + 3, j + 1) * circuitPalette.length)]);
      }
    }
  }

  const circuitRings = new THREE.InstancedMesh(ringGeo, ringMat, ringMatrices.length);
  ringMatrices.forEach((mt, idx) => {
    circuitRings.setMatrixAt(idx, mt);
    circuitRings.setColorAt(idx, ringColors[idx]);
  });
  circuitRings.computeBoundingSphere();
  S.add(circuitRings);

  const pillarsIM = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarMats.length);
  pillarMats.forEach((mt, idx) => {
    pillarsIM.setMatrixAt(idx, mt);
    pillarsIM.setColorAt(idx, pillarCols[idx]);
  });
  pillarsIM.computeBoundingSphere();
  S.add(pillarsIM);

  if (beamMats.length) {
    const beamsIM = new THREE.InstancedMesh(beamGeo, beamMat, beamMats.length);
    beamMats.forEach((mt, idx) => {
      beamsIM.setMatrixAt(idx, mt);
      beamsIM.setColorAt(idx, beamCols[idx]);
    });
    beamsIM.computeBoundingSphere();
    S.add(beamsIM);
  }

  /* Floating dusk light nodes */
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(nodePositions, 3));
  const lm = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uP: { value: 1 }, uT: { value: 0 } },
    vertexShader: 'uniform float uP,uT;varying float f;void main(){vec3 q=position;q.y+=sin(uT*.8+position.x*.2+position.z*.2)*.35;vec4 p=modelViewMatrix*vec4(q,1.);f=exp(p.z*.006);gl_PointSize=clamp(uP*110./-p.z,2.,18.*uP);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying float f;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.);gl_FragColor=vec4(vec3(1.,.72,.35)*a*f*1.5,1.);}'
  });
  S.add(new THREE.Points(lg, lm));

  /* Distant dusk horizon ridge */
  const ig = new THREE.PlaneGeometry(520, 1, 140, 40), ip = ig.attributes.position, ic = new Float32Array(ip.count * 3);
  const prof = x => {
    const g = (c, w, h) => h * Math.exp(-(Math.abs((x - c) / w) ** 1.5));
    return 10 + Math.max(g(-30, 42, 72), g(22, 32, 60), g(64, 36, 66), g(-100, 50, 30), g(130, 60, 34)) + (vn(x * 0.22, 3) - 0.5) * 5;
  };
  const ridge = (x, y) => {
    let a = 1, t = 0, f = 1;
    for (let o = 0; o < 4; o++) {
      const n = 1 - Math.abs(vn(x * f + o * 7, y * f + o * 3) * 2 - 1);
      t += n * n * a;
      a *= 0.5;
      f *= 2.07;
    }
    return t / 1.88;
  };
  const crestCol = new THREE.Color(DUSK.crest), ridgeCol = new THREE.Color(DUSK.ridge), fogCol = new THREE.Color(DUSK.fog);
  for (let i = 0; i < ip.count; i++) {
    const x = ip.getX(i), t = ip.getY(i) + 0.5, n = ridge(x * 0.038 + t * 0.6, t * 2.2 + x * 0.01);
    const y = -60 + (prof(x + (n - 0.5) * 14 * (1 - t)) + 60) * Math.pow(t, 1.25) + (n - 0.5) * 20 * t * (1 - t) * 2;
    ip.setXYZ(i, x, y, (1 - t) * 80 + n * 22 * (1 - t * 0.7));
    const c = ridgeCol.clone().lerp(crestCol, sm(0.54, 0.85, y / 62 + n * 0.34) * 0.68);
    c.lerp(fogCol, sm(34, -6, y) * 0.96);
    c.toArray(ic, i * 3);
  }
  ig.setAttribute('color', new THREE.BufferAttribute(ic, 3));
  ig.computeVertexNormals();
  const ridgeMesh = new THREE.Mesh(ig, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, fog: false, side: 2, flatShading: true }));
  ridgeMesh.material.onBeforeCompile = s => {
    s.uniforms.uF = sky.uF;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;uniform vec3 uF;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uF,smoothstep(38.,-4.,vH)*.97);');
  };
  ridgeMesh.position.set(34, 4, -400);
  ridgeMesh.scale.set(0.86, 0.74, 1);
  S.add(ridgeMesh);

  /* Instanced 3D Database Cylinders across the Dusk Landscape (42 icons, 2 draw calls total) */
  const dbDiscs = [];
  const dbRings = [];
  for (const dy of [-0.62, 0, 0.62]) {
    const d = new THREE.CylinderGeometry(1.05, 1.05, 0.38, 22);
    d.translate(0, dy, 0);
    dbDiscs.push(d.index ? d.toNonIndexed() : d);

    const r = new THREE.TorusGeometry(1.08, 0.065, 8, 28);
    r.rotateX(Math.PI / 2);
    r.translate(0, dy + 0.18, 0);
    dbRings.push(r.index ? r.toNonIndexed() : r);
  }
  dbDiscs.forEach(g => g.deleteAttribute('uv'));
  dbRings.forEach(g => g.deleteAttribute('uv'));

  const dbBodyGeo = mergeGeometries(dbDiscs);
  const dbRingGeo = mergeGeometries(dbRings);
  const dbBodyMat = new THREE.MeshStandardMaterial({ color: '#141942', roughness: 0.26, metalness: 0.75 });
  const dbRingMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffb27a', emissiveIntensity: 1.25, roughness: 0.18 });

  const dbSpots = [
    [42, 4], [20, 26], [12, -16], [-10, 20], [-24, -18], [-38, 12],
    [-58, 4], [-64, -24], [28, -26], [-4, -28], [-50, 26], [48, 26],
    [-82, 12], [-16, 36], [36, 18], [10, 12], [-2, -2], [-28, 4],
    [-46, -6], [-72, -18], [54, -12], [26, 38], [6, 34], [-18, -32],
    [-34, 34], [-62, 22], [-86, -4], [18, -36], [-8, 42], [44, -28],
    [60, 8], [-44, -34], [-70, 32], [32, -8], [-22, 14], [0, -16],
    [14, 2], [-14, -10], [-54, -18], [-30, -28], [4, 24], [-66, -10]
  ];
  const dbCount = lightMode ? 20 : dbSpots.length;
  const dbBodiesIM = new THREE.InstancedMesh(dbBodyGeo, dbBodyMat, dbCount);
  const dbRingsIM = new THREE.InstancedMesh(dbRingGeo, dbRingMat, dbCount);
  const dbPosList = [];
  for (let i = 0; i < dbCount; i++) {
    const [dx, dz] = dbSpots[i];
    const dy = ground(dx, dz) + 2.4 + (i % 4) * 1.1;
    dbPosList.push({ x: dx, y: dy, z: dz, ph: i * 0.75, sc: 1.05 + (i % 3) * 0.28 });
    dbRingsIM.setColorAt(i, new THREE.Color(SECTOR_COLORS[i % SECTOR_COLORS.length]));
  }
  if (dbRingsIM.instanceColor) dbRingsIM.instanceColor.needsUpdate = true;
  S.add(dbBodiesIM, dbRingsIM);

  /* =====================================================================
     5 ARCHITECTURAL 3D SECTOR HUBS
     ===================================================================== */
  const hubDefs = [
    { x: 32, z: 16, h: 15, color: SECTOR_COLORS[0] },
    { x: 6, z: 4, h: 21, color: SECTOR_COLORS[1] },
    { x: -18, z: -6, h: 25, color: SECTOR_COLORS[2] },
    { x: -46, z: -14, h: 18, color: SECTOR_COLORS[3] },
    { x: -74, z: -8, h: 16, color: SECTOR_COLORS[4] }
  ];

  const glowTex = makeGlowTexture();
  const coreGeo = new THREE.IcosahedronGeometry(2.15, 0);
  const coreEdgesGeo = new THREE.EdgesGeometry(coreGeo);
  const innerGeo = new THREE.OctahedronGeometry(1.15, 0);
  const ringOuterGeo = new THREE.TorusGeometry(3.45, 0.08, 10, 42);
  const ringInnerGeo = new THREE.TorusGeometry(2.75, 0.06, 10, 36);
  const baseGeo = new THREE.CylinderGeometry(2.4, 2.8, 0.42, 20);
  const discRimGeo = new THREE.TorusGeometry(2.68, 0.055, 8, 32);
  const groundRingGeo = new THREE.RingGeometry(1.6, 2.2, 28);
  groundRingGeo.rotateX(-Math.PI / 2);

  const alloyMat = new THREE.MeshStandardMaterial({
    color: '#141942',
    roughness: 0.22,
    metalness: 0.8
  });
  const creamRingMat = new THREE.MeshStandardMaterial({
    color: '#fff3e3',
    emissive: '#ffb27a',
    emissiveIntensity: 0.3,
    roughness: 0.18,
    metalness: 0.65,
    transparent: true,
    opacity: 0.88
  });

  const HUBS = hubDefs.map((def, idx) => {
    const gy = ground(def.x, def.z);
    const pos = new THREE.Vector3(def.x, gy + def.h, def.z);
    const group = new THREE.Group();
    group.position.copy(pos);

    const accentMat = new THREE.MeshStandardMaterial({
      color: def.color,
      emissive: def.color,
      emissiveIntensity: 1.5,
      roughness: 0.25,
      metalness: 0.35
    });

    const core = new THREE.Mesh(coreGeo, alloyMat);
    const inner = new THREE.Mesh(innerGeo, accentMat);
    const wire = new THREE.LineSegments(
      coreEdgesGeo,
      new THREE.LineBasicMaterial({ color: def.color, transparent: true, opacity: 0.92 })
    );
    wire.scale.setScalar(1.06);

    const ringA = new THREE.Mesh(ringOuterGeo, creamRingMat);
    ringA.rotation.set(Math.PI * 0.35, idx * 0.5, 0);

    const ringB = new THREE.Mesh(ringInnerGeo, accentMat);
    ringB.rotation.set(-Math.PI * 0.28, idx * 0.7, Math.PI * 0.2);

    const disc = new THREE.Mesh(baseGeo, alloyMat);
    disc.position.y = -3.3;

    const discRim = new THREE.Mesh(discRimGeo, accentMat);
    discRim.rotation.x = Math.PI / 2;
    discRim.position.y = -3.1;

    const beamH = def.h - 3.3;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.58, beamH, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.22, depthWrite: false })
    );
    beam.position.y = -3.3 - beamH / 2;

    const pillarCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, beamH, 6),
      new THREE.MeshBasicMaterial({ color: '#fff3e3', transparent: true, opacity: 0.55 })
    );
    pillarCore.position.y = -3.3 - beamH / 2;

    const anchorRing = new THREE.Mesh(
      groundRingGeo,
      new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    anchorRing.position.set(def.x, gy + 0.35, def.z);
    S.add(anchorRing);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: def.color,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    halo.scale.set(15, 15, 1);

    group.add(core, inner, wire, ringA, ringB, disc, discRim, beam, pillarCore, halo);
    S.add(group);
    return { pos, group, core, wire, ringA, ringB, anchorRing, idx, baseY: pos.y };
  });

  /* Single InstancedMesh for all 15 orbiting sector satellites (1 draw call instead of 15) */
  const SAT_PER_HUB = 3;
  const satGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
  const satMat = new THREE.MeshStandardMaterial({
    color: '#fff3e3',
    emissive: '#f5b915',
    emissiveIntensity: 1.4,
    roughness: 0.2
  });
  const satIM = new THREE.InstancedMesh(satGeo, satMat, HUBS.length * SAT_PER_HUB);
  satIM.frustumCulled = false;
  const satData = [];
  HUBS.forEach((h, hIdx) => {
    const col = new THREE.Color(SECTOR_COLORS[hIdx]);
    for (let k = 0; k < SAT_PER_HUB; k++) {
      const i = hIdx * SAT_PER_HUB + k;
      satIM.setColorAt(i, col);
      satData.push({ hIdx, ang: (k * Math.PI * 2) / SAT_PER_HUB, r: 4.15 + k * 0.35, yOff: (k - 1) * 0.85 });
    }
  });
  if (satIM.instanceColor) satIM.instanceColor.needsUpdate = true;
  S.add(satIM);

  /* Sweeping glowing data conduits connecting the 5 Sector Hubs */
  const curves = [];
  for (let i = 0; i < HUBS.length - 1; i++) {
    const A = HUBS[i].pos, B = HUBS[i + 1].pos;
    const mid1 = A.clone().lerp(B, 0.33).add(new THREE.Vector3(0, 3.2, (i % 2 ? 4 : -4)));
    const mid2 = A.clone().lerp(B, 0.67).add(new THREE.Vector3(0, 3.6, (i % 2 ? -3 : 3)));
    curves.push({ curve: new THREE.CatmullRomCurve3([A, mid1, mid2, B]), color: SECTOR_COLORS[i] });
  }
  const extraArcs = [
    [new THREE.Vector3(56, ground(56, -24) + 10, -24), HUBS[0].pos, HUBS[2].pos, new THREE.Vector3(-42, ground(-42, 28) + 12, 28)],
    [new THREE.Vector3(-28, ground(-28, 44) + 10, 44), HUBS[1].pos, HUBS[3].pos, new THREE.Vector3(-68, ground(-68, -44) + 14, -44)],
    [new THREE.Vector3(24, ground(24, 46) + 11, 46), HUBS[1].pos, HUBS[2].pos, HUBS[4].pos]
  ];
  extraArcs.forEach((pts, i) => {
    curves.push({ curve: new THREE.CatmullRomCurve3(pts), color: SECTOR_COLORS[(i + 1) % SECTOR_COLORS.length] });
  });

  curves.forEach(({ curve, color }, idx) => {
    const tubeMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: idx < 4 ? 0.95 : 0.5,
      roughness: 0.3,
      metalness: 0.4,
      transparent: true,
      opacity: idx < 4 ? 0.92 : 0.6
    });
    S.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, idx < 4 ? 0.065 : 0.042, 6, false), tubeMat));
  });

  /* Instanced luminous data packets streaming along conduits (zero-GC update) */
  const PACKET_COUNT = lightMode ? 28 : 60;
  const packetGeo = new RoundedBoxGeometry(0.32, 0.32, 0.95, 2, 0.12);
  const packetMat = new THREE.MeshStandardMaterial({
    color: '#fff3e3',
    emissive: '#f5b915',
    emissiveIntensity: 1.85,
    roughness: 0.2
  });
  const packetsIM = new THREE.InstancedMesh(packetGeo, packetMat, PACKET_COUNT);
  packetsIM.frustumCulled = false;
  S.add(packetsIM);

  const packets = [];
  for (let i = 0; i < PACKET_COUNT; i++) {
    const cIdx = i % curves.length;
    packets.push({
      cIdx,
      t0: (i / PACKET_COUNT + (cIdx * 0.17)) % 1,
      speed: (0.045 + (i % 5) * 0.012) * (i % 2 === 0 ? 1 : -1)
    });
    packetsIM.setColorAt(i, new THREE.Color(i % 3 === 0 ? '#fff3e3' : curves[cIdx].color));
  }
  if (packetsIM.instanceColor) packetsIM.instanceColor.needsUpdate = true;

  /* Floating 3D IT & Programming Language Holographic Cards (14 across the 5 stages) */
  const techDefs = [
    { kind: 'react', label: 'React', color: '#3fa7e0', x: 24, z: 24, yOff: 12 },
    { kind: 'next', label: 'Next.js', color: '#fff3e3', x: 16, z: -8, yOff: 17 },
    { kind: 'node', label: 'Node.js', color: '#13925a', x: -6, z: 16, yOff: 15 },
    { kind: 'python', label: 'Python', color: '#f5b915', x: -29, z: 6, yOff: 19 },
    { kind: 'db', label: 'Database', color: '#ffb27a', x: -34, z: -22, yOff: 16 },
    { kind: 'ai', label: 'AI & ML', color: '#d8232f', x: -60, z: -2, yOff: 14 },
    { kind: 'ts', label: 'TypeScript', color: '#3fa7e0', x: 38, z: 6, yOff: 11 },
    { kind: 'docker', label: 'Docker', color: '#3fa7e0', x: -12, z: -18, yOff: 21 },
    { kind: 'api', label: 'REST & API', color: '#f5b915', x: 4, z: 22, yOff: 13 },
    { kind: 'cloud', label: 'Cloud', color: '#ffb27a', x: -50, z: 4, yOff: 18 },
    { kind: 'k8s', label: 'Kubernetes', color: '#8f8fc4', x: -66, z: -20, yOff: 16 },
    { kind: 'db', label: 'PostgreSQL', color: '#3fa7e0', x: 14, z: 14, yOff: 11 },
    { kind: 'node', label: 'MongoDB', color: '#13925a', x: -42, z: -4, yOff: 12 },
    { kind: 'python', label: 'Automation', color: '#d8232f', x: -78, z: 6, yOff: 14 }
  ];
  const activeTechDefs = lightMode ? techDefs.slice(0, 8) : techDefs;
  const cardGeo = new RoundedBoxGeometry(3.0, 3.0, 0.16, 2, 0.18);
  const sideMat = new THREE.MeshStandardMaterial({ color: '#1b1f52', roughness: 0.3, metalness: 0.65 });
  const techCards = activeTechDefs.map((td, idx) => {
    const tex = makeTechBadgeTexture(td.kind, td.label, td.color);
    const faceMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    const card = new THREE.Mesh(cardGeo, [sideMat, sideMat, sideMat, sideMat, faceMat, faceMat]);
    const baseY = ground(td.x, td.z) + td.yOff;
    card.position.set(td.x, baseY, td.z);
    card.rotation.y = (idx % 2 ? 0.32 : -0.24);
    S.add(card);
    return { mesh: card, baseY, idx };
  });

  /* Pre-cached camera keyframe arrays for wide and tall viewports (zero per-frame allocations) */
  const buildCamKeys = isTall => {
    const H = HUBS.map(h => h.pos);
    const dz = isTall ? 24 : 17;
    const dx = isTall ? 10 : 12;
    const fovW = isTall ? 44 : 34;
    return [
      { p: 0.0, pos: new THREE.Vector3(H[0].x + (isTall ? 15 : 18), H[0].y + 4.5, H[0].z + (isTall ? 24 : 18)), look: new THREE.Vector3(H[1].x - 8, H[1].y - 3, H[1].z - 4), fov: fovW },
      { p: 0.16, pos: new THREE.Vector3(H[0].x + dx * 0.7, H[0].y + 3.2, H[0].z + dz * 0.75), look: new THREE.Vector3(H[0].x - 2, H[0].y - 0.5, H[0].z), fov: fovW },
      { p: 0.36, pos: new THREE.Vector3(H[1].x + dx * 0.9, H[1].y + 5.0, H[1].z + dz * 0.8), look: new THREE.Vector3(H[1].x - 2, H[1].y - 0.5, H[1].z), fov: fovW + 2 },
      { p: 0.58, pos: new THREE.Vector3(H[2].x + (isTall ? 9 : 11), H[2].y + 4.2, H[2].z + (isTall ? 20 : 14)), look: new THREE.Vector3(H[2].x - 2, H[2].y - 0.8, H[2].z - 2), fov: fovW + 4 },
      { p: 0.78, pos: new THREE.Vector3(H[3].x + dx * 0.85, H[3].y + 6.5, H[3].z + dz * 0.85), look: new THREE.Vector3(H[3].x + 2, H[3].y - 1.5, H[3].z), fov: fovW + 3 },
      { p: 1.0, pos: new THREE.Vector3(H[4].x - (isTall ? 10 : 12), H[4].y + 8.5, H[4].z + (isTall ? 24 : 18)), look: new THREE.Vector3(H[1].x, H[1].y - 2, H[1].z), fov: fovW + 6 }
    ];
  };
  const KEYS_WIDE = buildCamKeys(false);
  const KEYS_TALL = buildCamKeys(true);

  let W = 1, H = 1, time = 0, p = 0, ptr = [0, 0], ptrT = [0, 0];
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  const pt = new THREE.Vector3(), tan = new THREE.Vector3(), lookTarget = new THREE.Vector3();
  const dirVec = new THREE.Vector3(...DUSK.dir).normalize();
  const dummy = new THREE.Object3D();

  function sampleCamera(prog) {
    const keys = W / H < 0.8 ? KEYS_TALL : KEYS_WIDE;
    let i = 0;
    while (i < keys.length - 2 && prog > keys[i + 1].p) i++;
    const A = keys[i], B = keys[i + 1];
    const t = sm(A.p, B.p, prog);
    camPos.lerpVectors(A.pos, B.pos, t);
    camLook.lerpVectors(A.look, B.look, t);
    return A.fov + (B.fov - A.fov) * t;
  }

  function place(dt) {
    time += dt;
    lm.uniforms.uT.value = time;

    for (let i = 0; i < HUBS.length; i++) {
      const h = HUBS[i];
      h.group.position.y = h.baseY + Math.sin(time * 0.9 + i * 1.3) * 0.55;
      h.core.rotation.y = time * 0.35 + i;
      h.core.rotation.x = Math.sin(time * 0.4 + i) * 0.15;
      h.wire.rotation.copy(h.core.rotation);
      h.ringA.rotation.z = time * (0.45 + i * 0.05) + ptr[0] * 0.35;
      h.ringB.rotation.x = -time * (0.52 + i * 0.04) + ptr[1] * 0.3;
      const pulse = 1 + Math.sin(time * 1.6 + i) * 0.16;
      h.anchorRing.scale.setScalar(pulse);
    }

    for (let i = 0; i < dbCount; i++) {
      const db = dbPosList[i];
      dummy.position.set(db.x, db.y + Math.sin(time * 0.8 + db.ph) * 0.35, db.z);
      dummy.rotation.set(0, time * 0.25 + db.ph, 0);
      dummy.scale.setScalar(db.sc);
      dummy.updateMatrix();
      dbBodiesIM.setMatrixAt(i, dummy.matrix);
      dbRingsIM.setMatrixAt(i, dummy.matrix);
    }
    dummy.scale.setScalar(1);
    dbBodiesIM.instanceMatrix.needsUpdate = true;
    dbRingsIM.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < satData.length; i++) {
      const s = satData[i];
      const hubPos = HUBS[s.hIdx].group.position;
      const a = s.ang + time * 0.85;
      dummy.position.set(
        hubPos.x + Math.cos(a) * s.r,
        hubPos.y + s.yOff + Math.sin(time * 1.4 + a) * 0.3,
        hubPos.z + Math.sin(a) * s.r
      );
      dummy.rotation.set(a, a * 0.7, 0);
      dummy.updateMatrix();
      satIM.setMatrixAt(i, dummy.matrix);
    }
    satIM.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < PACKET_COUNT; i++) {
      const pk = packets[i];
      let u = (pk.t0 + time * pk.speed) % 1;
      if (u < 0) u += 1;
      const curve = curves[pk.cIdx].curve;
      curve.getPointAt(u, pt);
      curve.getTangentAt(u, tan);
      dummy.position.copy(pt);
      lookTarget.copy(pt).add(tan);
      dummy.lookAt(lookTarget);
      dummy.updateMatrix();
      packetsIM.setMatrixAt(i, dummy.matrix);
    }
    packetsIM.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < techCards.length; i++) {
      const tc = techCards[i];
      tc.mesh.position.y = tc.baseY + Math.sin(time * 0.75 + tc.idx * 1.1) * 0.65;
      tc.mesh.rotation.y = Math.sin(time * 0.4 + tc.idx) * 0.25 + ptr[0] * 0.25;
      tc.mesh.rotation.x = Math.cos(time * 0.35 + tc.idx) * 0.08 - ptr[1] * 0.18;
    }

    const fov = sampleCamera(p);
    camPos.x += ptr[0] * 1.4;
    camPos.y -= ptr[1] * 0.85;
    const gy = ground(camPos.x, camPos.z) + 3.4;
    if (camPos.y < gy) camPos.y = gy;

    C.position.copy(camPos);
    C.lookAt(camLook);
    if (Math.abs(C.fov - fov) > 0.01) {
      C.fov = fov;
      C.updateProjectionMatrix();
    }

    skyM.position.copy(camPos);
    sun.target.position.set(camLook.x, camLook.y - 12, camLook.z - 8);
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
      p += (prog - p) * (dt === 0 ? 1 : 1 - Math.exp(-dt * 6));
      ptr[0] += (ptrT[0] - ptr[0]) * 0.06;
      ptr[1] += (ptrT[1] - ptr[1]) * 0.06;
      place(dt);
      R.render(S, C);
      return p;
    },
    dispose() {
      R.dispose();
    }
  };
}
