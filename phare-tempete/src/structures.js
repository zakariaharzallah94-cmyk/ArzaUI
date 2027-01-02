// Bâtiments et objets : phare (tour chaulée, galerie, lanterne vitrée, lentille de Fresnel, faisceaux),
// maison du gardien en pierre et ardoise, cabane du groupe électrogène, abri à bateaux, ponton, rochers.
// Chaque bâtiment déclare ses obstacles (collisions) et ses points d'intérêt.
import * as THREE from 'three';
import { heightAt, POS, DOORS, REEF } from './terrain.js';
import { rng } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Boîte dont les coordonnées de texture suivent les mètres (la texture garde la même taille partout)
export function boxM(w, h, d, tile = 2) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  // ordre des faces de BoxGeometry : +x, -x, +y, -y, +z, -z (4 sommets chacune)
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v;
    uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile);
  }
  return g;
}

function pbr(tex, name, { tint = 1, rough = 1, color, normalScale = 1, repeat } = {}) {
  const m = new THREE.MeshStandardMaterial({
    map: tex[`${name}_diff`], normalMap: tex[`${name}_nor`], roughnessMap: tex[`${name}_rough`],
    roughness: rough, metalness: 0,
  });
  m.color = color ? new THREE.Color(color) : new THREE.Color(tint, tint, tint);
  m.normalScale.set(normalScale, normalScale);
  if (repeat) for (const t of [m.map, m.normalMap, m.roughnessMap]) t && t.repeat.set(repeat, repeat);
  return m;
}

