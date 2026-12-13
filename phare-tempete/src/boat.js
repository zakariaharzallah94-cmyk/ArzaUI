// Le chalutier « Marie-Jeanne » : coque, timonerie éclairée, mât, feux de navigation (rouge à bâbord, vert à
// tribord, blanc en tête de mât) et projecteurs de pont. Il tangue sur la houle et file droit vers le récif.
import * as THREE from 'three';
import { waveHeight } from './ocean.js';
import { clamp, smoothstep } from './util.js';

export const REEF_HIT = new THREE.Vector3(-110, 0, -9); // point d'échouage
const APPROACH = new THREE.Vector3(-1, 0, -0.06).normalize(); // il arrive de l'ouest

let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.12, 'rgba(255,255,255,0.85)');
  gr.addColorStop(0.3, 'rgba(255,255,255,0.25)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.06)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

// Halo lumineux visible de loin à travers la pluie (taille minimale en pixels)
export class Glow {
  constructor(color, size, { minPx = 3, fogDist = 2600, parent } = {}) {
    this.mat = new THREE.SpriteMaterial({ map: glowTexture(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
    this.sprite = new THREE.Sprite(this.mat);
    this.sprite.renderOrder = 6;
    this.size = size;
    this.minPx = minPx;
    this.fogDist = fogDist;
    this.base = color.clone ? color.clone() : new THREE.Color(color);
    this.level = 1;
    parent.add(this.sprite);
  }
  update(camera, viewH) {
    const wp = this.sprite.getWorldPosition(_v);
    const d = wp.distanceTo(camera.position);
    const pxPerM = viewH / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(d, 0.1));
    const s = Math.max(this.size, this.minPx / pxPerM);
    this.sprite.scale.setScalar(s);
    const fade = Math.exp(-((d / this.fogDist) ** 2)) * this.level;
    this.mat.color.copy(this.base).multiplyScalar(fade * Math.min(1, (this.size * pxPerM) / this.minPx + 0.35));
  }
}
const _v = new THREE.Vector3();

export class Boat {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.name = 'boat';
    scene.add(this.group);
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x1d3a5c, roughness: 0.55, metalness: 0.1 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x3a3a36, roughness: 0.8 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xbfbcb2, roughness: 0.5 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0x6d1410, roughness: 0.6 });
    // coque : profil extrudé, étrave pincée
    const L = 21, B = 6.2;
    const sh = new THREE.Shape();
    sh.moveTo(-L / 2, -B / 2 + 0.6);
    sh.lineTo(-L / 2 + 0.4, -B / 2);
    sh.lineTo(L / 2 - 6, -B / 2);
    sh.quadraticCurveTo(L / 2 - 1.2, -B / 2 + 0.4, L / 2, 0);
    sh.quadraticCurveTo(L / 2 - 1.2, B / 2 - 0.4, L / 2 - 6, B / 2);
    sh.lineTo(-L / 2 + 0.4, B / 2);
    sh.lineTo(-L / 2, B / 2 - 0.6);
    sh.closePath();
    const hullGeo = new THREE.ExtrudeGeometry(sh, { depth: 3.4, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.5, bevelSegments: 3, curveSegments: 10 });
    hullGeo.rotateX(Math.PI / 2);
    hullGeo.translate(0, 1.6, 0);
    // carène en V : on resserre le bas
    const p = hullGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = smoothstep(1.8, -2.4, y);
      p.setZ(i, p.getZ(i) * (1 - 0.55 * t));
      if (p.getX(i) > 4) p.setY(i, y + (p.getX(i) - 4) * 0.12 * (y > 0 ? 1 : 0));
    }
    hullGeo.computeVertexNormals();
    const hull = new THREE.Mesh(hullGeo, hullMat);
    this.group.add(hull);
    // liston rouge
    const band = new THREE.Mesh(new THREE.BoxGeometry(L - 4, 0.35, B + 0.9), redMat);
    band.position.set(-1.5, 1.75, 0);
    this.group.add(band);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(L - 2.5, 0.2, B - 0.2), deckMat);
    deck.position.set(-1, 1.95, 0);
    this.group.add(deck);
    // timonerie
    const wh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 4.2), whiteMat);
    wh.position.set(2.5, 3.35, 0);
    this.group.add(wh);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.2, 4.8), redMat);
    roof.position.set(2.5, 4.75, 0);
    this.group.add(roof);
    const winMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: new THREE.Color(1, 0.75, 0.4), emissiveIntensity: 2.2 });
    for (const [x, z, ry] of [[4.62, 0, Math.PI / 2], [2.5, 2.12, 0], [2.5, -2.12, Math.PI]]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.8), winMat);
      w.position.set(x, 3.95, z);
      w.rotation.y = ry;
      this.group.add(w);
    }
    // mât, potence de chalut, cheminée
    const mastMat = new THREE.MeshStandardMaterial({ color: 0xc9c5b8, roughness: 0.5, metalness: 0.3 });
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 9, 8), mastMat);
    mast.position.set(4.2, 8.6, 0);
    this.group.add(mast);
    const gantry = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5, 0.4), mastMat);
    gantry.position.set(-8.6, 4.4, 2.4);
    this.group.add(gantry);
    const gantry2 = gantry.clone();
    gantry2.position.z = -2.4;
    this.group.add(gantry2);
    const gbar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 5.2), mastMat);
    gbar.position.set(-8.6, 6.8, 0);
    this.group.add(gbar);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.8, 10), redMat);
    funnel.position.set(0.4, 5.2, 0);
    this.group.add(funnel);
    // feux : tête de mât blanc, bâbord rouge, tribord vert, poupe blanc + projecteurs de pont
    this.glows = [
      new Glow(new THREE.Color(3, 2.9, 2.6), 0.6, { minPx: 3.2, parent: this.group }),
      new Glow(new THREE.Color(3.2, 0.25, 0.2), 0.5, { minPx: 2.6, parent: this.group }),
      new Glow(new THREE.Color(0.25, 3.0, 0.9), 0.5, { minPx: 2.6, parent: this.group }),
      new Glow(new THREE.Color(1.6, 1.25, 0.8), 1.6, { minPx: 3.6, parent: this.group }),
      new Glow(new THREE.Color(1.6, 1.25, 0.8), 1.6, { minPx: 3.6, parent: this.group }),
    ];
    this.glows[0].sprite.position.set(4.2, 13.1, 0);
    this.glows[1].sprite.position.set(3, 4.9, -2.5); // bâbord = côté gauche en regardant vers l'avant (+x) : -z
    this.glows[2].sprite.position.set(3, 4.9, 2.5);
    this.glows[3].sprite.position.set(0.4, 7.8, 1.6);
    this.glows[4].sprite.position.set(-8.6, 7.2, 0);
    // fusée de détresse (échouage)
    this.flare = new Glow(new THREE.Color(6, 0.6, 0.3), 3, { minPx: 5, parent: scene });
    this.flare.sprite.visible = false;
    this.deckLight = new THREE.PointLight(0xffc98a, 0, 40, 2);
    this.deckLight.position.set(-2, 7, 0);
    this.group.add(this.deckLight);
    this.group.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    this.state = 'approach'; // approach | turning | wrecked
    this.dist = 2400;
    this.heading = Math.atan2(APPROACH.z, -APPROACH.x);
    this.pos = new THREE.Vector3();
    this.turnT = 0;
    this.wreckT = 0;
    this.setDistance(2400);
  }

  setDistance(d) {
    this.dist = d;
    this.pos.copy(REEF_HIT).addScaledVector(APPROACH, d);
  }

  // le phare se rallume : il vire de bord vers le nord-ouest
  turnAway() {
    if (this.state !== 'approach') return;
    this.state = 'turning';
    this.turnT = 0;
    this.turnFrom = this.heading;
  }

  wreck() {
    this.state = 'wrecked';
    this.wreckT = 0;
    this.pos.copy(REEF_HIT);
  }

  update(t, dt, camera, viewH) {
    if (this.state === 'approach') {
      this.heading = Math.atan2(APPROACH.z, -APPROACH.x);
      this.pos.copy(REEF_HIT).addScaledVector(APPROACH, this.dist);
    } else if (this.state === 'turning') {
      this.turnT += dt;
      const target = this.turnFrom + 1.9; // vire à bâbord, cap au nord-ouest puis à l'ouest
      this.heading = this.turnFrom + (target - this.turnFrom) * smoothstep(0, 22, this.turnT);
      const speed = 6.5;
      this.pos.x += Math.cos(this.heading) * speed * dt;
      this.pos.z += -Math.sin(this.heading) * speed * dt;
    } else if (this.state === 'wrecked') {
      this.wreckT += dt;
    }
    const x = this.pos.x, z = this.pos.z;
    const h = waveHeight(x, z, t);
    const e = 4;
    const hx = waveHeight(x + e, z, t) - waveHeight(x - e, z, t);
    const hz = waveHeight(x, z + e, t) - waveHeight(x, z - e, t);
    this.group.position.set(x, h - 0.9, z);
    const rot = new THREE.Euler(0, this.heading, 0, 'YXZ');
    if (this.state === 'wrecked') {
      // échoué : gîte de 18° et plus de roulis
      const k = smoothstep(0, 2.5, this.wreckT);
      this.group.position.y = THREE.MathUtils.lerp(h - 0.9, -0.4, k);
      rot.z = -0.32 * k + hz * 0.05;
      rot.x = 0.12 * k;
    } else {
      rot.x = clamp(-hz / (2 * e), -0.3, 0.3) * 0.9;
      rot.z = clamp(hx / (2 * e), -0.3, 0.3) * 0.9;
    }
    this.group.rotation.copy(rot);
    for (const g of this.glows) g.update(camera, viewH);
    if (this.state === 'wrecked') {
      const ft = this.wreckT - 1.2;
      this.flare.sprite.visible = ft > 0 && ft < 14;
      if (this.flare.sprite.visible) {
        const y = 5 + Math.min(ft, 2.2) * 38 - Math.max(0, ft - 2.2) * 4.5;
        this.flare.sprite.position.set(x + ft * 2, y, z + ft * 0.6);
        this.flare.level = 0.75 + 0.25 * Math.sin(t * 37) * Math.sin(t * 13);
        this.flare.update(camera, viewH);
      }
      this.deckLight.intensity = 0;
      this.glows.forEach((g, i) => (g.level = i < 3 ? Math.max(0, 1 - this.wreckT / 6) : (Math.sin(t * 23 + i) > 0.3 ? 0.2 : 0.9) * Math.max(0, 1 - this.wreckT / 4)));
    } else {
      this.deckLight.intensity = 0;
    }
  }
}
