// Ciel d'orage : deux couches de nuages qui défilent, lune voilée, éclairs (nuages illuminés + foudre visible
// au loin), et le tonnerre qui suit l'éclair avec le retard de la distance.
import * as THREE from 'three';

export const MOON_DIR = new THREE.Vector3(-0.82, 0.4, 0.4).normalize();
export const FOG_COLOR = new THREE.Color(0x0b1015);

export function createSky() {
  const U = {
    uTime: { value: 0 }, uFlash: { value: 0 }, uFlashDir: { value: new THREE.Vector3(-1, 0.3, 0).normalize() },
    uMoonDir: { value: MOON_DIR }, uHorizon: { value: FOG_COLOR },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`,
    fragmentShader: `
uniform float uTime, uFlash;
uniform vec3 uFlashDir, uMoonDir, uHorizon;
varying vec3 vDir;
float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float nn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hh(i), hh(i + vec2(1, 0)), u.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float s = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { s += a * nn(p); p = m * p; a *= .5; } return s; }
void main(){
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec2 uv = d.xz / (d.y + 0.14);
  float c1 = fbm(uv * 1.05 + vec2(uTime * 0.03, uTime * 0.011));
  float c2 = fbm(uv * 2.4 + vec2(uTime * 0.07, -uTime * 0.018) + c1 * 1.4);
  float cloud = smoothstep(0.32, 0.78, c1 * 0.62 + c2 * 0.5);
  vec3 col = mix(vec3(0.034, 0.044, 0.054), vec3(0.008, 0.011, 0.016), smoothstep(0.0, 0.6, h));
  float md = max(dot(d, uMoonDir), 0.0);
  vec3 cloudCol = mix(vec3(0.012, 0.016, 0.021), vec3(0.075, 0.088, 0.104), pow(md, 6.0) * 0.9 + c2 * 0.25);
  col = mix(col, cloudCol, cloud);
  col += vec3(0.32, 0.36, 0.42) * pow(md, 90.0) * (1.0 - cloud) + vec3(0.05, 0.06, 0.075) * pow(md, 10.0) * (1.0 - 0.6 * cloud);
  float fl = pow(max(dot(d, uFlashDir), 0.0), 3.0);
  col += uFlash * vec3(0.5, 0.58, 0.78) * (0.18 + 0.82 * cloud) * (0.3 + 2.2 * fl);
  col = mix(col, uHorizon, 1.0 - smoothstep(-0.02, 0.16, d.y));
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(2400, 48, 24), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  mesh.userData.uniforms = U;
  return mesh;
}

// Foudre : ruban lumineux brisé, tracé une fois par éclair, tourné vers la caméra
function boltGeometry(origin, camPos, rand) {
  const pts = [new THREE.Vector3(0, 0, 0)];
  const H = 330 + rand() * 120;
  let x = 0, z = 0;
  const N = 26;
  for (let i = 1; i <= N; i++) {
    x += (rand() - 0.5) * 26;
    z += (rand() - 0.5) * 26;
    pts.push(new THREE.Vector3(x, -(H * i) / N, z));
  }
  const pos = [];
  const view = new THREE.Vector3();
  const seg = (a, b, w) => {
    const A = a.clone().add(origin), B = b.clone().add(origin);
    view.subVectors(camPos, A).normalize();
    const dir = new THREE.Vector3().subVectors(B, A).normalize();
    const side = new THREE.Vector3().crossVectors(dir, view).normalize().multiplyScalar(w);
    const a0 = A.clone().add(side), a1 = A.clone().sub(side), b0 = B.clone().add(side), b1 = B.clone().sub(side);
    pos.push(...a0.toArray(), ...a1.toArray(), ...b0.toArray(), ...b0.toArray(), ...a1.toArray(), ...b1.toArray());
  };
  for (let i = 0; i < pts.length - 1; i++) seg(pts[i], pts[i + 1], 2.2);
  // deux branches
  for (let b = 0; b < 2; b++) {
    let p = pts[4 + Math.floor(rand() * 10)].clone();
    for (let i = 0; i < 6; i++) {
      const q = p.clone().add(new THREE.Vector3((rand() - 0.5) * 30, -14 - rand() * 18, (rand() - 0.5) * 30));
      seg(p, q, 1.2);
      p = q;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

export class Lightning {
  constructor(scene, onThunder) {
    this.onThunder = onThunder;
    this.flash = 0;
    this.dir = new THREE.Vector3(-1, 0.3, 0).normalize();
    this.pulses = [];
    this.next = 4;
    this.rand = Math.random;
    this.boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.88, 1).multiplyScalar(14), transparent: true, opacity: 0, fog: false, depthWrite: false, side: THREE.DoubleSide });
    this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), this.boltMat);
    this.bolt.frustumCulled = false;
    this.bolt.visible = false;
    scene.add(this.bolt);
    this.boltUntil = 0;
    this.intensity = 1; // 0 = calme, 1 = tempête
  }

  strike(t, camPos, opts = {}) {
    const r = this.rand;
    const az = opts.az ?? (Math.PI * (0.55 + r() * 0.9)); // surtout vers l'ouest
    const el = 0.12 + r() * 0.25;
    this.dir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
    const amp = opts.amp ?? 0.6 + r() * 0.6;
    const n = 2 + Math.floor(r() * 3);
    let t0 = t;
    for (let i = 0; i < n; i++) {
      this.pulses.push({ t0, amp: amp * (i === 0 ? 1 : 0.5 + r() * 0.6), dur: 0.05 + r() * 0.08 });
      t0 += 0.07 + r() * 0.16;
    }
    const dist = opts.dist ?? 500 + r() * 1500;
    if (r() < 0.7 || opts.bolt) {
      const origin = new THREE.Vector3(camPos.x + this.dir.x * dist, 380, camPos.z + this.dir.z * dist);
      this.bolt.geometry.dispose();
      this.bolt.geometry = boltGeometry(origin, camPos, r);
      this.bolt.visible = true;
      this.boltUntil = t0 + 0.05;
      this.boltStart = t;
    }
    this.onThunder?.(dist / 343, amp, dist);
  }

  update(t, dt, camPos) {
    if (t > this.next && this.intensity > 0) {
      this.strike(t, camPos);
      this.next = t + (7 + this.rand() * 13) / this.intensity;
    }
    let f = 0;
    this.pulses = this.pulses.filter((p) => t < p.t0 + p.dur * 8);
    for (const p of this.pulses) if (t >= p.t0) f = Math.max(f, p.amp * Math.exp(-(t - p.t0) / p.dur));
    this.flash = f;
    if (this.bolt.visible) {
      this.boltMat.opacity = Math.min(1, f * 1.6);
      if (t > this.boltUntil && f < 0.05) this.bolt.visible = false;
    }
  }
}
