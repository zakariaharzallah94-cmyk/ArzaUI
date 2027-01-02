import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
 * Formes « sculptées » des personnages presque humains : une sphère déformée par une fonction (tête avec mâchoire,
 * pommettes, orbites, arcade ; nez ; lèvres ; calottes de cheveux qui épousent le crâne) et des tours (buste, hanches,
 * jupe, trench) à section ovale. Une seule surface lisse par forme : pas de « boules » qui se chevauchent.
 * Proportions d'un vrai visage : yeux à mi-hauteur de la tête, front ≈ nez ≈ bas du visage. Géométries partagées.
 */

const gauss = (dx: number, dy: number, dz: number, s: number) => Math.exp(-(dx * dx + dy * dy + dz * dz) / (s * s));

/* Point de la surface de la tête pour une direction unitaire (x, y, z). Repère tête : centre du crâne à l'origine. */
export const headPoint = (x: number, y: number, z: number, inflate = 0): THREE.Vector3 => {
  let X = x * 0.088;
  let Y = y * 0.112;
  let Z = z * 0.098;
  /* Bas du visage : la mâchoire se resserre, l'arrière se creuse sous le crâne */
  if (y < 0) {
    const t = Math.pow(-y, 1.5);
    X *= 1 - 0.24 * t;
    Z *= z > 0 ? 1 - 0.04 * t : 1 - 0.42 * t;
    Y *= 1 + 0.06 * t;
  }
  /* Arrière du crâne plus rond et plus long */
  if (z < 0) Z *= 1 + 0.12 * Math.max(0, 1 - Math.abs(y + 0.1) * 1.4);
  /* Front un peu plus plat */
  X *= 1 - 0.06 * Math.max(0, z) * Math.max(0, y);
  let push = 0;
  /* Pommettes (sous les yeux, vers l'extérieur) */
  push += 0.004 * (gauss(x - 0.6, y + 0.2, z - 0.74, 0.3) + gauss(x + 0.6, y + 0.2, z - 0.74, 0.3));
  /* Arcade sourcilière */
  push += 0.003 * gauss(x, y - 0.2, z - 0.97, 0.4);
  /* Menton (large) et angles de la mâchoire */
  push += 0.004 * gauss(x, y + 0.92, z - 0.42, 0.36);
  push += 0.0035 * (gauss(x - 0.62, y + 0.58, z - 0.3, 0.3) + gauss(x + 0.62, y + 0.58, z - 0.3, 0.3));
  /* Bouche un peu en avant (mâchoire supérieure) */
  push += 0.0025 * gauss(x, y + 0.62, z - 0.78, 0.3);
  /* Orbites (creux où sont posés les yeux) */
  push -= 0.0045 * (gauss(x - 0.37, y, z - 0.93, 0.17) + gauss(x + 0.37, y, z - 0.93, 0.17));
  const p = new THREE.Vector3(X, Y, Z);
  const n = p.clone().normalize();
  return p.addScaledVector(n, push + inflate).add(new THREE.Vector3(0, 0, -0.004));
};

/* Recoud les coutures (sommets dupliqués de la sphère / du tour) pour des normales lisses partout. */
export const smooth = (geo: THREE.BufferGeometry) => {
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  const g = mergeVertices(geo, 1e-5);
  g.computeVertexNormals();
  return g;
};

/* La couture de la sphère (côté −x) est tournée vers l'arrière (−z) avant la déformation. */
const SEAM = new THREE.Matrix4().makeRotationY(-Math.PI / 2);
const deformSphere = (geo: THREE.SphereGeometry, fn: (x: number, y: number, z: number) => THREE.Vector3) => {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize().applyMatrix4(SEAM);
    const p = fn(v.x, v.y, v.z);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  return smooth(geo);
};

const cache = new Map<string, THREE.BufferGeometry>();
const cached = (k: string, make: () => THREE.BufferGeometry) => {
  let g = cache.get(k);
  if (!g) {
    g = make();
    cache.set(k, g);
  }
  return g;
};

export const headGeo = (lite = false) => cached(`head${lite}`, () => deformSphere(new THREE.SphereGeometry(1, lite ? 24 : 56, lite ? 18 : 44), headPoint));

