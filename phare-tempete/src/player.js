// Le gardien, à la première personne : marche et course sur le relief (pentes trop raides et mer interdites),
// obstacles, balancement de la tête, pas sur herbe / gravier / bois / métal, lampe torche à ombres portées,
// objets portés à la main.
import * as THREE from 'three';
import { heightAt, POS, T_HALF, T_SIZE } from './terrain.js';
import { clamp, damp } from './util.js';

const RADIUS = 0.34;
const EYE = 1.64;
const LAMP_I = 240; // candelas au centre du faisceau
const LAMP_DECAY = 1.3; // un peu moins que la loi physique (2) : la flaque de lumière reste lisible au loin

// Lampe torche en aluminium tenue par un gant de cuir, manche de ciré jaune (repère : -z = vers l'avant)
export const TORCH_FRONT = new THREE.Vector3(0.152, -0.192, -0.655); // verre de la lampe, en coordonnées caméra
function makeTorchArm() {
  const root = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({ color: 0x5a6068, metalness: 0.8, roughness: 0.36 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x121314, metalness: 0.1, roughness: 0.75 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd9dce0, metalness: 1, roughness: 0.16 });
  const glove = new THREE.MeshStandardMaterial({ color: 0x5b4130, roughness: 0.5, metalness: 0 });
  const coat = new THREE.MeshStandardMaterial({ color: 0xc98a10, roughness: 0.38, metalness: 0 });
  const torch = new THREE.Group();
  const cyl = (r0, r1, len, mat, z, seg = 24) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, seg), mat);
    m.rotation.x = Math.PI / 2; // axe le long de z ; le haut (r0) vers +z
    m.position.z = z;
    torch.add(m);
    return m;
  };
  cyl(0.02, 0.02, 0.16, alu, 0.03);
  cyl(0.0215, 0.0215, 0.075, rubber, 0.035);
  cyl(0.021, 0.033, 0.055, alu, -0.075); // tête évasée vers l'avant
  cyl(0.0335, 0.0335, 0.012, chrome, -0.108);
  cyl(0.019, 0.019, 0.012, chrome, 0.114);
  const sw = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.02), rubber);
  sw.position.set(0, 0.022, -0.015);
  torch.add(sw);
  // place la torche : arrière près de la caméra en bas à droite, avant vers le centre
  const rear = new THREE.Vector3(0.205, -0.262, -0.43), front = TORCH_FRONT.clone();
  torch.position.copy(rear).lerp(front, 0.5);
  torch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), front.clone().sub(rear).normalize());
  root.add(torch);
  // gant : quatre doigts enroulés sous la torche, pouce le long du dessus, dos de la main à droite
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0105, 8, 18, 3.6), glove);
    f.rotation.z = -3.6 + 0.55;
    f.position.z = 0.012 + i * 0.019;
    torch.add(f);
  }
  const back = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), glove);
  back.scale.set(0.024, 0.042, 0.052);
  back.position.set(0.03, -0.006, 0.042);
  back.rotation.z = 0.25;
  torch.add(back);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.045, 4, 10), glove);
  thumb.rotation.x = Math.PI / 2;
  thumb.position.set(-0.012, 0.027, 0.012);
  torch.add(thumb);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.07, 16), glove);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0.026, -0.012, 0.1);
  torch.add(wrist);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.07, 0.42, 20, 1, true), coat);
  sleeve.rotation.x = Math.PI / 2;
  sleeve.position.set(0.034, -0.02, 0.33);
  torch.add(sleeve);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 8, 22), coat);
  cuff.position.set(0.032, -0.018, 0.122);
  torch.add(cuff);
  root.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; } });
  return root;
}

