// Pluie : des milliers de traits fins qui tombent en biais (vent d'ouest) dans une boîte qui suit la caméra.
// Les gouttes s'arrêtent au sol, disparaissent sous les toits, et brillent dans le faisceau de la lampe torche.
import * as THREE from 'three';
import { T_HALF, T_SIZE, H_MIN, H_MAX } from './terrain.js';
import { rng } from './util.js';

function rainGeometry(count) {
  const r = rng(7);
  const seed = new Float32Array(count * 4 * 3);
  const corner = new Float32Array(count * 4 * 2);
  const idx = new Uint32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const s = [r(), r(), r()];
    for (let v = 0; v < 4; v++) {
      seed.set(s, (i * 4 + v) * 3);
      corner.set([v % 2 ? 1 : -1, v < 2 ? 0 : 1], (i * 4 + v) * 2);
    }
    idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 4 * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  g.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

export function createRain(count, heightTex) {
  const U = {
    uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(36, 24, 36) },
    uVel: { value: new THREE.Vector3(5.5, -11, 1.2) }, uLen: { value: 0.55 }, uWidth: { value: 0.006 },
    uFlPos: { value: new THREE.Vector3() }, uFlDir: { value: new THREE.Vector3(0, 0, -1) }, uFlOn: { value: 1 },
    uFlash: { value: 0 }, uGlow: { value: 0 },
    tHeight: { value: heightTex }, uTMin: { value: -T_HALF }, uTSize: { value: T_SIZE }, uHMin: { value: H_MIN }, uHMax: { value: H_MAX },
    // abris (x, z, demi-largeur x, demi-largeur z) et hauteur du toit (w) ; et cylindre de la lanterne
    uShelter: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] },
    uShelterTop: { value: new THREE.Vector3(0, 0, 0) },
    uLantern: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
uniform float uTime, uLen, uWidth, uFlOn, uTMin, uTSize, uHMin, uHMax;
uniform vec3 uCam, uBox, uVel, uFlPos, uFlDir, uShelterTop;
uniform vec4 uShelter[3];
uniform vec4 uLantern;
uniform sampler2D tHeight;
attribute vec3 aSeed;
attribute vec2 aCorner;
varying float vA;
varying float vL;
varying vec2 vC;
void main(){
  vec3 p = aSeed * uBox + uVel * uTime * (0.85 + 0.3 * aSeed.y);
  p = mod(p - uCam + uBox * 0.5, uBox) + uCam - uBox * 0.5;
  vec3 v = normalize(uVel);
  vec3 pos = p - v * uLen * (1.0 - aCorner.y);
  vec3 toCam = normalize(cameraPosition - pos);
  pos += normalize(cross(v, toCam)) * aCorner.x * uWidth * (1.0 + length(cameraPosition - pos) * 0.12);
  float ground = texture(tHeight, (p.xz - uTMin) / uTSize).r * (uHMax - uHMin) + uHMin;
  float hide = step(p.y, max(ground, 0.0));
  for (int i = 0; i < 3; i++) {
    vec4 s = uShelter[i];
    if (s.z > 0.0 && abs(p.x - s.x) < s.z && abs(p.z - s.y) < s.w && p.y < uShelterTop[i]) hide = 1.0;
  }
  if (uLantern.w > 0.0 && length(p.xz - uLantern.xy) < uLantern.w && p.y < uLantern.z) hide = 1.0;
  float d = length(cameraPosition - pos);
  vA = (1.0 - hide) * smoothstep(uBox.x * 0.5, uBox.x * 0.22, d) * smoothstep(0.25, 1.2, d);
  vec3 L = pos - uFlPos;
  vL = uFlOn * smoothstep(0.82, 0.96, dot(normalize(L), uFlDir)) * (1.0 - smoothstep(3.0, 20.0, length(L)));
  vC = aCorner;
  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
}`,
    fragmentShader: `
uniform float uFlash, uGlow;
varying float vA;
varying float vL;
varying vec2 vC;
void main(){
  float edge = 1.0 - abs(vC.x);
  float a = edge * vA * (0.07 + 0.32 * vL + uFlash * 0.35 + uGlow * 0.12) * (0.35 + 0.65 * vC.y);
  gl_FragColor = vec4(mix(vec3(0.62, 0.7, 0.8), vec3(0.95, 0.9, 0.8), vL) * a, 1.0);
}`,
  });
  const mesh = new THREE.Mesh(rainGeometry(count), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.userData.uniforms = U;
  mesh.userData.setCount = (n) => { mesh.geometry.dispose(); mesh.geometry = rainGeometry(n); };
  return mesh;
}