export class Structures {
  constructor(scene, tex, models) {
    this.scene = scene;
    this.tex = tex;
    this.models = models;
    this.colliders = []; // {type:'box', cx, cz, hx, hz} | {type:'circle', x, z, r}
    this.points = {};
    this.lights = {};
    this.dyn = {}; // objets animés / à allumer
    this.root = new THREE.Group();
    scene.add(this.root);
    this.cliffFlip = 0; // retourner les pièces de falaise si leur face rocheuse regarde l'île
    this.mat = {
      brickWhite: pbr(tex, 'castle_brick_02_white', { tint: 0.78, rough: 0.9 }),
      stone: pbr(tex, 'castle_wall_slates', { tint: 0.8, rough: 0.85 }),
      slate: pbr(tex, 'roof_slates_02', { tint: 0.62, rough: 0.55 }),
      planks: pbr(tex, 'weathered_brown_planks', { tint: 0.75, rough: 0.8 }),
      corr: pbr(tex, 'rusty_corrugated_iron', { tint: 0.7, rough: 0.7 }),
      granite: pbr(tex, 'cliff_side', { tint: 0.7, rough: 0.8 }),
      redMetal: new THREE.MeshStandardMaterial({ color: 0x7a1414, roughness: 0.35, metalness: 0.4 }),
      blackMetal: new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.45, metalness: 0.6 }),
      whitePaint: new THREE.MeshStandardMaterial({ color: 0xc9c6bd, roughness: 0.5 }),
      darkWood: new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.7 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x9fb6c4, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
      windowWarm: new THREE.MeshStandardMaterial({ color: 0x100c08, emissive: 0xffffff, emissiveMap: windowTexture(), emissiveIntensity: 1.5, roughness: 0.12, metalness: 0.1 }),
      door: pbr(tex, 'weathered_brown_planks', { tint: 0.42, rough: 0.8 }),
      floorIron: new THREE.MeshStandardMaterial({ color: 0x5f6159, roughness: 0.62, metalness: 0.15 }),
      innerPaint: new THREE.MeshStandardMaterial({ color: 0xb9b19a, roughness: 0.6, metalness: 0, side: THREE.BackSide }),
      pedestal: new THREE.MeshStandardMaterial({ color: 0x24402f, roughness: 0.42, metalness: 0.3 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xb08a3e, roughness: 0.32, metalness: 0.85 }),
      windowDark: new THREE.MeshStandardMaterial({ color: 0x0b0e11, roughness: 0.08, metalness: 0.2, emissive: new THREE.Color(1.0, 0.62, 0.3), emissiveIntensity: 0 }),
    };
    for (const k of ['brickWhite', 'stone', 'slate', 'planks', 'corr', 'granite']) {
      const m = this.mat[k];
      for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    }
    this.buildLighthouse();
    this.buildCottage();
    this.buildShed();
    this.buildBoathouse();
    this.buildPier();
    this.buildRocks();
    this.buildCable();
  }

  add(mesh, { cast = true, receive = true, parent } = {}) {
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    (parent || this.root).add(mesh);
    return mesh;
  }

  model(name, size, { pos, rotY = 0, parent, cast = true, fit = 'max' } = {}) {
    const src = this.models[name];
    if (!src) return null;
    const o = src.clone(true);
    const box = new THREE.Box3().setFromObject(o);
    const s = new THREE.Vector3();
    box.getSize(s);
    const k = size / (fit === 'h' ? s.y : Math.max(s.x, s.y, s.z));
    o.scale.setScalar(k);
    const c = new THREE.Vector3();
    box.getCenter(c);
    o.position.set(-c.x * k, -box.min.y * k, -c.z * k);
    const g = new THREE.Group();
    g.add(o);
    if (pos) g.position.copy(pos);
    g.rotation.y = rotY;
    o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } });
    (parent || this.root).add(g);
    return g;
  }

  // ---------- PHARE ----------
  buildLighthouse() {
    const { x, z } = POS.lighthouse;
    const y0 = heightAt(x, z) - 0.3;
    const L = new THREE.Group();
    L.position.set(x, y0, z);
    this.root.add(L);
    this.lh = { x, z, y0, group: L };
    const TOWER = 24;
    // socle de granit
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 1.3, 40), this.mat.granite), { parent: L }).position.y = 0.65;
    // tour : profil légèrement galbé
    const prof = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      prof.push(new THREE.Vector2(3.5 - 1.05 * t - 0.25 * Math.sin(t * Math.PI), 1.2 + t * TOWER));
    }
    const tg = new THREE.LatheGeometry(prof, 48);
    const uv = tg.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 10);
    const tower = this.add(new THREE.Mesh(tg, this.mat.brickWhite), { parent: L });
    tower.name = 'tower';
    // bandeau rouge sous la galerie
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.62, 1.6, 48, 1, true), this.mat.redMetal), { parent: L }).position.y = TOWER + 0.4;
    // corniche et galerie
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(3.35, 2.6, 0.7, 48), this.mat.granite), { parent: L }).position.y = TOWER + 1.45;
    const deckY = TOWER + 1.8;
    const rail = new THREE.Group();
    rail.position.y = deckY;
    L.add(rail);
    this.add(new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.035, 6, 64).rotateX(Math.PI / 2), this.mat.blackMetal), { parent: rail }).position.y = 1.05;
    this.add(new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.02, 6, 64).rotateX(Math.PI / 2), this.mat.blackMetal), { parent: rail }).position.y = 0.55;
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const p = this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 5), this.mat.blackMetal), { parent: rail });
      p.position.set(Math.cos(a) * 3.2, 0.52, Math.sin(a) * 3.2);
    }
    // salle de la lanterne
    const LR = 2.15;
    this.lantern = { r: LR, floor: deckY + 0.02, x, z, worldFloor: y0 + deckY + 0.02 };
    // soubassement de la lanterne : tôle rouge dehors, peinte en crème dedans (cylindres ouverts : rien ne ferme la salle)
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(LR + 0.05, LR + 0.08, 1.0, 16, 1, true), this.mat.redMetal), { parent: L }).position.y = deckY + 0.5;
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(LR - 0.01, LR - 0.01, 1.0, 16, 1, true), this.mat.innerPaint), { parent: L }).position.y = deckY + 0.5;
    this.add(new THREE.Mesh(new THREE.RingGeometry(LR - 0.02, LR + 0.08, 16, 1).rotateX(-Math.PI / 2), this.mat.blackMetal), { parent: L }).position.y = deckY + 1.0;
    const glassH = 2.5;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(LR, LR, glassH, 16, 1, true), this.mat.glass);
    glass.position.y = deckY + 1.0 + glassH / 2;
    glass.renderOrder = 3;
    L.add(glass);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
      const bar = this.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, glassH, 0.08), this.mat.blackMetal), { parent: L });
      bar.position.set(Math.cos(a) * LR, deckY + 1.0 + glassH / 2, Math.sin(a) * LR);
      bar.rotation.y = -a;
    }
    for (const yy of [deckY + 1.0, deckY + 1.0 + glassH * 0.5, deckY + 1.0 + glassH]) {
      this.add(new THREE.Mesh(new THREE.TorusGeometry(LR, 0.04, 6, 16).rotateX(Math.PI / 2), this.mat.blackMetal), { parent: L }).position.y = yy;
    }
    // toit en cuivre rouge, boule et paratonnerre
    const roofY = deckY + 1.0 + glassH;
    this.add(new THREE.Mesh(new THREE.ConeGeometry(LR + 0.35, 1.5, 16), this.mat.redMetal), { parent: L }).position.y = roofY + 0.75;
    this.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), this.mat.blackMetal), { parent: L }).position.y = roofY + 1.6;
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 4), this.mat.blackMetal), { parent: L }).position.y = roofY + 2.4;
    // plancher et plafond intérieurs
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(LR, LR, 0.1, 16), this.mat.floorIron), { parent: L }).position.y = deckY - 0.03;
    const ceil = this.add(new THREE.Mesh(new THREE.CircleGeometry(LR, 16).rotateX(Math.PI / 2), this.mat.blackMetal), { parent: L });
    ceil.position.y = roofY - 0.01;
    // socle et lentille de Fresnel
    const lensY = deckY + 1.75;
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 1.05, 16), this.mat.pedestal), { parent: L }).position.y = deckY + 0.52;
    this.add(new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.025, 6, 24).rotateX(Math.PI / 2), this.mat.brass), { parent: L }).position.y = deckY + 1.03;
    const lens = new THREE.Group();
    lens.position.y = lensY;
    L.add(lens);
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xd8c690, roughness: 0.22, metalness: 0.2, transparent: true, opacity: 0.55,
      emissive: new THREE.Color(1, 0.78, 0.45), emissiveIntensity: 0, normalMap: fresnelNormal(), depthWrite: false,
    });
    const lensBody = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.3, 24, 1, true), lensMat);
    lensBody.renderOrder = 2;
    lens.add(lensBody);
    for (const yy of [-0.66, 0.66]) {
      lens.add(new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.03, 6, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a6a2a, roughness: 0.3, metalness: 0.9 })).translateY(yy));
    }
    // panneaux de « bull's eye » qui tournent avec la lentille
    for (const s of [1, -1]) {
      const eye = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), lensMat);
      eye.position.set(0, 0, s * 0.73);
      if (s < 0) eye.rotation.y = Math.PI;
      lens.add(eye);
    }
    // ampoule (douille vide au départ)
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: new THREE.Color(1, 0.85, 0.6), emissiveIntensity: 0, roughness: 0.2 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), bulbMat);
    bulb.visible = false;
    lens.add(bulb);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 10), this.mat.blackMetal);
    socket.position.y = -0.2;
    lens.add(socket);
    this.dyn.lens = lens;
    this.dyn.lensMat = lensMat;
    this.dyn.bulb = bulb;
    this.dyn.bulbMat = bulbMat;
    // ampoule grillée posée au sol, étagère avec l'ampoule neuve, levier
    const wy = y0 + deckY;
    this.points.lamp = V(x, wy + 1.5, z);
    const shelfA = 2.4; // angle autour de la lanterne
    const sx = x + Math.cos(shelfA) * (LR - 0.24), sz = z + Math.sin(shelfA) * (LR - 0.24);
    const shelf = new THREE.Group();
    shelf.position.set(sx - x, deckY, sz - z);
    shelf.rotation.y = -shelfA + Math.PI / 2;
    L.add(shelf);
    this.add(new THREE.Mesh(boxM(0.7, 0.05, 0.3, 1), this.mat.planks), { parent: shelf }).position.y = 0.95;
    this.add(new THREE.Mesh(boxM(0.05, 0.95, 0.3, 1), this.mat.planks), { parent: shelf }).position.set(-0.33, 0.47, 0);
    this.add(new THREE.Mesh(boxM(0.05, 0.95, 0.3, 1), this.mat.planks), { parent: shelf }).position.set(0.33, 0.47, 0);
    // trappe de l'escalier (pour redescendre)
    const hatchA = -2.45;
    const hatch = this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 20), this.mat.blackMetal), { parent: L });
    hatch.position.set(Math.cos(hatchA) * 1.45, deckY + 0.04, Math.sin(hatchA) * 1.45);
    this.add(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 0.9, roughness: 0.35 })), { parent: L })
      .position.set(Math.cos(hatchA) * 1.2, deckY + 0.07, Math.sin(hatchA) * 1.2);
    this.points.hatch = V(x + Math.cos(hatchA) * 1.45, y0 + deckY + 0.3, z + Math.sin(hatchA) * 1.45);
    const spare = this.model('lightbulb_01', 0.16, { pos: V(0.1, 0.98, 0), parent: shelf });
    this.dyn.spareBulb = spare;
    this.model('vintage_oil_lamp', 0.32, { pos: V(-0.18, 0.98, 0), parent: shelf });
    this.points.shelf = V(sx, wy + 1.0, sz);
    const leverA = -0.6;
    const lx = x + Math.cos(leverA) * 0.85, lz = z + Math.sin(leverA) * 0.85;
    const lever = new THREE.Group();
    lever.position.set(lx - x, deckY + 0.55, lz - z);
    L.add(lever);
    this.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.2), this.mat.pedestal), { parent: lever });
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.55, 12), this.mat.brass), { parent: lever }).position.y = -0.3;
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 16), this.mat.brass), { parent: lever }).position.y = -0.56;
    const arm = new THREE.Group();
    lever.add(arm);
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.5, 8), this.mat.brass), { parent: arm }).position.y = 0.25;
    this.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshStandardMaterial({ color: 0xb01818, roughness: 0.3, metalness: 0.1 })), { parent: arm }).position.y = 0.52;
    arm.rotation.z = 0.6;
    this.dyn.leverArm = arm;
    this.points.lever = V(lx, wy + 0.9, lz);
    // porte au pied de la tour, tournée vers la maison
    const dA = Math.atan2(DOORS.lighthouse.z - z, DOORS.lighthouse.x - x);
    const door = new THREE.Group();
    door.position.set(Math.cos(dA) * 3.32, 1.25, Math.sin(dA) * 3.32);
    door.rotation.y = -dA + Math.PI / 2;
    L.add(door);
    this.add(new THREE.Mesh(boxM(1.5, 2.6, 0.5, 1.5), this.mat.granite), { parent: door }).position.set(0, 1.3, -0.1);
    this.add(new THREE.Mesh(boxM(1.0, 2.1, 0.12, 1.2), this.mat.door), { parent: door }).position.set(0, 1.05, 0.16);
    // deux marches de granit jusqu'au seuil
    for (const [zz, top] of [[1.62, -0.3], [1.98, -0.64]]) {
      const st = this.add(new THREE.Mesh(boxM(1.7, 1.0, 0.4, 1.2), this.mat.granite), { parent: door });
      st.position.set(0, top - 0.5, zz);
    }
    this.points.lhDoor = V(DOORS.lighthouse.x, heightAt(DOORS.lighthouse.x, DOORS.lighthouse.z) + 1.2, DOORS.lighthouse.z);
    // fenêtres de la cage d'escalier (s'allument avec le courant)
    this.dyn.towerWindows = [];
    for (let i = 0; i < 5; i++) {
      const a = dA + 0.9 + i * 1.35;
      const yy = 4.5 + i * 4.0;
      const r = 3.5 - 1.05 * ((yy - 1.2) / TOWER) - 0.25 * Math.sin(((yy - 1.2) / TOWER) * Math.PI);
      const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.8), this.mat.windowDark.clone());
      wm.position.set(Math.cos(a) * (r + 0.02), yy, Math.sin(a) * (r + 0.02));
      wm.rotation.y = -a + Math.PI / 2;
      L.add(wm);
      this.dyn.towerWindows.push(wm);
    }
    this.colliders.push({ type: 'circle', x, z, r: 4.75 });
    // lumières et faisceaux
    const lampWorld = V(x, y0 + lensY, z);
    this.lampPos = lampWorld;
    const roomLight = new THREE.PointLight(0xffd7a0, 0, 9, 2);
    roomLight.position.copy(lampWorld);
    this.scene.add(roomLight);
    this.lights.room = roomLight;
  }

  // ---------- MAISON DU GARDIEN ----------
  buildCottage() {
    const { x, z } = POS.cottage;
    const y0 = heightAt(x, z) - 0.25;
    const W = 10, D = 6, H = 3.3;
    const g = new THREE.Group();
    g.position.set(x, y0, z);
    this.root.add(g);
    this.add(new THREE.Mesh(boxM(W, H, D, 2.2), this.mat.stone), { parent: g }).position.y = H / 2;
    // pignons
    const rh = 2.6;
    const gable = new THREE.Shape();
    gable.moveTo(-D / 2, 0); gable.lineTo(D / 2, 0); gable.lineTo(0, rh); gable.closePath();
    const gg = new THREE.ExtrudeGeometry(gable, { depth: 0.5, bevelEnabled: false });
    const guv = gg.attributes.uv;
    for (let i = 0; i < guv.count; i++) guv.setXY(i, guv.getX(i) / 2.2, guv.getY(i) / 2.2);
    for (const s of [-1, 1]) {
      const m = this.add(new THREE.Mesh(gg, this.mat.stone), { parent: g });
      m.rotation.y = Math.PI / 2;
      m.position.set(s * (W / 2 - 0.25) - 0.25, H, 0); // l'extrusion part vers +x
    }
    // toit d'ardoise
    const slope = Math.atan2(rh, D / 2);
    const len = Math.hypot(rh, D / 2) + 0.45;
    for (const s of [-1, 1]) {
      const r = this.add(new THREE.Mesh(boxM(W + 0.7, 0.14, len, 1.6), this.mat.slate), { parent: g });
      r.position.set(0, H + rh / 2 + 0.06, (s * D) / 4 + s * 0.08);
      r.rotation.x = s * slope;
    }
    this.add(new THREE.Mesh(boxM(W + 0.7, 0.12, 0.28, 1), this.mat.granite), { parent: g }).position.set(0, H + rh + 0.05, 0);
    // cheminées sur les pignons
    for (const s of [-1, 1]) {
      const c = this.add(new THREE.Mesh(boxM(0.9, 1.6, 0.8, 1.2), this.mat.stone), { parent: g });
      c.position.set(s * (W / 2 - 0.45), H + rh + 0.35, 0);
    }
    // porte (au sud) et fenêtres éclairées
    const front = D / 2 + 0.01;
    this.add(new THREE.Mesh(boxM(1.05, 2.1, 0.1, 1.2), this.mat.door), { parent: g }).position.set(0, 1.05, front);
    this.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 0.9, roughness: 0.35 })), { parent: g }).position.set(0.38, 1.0, front + 0.07);
    this.add(new THREE.Mesh(boxM(1.35, 0.25, 0.3, 1), this.mat.granite), { parent: g }).position.set(0, 2.2, front);
    for (const wx of [-2.9, 2.9]) {
      const w = this.add(new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), this.mat.windowWarm), { parent: g, cast: false });
      w.position.set(wx, 1.65, front + 0.01);
      for (const [bw, bh, by, bx] of [[1.1, 0.08, 2.27, 0], [1.1, 0.08, 1.03, 0], [0.08, 1.25, 1.65, -0.52], [0.08, 1.25, 1.65, 0.52], [0.05, 1.2, 1.65, 0], [1.0, 0.05, 1.65, 0]]) {
        this.add(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.06), this.mat.whitePaint), { parent: g }).position.set(wx + bx, by, front + 0.04);
      }
      this.add(new THREE.Mesh(boxM(1.3, 0.12, 0.3, 1), this.mat.granite), { parent: g }).position.set(wx, 0.98, front + 0.1);
    }
    // côté ouest : une fenêtre
    const wW = this.add(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), this.mat.windowWarm), { parent: g, cast: false });
    wW.position.set(-W / 2 - 0.01, 1.7, 0);
    wW.rotation.y = -Math.PI / 2;
    // perron : banc, table, lampe à pétrole allumée, radio
    const benchMat = this.mat.planks;
    this.add(new THREE.Mesh(boxM(1.6, 0.08, 0.45, 1), benchMat), { parent: g }).position.set(-1.6, 0.45, front + 0.45);
    for (const bx of [-2.25, -0.95]) this.add(new THREE.Mesh(boxM(0.08, 0.45, 0.4, 1), benchMat), { parent: g }).position.set(bx, 0.22, front + 0.45);
    this.add(new THREE.Mesh(boxM(0.7, 0.06, 0.55, 1), benchMat), { parent: g }).position.set(1.5, 0.75, front + 0.5);
    for (const [tx, tz] of [[1.2, 0.3], [1.8, 0.3], [1.2, 0.7], [1.8, 0.7]]) this.add(new THREE.Mesh(boxM(0.05, 0.75, 0.05, 1), benchMat), { parent: g }).position.set(tx, 0.37, front + tz);
    this.model('vintage_oil_lamp', 0.36, { pos: V(1.35, 0.78, front + 0.5), parent: g });
    this.model('vintage_radio_transceiver', 0.34, { pos: V(1.68, 0.78, front + 0.52), rotY: -0.5, parent: g });
    const porch = new THREE.PointLight(0xff9a45, 1.6, 11, 2);
    porch.position.set(x + 1.35, y0 + 1.05, z + front + 0.5);
    this.scene.add(porch);
    this.lights.porch = porch;
    this.colliders.push({ type: 'box', cx: x, cz: z, hx: W / 2 + 0.3, hz: D / 2 + 0.25 });
    this.colliders.push({ type: 'box', cx: x + 1.5, cz: z + front + 0.5, hx: 0.45, hz: 0.38 });
    this.colliders.push({ type: 'box', cx: x - 1.6, cz: z + front + 0.45, hx: 0.85, hz: 0.3 });
    this.points.radio = V(x + 1.68, y0 + 1.0, z + front + 0.52);
  }

  // ---------- CABANE DU GROUPE ÉLECTROGÈNE ----------
  shack(cx, cz, W, D, H, doorSide, name) {
    const y0 = heightAt(cx, cz) - 0.2;
    const g = new THREE.Group();
    g.position.set(cx, y0, cz);
    this.root.add(g);
    const t = 0.12, door = 1.4;
    const wall = (w, h, d, px, pz) => {
      const m = this.add(new THREE.Mesh(boxM(w, h, d, 1.6), this.mat.planks), { parent: g });
      m.position.set(px, h / 2, pz);
      return m;
    };
    // murs (ouverture côté doorSide : 'w' ou 'e')
    wall(W, H, t, 0, -D / 2);
    wall(W, H, t, 0, D / 2);
    const sideX = doorSide === 'w' ? -W / 2 : W / 2;
    const otherX = -sideX;
    wall(t, H, D, otherX, 0);
    const seg = (D - door) / 2;
    wall(t, H, seg, sideX, -D / 2 + seg / 2);
    wall(t, H, seg, sideX, D / 2 - seg / 2);
    wall(t, H - 2.15, door, sideX, 0).position.y = 2.15 + (H - 2.15) / 2;
    // plancher et toit en tôle (une pente)
    this.add(new THREE.Mesh(boxM(W, 0.12, D, 1.6), this.mat.planks), { parent: g }).position.y = 0.24; // plancher au-dessus du sol
    const roof = this.add(new THREE.Mesh(boxM(W + 0.6, 0.06, D + 0.6, 1.2), this.mat.corr), { parent: g });
    roof.position.y = H + 0.25;
    roof.rotation.x = 0.12;
    // obstacles : trois murs pleins + deux bouts de mur autour de la porte
    const cs = this.colliders;
    cs.push({ type: 'box', cx, cz: cz - D / 2, hx: W / 2 + 0.15, hz: 0.2 });
    cs.push({ type: 'box', cx, cz: cz + D / 2, hx: W / 2 + 0.15, hz: 0.2 });
    cs.push({ type: 'box', cx: cx + otherX, cz, hx: 0.2, hz: D / 2 + 0.15 });
    cs.push({ type: 'box', cx: cx + sideX, cz: cz - D / 2 + seg / 2, hx: 0.2, hz: seg / 2 + 0.1 });
    cs.push({ type: 'box', cx: cx + sideX, cz: cz + D / 2 - seg / 2, hx: 0.2, hz: seg / 2 + 0.1 });
    this[name] = { g, y0, cx, cz, W, D, H, floor: y0 + 0.3 };
    return g;
  }

  buildShed() {
    const { x, z } = POS.shed;
    const g = this.shack(x, z, 4.5, 3.6, 2.6, 'w', 'shed');
    const y0 = this.shed.y0;
    this.dyn.generator = this.model('portable_generator', 0.85, { pos: V(0.9, 0.3, -0.6), rotY: -Math.PI / 2, parent: g });
    this.points.generator = V(x + 0.9, y0 + 0.75, z - 0.6);
    this.colliders.push({ type: 'box', cx: x + 0.9, cz: z - 0.6, hx: 0.55, hz: 0.45 });
    this.model('power_box_01', 0.55, { pos: V(1.98, 1.1, 0.8), rotY: -Math.PI / 2, parent: g });
    this.model('wooden_crate_01', 0.6, { pos: V(1.6, 0.3, 1.2), rotY: 0.3, parent: g });
    this.colliders.push({ type: 'circle', x: x + 1.6, z: z + 1.2, r: 0.45 });
    // ampoule suspendue (s'allume au démarrage du groupe)
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0x777777, emissive: new THREE.Color(1, 0.8, 0.5), emissiveIntensity: 0 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), bulbMat);
    b.position.set(0, 2.1, 0);
    g.add(b);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.45, 4), this.mat.blackMetal).translateY(2.38));
    this.dyn.shedBulb = bulbMat;
    const l = new THREE.PointLight(0xffc98a, 0, 9, 2);
    l.position.set(x, y0 + 2.0, z);
    this.scene.add(l);
    this.lights.shed = l;
  }

  buildBoathouse() {
    const { x, z } = POS.boathouse;
    const g = this.shack(x, z, 5, 4, 2.7, 'e', 'boathouse');
    this.model('wooden_crate_01', 0.75, { pos: V(-1.5, 0.3, -1.1), rotY: 0.2, parent: g });
    this.model('wooden_crate_01', 0.6, { pos: V(-1.6, 0.62, -1.1), rotY: -0.4, parent: g });
    this.model('wooden_crate_01', 0.7, { pos: V(-0.4, 0.3, -1.3), rotY: 0.1, parent: g });
    this.colliders.push({ type: 'box', cx: x - 1.0, cz: z - 1.2, hx: 1.1, hz: 0.55 });
    this.dyn.jerrycan = this.model('metal_jerrycan', 0.48, { pos: V(-0.4, 0.6, -1.3), rotY: 0.4, parent: g, fit: 'h' });
    this.points.jerrycan = V(x - 0.4, this.boathouse.y0 + 0.85, z - 1.3);
    this.model('lifebuoy', 0.75, { pos: V(2.68, 1.0, 1.3), rotY: Math.PI / 2, parent: g });
    // lampe tempête au-dessus de la porte
    this.model('vintage_oil_lamp', 0.3, { pos: V(2.75, 2.05, -0.95), parent: g });
    const l = new THREE.PointLight(0xff9a45, 2.6, 10, 2);
    l.position.set(x + 2.9, this.boathouse.y0 + 2.25, z - 0.95);
    this.scene.add(l);
    this.lights.boathouse = l;
  }

  buildPier() {
    const P = POS.pier;
    const len = P.z1 - P.z0;
    const g = new THREE.Group();
    g.position.set(P.x, 0, (P.z0 + P.z1) / 2);
    this.root.add(g);
    const deck = this.add(new THREE.Mesh(boxM(P.w, 0.16, len, 2.2), this.mat.planks), { parent: g });
    deck.position.y = P.deck - 0.08;
    deck.geometry.rotateY(0);
    for (const s of [-1, 1]) {
      for (let zz = -len / 2 + 0.5; zz <= len / 2; zz += 2.4) {
        const post = this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 6, 8), this.mat.darkWood), { parent: g });
        post.position.set(s * (P.w / 2 + 0.05), P.deck - 3, zz);
      }
      const railM = this.add(new THREE.Mesh(boxM(0.08, 0.08, len, 1), this.mat.planks), { parent: g });
      railM.position.set(s * (P.w / 2 + 0.05), P.deck + 0.55, 0);
    }
    this.dyn.buoy = this.model('ocean_buoy', 2.4, { pos: V(-92, -0.6, 16), fit: 'h' });
    // la lanterne de la bouée (blanche et toujours allumée dans le modèle) : feu vert à éclats, piloté par main.js
    this.dyn.buoy?.traverse((m) => {
      if (!m.isMesh || !m.material.emissiveMap) return;
      m.material = m.material.clone();
      m.material.emissive.setRGB(0.1, 1.0, 0.35);
      m.material.emissiveIntensity = 0;
      this.dyn.buoyLamp = m.material;
    });
    this.dyn.buoyBase = V(-92, -0.6, 16);
  }

  // ---------- ROCHERS ----------
  // pied de falaise en roche scannée tout autour de l'île (sauf la crique au sud), platiers rocheux,
  // récif à moitié immergé, rochers moussus sur le plateau
  buildRocks() {
    const r = rng(11);
    this.coast = [];
    const N = 18;
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2 + 0.11;
      let rr = 25;
      while (heightAt(Math.cos(a) * rr, Math.sin(a) * rr) > 1.2 && rr < 150) rr += 0.5;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      this.coast.push({ x, z, a });
      const nearCove = Math.hypot(x + 3, z - 50) < 26;
      if (nearCove) continue;
      const g = this.model('coastal_cliff_01', 36 + r() * 10, { pos: V(x - Math.cos(a) * 2.5, -3.2 - r(), z - Math.sin(a) * 2.5), rotY: Math.atan2(-Math.cos(a), -Math.sin(a)) + this.cliffFlip });
      if (g) g.scale.y = 1.7 + r() * 0.4;
    }
    // platiers rocheux au ras de l'eau
    for (const [x, z, s, ry] of [[-84, -24, 44, 0.3], [-78, 22, 38, 2.1], [70, 26, 40, 4.0], [62, -38, 36, 1.2], [-30, -52, 30, 5.2], [26, 54, 26, 0.7]]) {
      this.model(r() < 0.5 ? 'coast_rocks_01' : 'coast_rocks_03', s, { pos: V(x, -2.6, z), rotY: ry });
    }
    // récif : têtes de roche qui affleurent
    for (const rf of REEF) {
      this.model('coast_rocks_03', rf.r * 2.1, { pos: V(rf.x, -2.0 + rf.h * 0.35, rf.z), rotY: r() * 6.28 });
    }
    // rochers moussus sur le plateau (un obstacle par rocher)
    for (const [x, z, s] of [[-8, -12, 7], [-24, 8, 8], [32, 12, 5.5], [-2, 12, 5], [46, -2, 6.5], [-32, -22, 8], [18, -24, 6], [-4, -28, 7]]) {
      const g = this.model('rock_moss_set_01', s, { pos: V(x, heightAt(x, z) - 0.35, z), rotY: r() * 6.28 });
      if (g) this.meshColliders(g, 0.35);
    }
  }

  // un obstacle rond par morceau assez haut pour gêner la marche
  meshColliders(g, minH) {
    g.updateMatrixWorld(true);
    const b = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3();
    g.traverse((m) => {
      if (!m.isMesh) return;
      b.setFromObject(m);
      b.getSize(sz);
      if (sz.y < minH) return;
      b.getCenter(c);
      this.colliders.push({ type: 'circle', x: c.x, z: c.z, r: Math.max(sz.x, sz.z) * 0.42 });
    });
  }

  // câble électrique entre la cabane et le phare (on peut le suivre dans le noir)
  buildCable() {
    const a = POS.shed, b = POS.lighthouse;
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const x = a.x + 2 + (b.x - 2.5 - a.x - 2) * t + Math.sin(t * 9) * 0.4;
      const z = a.z - 1.5 + (b.z + 3.6 - a.z + 1.5) * t;
      pts.push(V(x, heightAt(x, z) + 0.04, z));
    }
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.03, 5, false);
    this.add(new THREE.Mesh(tube, new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.35 })), { cast: false });
  }

  // ---------- Allumages ----------
  setPower(on) {
    this.dyn.shedBulb.emissiveIntensity = on ? 6 : 0;
    this.lights.shed.intensity = on ? 7 : 0;
    this.dyn.towerWindows.forEach((w, i) => (w.material.emissiveIntensity = on ? 1.3 + (i % 2) * 0.4 : 0));
    this.lights.room.intensity = on ? 2.4 : 0;
  }
}

