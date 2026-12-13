// Faisceaux du phare : deux cônes de lumière volumétrique (doux sur les bords, qui s'éteignent avec la distance,
// avec la pluie qui scintille dedans) et l'éblouissement quand le faisceau balaie le joueur.
import * as THREE from 'three';
import { glowTexture } from './boat.js';

const LEN = 720;

function beamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uI: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color(1.0, 0.86, 0.62) } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
varying vec3 vWP;
varying vec3 vWN;
varying float vAlong;
void main(){
  vAlong = position.z / ${LEN.toFixed(1)};
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWP = wp.xyz;
  vWN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,
    fragmentShader: `
uniform float uI, uTime;
uniform vec3 uColor;
varying vec3 vWP;
varying vec3 vWN;
varying float vAlong;
float bh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(bh(i), bh(i + vec3(1,0,0)), f.x), mix(bh(i + vec3(0,1,0)), bh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(bh(i + vec3(0,0,1)), bh(i + vec3(1,0,1)), f.x), mix(bh(i + vec3(0,1,1)), bh(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  vec3 V = normalize(cameraPosition - vWP);
  float ndv = abs(dot(normalize(vWN), V));
  float soft = pow(ndv, 3.2);
  float fall = exp(-vAlong * 3.2) * (1.0 - smoothstep(0.75, 1.0, vAlong));
  float apex = smoothstep(0.0, 0.006, vAlong);
  float camD = length(cameraPosition - vWP);
  float camFade = smoothstep(1.2, 9.0, camD);
  float rain = 0.65 + 0.7 * bn(vWP * vec3(0.45, 0.12, 0.45) + vec3(uTime * 2.2, uTime * 4.0, uTime * 0.6));
  float a = uI * soft * fall * apex * camFade * rain;
  gl_FragColor = vec4(uColor * a, 1.0);
}`,
  });
}

export class Beams {
  constructor(scene, lens, lampWorld) {
    this.lens = lens;
    this.lampWorld = lampWorld.clone();
    this.mat = beamMaterial();
    const geo = new THREE.CylinderGeometry(LEN * Math.tan(THREE.MathUtils.degToRad(2.4)), 0.42, LEN, 40, 30, true);
    geo.translate(0, LEN / 2, 0);
    geo.rotateX(Math.PI / 2);
    this.cones = [];
    for (const s of [0, Math.PI]) {
      const m = new THREE.Mesh(geo, this.mat);
      m.rotation.y = s;
      m.rotation.x = 0.012 * (s ? -1 : 1) * 0; // à plat
      m.frustumCulled = false;
      m.renderOrder = 4;
      m.visible = false;
      lens.add(m);
      this.cones.push(m);
    }
    // éblouissement
    this.glareMat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
    this.glare = new THREE.Sprite(this.glareMat);
    this.glare.position.copy(lampWorld);
    this.glare.renderOrder = 7;
    this.glare.visible = false;
    scene.add(this.glare);
    this.level = 0; // 0 = éteint, 1 = allumé
    this.speed = 0;
    this.facing = 0;
  }

  update(t, dt, camera) {
    this.lens.rotation.y += this.speed * dt;
    const on = this.level > 0.01;
    for (const c of this.cones) c.visible = on;
    this.glare.visible = on;
    this.mat.uniforms.uTime.value = t;
    this.mat.uniforms.uI.value = 0.33 * this.level;
    if (!on) { this.facing = 0; return; }
    // vers la caméra ?
    const to = new THREE.Vector3().subVectors(camera.position, this.lampWorld);
    const dist = to.length();
    to.normalize();
    const a = this.lens.rotation.y;
    const d1 = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const f = Math.max(Math.abs(d1.dot(to)), 0);
    const facing = Math.pow(f, 70) * Math.min(1, dist / 12);
    this.facing = facing * this.level;
    const near = dist < 3.5; // dans la lanterne : l'ampoule seule
    const s = near ? 0.8 : 3.5 + dist * 0.035 + facing * (6 + dist * 0.12);
    this.glare.scale.setScalar(s);
    this.glareMat.color.setRGB(1, 0.88, 0.66).multiplyScalar(this.level * (near ? 1.5 : 0.55 + facing * 4));
  }
}
