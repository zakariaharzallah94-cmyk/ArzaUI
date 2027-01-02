// Relief de l'île (falaises, colline du phare, crique et ponton, récif à l'ouest), texture du relief
// pour l'océan (écume sur les rochers), sentiers, et matériau du sol (herbe, roche, galets, gravier, flaques).
import * as THREE from 'three';
import { fbm2, smoothstep, lerp, clamp, segDist } from './util.js';

export const T_SIZE = 320;
export const T_RES = 320; // cellules
export const T_HALF = T_SIZE / 2;
export const H_MIN = -14, H_MAX = 26;

// Plan de l'île (mètres ; x vers l'est, z vers le sud)
export const POS = {
  lighthouse: { x: 36, z: -16 },
  cottage: { x: 10, z: -8 },
  shed: { x: 24, z: 4 },
  boathouse: { x: -9, z: 44 },
  pier: { x: -3, z0: 45.5, z1: 70, w: 2.4, deck: 1.45 },
  start: { x: 10.8, z: -2.4 },
};
const RAMP = [[6, 21], [0.5, 35], [-3, 43.5], [-4, 54]];
const RAMP_H = [null, 7.0, 1.55, -1.6];
export const REEF = [
  { x: -112, z: -22, r: 9, h: 2.2 }, { x: -122, z: -8, r: 11, h: 2.6 }, { x: -116, z: 7, r: 8, h: 1.9 },
  { x: -131, z: -30, r: 7, h: 1.5 }, { x: -136, z: 2, r: 8, h: 1.8 }, { x: -104, z: -4, r: 6, h: 1.2 },
];

function baseHeight(x, z) {
  const wx = x + fbm2(x * 0.011 + 3.1, z * 0.011 - 7.2, 3) * 16;
  const wz = z + fbm2(x * 0.011 - 5.3, z * 0.011 + 2.7, 3) * 16;
  const d = Math.cbrt(Math.abs(wx / 74) ** 3 + Math.abs(wz / 50) ** 3);
  const plateau = 1 - smoothstep(0.86, 0.985, d);
  let h = 10.5 * plateau;
  h += (fbm2(x * 0.035, z * 0.035, 4) * 1.5 + 0.9) * smoothstep(0.2, 0.8, plateau);
  h += 5.2 * Math.exp(-((x - 36) ** 2 + (z + 16) ** 2) / (2 * 19 * 19)) * plateau;
  const foot = smoothstep(0.985, 1.5, d);
  h += (1 - plateau) * (0.4 + fbm2(x * 0.09, z * 0.09, 3) * 1.6) * (1 - foot);
  h -= 11 * foot;
  return h;
}

function buildHeights() {
  const n = T_RES + 1;
  const H = new Float32Array(n * n);
  const step = T_SIZE / T_RES;
  const rampTop = baseHeight(RAMP[0][0], RAMP[0][1]);
  const RH = [rampTop, ...RAMP_H.slice(1)];
  const flats = [
    { ...POS.lighthouse, r0: 7.5, r1: 14 },
    { ...POS.cottage, r0: 8.5, r1: 14 },
    { ...POS.shed, r0: 4.8, r1: 9 },
  ].map((f) => ({ ...f, h: baseHeight(f.x, f.z) }));
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = -T_HALF + i * step, z = -T_HALF + j * step;
      let h = baseHeight(x, z);
      // crique : couloir qui descend du plateau jusqu'à la plage du ponton
      let best = 1e9, rh = 0;
      for (let k = 0; k < RAMP.length - 1; k++) {
        const [dd, t] = segDist(x, z, RAMP[k][0], RAMP[k][1], RAMP[k + 1][0], RAMP[k + 1][1]);
        if (dd < best) { best = dd; rh = lerp(RH[k], RH[k + 1], smoothstep(0, 1, t)); }
      }
      const m = 1 - smoothstep(4.5, 12, best + fbm2(x * 0.1, z * 0.1, 2) * 2);
      h = lerp(h, rh + fbm2(x * 0.2, z * 0.2, 2) * 0.25, m);
      for (const f of flats) {
        const dd = Math.hypot(x - f.x, z - f.z);
        h = lerp(h, f.h, 1 - smoothstep(f.r0, f.r1, dd));
      }
      // plateforme de l'abri à bateaux
      const db = Math.hypot(x - POS.boathouse.x, z - POS.boathouse.z);
      h = lerp(h, 1.75, 1 - smoothstep(3.8, 7, db));
      // récif
      for (const r of REEF) {
        const dd = Math.hypot(x - r.x, z - r.z) / r.r;
        if (dd < 1.6) h = Math.max(h, r.h * (1 - dd * dd) - 1.4 + fbm2(x * 0.3, z * 0.3, 2) * 0.6);
      }
      H[j * n + i] = h;
    }
  }
  return H;
}

