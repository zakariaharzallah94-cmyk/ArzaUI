// Océan de tempête : houle de Gerstner (mêmes vagues en GLSL et en JS pour faire tanguer le chalutier),
// vagues amorties sur les hauts-fonds, écume sur les crêtes et contre les rochers, reflets du ciel.
import * as THREE from 'three';
import { heightAt, T_HALF, T_SIZE, H_MIN, H_MAX } from './terrain.js';
import { clamp } from './util.js';

const G = 9.81;
// longueur d'onde (m), amplitude (m), direction (degrés depuis +x), raideur Q
const RAW = [
  [82, 1.05, 8, 0.55], [44, 0.6, -20, 0.6], [25, 0.34, 32, 0.65],
  [14, 0.18, -38, 0.6], [8.5, 0.08, 64, 0.5],
];
export const WAVES = RAW.map(([L, A, deg, Q], i) => {
  const k = (2 * Math.PI) / L;
  const a = (deg * Math.PI) / 180;
  return { k, A, Q, w: Math.sqrt(G * k), dx: Math.cos(a), dz: Math.sin(a), ph: i * 1.7 };
});

const glslWaves = WAVES.map((w) => `
  { float f = ${w.k.toFixed(5)} * dot(vec2(${w.dx.toFixed(5)}, ${w.dz.toFixed(5)}), wpo) - ${w.w.toFixed(5)} * uTime + ${w.ph.toFixed(3)};
    float c = cos(f), s = sin(f), a = ${w.A.toFixed(4)} * damp;
    disp += vec3(${(w.Q * w.dx).toFixed(5)} * a * c, a * s, ${(w.Q * w.dz).toFixed(5)} * a * c);
    nrm -= vec3(${(w.dx * w.k).toFixed(5)} * a * c, ${(w.Q * w.k).toFixed(5)} * a * s, ${(w.dz * w.k).toFixed(5)} * a * c); }`).join('');

export function shoreDamp(x, z) {
  const depth = Math.max(-heightAt(x, z), 0);
  return clamp(depth / 9, 0.08, 1);
}

// Hauteur de la mer en (x, z) à l'instant t (approximation : sans le déplacement horizontal)
export function waveHeight(x, z, t) {
  const damp = shoreDamp(x, z);
  let y = 0;
  for (const w of WAVES) y += w.A * damp * Math.sin(w.k * (w.dx * x + w.dz * z) - w.w * t + w.ph);
  return y;
}

function oceanGeometry(n) {
  const R = 1700;
  const map = (u) => Math.sign(u) * (0.12 * Math.abs(u) + 0.88 * Math.abs(u) ** 3) * R;
  const verts = n + 1;
  const pos = new Float32Array(verts * verts * 3);
  for (let j = 0; j < verts; j++) for (let i = 0; i < verts; i++) {
    const k = (j * verts + i) * 3;
    pos[k] = map(-1 + (2 * i) / n);
    pos[k + 2] = map(-1 + (2 * j) / n);
  }
  const idx = new Uint32Array(n * n * 6);
  let p = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * verts + i, b = a + 1, c = a + verts, d = c + 1;
    idx[p++] = a; idx[p++] = c; idx[p++] = b;
    idx[p++] = b; idx[p++] = c; idx[p++] = d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(verts * verts * 3).fill(0), 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * 1.5);
  return g;
}