/*
 * Calotte de cheveux : directions d'une calotte (demi-angle `theta`) autour de +y, inclinée vers l'arrière de
 * `tilt` rad, posée sur la tête gonflée de `puff` (épaisseur des cheveux). Bord avant (racine des cheveux) à
 * theta − tilt de la verticale, nuque à theta + tilt. `sideDrop` fait descendre les côtés (sur les oreilles).
 */
export const hairCapGeo = (theta: number, tilt: number, puff: number, lite = false, sideDrop = 0) =>
  cached(`cap${theta}|${tilt}|${puff}|${lite}|${sideDrop}`, () => {
    const g = new THREE.SphereGeometry(1, lite ? 20 : 48, lite ? 10 : 24, 0, Math.PI * 2, 0, theta);
    const pos = g.attributes.position;
    const v = new THREE.Vector3();
    const rot = new THREE.Matrix4().makeRotationX(-tilt);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize().applyMatrix4(rot);
      if (sideDrop > 0) {
        const side = Math.abs(v.x);
        v.y -= sideDrop * side * side * Math.max(0, 0.6 - v.z);
        v.normalize();
      }
      const p = headPoint(v.x, v.y, v.z, puff);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    return smooth(g);
  });

/* Nez : arête fine qui s'élargit en bas (ailes), bout arrondi un peu au-dessus de la base. Origine = milieu du nez. */
export const noseGeo = () =>
  cached('nose', () =>
    deformSphere(new THREE.SphereGeometry(1, 28, 20), (x, y, z) => {
      const b = (1 - y) / 2; /* 0 en haut (racine), 1 en bas */
      /* Ailes du nez : la base s'élargit en douceur (pas de boules collées), plus basses que la pointe. */
      const wing = Math.exp(-(((y + 0.6) / 0.3) ** 2));
      const side = Math.min(1, Math.abs(x) * 1.4);
      const w = 0.0042 + 0.0086 * Math.pow(b, 1.7) + 0.0062 * wing;
      const d = 0.0018 + 0.0094 * Math.pow(b, 1.5);
      return new THREE.Vector3(x * w, y * 0.022, z * d * (1 - 0.35 * wing * side) + d * 0.5);
    }),
  );

/* Oreille : ellipsoïde aplati, ourlet plus épais vers l'arrière. */
export const earGeo = () =>
  cached('ear', () =>
    deformSphere(new THREE.SphereGeometry(1, 16, 12), (x, y, z) => new THREE.Vector3(x * 0.011 * (1 + 0.4 * Math.max(0, -z)), y * 0.031 * (1 - 0.15 * Math.max(0, -y)), z * 0.02)),
  );

/* Bouche : la courbe des lèvres suit l'arrondi du visage (rayon R) ; sourire = coins qui montent. */
const MOUTH_R = 0.042;
export const smileY = (u: number, s: number) => s * 0.0085 * u * u - s * 0.002;
const q = (s: number) => Math.round(s * 20) / 20;

export const lipGeo = (upper: boolean, smile: number, w = 0.024) => {
  const s = q(smile);
  return cached(`lip${upper}|${s}|${w}`, () =>
    deformSphere(new THREE.SphereGeometry(1, 32, 12), (x, y, z) => {
      const X = x * w;
      const h = upper ? 0.0031 * (1 - 0.45 * x * x) : 0.0042 * (1 - 0.55 * x * x);
      const Z = z * 0.0032 * (1 - 0.5 * x * x) - (X * X) / (2 * MOUTH_R);
      return new THREE.Vector3(X, y * h + smileY(x, s), Z);
    }),
  );
};

export const mouthLineGeo = (smile: number, w: number) => {
  const s = q(smile);
  return cached(`ml${s}|${w}`, () => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 8 - 1;
      const X = u * w;
      pts.push(new THREE.Vector3(X, smileY(u, s), -(X * X) / (2 * MOUTH_R)));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.0013, 6, false);
  });
};

/* Intérieur de la bouche ouverte (hauteur 1, mise à l'échelle en y) et dents du haut. */
export const mouthInnerGeo = () =>
  cached('mouthIn', () => deformSphere(new THREE.SphereGeometry(1, 24, 12), (x, y, z) => new THREE.Vector3(x * 0.0205, y, z * 0.003 - (x * 0.0205) ** 2 / (2 * MOUTH_R))));