export const HEIGHTS = buildHeights();

export function heightAt(x, z) {
  const n = T_RES + 1;
  const fx = clamp((x + T_HALF) / T_SIZE * T_RES, 0, T_RES - 1e-4);
  const fz = clamp((z + T_HALF) / T_SIZE * T_RES, 0, T_RES - 1e-4);
  const i = Math.floor(fx), j = Math.floor(fz);
  const u = fx - i, v = fz - j;
  const a = HEIGHTS[j * n + i], b = HEIGHTS[j * n + i + 1];
  const c = HEIGHTS[(j + 1) * n + i], d = HEIGHTS[(j + 1) * n + i + 1];
  if (Math.abs(x) > T_HALF || Math.abs(z) > T_HALF) return -14;
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

export function normalAt(x, z, out = new THREE.Vector3()) {
  const e = 0.6;
  return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
}

// Distance (approchée) au rivage le plus proche, pour le volume de la mer
export function coastDistance(x, z) {
  for (const r of [3, 7, 12, 18, 26, 36, 50]) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      if (heightAt(x + Math.cos(a) * r, z + Math.sin(a) * r) < 0.2) return r;
    }
  }
  return 60;
}

// Relief en texture (R = hauteur normalisée) pour l'océan : vagues amorties et écume près des rochers
export function makeHeightTexture() {
  const n = T_RES + 1;
  const data = new Uint8Array(n * n * 4);
  for (let k = 0; k < n * n; k++) {
    data[k * 4] = Math.round(clamp((HEIGHTS[k] - H_MIN) / (H_MAX - H_MIN), 0, 1) * 255);
    data[k * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

// Sentiers de gravier (canvas : 1,6 px par mètre)
export const DOORS = {
  cottage: { x: 10, z: -4.7 },
  shed: { x: 21.5, z: 4.3 },
  lighthouse: { x: 32.8, z: -15.0 },
  boathouse: { x: -6.2, z: 44 },
};
export function makePathTexture() {
  const S = 512, k = S / T_SIZE;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, S, S);
  const P = (x, z) => [(x + T_HALF) * k, (z + T_HALF) * k];
  const line = (pts, w, a) => {
    g.strokeStyle = `rgba(255,255,255,${a})`;
    g.lineWidth = w * k;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    pts.forEach(([x, z], i) => (i ? g.lineTo(...P(x, z)) : g.moveTo(...P(x, z))));
    g.stroke();
  };
  const D = DOORS;
  const routes = [
    [[D.cottage.x, D.cottage.z], [15, -1], [D.shed.x - 1, D.shed.z]],
    [[D.cottage.x, D.cottage.z], [20, -7], [27, -12.5], [D.lighthouse.x, D.lighthouse.z]],
    [[D.cottage.x, D.cottage.z], [8, 4], [7, 14], ...RAMP.slice(0, 3), [D.boathouse.x, D.boathouse.z]],
    [[D.boathouse.x, D.boathouse.z], [-3.2, 45.6]],
  ];
  g.filter = 'blur(2px)';
  for (const r of routes) line(r, 3.6, 0.45);
  g.filter = 'blur(1px)';
  for (const r of routes) line(r, 2.0, 0.9);
  // cours de gravier devant les bâtiments
  g.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [x, z, r] of [[10, -3.5, 4], [22.5, 4.2, 2.6], [32.5, -15, 2.8], [-6, 44, 2.4]]) {
    g.beginPath();
    g.arc(...P(x, z), r * k, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function buildTerrainMesh(tex) {
  const n = T_RES + 1;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * n * 3);
  const step = T_SIZE / T_RES;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i;
    pos[k * 3] = -T_HALF + i * step;
    pos[k * 3 + 1] = HEIGHTS[k];
    pos[k * 3 + 2] = -T_HALF + j * step;
  }
  const idx = new Uint32Array(T_RES * T_RES * 6);
  let p = 0;
  for (let j = 0; j < T_RES; j++) for (let i = 0; i < T_RES; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx[p++] = a; idx[p++] = c; idx[p++] = b;
    idx[p++] = b; idx[p++] = c; idx[p++] = d;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, makeTerrainMaterial(tex));
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.name = 'terrain';
  return mesh;
}

function makeTerrainMaterial(tex) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0, envMapIntensity: 0.45 });
  const U = {
    tGrassD: { value: tex.aerial_grass_rock_diff }, tGrassN: { value: tex.aerial_grass_rock_nor },
    tCliffD: { value: tex.cliff_side_diff }, tCliffN: { value: tex.cliff_side_nor },
    tShoreD: { value: tex.coast_sand_rocks_02_diff }, tShoreN: { value: tex.coast_sand_rocks_02_nor },
    tPathD: { value: tex.gravel_ground_01_diff }, tPathN: { value: tex.gravel_ground_01_nor },
    tPath: { value: tex.pathMask },
    uTMin: { value: -T_HALF }, uTSize: { value: T_SIZE },
    uWet: { value: 1.0 },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWP;
varying vec3 vWN;
uniform sampler2D tGrassD, tGrassN, tCliffD, tCliffN, tShoreD, tShoreN, tPathD, tPathN, tPath;
uniform float uTMin, uTSize, uWet;
float th(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float tn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(th(i), th(i + vec2(1, 0)), u.x), mix(th(i + vec2(0, 1)), th(i + vec2(1, 1)), u.x), u.y); }
vec3 planarN(sampler2D t, vec2 uv, vec3 n){ vec3 tn = texture(t, uv).xyz * 2. - 1.; tn = vec3(tn.xy + n.xz, abs(tn.z) * n.y); return tn.xzy; }`)
      .replace('#include <map_fragment>', `