// Fenêtre éclairée de l'intérieur : lumière chaude, rideaux, silhouette d'une lampe et d'un fauteuil
let winTex = null;
function windowTexture() {
  if (winTex) return winTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 160;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(64, 70, 6, 64, 80, 110);
  bg.addColorStop(0, '#ffd99a');
  bg.addColorStop(0.5, '#e99545');
  bg.addColorStop(1, '#5a2a10');
  g.fillStyle = bg;
  g.fillRect(0, 0, 128, 160);
  // abat-jour et pied de lampe, dossier de fauteuil
  g.fillStyle = 'rgba(40,14,4,0.85)';
  g.beginPath(); g.moveTo(86, 96); g.lineTo(104, 96); g.lineTo(110, 112); g.lineTo(80, 112); g.fill();
  g.fillRect(93, 112, 4, 30);
  g.beginPath(); g.ellipse(36, 160, 34, 40, 0, Math.PI, 0); g.fill();
  // rideaux avec plis
  for (const [x0, dir] of [[0, 1], [128, -1]]) {
    for (let i = 0; i < 4; i++) {
      const x = x0 + dir * i * 4;
      g.fillStyle = i % 2 ? 'rgba(92,46,26,0.9)' : 'rgba(64,30,16,0.94)';
      g.beginPath();
      g.moveTo(x, 0);
      g.quadraticCurveTo(x + dir * (9 + i * 2), 80, x + dir * 3, 160);
      g.lineTo(x0, 160); g.lineTo(x0, 0);
      g.fill();
    }
  }
  winTex = new THREE.CanvasTexture(c);
  winTex.colorSpace = THREE.SRGBColorSpace;
  return winTex;
}

// Texture de normales en anneaux (prismes de la lentille de Fresnel)
function fresnelNormal() {
  const c = document.createElement('canvas');
  c.width = 8; c.height = 256;
  const g = c.getContext('2d');
  for (let y = 0; y < 256; y++) {
    const ph = (y % 16) / 16;
    const ny = Math.sin(ph * Math.PI * 2) * 0.6;
    const v = Math.round((ny * 0.5 + 0.5) * 255);
    g.fillStyle = `rgb(128,${v},${Math.round(Math.sqrt(1 - ny * ny) * 127 + 128)})`;
    g.fillRect(0, y, 8, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 3);
  return t;
}