export const teethGeo = () =>
  cached('teeth', () => deformSphere(new THREE.SphereGeometry(1, 24, 10), (x, y, z) => new THREE.Vector3(x * 0.0165, y * 0.0024, z * 0.0025 - (x * 0.0165) ** 2 / (2 * MOUTH_R))));

/*
 * Tours (buste, bassin, jupe, trench) : profil rayon(y) lissé (spline), section ovale (profondeur = facteur × rayon).
 */
export type Profile = [number, number][]; // [y, rayon]
export type Depth = (y: number) => number;

const curves = new Map<Profile, THREE.Vector2[]>();
export const profilePts = (profile: Profile) => {
  let p = curves.get(profile);
  if (!p) {
    p = new THREE.SplineCurve(profile.map(([y, r]) => new THREE.Vector2(r, y))).getPoints(64);
    curves.set(profile, p);
  }
  return p;
};

/* Rayon et coordonnée de texture v (0 en bas, 1 en haut) du tour à une hauteur donnée. */
const locate = (profile: Profile, y: number): [number, number] => {
  const pts = profilePts(profile);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const lo = Math.min(a.y, b.y);
    const hi = Math.max(a.y, b.y);
    if (y >= lo && y <= hi && hi - lo > 1e-6) return [i, (y - a.y) / (b.y - a.y)];
  }
  const first = pts[0].y;
  const last = pts[pts.length - 1].y;
  const below = y < Math.min(first, last);
  const atStart = below === first < last;
  return atStart ? [0, 0] : [pts.length - 2, 1];
};
export const radiusAt = (profile: Profile, y: number) => {
  const pts = profilePts(profile);
  const [i, f] = locate(profile, y);
  return pts[i].x + (pts[i + 1].x - pts[i].x) * f;
};
export const profileAt = radiusAt;
export const vAt = (profile: Profile, y: number) => {
  const pts = profilePts(profile);
  const [i, f] = locate(profile, y);
  return (i + f) / (pts.length - 1);
};

/* Tour sans texture (couleur unie ou couleurs par sommet), coutures recousues. */
export const latheGeo = (key: string, profile: Profile, depth: number, color?: (x: number, y: number, z: number) => THREE.Color, segs = 40) =>
  cached(`lathe${key}`, () => {
    const g = new THREE.LatheGeometry(profilePts(profile), segs, Math.PI, Math.PI * 2);
    const pos = g.attributes.position;
    const cols: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      pos.setZ(i, pos.getZ(i) * depth);
      if (color) {
        const c = color(pos.getX(i), pos.getY(i), pos.getZ(i));
        cols.push(c.r, c.g, c.b);
      }
    }
    if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    return smooth(g);
  });

/*
 * Tour avec coordonnées de texture (vêtements peints : revers, boutons, ceinture…). u = 0,5 au milieu devant,
 * x = r·sin(2π(u − 0,5)) ; v suit les points du profil. Profondeur différente devant (dF) et derrière (dB).
 * La couture (au dos) garde ses coordonnées de texture mais ses normales sont moyennées : pas de trait visible.
 */
export const latheUVGeo = (key: string, profile: Profile, dF: Depth, dB: Depth, segs = 128) =>
  cached(`luv${key}|${segs}`, () => {
    const pts = profilePts(profile);
    const g = new THREE.LatheGeometry(pts, segs, Math.PI, Math.PI * 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const z = pos.getZ(i);
      pos.setZ(i, z * (z > 0 ? dF(y) : dB(y)));
    }
    g.computeVertexNormals();
    const n = g.attributes.normal;
    const P = pts.length;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (let j = 0; j < P; j++) {
      const i0 = j;
      const i1 = segs * P + j;
      a.fromBufferAttribute(n, i0);
      b.fromBufferAttribute(n, i1);
      a.add(b).normalize();
      n.setXYZ(i0, a.x, a.y, a.z);
      n.setXYZ(i1, a.x, a.y, a.z);
    }
    return g;
  });