function flashlightCookie() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 256, 256);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgb(255,250,238)');
  gr.addColorStop(0.16, 'rgb(255,246,230)');
  gr.addColorStop(0.24, 'rgb(170,160,148)');
  gr.addColorStop(0.31, 'rgb(215,205,190)'); // anneau du réflecteur
  gr.addColorStop(0.4, 'rgb(120,112,102)');
  gr.addColorStop(0.75, 'rgb(62,58,54)');
  gr.addColorStop(1, 'rgb(0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  // poussière et rayures sur la vitre
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(0,0,0,${0.04 + (i % 5) * 0.012})`;
    const a = i * 2.39996, r = 20 + ((i * 37) % 90);
    g.beginPath();
    g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 3 + (i % 7), 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Player {
  constructor({ camera, scene, structures, input, models, pathData }) {
    this.cam = camera;
    this.scene = scene;
    this.st = structures;
    this.input = input;
    this.pathData = pathData;
    this.pos = new THREE.Vector3(POS.start.x, 0, POS.start.z);
    this.pos.y = this.groundAt(this.pos.x, this.pos.z);
    this.vel = new THREE.Vector3();
    this.yaw = -1.1; // regarde vers le phare, à l'est-nord-est
    this.pitch = 0.08;
    this.mode = 'walk'; // walk | lantern | frozen
    this.bobPhase = 0;
    this.bobAmp = 0;
    this.stepSide = 0;
    this.shake = 0;
    this.carry = null;
    this.onStep = null;
    this.speedNow = 0;
    this.sway = new THREE.Vector2();
    this.lampOn = true;
    this.lampFlicker = 0;
    this.lampNear = 1; // atténuation quand un mur est tout près (comme l'œil qui s'adapte)
    this.inside = null; // 'shed' | 'boathouse' | 'lantern' | null

    // lampe torche
    const spot = new THREE.SpotLight(0xfff0dc, LAMP_I, 55, 0.43, 0.55, LAMP_DECAY);
    spot.map = flashlightCookie();
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0004;
    spot.shadow.normalBias = 0.03;
    spot.shadow.radius = 3;
    spot.shadow.camera.near = 0.3;
    spot.shadow.camera.far = 48;
    scene.add(spot, spot.target);
    this.spot = spot;
    this.aim = new THREE.Vector3();

    // objets tenus (dessinés devant la caméra)
    scene.add(camera);
    this.view = new THREE.Group();
    camera.add(this.view);
    this.items = {};
    const hold = (name, size, pos, rot) => {
      const src = models[name];
      if (!src) return null;
      const o = src.clone(true);
      const box = new THREE.Box3().setFromObject(o);
      const s = new THREE.Vector3();
      box.getSize(s);
      const k = size / Math.max(s.x, s.y, s.z);
      const c = new THREE.Vector3();
      box.getCenter(c);
      o.scale.setScalar(k);
      o.position.copy(c).multiplyScalar(-k);
      const g = new THREE.Group();
      g.add(o);
      g.position.copy(pos);
      g.rotation.copy(rot);
      o.traverse((m) => {
        if (m.isMesh) {
          m.castShadow = false;
          m.receiveShadow = false;
          m.frustumCulled = false;
          m.material = m.material.clone();
          m.material.envMapIntensity = 0.6;
        }
      });
      this.view.add(g);
      return g;
    };
    this.items.torch = makeTorchArm();
    this.view.add(this.items.torch);
    this.items.jerrycan = hold('metal_jerrycan', 0.42, new THREE.Vector3(-0.36, -0.5, -0.62), new THREE.Euler(0.15, 0.5, 0.1));
    this.items.bulb = hold('lightbulb_01', 0.13, new THREE.Vector3(-0.17, -0.165, -0.45), new THREE.Euler(0.2, 0, -0.3));
    // ampoule tenue : verre un peu plus visible que celui du décor
    this.items.bulb?.traverse((m) => { if (m.isMesh && m.material.transparent) { m.material.opacity = 0.55; m.material.emissive?.set(0x4a4234); } });
    if (this.items.jerrycan) this.items.jerrycan.visible = false;
    if (this.items.bulb) this.items.bulb.visible = false;
    // petite lumière d'appoint pour que les objets tenus ne soient pas noirs
    const fill = new THREE.PointLight(0xffe2c0, 0.04, 1.2, 2);
    fill.position.set(-0.1, 0.12, 0.05);
    this.view.add(fill);
    // rebond de la lampe sur le sol mouillé : éclaire la main, la torche et les objets tenus par en dessous
    this.bounce = new THREE.PointLight(0xffd6a8, 0.5, 1.6, 2);
    this.bounce.position.set(0.04, -0.55, -0.85);
    this.view.add(this.bounce);
    // verre de la lampe allumé
    // verre allumé (tourné vers l'avant) et halo léger autour de la tête de la lampe
    this.lens = new THREE.Mesh(new THREE.CircleGeometry(0.031, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.7) }));
    this.lens.position.copy(TORCH_FRONT);
    this.lens.lookAt(TORCH_FRONT.clone().multiplyScalar(2));
    this.view.add(this.lens);
  }

  setCarry(item) {
    this.carry = item;
    if (this.items.jerrycan) this.items.jerrycan.visible = item === 'jerrycan';
    if (this.items.bulb) this.items.bulb.visible = item === 'bulb';
  }

  isOnPier(x, z) {
    const P = POS.pier;
    return Math.abs(x - P.x) < P.w / 2 && z > P.z0 - 1 && z < P.z1;
  }

  insideShack(x, z) {
    for (const name of ['shed', 'boathouse']) {
      const s = this.st[name];
      if (Math.abs(x - s.cx) < s.W / 2 - 0.05 && Math.abs(z - s.cz) < s.D / 2 - 0.05) return name;
    }
    return null;
  }

  groundAt(x, z) {
    let h = heightAt(x, z);
    if (this.isOnPier(x, z)) h = Math.max(h, POS.pier.deck);
    const sh = this.insideShack(x, z);
    if (sh) h = Math.max(h, this.st[sh].floor);
    return h;
  }

  surface() {
    if (this.mode === 'lantern') return 'metal';
    if (this.isOnPier(this.pos.x, this.pos.z) || this.inside) return 'wood';
    const px = Math.floor(((this.pos.x + T_HALF) / T_SIZE) * 512), pz = Math.floor(((this.pos.z + T_HALF) / T_SIZE) * 512);
    const p = this.pathData && px >= 0 && pz >= 0 && px < 512 && pz < 512 ? this.pathData[(pz * 512 + px) * 4] : 0;
    if (p > 110) return 'gravel';
    if (heightAt(this.pos.x, this.pos.z) < 2.4) return 'pebble';
    return 'grass';
  }

  collide(p) {
    for (const c of this.st.colliders) {
      if (c.type === 'circle') {
        const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + RADIUS;
        if (d < m && d > 1e-5) { p.x = c.x + (dx / d) * m; p.z = c.z + (dz / d) * m; }
      } else {
        const qx = clamp(p.x, c.cx - c.hx, c.cx + c.hx), qz = clamp(p.z, c.cz - c.hz, c.cz + c.hz);
        const dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
        if (d < RADIUS) {
          if (d > 1e-5) { p.x = qx + (dx / d) * RADIUS; p.z = qz + (dz / d) * RADIUS; }
          else {
            // centre dans la boîte : on sort par le côté le plus proche
            const ox = c.hx - Math.abs(p.x - c.cx), oz = c.hz - Math.abs(p.z - c.cz);
            if (ox < oz) p.x = c.cx + Math.sign(p.x - c.cx || 1) * (c.hx + RADIUS);
            else p.z = c.cz + Math.sign(p.z - c.cz || 1) * (c.hz + RADIUS);
          }
        }
      }
    }
  }

  canStand(x0, z0, x1, z1) {
    const h0 = this.groundAt(x0, z0), h1 = this.groundAt(x1, z1);
    const step = Math.hypot(x1 - x0, z1 - z0) + 1e-4;
    if (h1 < -0.15 && !this.isOnPier(x1, z1)) return false; // la mer
    if (h1 - h0 > step * 0.95 + 0.06) return false; // trop raide pour monter
    if (h0 - h1 > step * 1.3 + 0.08) return false; // bord de falaise
    return true;
  }

  update(dt, t) {
    const inp = this.input;
    const [dx, dy] = inp.consumeLook();
    if (this.mode !== 'frozen') {
      this.yaw -= dx;
      this.pitch = clamp(this.pitch - dy, -1.42, 1.42);
      this.sway.x = damp(this.sway.x, clamp(dx * 6, -0.06, 0.06), 10, dt);
      this.sway.y = damp(this.sway.y, clamp(dy * 6, -0.06, 0.06), 10, dt);
    }
    const mv = this.mode === 'frozen' ? { x: 0, y: 0 } : inp.move;
    const fwd = new THREE.Vector2(-Math.sin(this.yaw), -Math.cos(this.yaw));
    const right = new THREE.Vector2(Math.cos(this.yaw), -Math.sin(this.yaw));
    let wx = fwd.x * mv.y + right.x * mv.x, wz = fwd.y * mv.y + right.y * mv.x;
    const wl = Math.hypot(wx, wz);
    if (wl > 1) { wx /= wl; wz /= wl; }
    const run = inp.run && mv.y > 0.2;
    let speed = (run ? 5.7 : 2.9) * (this.carry === 'jerrycan' ? 0.82 : 1);
    if (this.mode === 'lantern') speed = 1.6;
    this.vel.x = damp(this.vel.x, wx * speed, 9, dt);
    this.vel.z = damp(this.vel.z, wz * speed, 9, dt);

    const ox = this.pos.x, oz = this.pos.z;
    if (this.mode === 'walk') {
      const p = { x: ox + this.vel.x * dt, z: oz + this.vel.z * dt };
      this.collide(p);
      if (!this.canStand(ox, oz, p.x, p.z)) {
        // glisser le long de l'obstacle : x seul, puis z seul
        if (this.canStand(ox, oz, p.x, oz)) p.z = oz;
        else if (this.canStand(ox, oz, ox, p.z)) p.x = ox;
        else { p.x = ox; p.z = oz; }
      }
      this.pos.x = p.x;
      this.pos.z = p.z;
      const g = this.groundAt(this.pos.x, this.pos.z);
      this.pos.y = g > this.pos.y ? damp(this.pos.y, g, 22, dt) : damp(this.pos.y, g, 14, dt);
      this.inside = this.insideShack(this.pos.x, this.pos.z);
    } else if (this.mode === 'lantern') {
      const L = this.st.lantern;
      let px = ox + this.vel.x * dt - L.x, pz = oz + this.vel.z * dt - L.z;
      const r = Math.hypot(px, pz) || 1;
      const rc = clamp(r, 1.2, 1.62);
      px *= rc / r;
      pz *= rc / r;
      this.pos.set(L.x + px, L.worldFloor, L.z + pz);
      this.inside = 'lantern';
    }
    const moved = Math.hypot(this.pos.x - ox, this.pos.z - oz);
    this.speedNow = moved / Math.max(dt, 1e-4);

    // balancement de la tête et pas
    const moving = this.speedNow > 0.4 && this.mode !== 'frozen';
    this.bobAmp = damp(this.bobAmp, moving ? clamp(this.speedNow / 5.7, 0.35, 1) : 0, 8, dt);
    if (moving) {
      const prev = this.bobPhase;
      this.bobPhase += moved * (run ? 1.55 : 1.9);
      if (Math.floor(prev / Math.PI) !== Math.floor(this.bobPhase / Math.PI)) {
        this.stepSide ^= 1;
        this.onStep?.(this.surface(), run, this.stepSide);
      }
    }
    const bobY = Math.abs(Math.sin(this.bobPhase)) * 0.06 * this.bobAmp - 0.03 * this.bobAmp;
    const bobX = Math.cos(this.bobPhase) * 0.028 * this.bobAmp;
    this.shake = Math.max(0, this.shake - dt * 1.8);
    const sh = this.shake * this.shake;
    const cam = this.cam;
    cam.position.set(this.pos.x, this.pos.y + EYE + bobY, this.pos.z);
    cam.position.x += right.x * bobX;
    cam.position.z += right.y * bobX;
    cam.rotation.set(this.pitch + Math.sin(t * 41) * 0.006 * sh, this.yaw + Math.sin(t * 37) * 0.008 * sh, -mv.x * 0.012 + bobX * 0.15, 'YXZ');

    // objets tenus : balancement et retard sur le regard
    this.view.position.set(this.sway.x * 0.5 + bobX * 0.4, -Math.abs(bobY) * 0.4 + this.sway.y * -0.4, 0);
    this.view.rotation.set(this.sway.y * 0.6, this.sway.x * 0.8, 0);

    // lampe torche : part de la main, vise avec un léger retard
    cam.updateMatrixWorld(true);
    // la lampe part juste devant le verre : le corps de la torche reste derrière la source
    const handPos = TORCH_FRONT.clone().multiplyScalar(1.06).applyMatrix4(cam.matrixWorld);
    const lookDir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const want = cam.position.clone().addScaledVector(lookDir, 12);
    if (this.aim.lengthSq() === 0) this.aim.copy(want);
    this.aim.lerp(want, 1 - Math.exp(-14 * dt));
    this.spot.position.copy(handPos);
    this.spot.target.position.copy(this.aim);
    this.spot.target.updateMatrixWorld();
    this.lampFlicker = Math.max(0, this.lampFlicker - dt);
    let flick = 1;
    if (this.lampFlicker > 0) flick = 0.35 + 0.65 * (Math.sin(t * 90) * Math.sin(t * 57) > -0.2 ? 1 : 0.1);
    // un mur ou un rocher juste devant : la lampe baisse (sinon tache blanche éblouissante)
    const want01 = this.mode === 'lantern' ? 0.1 : clamp(Math.pow(this.nearDistance(lookDir) / 5.5, LAMP_DECAY), 0.12, 1);
    this.lampNear = damp(this.lampNear, want01, 6, dt);
    this.spot.intensity = this.lampOn ? LAMP_I * this.lampNear * flick : 0;
    this.bounce.intensity = this.lampOn ? 0.5 * flick * (0.6 + 0.4 * this.lampNear) : 0;
    this.lens.visible = this.lampOn;
    this.lens.material.color.setRGB(2.2, 2.0, 1.7).multiplyScalar(this.lampOn ? flick : 0);
  }

  // distance au premier obstacle dans le regard : obstacles du jeu (vus de dessus) et sol plat sous les pieds
  nearDistance(dir) {
    let best = 40;
    if (dir.y < -0.05) best = Math.min(best, (EYE - 0.2) / -dir.y);
    const h = Math.hypot(dir.x, dir.z);
    if (h < 1e-3) return best;
    const dx = dir.x / h, dz = dir.z / h, ox = this.pos.x, oz = this.pos.z;
    for (const c of this.st.colliders) {
      if ((c.type === 'circle' ? c.r : Math.max(c.hx, c.hz)) < 0.4) continue; // petits objets : le faisceau passe au-dessus
      let t = Infinity;
      if (c.type === 'circle') {
        const fx = ox - c.x, fz = oz - c.z;
        const b = fx * dx + fz * dz, cc = fx * fx + fz * fz - c.r * c.r;
        const disc = b * b - cc;
        if (disc >= 0) { const t0 = -b - Math.sqrt(disc); t = t0 >= 0 ? t0 : (cc < 0 ? 0.05 : Infinity); }
      } else {
        let t0 = -Infinity, t1 = Infinity;
        for (const [o, d, lo, hi] of [[ox, dx, c.cx - c.hx, c.cx + c.hx], [oz, dz, c.cz - c.hz, c.cz + c.hz]]) {
          if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { t0 = Infinity; break; } continue; }
          let a = (lo - o) / d, b = (hi - o) / d;
          if (a > b) [a, b] = [b, a];
          t0 = Math.max(t0, a); t1 = Math.min(t1, b);
        }
        if (t0 <= t1 && t1 >= 0) t = Math.max(t0, 0.05);
      }
      if (t < Infinity) best = Math.min(best, t / h);
    }
    return best;
  }

  // regard (pour les interactions)
  lookDir(out = new THREE.Vector3()) {
    return out.set(0, 0, -1).applyQuaternion(this.cam.quaternion);
  }

  teleport(x, y, z, yaw, pitch = 0) {
    this.pos.set(x, y, z);
    this.yaw = yaw;
    this.pitch = pitch;
    this.vel.set(0, 0, 0);
    this.aim.set(0, 0, 0);
  }
}