export function createOcean({ heightTex, normalTex, envMap, res }) {
  normalTex.wrapS = normalTex.wrapT = THREE.RepeatWrapping;
  const U = {
    uTime: { value: 0 }, uFlash: { value: 0 }, uGlow: { value: 0 },
    tHeight: { value: heightTex }, tNormal: { value: normalTex },
    uTMin: { value: -T_HALF }, uTSize: { value: T_SIZE }, uHMin: { value: H_MIN }, uHMax: { value: H_MAX },
  };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0, envMap, envMapIntensity: 1.0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    const head = `
uniform float uTime, uFlash, uGlow, uTMin, uTSize, uHMin, uHMax;
uniform sampler2D tHeight, tNormal;
varying vec3 vWP;
varying vec3 vWN;
varying float vWaveH;
varying float vJac;`;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>' + head)
      .replace('#include <beginnormal_vertex>', `
vec2 wpo = position.xz;
float terr = texture(tHeight, (wpo - uTMin) / uTSize).r * (uHMax - uHMin) + uHMin;
float damp = clamp(max(-terr, 0.0) / 9.0, 0.08, 1.0);
vec3 disp = vec3(0.0);
vec3 nrm = vec3(0.0, 1.0, 0.0);
${glslWaves}
vec3 objectNormal = normalize(nrm);
vWaveH = disp.y;
vJac = nrm.y;
vWN = objectNormal;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position + disp;\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>' + head + `
float oh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float on(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(oh(i), oh(i + vec2(1, 0)), u.x), mix(oh(i + vec2(0, 1)), oh(i + vec2(1, 1)), u.x), u.y); }`)
      .replace('#include <map_fragment>', `
float terrF = texture(tHeight, (vWP.xz - uTMin) / uTSize).r * (uHMax - uHMin) + uHMin;
float depthF = max(-terrF, 0.0);
vec2 uv1 = vWP.xz * 0.04 + vec2(uTime * 0.021, uTime * 0.007);
vec2 uv2 = vWP.xz * 0.115 + vec2(-uTime * 0.016, uTime * 0.025);
vec3 dn = texture(tNormal, uv1).xyz * 2.0 - 1.0 + texture(tNormal, uv2).xyz * 2.0 - 1.0;
float br = on(vWP.xz * 0.35 + vec2(uTime * 0.12, 0.0)) * 0.6 + on(vWP.xz * 1.3 - vec2(0.0, uTime * 0.2)) * 0.4;
float crest = smoothstep(0.84, 0.74, vJac) * smoothstep(0.25, 0.65, br);
float band = 0.5 + 0.5 * sin(depthF * 3.2 - uTime * 1.9 + br * 5.0);
float shore = (1.0 - smoothstep(0.0, 3.2, depthF)) * mix(0.45, 1.0, band) * smoothstep(0.15, 0.55, br + 0.25);
shore = max(shore, 1.0 - smoothstep(-0.6, 0.35, depthF - max(terrF + 0.4, 0.0)));
float foam = clamp(crest * 0.85 + shore, 0.0, 1.0);
vec3 water = mix(vec3(0.010, 0.045, 0.048), vec3(0.003, 0.012, 0.016), smoothstep(0.8, 8.0, depthF));
diffuseColor.rgb = mix(water, vec3(0.52, 0.57, 0.6), foam);
vec3 nOcean = normalize(normalize(vWN) + vec3(dn.x, 0.0, dn.y) * mix(0.16, 0.05, foam));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.12, 0.8, foam);')
      // reflet de la lune et des lampes : une traînée scintillante, jamais une tache qui éblouit (pas de halo de bloom)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.directSpecular = min(reflectedLight.directSpecular * 0.6, vec3(0.55 + uFlash * 2.0));`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(nOcean, 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(0.012, 0.07, 0.065) * smoothstep(-0.4, 1.8, vWaveH) * (0.06 + uFlash * 1.1 + uGlow) * (1.0 - foam);
totalEmissiveRadiance += vec3(0.5, 0.55, 0.6) * foam * (0.012 + uFlash * 0.35 + uGlow * 0.3);`);
  };
  m.customProgramCacheKey = () => 'ocean-v2';
  const mesh = new THREE.Mesh(oceanGeometry(res), m);
  mesh.frustumCulled = false;
  mesh.name = 'ocean';
  mesh.userData.uniforms = U;
  mesh.userData.setRes = (n) => { mesh.geometry.dispose(); mesh.geometry = oceanGeometry(n); };
  return mesh;
}