/* Profils (y depuis le point des hanches). M = homme (t-shirt, chemise), J = veste (descend sur les hanches), F = femme. */
export const TORSO_M: Profile = [
  [0.02, 0.0],
  [0.03, 0.142],
  [0.12, 0.138],
  [0.22, 0.152],
  [0.33, 0.178],
  [0.43, 0.19],
  [0.47, 0.172],
  [0.5, 0.11],
  [0.515, 0.0],
];
export const TORSO_J: Profile = [
  [-0.1, 0.0],
  [-0.099, 0.172],
  [-0.02, 0.174],
  [0.07, 0.16],
  [0.15, 0.153],
  [0.24, 0.161],
  [0.34, 0.183],
  [0.435, 0.197],
  [0.475, 0.178],
  [0.5, 0.12],
  [0.515, 0.0],
];
export const TORSO_F: Profile = [
  [0.02, 0.0],
  [0.03, 0.135],
  [0.13, 0.118],
  [0.22, 0.128],
  [0.31, 0.15],
  [0.41, 0.16],
  [0.46, 0.148],
  [0.495, 0.08],
  [0.51, 0.0],
];
export const HIPS_M: Profile = [
  [-0.12, 0.0],
  [-0.11, 0.13],
  [-0.04, 0.162],
  [0.05, 0.155],
  [0.12, 0.14],
  [0.14, 0.0],
];
export const HIPS_F: Profile = [
  [-0.12, 0.0],
  [-0.11, 0.14],
  [-0.03, 0.178],
  [0.06, 0.162],
  [0.13, 0.125],
  [0.15, 0.0],
];
export const SKIRT: Profile = [
  [-0.35, 0.0],
  [-0.33, 0.235],
  [-0.15, 0.205],
  [0.0, 0.172],
  [0.125, 0.126],
  [0.135, 0.0],
];
/* Trench de Gérard (du sol au col, à l'échelle de son corps de 2,15 m) */
export const TRENCH: Profile = [
  [0.0, 0.0],
  [0.012, 0.34],
  [0.4, 0.305],
  [0.85, 0.265],
  [1.18, 0.235],
  [1.4, 0.248],
  [1.6, 0.258],
  [1.7, 0.256],
  [1.75, 0.244],
  [1.79, 0.19],
  [1.815, 0.12],
  [1.832, 0.07],
  [1.842, 0.0],
];

/* Profondeur (z) de la surface du visage au point (X, Y) du repère tête (recherche sur une grille ; mise en cache
 * au demi-millimètre près). */
const surf = new Map<string, number>();
export const faceZ = (X0: number, Y0: number) => {
  const X = Math.round(X0 / 0.0005) * 0.0005;
  const Y = Math.round(Y0 / 0.0005) * 0.0005;
  const k = `${X.toFixed(4)}|${Y.toFixed(4)}`;
  const c = surf.get(k);
  if (c !== undefined) return c;
  let best = Infinity;
  let z = 0;
  for (let a = -1.2; a <= 1.2; a += 0.01)
    for (let b = -1.3; b <= 1.3; b += 0.01) {
      const x = Math.sin(a) * Math.cos(b);
      const y = Math.sin(b);
      const zz = Math.cos(a) * Math.cos(b);
      const p = headPoint(x, y, zz);
      const d = (p.x - X) ** 2 + (p.y - Y) ** 2;
      if (d < best) {
        best = d;
        z = p.z;
      }
    }
  surf.set(k, z);
  return z;
};

/* Membre effilé (bras, jambe, cou) : rayon r0 au départ, r1 à l'arrivée, bouts arrondis, renflement (mollet,
 * biceps) au fil de la longueur. Origine au départ, le long de +y. Deux membres qui se suivent avec le même rayon
 * au genou / au coude se raccordent sans marche. */
const sm = (t: number) => {
  const u = Math.min(Math.max(t, 0), 1);
  return u * u * (3 - 2 * u);
};
export const taperGeo = (r0: number, r1: number, len: number, bulge = 0, at = 0.35) => {
  const k = (v: number) => Math.round(v * 2000) / 2000;
  return cached(`tp${k(r0)}|${k(r1)}|${k(len)}|${k(bulge)}|${at}`, () => {
    const pts: THREE.Vector2[] = [];
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const a = -Math.PI / 2 + (i / n) * (Math.PI / 2);
      pts.push(new THREE.Vector2(r0 * Math.cos(a), r0 * Math.sin(a)));
    }
    const m = 14;
    for (let i = 1; i < m; i++) {
      const t = i / m;
      const r = r0 + (r1 - r0) * sm(t) + bulge * Math.sin(Math.PI * t) * Math.exp(-(((t - at) / 0.3) ** 2));
      pts.push(new THREE.Vector2(r, t * len));
    }
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * (Math.PI / 2);
      pts.push(new THREE.Vector2(r1 * Math.cos(a), len + r1 * Math.sin(a)));
    }
    return smooth(new THREE.LatheGeometry(pts, 20));
  });
};