vec3 nW = normalize(vWN);
float slope = 1.0 - nW.y;
float macro = tn(vWP.xz * 0.045) * 0.6 + tn(vWP.xz * 0.17) * 0.4;
float cliffW = smoothstep(0.24, 0.46, slope + (macro - 0.5) * 0.12);
float pathM = texture(tPath, (vWP.xz - uTMin) / uTSize).r;
float shoreW = (1.0 - smoothstep(1.4, 3.4, vWP.y + (macro - 0.5) * 1.6)) * (1.0 - cliffW);
float pathW = smoothstep(0.25, 0.8, pathM + (macro - 0.5) * 0.3) * (1.0 - cliffW) * (1.0 - shoreW);
float grassW = max(0.0, 1.0 - cliffW - shoreW - pathW);
// herbe (deux échelles pour casser la répétition)
vec2 uvG = vWP.xz / 3.2;
vec3 gD = mix(texture(tGrassD, uvG).rgb, texture(tGrassD, vWP.xz / 11.0).rgb, 0.35) * mix(0.75, 1.1, macro);
vec3 gN = planarN(tGrassN, uvG, nW);
// falaise en triplanaire
vec3 bw = pow(abs(nW), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
vec2 uX = vWP.zy / 6.5, uY = vWP.xz / 6.5, uZ = vWP.xy / 6.5;
vec3 cD = texture(tCliffD, uX).rgb * bw.x + texture(tCliffD, uY).rgb * bw.y + texture(tCliffD, uZ).rgb * bw.z;
vec3 nx = texture(tCliffN, uX).xyz * 2. - 1.; nx = vec3(nx.xy + nW.zy, abs(nx.z) * nW.x);
vec3 ny = texture(tCliffN, uY).xyz * 2. - 1.; ny = vec3(ny.xy + nW.xz, abs(ny.z) * nW.y);
vec3 nz = texture(tCliffN, uZ).xyz * 2. - 1.; nz = vec3(nz.xy + nW.xy, abs(nz.z) * nW.z);
vec3 cN = normalize(nx.zyx * bw.x + ny.xzy * bw.y + nz.xyz * bw.z);
vec2 uvS = vWP.xz / 4.0;
vec3 sD = texture(tShoreD, uvS).rgb;
vec3 sN = planarN(tShoreN, uvS, nW);
vec2 uvP = vWP.xz / 2.6;
vec3 pD = texture(tPathD, uvP).rgb * 0.9;
vec3 pN = planarN(tPathN, uvP, nW);
vec3 albedo = gD * grassW + cD * cliffW * vec3(0.92, 0.95, 1.0) + sD * shoreW + pD * pathW;
vec3 nT = normalize(gN * grassW + cN * cliffW + sN * shoreW + pN * pathW + nW * 0.001);
// flaques sur le sol plat (gravier et herbe tassée) : sombres et lisses, elles renvoient la lampe et les éclairs
float flat_ = smoothstep(0.06, 0.02, slope);
float puddle = smoothstep(0.62, 0.7, tn(vWP.xz * 0.35) * 0.7 + tn(vWP.xz * 1.3) * 0.3) * flat_ * (pathW * 0.9 + grassW * 0.25);
// sol mouillé : plus sombre, plus brillant
float wet = uWet * (0.55 + 0.45 * shoreW);
albedo *= mix(1.0, 0.68, wet);
albedo = mix(albedo, albedo * 0.45, puddle);
nT = normalize(mix(nT, nW, puddle * 0.9));
float terrRough = (0.62 * grassW + 0.46 * cliffW + 0.3 * shoreW + 0.42 * pathW) * mix(1.0, 0.75, wet);
terrRough = mix(terrRough, 0.05, puddle);
diffuseColor.rgb *= albedo;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = terrRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(nT, 0.0)).xyz);');
  };
  m.customProgramCacheKey = () => 'terrain-v1';
  return m;
}