/* Valeur lissée d'une table [angle, valeur] (angle horizontal autour de la tête : 0 devant, π derrière). */
export const table = (tab: [number, number][]) => (A: number) => {
  for (let i = 0; i < tab.length - 1; i++) {
    const [a0, v0] = tab[i];
    const [a1, v1] = tab[i + 1];
    if (A <= a1) return v0 + (v1 - v0) * sm((A - a0) / (a1 - a0));
  }
  return tab[tab.length - 1][1];
};

/*
 * Chevelure : surface posée sur le crâne du sommet jusqu'à une racine des cheveux dessinée (`edge` = hauteur, en
 * direction unitaire, du bord des cheveux selon l'angle horizontal : front, golfes, pattes, au-dessus des oreilles,
 * nuque). `puff` = épaisseur (volume, houppe) ; elle s'amincit sur la racine pour que les cheveux « poussent » de la
 * peau. `curtain` : sous ce niveau, les cheveux tombent droit (carré, cheveux longs) sur `len(angle)` mètres.
 */
export const hairGeo = (
  key: string,
  edge: (A: number) => number,
  puff: (x: number, y: number, z: number) => number,
  curtain: { level: number; len: (A: number) => number } | null,
  lite = false,
) =>
  cached(`hair${key}${lite}`, () => {
    const NA = lite ? 36 : 120;
    const NY = lite ? 14 : 48;
    const pos: number[] = [];
    const index: number[] = [];
    for (let j = 0; j <= NA; j++) {
      const a = -Math.PI + (j / NA) * Math.PI * 2;
      const A = Math.abs(a);
      const e = edge(A);
      const sa = Math.sin(a);
      const ca = Math.cos(a);
      const hang = !!curtain && e < curtain.level;
      for (let i = 0; i <= NY; i++) {
        const t = i / NY;
        const y = 1 - (1 - e) * t;
        let p: THREE.Vector3;
        if (curtain && hang && y < curtain.level) {
          const lv = curtain.level;
          const rl = Math.sqrt(1 - lv * lv);
          const top = headPoint(rl * sa, lv, rl * ca, puff(rl * sa, lv, rl * ca));
          const f = (lv - y) / Math.max(lv - e, 1e-4);
          p = new THREE.Vector3(top.x * (1 - 0.05 * f), top.y - f * curtain.len(A), top.z * (1 - 0.05 * f));
        } else {
          const r = Math.sqrt(Math.max(1 - y * y, 0));
          const fade = hang ? 1 : 0.3 + 0.7 * sm((1 - t) / 0.18);
          p = headPoint(r * sa, y, r * ca, puff(r * sa, y, r * ca) * fade);
        }
        pos.push(p.x, p.y, p.z);
      }
    }
    for (let j = 0; j < NA; j++)
      for (let i = 0; i < NY; i++) {
        const a0 = j * (NY + 1) + i;
        const b0 = (j + 1) * (NY + 1) + i;
        index.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    const out = mergeVertices(g, 1e-6);
    out.computeVertexNormals();
    return out;
  });

/* Col de chemise rabattu : bande autour du cou (ouverte devant) dont le bord bas s'évase et forme deux pointes. */
export const collarGeo = () =>
  cached('collar', () => {
    const N = 40;
    const gap = 0.3;
    const pos: number[] = [];
    const index: number[] = [];
    for (let j = 0; j <= N; j++) {
      const f = gap + (j / N) * (Math.PI * 2 - 2 * gap);
      const tip = Math.exp(-(((f - gap) / 0.32) ** 2)) + Math.exp(-(((Math.PI * 2 - gap - f) / 0.32) ** 2));
      const rows: [number, number][] = [
        [0.0605, 0.54],
        [0.0655, 0.521],
        [0.0725 + 0.004 * tip, 0.5 - 0.004 * tip],
      ];
      for (const [r, y] of rows) pos.push(r * Math.sin(f), y, r * Math.cos(f) + 0.004);
    }
    for (let j = 0; j < N; j++)
      for (let i = 0; i < 2; i++) {
        const a0 = j * 3 + i;
        const b0 = (j + 1) * 3 + i;
        index.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  });
