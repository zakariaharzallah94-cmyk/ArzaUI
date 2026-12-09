import React, { useMemo } from 'react';
import * as THREE from 'three';
import { C, G, V3, capsule, clamp, mat, mix } from './lib';
import {
  HIPS_F,
  HIPS_M,
  SKIRT,
  TORSO_F,
  TORSO_J,
  TORSO_M,
  TRENCH,
  collarGeo,
  earGeo,
  faceZ,
  hairCapGeo,
  hairGeo,
  headGeo,
  headPoint,
  latheUVGeo,
  table,
  taperGeo,
  lipGeo,
  mouthInnerGeo,
  mouthLineGeo,
  noseGeo,
  radiusAt,
  teethGeo,
  vAt,
  type Profile,
} from './anatomy';

/*
 * Personnages « presque humains » (demande de l'utilisateur, 08/12 : plus de bonshommes jouets).
 * Proportions d'adulte (≈ 7 têtes), formes sculptées d'un seul tenant (anatomy.ts) : tête avec mâchoire et
 * pommettes, yeux (blanc, iris, pupille, reflet, paupières qui clignent), sourcils, nez, lèvres (bouche qui
 * s'ouvre, sourire), oreilles, coiffures qui épousent le crâne ; buste et bassin lisses avec des vêtements peints
 * (veste : V de la chemise, revers, bouton, poches ; robe : décolleté ; pantalon : ceinture) ; mains à cinq doigts.
 * Bras et jambes en cinématique inverse (cibles des mains et des pieds dans le repère du personnage).
 * Dessiné pour 1,75 m puis mis à l'échelle (`size`, en mètres) : les « minis » sont les mêmes humains en tout petit.
 * Le personnage regarde +z, pieds à y = 0. `lite` : version allégée (foules, personnages lointains).
 */

export type HairStyle = 'short' | 'ponytail' | 'bun' | 'bob' | 'long' | 'curly' | 'bald' | 'none' | 'wig' | 'quiff' | 'baby';

export type HLook = {
  skin: string;
  hair: string;
  style: HairStyle;
  iris?: string;
  top: string;
  jacket?: string;
  tie?: string;
  bowtie?: string;
  bottom: string;
  skirt?: boolean;
  sleeves?: 'long' | 'short';
  shoes: string;
  female?: boolean;
  beard?: string;
  mustache?: string;
  shades?: 0 | 1 | 2;
  specs?: string;
  hat?: 'fedora' | 'cap' | 'nightcap';
  hatColor?: string;
  apron?: string;
  robe?: string;
  sash?: boolean;
  headset?: boolean;
  diaper?: boolean;
  bib?: string;
  gloves?: string;
  child?: number;
  crumbs?: boolean;
};

export type HPose = {
  lean?: number;
  side?: number;
  twist?: number;
  drop?: number;
  lHand?: V3;
  rHand?: V3;
  lFoot?: V3;
  rFoot?: V3;
  lFist?: number;
  rFist?: number;
  lPalm?: number;
  rPalm?: number;
  lThumb?: boolean;
  rThumb?: boolean;
  rPoint?: boolean;
  lPoint?: boolean;
  yaw?: number;
  pitch?: number;
  roll?: number;
  gaze?: [number, number];
  blink?: number;
  wink?: number;
  brows?: number;
  worry?: number;
  smile?: number;
  mouth?: number;
  shock?: number;
  walk?: number;
  stride?: number;
  sit?: number;
  seat?: number;
  sq?: number;
  hop?: number;
  breathe?: number;
};

const UP = new THREE.Vector3(0, 1, 0);
const vv = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
export const shade = (c: string, k: number) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
export const tint = (c: string, d: string, k: number) => `#${new THREE.Color(c).lerp(new THREE.Color(d), k).getHexString()}`;

export const HEAD_SCALE = 1.12;
const EYE_X = 0.0325;
const EYE_Y = -0.002;
const EYE_R = 0.0152;
const MOUTH_Y = -0.07;
const LIP_W = 0.024;

const solve = (S: THREE.Vector3, T: THREE.Vector3, pole: THREE.Vector3, l1: number, l2: number) => {
  const toT = T.clone().sub(S);
  const d = THREE.MathUtils.clamp(toT.length(), 0.03, l1 + l2 - 0.001);
  const dir = toT.normalize();
  const end = S.clone().addScaledVector(dir, d);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
  const p = S.clone().addScaledVector(dir, a);
  const bend = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (bend.lengthSq() < 1e-6) bend.set(0, 0, 1);
  return { joint: p.addScaledVector(bend.normalize(), h), end };
};

const Seg: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; r: number; color: string; rough?: number }> = ({ a, b, r, color, rough }) => {
  const d = b.clone().sub(a);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  return <mesh geometry={capsule(r, Math.max(len, 0.001))} material={mat(color, { rough: rough ?? 0.72 })} position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q} />;
};

/* Membre effilé de a vers b (rayon r0 en a, r1 en b). */
const Limb: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; r0: number; r1: number; color?: string; bulge?: number; at?: number; m?: THREE.Material }> = ({ a, b, r0, r1, color = '#ffffff', bulge = 0, at = 0.35, m }) => {
  const d = b.clone().sub(a);
  const len = Math.max(d.length(), 0.001);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  return <mesh geometry={taperGeo(r0, r1, len, bulge, at)} material={m ?? mat(color, { rough: 0.7 })} position={a} quaternion={q} />;
};

const DS = new Map<string, THREE.MeshStandardMaterial>();
/* Matière visible des deux côtés (cheveux, col). */
const matDS = (c: string, rough = 0.55) => {
  const k = `${c}|${rough}`;
  let m = DS.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0, side: THREE.DoubleSide });
    m.name = 'ds';
    DS.set(k, m);
  }
  return m;
};

/* -------------------------------------------------------------------------- */
/*  Vêtements peints (textures dessinées une fois par tenue, partagées)          */
/* -------------------------------------------------------------------------- */

type Pt = [number, number];
type Mapper = (x: number, y: number) => Pt;
type Ctx = CanvasRenderingContext2D;

const mapper =
  (prof: Profile, W: number, H: number): Mapper =>
  (x, y) => {
    const r = Math.max(radiusAt(prof, y), 1e-4);
    return [(0.5 + Math.asin(clamp(x / r, -1, 1)) / (2 * Math.PI)) * W, (1 - vAt(prof, y)) * H];
  };
const trace = (g: Ctx, m: Mapper, pts: Pt[], close = true) => {
  g.beginPath();
  const n = pts.length;
  const [sx, sy] = m(pts[0][0], pts[0][1]);
  g.moveTo(sx, sy);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % n];
    for (let s = 1; s <= 10; s++) {
      const [px, py] = m(x0 + ((x1 - x0) * s) / 10, y0 + ((y1 - y0) * s) / 10);
      g.lineTo(px, py);
    }
  }
  if (close) g.closePath();
};
const fillPoly = (g: Ctx, m: Mapper, pts: Pt[], color: string) => {
  trace(g, m, pts);
  g.fillStyle = color;
  g.fill();
};
const strokePoly = (g: Ctx, m: Mapper, pts: Pt[], color: string, lw: number, close = false) => {
  trace(g, m, pts, close);
  g.strokeStyle = color;
  g.lineWidth = lw;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
};
const band = (g: Ctx, prof: Profile, W: number, H: number, y0: number, y1: number, color: string) => {
  const a = (1 - vAt(prof, y1)) * H;
  const b = (1 - vAt(prof, y0)) * H;
  g.fillStyle = color;
  g.fillRect(0, Math.min(a, b), W, Math.max(Math.abs(b - a), 1));
};
const dot = (g: Ctx, prof: Profile, W: number, H: number, x: number, y: number, rad: number, color: string, rim?: string) => {
  const [px, py] = mapper(prof, W, H)(x, y);
  const r = Math.max(radiusAt(prof, y), 1e-3);
  const rx = (rad * W) / (2 * Math.PI * r);
  const ry = (rad * H * Math.abs(vAt(prof, y + 0.004) - vAt(prof, y - 0.004))) / 0.008;
  g.beginPath();
  g.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
  if (rim) {
    g.strokeStyle = rim;
    g.lineWidth = 2;
    g.stroke();
  }
};

const CLOTH = new Map<string, THREE.MeshStandardMaterial>();
const clothMat = (key: string, w: number, h: number, draw: (g: Ctx, W: number, H: number) => void, rough = 0.78) => {
  let m = CLOTH.get(key);
  if (!m) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d', { willReadFrequently: true })!, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    m = new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: 0 });
    CLOTH.set(key, m);
  }
  return m;
};

/* Veste de costume : V de la chemise, revers crantés, bouton, pochette, poches à rabat ; sous le bouton, la veste
 * s'ouvre sur la chemise, la ceinture et le pantalon. */
const drawJacket = (look: HLook) => (g: Ctx, W: number, H: number) => {
  const P = TORSO_J;
  const m = mapper(P, W, H);
  const jk = look.jacket!;
  const sh = look.top;
  const dark = shade(jk, 0.55);
  g.fillStyle = jk;
  g.fillRect(0, 0, W, H);
  const yV = 0.2;
  g.save();
  trace(g, m, [
    [0, yV - 0.012],
    [0.075, -0.11],
    [-0.075, -0.11],
  ]);
  g.clip();
  band(g, P, W, H, 0.115, 0.3, sh);
  band(g, P, W, H, 0.085, 0.115, '#2a2230');
  band(g, P, W, H, -0.2, 0.085, look.bottom);
  g.restore();
  strokePoly(
    g,
    m,
    [
      [-0.075, -0.11],
      [0, yV - 0.012],
      [0.075, -0.11],
    ],
    dark,
    3,
  );
  fillPoly(
    g,
    m,
    [
      [0, yV],
      [0.06, 0.5],
      [0.09, 0.56],
      [-0.09, 0.56],
      [-0.06, 0.5],
    ],
    sh,
  );
  for (const s of [-1, 1])
    strokePoly(
      g,
      m,
      [
        [0, yV + 0.002],
        [s * 0.06, 0.5],
      ],
      shade(sh, 0.7),
      4,
    );
  if (look.tie) {
    const T: Pt[] = [
      [-0.012, 0.506],
      [0.012, 0.506],
      [0.021, 0.23],
      [0, 0.205],
      [-0.021, 0.23],
    ];
    fillPoly(g, m, T, look.tie);
    g.save();
    trace(g, m, T);
    g.clip();
    g.strokeStyle = shade(look.tie, 0.82);
    g.lineWidth = 5;
    for (let y = 0.2; y < 0.52; y += 0.022) {
      trace(
        g,
        m,
        [
          [-0.03, y],
          [0.03, y + 0.03],
        ],
        false,
      );
      g.stroke();
    }
    g.restore();
    strokePoly(g, m, T, shade(look.tie, 0.6), 2.5, true);
  }
  for (const s of [-1, 1]) {
    const K: Pt[] = [
      [s * 0.007, 0.508],
      [s * 0.058, 0.5],
      [s * 0.03, 0.458],
    ];
    fillPoly(g, m, K, sh);
    strokePoly(g, m, K, shade(sh, 0.68), 2.5, true);
  }
  for (const s of [-1, 1]) {
    const L: Pt[] = [
      [s * 0.002, yV + 0.004],
      [s * 0.06, 0.5],
      [s * 0.082, 0.535],
      [s * 0.104, 0.505],
      [s * 0.095, 0.474],
      [s * 0.124, 0.456],
    ];
    fillPoly(g, m, L, shade(jk, 0.88));
    strokePoly(g, m, [L[2], L[3], L[4], L[5], L[0]], dark, 3);
  }
  dot(g, P, W, H, 0, yV - 0.012, 0.0085, shade(jk, 0.42), shade(jk, 0.28));
  if (look.tie)
    fillPoly(
      g,
      m,
      [
        [0.092, 0.371],
        [0.101, 0.392],
        [0.11, 0.374],
        [0.119, 0.394],
        [0.127, 0.37],
      ],
      look.tie,
    );
  strokePoly(
    g,
    m,
    [
      [0.088, 0.368],
      [0.131, 0.372],
    ],
    dark,
    3,
  );
  for (const s of [-1, 1]) {
    const F: Pt[] = [
      [s * 0.07, 0.036],
      [s * 0.138, 0.036],
      [s * 0.138, 0.01],
      [s * 0.07, 0.01],
    ];
    fillPoly(g, m, F, shade(jk, 0.92));
    strokePoly(g, m, F, dark, 2.5, true);
  }
};

/* Haut sans veste : décolleté arrondi et taille marquée (femme), ourlet (homme). */
const drawTop = (look: HLook, P: Profile) => (g: Ctx, W: number, H: number) => {
  const m = mapper(P, W, H);
  g.fillStyle = look.top;
  g.fillRect(0, 0, W, H);
  if (look.female) {
    const neck: Pt[] = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 8 - 1;
      neck.push([u * 0.072, 0.445 + 0.075 * u * u]);
    }
    fillPoly(g, m, [...neck, [0.09, 0.56], [-0.09, 0.56]], look.skin);
    strokePoly(g, m, neck, shade(look.top, 0.75), 4);
    band(g, P, W, H, 0.118, 0.136, shade(look.top, 0.78));
  } else band(g, P, W, H, 0.022, 0.04, shade(look.top, 0.86));
};

/* Pantalon : ceinture et boucle (sans veste), braguette. */
const drawPants = (look: HLook, P: Profile) => (g: Ctx, W: number, H: number) => {
  const m = mapper(P, W, H);
  g.fillStyle = look.diaper ? '#fdfbf6' : look.bottom;
  g.fillRect(0, 0, W, H);
  if (look.diaper) return;
  if (!look.jacket && !look.female) {
    band(g, P, W, H, 0.088, 0.118, '#2a2230');
    fillPoly(
      g,
      m,
      [
        [-0.017, 0.09],
        [0.017, 0.09],
        [0.017, 0.116],
        [-0.017, 0.116],
      ],
      '#d8cfb8',
    );
  }
  strokePoly(
    g,
    m,
    [
      [0.01, 0.084],
      [0.01, -0.035],
      [-0.004, -0.06],
    ],
    shade(look.bottom, 0.7),
    2.5,
  );
};

/* Trench de Gérard : croisure, revers, double rangée de boutons, ceinture, poches en biais, ourlet. */
const drawTrench = (g: Ctx, W: number, H: number) => {
  const P = TRENCH;
  const m = mapper(P, W, H);
  const base = C.trench;
  const dk = shade(base, 0.58);
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  fillPoly(
    g,
    m,
    [
      [0.03, 1.735],
      [0.22, 1.7],
      [0.235, 1.53],
      [0.06, 1.5],
    ],
    shade(base, 0.95),
  );
  strokePoly(
    g,
    m,
    [
      [0.03, 1.735],
      [0.22, 1.7],
      [0.235, 1.53],
      [0.06, 1.5],
    ],
    dk,
    3,
    true,
  );
  band(g, P, W, H, 1.155, 1.21, C.trenchDark);
  strokePoly(
    g,
    m,
    [
      [0.07, 1.77],
      [0.115, 1.56],
      [0.1, 1.21],
    ],
    dk,
    4,
  );
  strokePoly(
    g,
    m,
    [
      [0.085, 1.155],
      [0.06, 0.6],
      [0.045, 0.01],
    ],
    dk,
    4,
  );
  for (const s of [-1, 1])
    strokePoly(
      g,
      m,
      [
        [s * 0.13, 1.79],
        [s * 0.19, 1.62],
        [s * 0.07, 1.5],
      ],
      dk,
      3,
    );
  for (const y of [1.3, 1.43, 1.56]) for (const x of [-0.075, 0.115]) dot(g, P, W, H, x, y, 0.013, '#4a3626', '#2a1d14');
  for (const s of [-1, 1])
    strokePoly(
      g,
      m,
      [
        [s * 0.12, 1.03],
        [s * 0.18, 0.86],
      ],
      dk,
      5,
    );
  band(g, P, W, H, 0.05, 0.057, shade(base, 0.75));
};

/* Formes du buste : profil + profondeur devant / derrière (poitrine, omoplates). */
type Shape = { key: string; prof: Profile; dF: (y: number) => number; dB: (y: number) => number };
const bell = (y: number, c: number, s: number) => Math.exp(-(((y - c) / s) ** 2));
const SHAPES: Record<'m' | 'f' | 'j', Shape> = {
  m: { key: 'm', prof: TORSO_M, dF: (y) => 0.63 + 0.05 * bell(y, 0.37, 0.08), dB: (y) => 0.58 + 0.04 * bell(y, 0.4, 0.1) },
  f: { key: 'f', prof: TORSO_F, dF: (y) => 0.6 + 0.13 * bell(y, 0.345, 0.06), dB: () => 0.56 },
  j: { key: 'j', prof: TORSO_J, dF: (y) => 0.64 + 0.04 * bell(y, 0.37, 0.09), dB: (y) => 0.6 + 0.03 * bell(y, 0.4, 0.1) },
};
const HIPS_D = () => 0.72;
const SKIRT_D = (y: number) => mix(0.8, 0.62, clamp((y + 0.33) / 0.46));
/* Surface avant du buste (z) au point (x, y). */
const frontZ = (sh: Shape, x: number, y: number) => {
  const r = radiusAt(sh.prof, y);
  return sh.dF(y) * Math.sqrt(Math.max(r * r - x * x, 0));
};

/* -------------------------------------------------------------------------- */
/*  Main                                                                         */
/* -------------------------------------------------------------------------- */

const Hand: React.FC<{ at: THREE.Vector3; from: THREE.Vector3; side: number; color: string; fist: number; palm: number; thumbUp?: boolean; point?: boolean; lite?: boolean; k?: number }> = ({
  at,
  from,
  side,
  color,
  fist,
  palm,
  thumbUp,
  point,
  lite,
  k = 1,
}) => {
  const y = at.clone().sub(from).normalize();
  const ref = new THREE.Vector3(-side, 0, 0.3);
  const n = ref.clone().addScaledVector(y, -ref.dot(y));
  if (n.lengthSq() < 1e-6) n.set(0, 0, 1);
  n.normalize().applyAxisAngle(y, palm * side);
  const x = new THREE.Vector3().crossVectors(y, n).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n));
  const m = mat(color, { rough: 0.58 });
  if (lite) return <mesh geometry={G.sphereLo} material={m} position={at.clone().addScaledVector(y, 0.05 * k)} quaternion={q} scale={[0.042 * k, 0.065 * k, 0.022 * k]} />;
  const f = clamp(fist);
  /* Doigts : 0 = index (côté pouce), 3 = auriculaire ; serrés les uns contre les autres */
  return (
    <group position={at} quaternion={q} scale={k}>
      <mesh geometry={G.rboxSoft} material={m} position={[0, 0.048, 0]} scale={[0.082, 0.095, 0.03]} />
      {[0, 1, 2, 3].map((idx) => {
        const xs = (-side * (1.5 - idx)) * 0.0192;
        const curl = point && idx === 0 ? 0.05 : thumbUp ? 1.65 : f * 1.5 + 0.16 + 0.05 * idx;
        const len = [0.062, 0.07, 0.066, 0.052][idx];
        return (
          <group key={idx} position={[xs, 0.093, 0]} rotation={[curl, 0, 0]}>
            <mesh geometry={capsule(0.0086 - 0.0006 * (idx === 3 ? 1 : 0), len)} material={m} position={[0, len / 2 + 0.004, 0]} />
          </group>
        );
      })}
      <group position={[-side * 0.036, 0.03, 0.006]} rotation={thumbUp ? [0, 0, side * 1.45] : [0.5 + 0.55 * f, 0, side * (0.62 - 0.3 * f)]}>
        <mesh geometry={capsule(0.0105, 0.044)} material={m} position={[0, 0.028, 0]} />
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Tête                                                                         */
/* -------------------------------------------------------------------------- */

const Eye: React.FC<{ x: number; open: number; lower: number; gaze: [number, number]; iris: string; shock: number; lash: string; skin: string; lite?: boolean }> = ({ x, open, lower, gaze, iris, shock, lash, skin, lite }) => {
  const r = EYE_R * (1 + 0.08 * shock);
  const z = faceZ(x, EYE_Y) - 0.0072;
  if (lite)
    return (
      <group position={[x, EYE_Y, z]}>
        <mesh geometry={G.sphereLo} material={mat('#f4f1ec', { rough: 0.3 })} scale={[r, r * Math.max(open * 0.8, 0.08), r]} />
        <mesh geometry={G.sphereLo} material={mat('#1a1210', { rough: 0.3 })} position={[gaze[0] * 0.004, gaze[1] * 0.003, r * 0.72]} scale={[r * 0.55, r * 0.6 * Math.max(open, 0.08), r * 0.32]} />
      </group>
    );
  /* Paupière du haut : calotte de 60° autour de +y, basculée vers l'avant (ouvert ≈ 0,06 rad, fermé ≈ 1,62 rad) */
  const lid = mix(1.62, -0.04 - 0.3 * shock, clamp(open));
  const low = Math.PI - (0.28 * lower - 0.18 * shock);
  const lidM = mat(shade(skin, 0.95), { rough: 0.55 });
  return (
    <group position={[x, EYE_Y, z]}>
      <group rotation={[-gaze[1] * 0.3, gaze[0] * 0.45, 0]}>
        <mesh geometry={G.sphere} material={mat('#f4f1ec', { rough: 0.24 })} scale={r} />
        <mesh geometry={G.sphere} material={mat(iris, { rough: 0.3 })} position={[0, 0, r * 0.88]} scale={[r * 0.58, r * 0.58, r * 0.18]} />
        <mesh geometry={G.sphereLo} material={mat('#0b0809', { rough: 0.2 })} position={[0, 0, r * 0.98]} scale={[r * 0.27 * (1 - 0.3 * shock), r * 0.27 * (1 - 0.3 * shock), r * 0.09]} />
        <mesh geometry={G.sphereLo} material={mat('#ffffff', { emissive: '#ffffff', ei: 1 })} position={[-r * 0.28, r * 0.3, r * 1.04]} scale={r * 0.12} />
      </group>
      <mesh material={lidM} rotation={[lid, 0, 0]} scale={r * 1.1}>
        <sphereGeometry args={[1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 3]} />
      </mesh>
      <mesh material={mat(lash)} rotation={[lid, 0, 0]} scale={r * 1.13}>
        <sphereGeometry args={[1, 24, 2, 0, Math.PI * 2, Math.PI / 3 - 0.1, 0.1]} />
      </mesh>
      <mesh material={mat(skin, { rough: 0.55 })} rotation={[low, 0, 0]} scale={r * 1.05}>
        <sphereGeometry args={[1, 24, 6, 0, Math.PI * 2, 0, Math.PI / 3]} />
      </mesh>
      {/* œil fermé (clin d'œil, clignement) : trait de cils en arc, lisible même de loin */}
      {open < 0.25 ? <mesh geometry={G.smile} material={mat(lash)} position={[0, -r * 0.18, r * 1.06]} scale={[r * 0.92, r * 0.5, r * 0.3]} /> : null}
    </group>
  );
};

/* Bouche : trait courbé (sourire / moue) entre deux lèvres ; ouverte : intérieur sombre, dents du haut. */
const Mouth: React.FC<{ smile: number; open: number; lip: string; lite?: boolean }> = ({ smile, open, lip, lite }) => {
  const z = faceZ(0, MOUTH_Y);
  const s = clamp(smile, -1, 1);
  const drop = open * 0.016;
  return (
    <group position={[0, MOUTH_Y, z]}>
      {open > 0.05 ? (
        <>
          <mesh geometry={mouthInnerGeo()} material={mat('#3a1219', { rough: 0.7 })} position={[0, -0.0008 - drop * 0.5, -0.0034]} scale={[1, 0.0022 + drop * 0.55, 1]} />
          {!lite ? <mesh geometry={teethGeo()} material={mat('#f1ece2', { rough: 0.4 })} position={[0, 0.0003, -0.0022]} /> : null}
        </>
      ) : (
        <mesh geometry={mouthLineGeo(s, LIP_W * 0.93)} material={mat(shade(lip, 0.26))} position={[0, 0, 0.0005]} />
      )}
      {!lite ? (
        <>
          <mesh geometry={lipGeo(true, s, LIP_W)} material={mat(lip, { rough: 0.42 })} position={[0, 0.0034, -0.0012]} />
          <mesh geometry={lipGeo(false, s, LIP_W)} material={mat(lip, { rough: 0.42 })} position={[0, -0.0046 - drop, -0.0012]} />
        </>
      ) : null}
    </group>
  );
};

/* Coiffures : racine des cheveux (hauteur du bord selon l'angle autour de la tête) et épaisseur. */
const EDGE_SHORT = table([
  [0, 0.6],
  [0.42, 0.6],
  [0.72, 0.46],
  [0.98, 0.12],
  [1.1, -0.06],
  [1.22, 0.2],
  [1.85, 0.25],
  [2.35, -0.2],
  [Math.PI, -0.5],
]);
const EDGE_TIED = table([
  [0, 0.56],
  [0.5, 0.55],
  [0.85, 0.3],
  [1.12, -0.05],
  [1.5, -0.12],
  [2.3, -0.32],
  [Math.PI, -0.42],
]);
const EDGE_BOB = table([
  [0, 0.38],
  [0.55, 0.36],
  [0.78, 0.05],
  [0.98, -0.5],
  [Math.PI, -0.6],
]);
const LEN_BOB = table([
  [0, 0],
  [0.7, 0],
  [0.95, 0.12],
  [1.3, 0.15],
  [Math.PI, 0.16],
]);
const EDGE_LONG = table([
  [0, 0.4],
  [0.55, 0.38],
  [0.78, 0.05],
  [0.98, -0.6],
  [Math.PI, -0.7],
]);
const LEN_LONG = table([
  [0, 0],
  [0.7, 0],
  [0.95, 0.22],
  [1.3, 0.3],
  [Math.PI, 0.33],
]);
const LEN_WIG = table([
  [0, 0],
  [0.7, 0],
  [0.95, 0.08],
  [Math.PI, 0.1],
]);
const gd = (dx: number, dy: number, dz: number, s: number) => Math.exp(-(dx * dx + dy * dy + dz * dz) / (s * s));
const sideTrim = (x: number, y: number) => 1 - 0.45 * Math.abs(x) * Math.max(0, 1 - y);
const PUFF_SHORT = (x: number, y: number) => (0.0055 + 0.005 * Math.max(0, y)) * sideTrim(x, y);
const PUFF_QUIFF = (x: number, y: number, z: number) => PUFF_SHORT(x, y) + 0.02 * gd(x - 0.18, y - 0.72, z - 0.62, 0.36);
const PUFF_TIED = (_x: number, y: number) => 0.0065 + 0.004 * Math.max(0, y);
const PUFF_BOB = (_x: number, y: number) => 0.011 + 0.005 * Math.max(0, y);
const PUFF_WIG = (_x: number, y: number) => 0.014 + 0.004 * Math.max(0, y);
const PUFF_CURLY = (x: number, y: number, z: number) => 0.015 + 0.006 * Math.max(0, y) + 0.005 * Math.sin(17 * x) * Math.sin(15 * y) * Math.sin(13 * z);
/* Queue de cheval : nouée haut derrière la tête */
const TIE_AT = headPoint(0, 0.36, -0.933, 0.012);
const TAIL_END = TIE_AT.clone().add(new THREE.Vector3(0, -0.17, -0.05));

const Hair: React.FC<{ look: HLook; lite?: boolean }> = ({ look, lite }) => {
  const h = matDS(look.hair, 0.68);
  const style = look.style === 'quiff' && look.hat ? 'short' : look.style;
  const shell = (key: string, e: (A: number) => number, p: (x: number, y: number, z: number) => number, c: { level: number; len: (A: number) => number } | null = null) => (
    <mesh geometry={hairGeo(key, e, p, c, lite)} material={h} />
  );
  switch (style) {
    case 'none':
      return null;
    case 'short':
      return shell('short', EDGE_SHORT, PUFF_SHORT);
    case 'quiff':
      return shell('quiff', EDGE_SHORT, PUFF_QUIFF);
    case 'ponytail':
      return (
        <group>
          {shell('tied', EDGE_TIED, PUFF_TIED)}
          <mesh geometry={G.torus} material={mat('#ffd166')} position={TIE_AT} rotation={[1.875, 0, 0]} scale={0.017} />
          <Limb a={TIE_AT.clone().add(new THREE.Vector3(0, -0.004, -0.008))} b={TAIL_END} r0={0.021} r1={0.01} bulge={0.01} at={0.4} m={h} />
        </group>
      );
    case 'bun':
      return (
        <group>
          {shell('tied', EDGE_TIED, PUFF_TIED)}
          <mesh geometry={G.sphere} material={h} position={headPoint(0, 0.75, -0.66, 0.03)} scale={0.036} />
        </group>
      );
    case 'bob':
      return shell('bob', EDGE_BOB, PUFF_BOB, { level: 0.12, len: LEN_BOB });
    case 'long':
      return shell('long', EDGE_LONG, PUFF_BOB, { level: 0.12, len: LEN_LONG });
    case 'curly':
      return shell('curly', EDGE_SHORT, PUFF_CURLY);
    case 'bald':
      return <mesh geometry={hairCapGeo(0.95, 2.25, 0.004, lite, 0)} material={h} />;
    case 'baby':
      return <mesh geometry={G.sphere} material={h} position={[0, 0.112, 0.03]} rotation={[0.5, 0, 0]} scale={[0.012, 0.03, 0.012]} />;
    case 'wig':
      return (
        <group>
          {shell('wig', EDGE_BOB, PUFF_WIG, { level: 0.12, len: LEN_WIG })}
          {[-1, 1].flatMap((sx) => [0, 1, 2].map((k) => <mesh key={`${sx}${k}`} geometry={G.sphereLo} material={h} position={[sx * 0.098, 0.0 - k * 0.038, -0.03]} scale={[0.026, 0.022, 0.034]} />))}
        </group>
      );
  }
  return null;
};

export const Fedora: React.FC<{ color?: string }> = ({ color = '#6e5a44' }) => (
  <group position={[0, 0.086, -0.008]} rotation={[-0.08, 0, 0.05]}>
    <mesh geometry={G.cyl} material={mat(color)} scale={[0.165, 0.008, 0.165]} />
    <mesh geometry={G.cyl} material={mat('#2b2018')} position={[0, 0.016, 0]} scale={[0.104, 0.02, 0.104]} />
    <mesh geometry={G.cyl} material={mat(color)} position={[0, 0.05, 0]} scale={[0.098, 0.07, 0.098]} />
    <mesh geometry={G.sphere} material={mat(color)} position={[0, 0.084, 0]} scale={[0.098, 0.022, 0.098]} />
  </group>
);

/* Lunettes noires ; mode 2 = descendues sur le nez (les yeux passent au-dessus). */
export const Shades: React.FC<{ mode: number }> = ({ mode }) => {
  const low = mode === 2;
  const zl = faceZ(EYE_X, EYE_Y) + 0.017 + (low ? 0.007 : 0);
  const m = mat('#0b0b10', { rough: 0.14, metal: 0.3 });
  return (
    <group position={[0, EYE_Y + (low ? -0.032 : 0), zl + (low ? 0.004 : 0)]} rotation={[low ? 0.22 : 0, 0, 0]}>
      {[-1, 1].map((sx) => (
        <mesh key={sx} geometry={G.rboxSoft} material={m} position={[sx * 0.034, 0, 0]} rotation={[0, sx * 0.16, 0]} scale={[0.048, 0.034, 0.007]} />
      ))}
      <mesh geometry={G.box} material={m} position={[0, 0.009, 0.002]} scale={[0.02, 0.0045, 0.0045]} />
      {[-1, 1].map((sx) => (
        <Seg key={`a${sx}`} a={new THREE.Vector3(sx * 0.055, 0.006, -0.004)} b={new THREE.Vector3(sx * 0.092, 0.009, -zl - 0.03)} r={0.0024} color="#0b0b10" />
      ))}
    </group>
  );
};

const Head: React.FC<{ look: HLook; pose: HPose; lite?: boolean }> = ({ look, pose, lite }) => {
  const skin = look.skin;
  const lip = tint(skin, look.female ? '#cc3f62' : '#b0525a', look.female ? 0.5 : 0.22);
  const smile = pose.smile ?? 0.1;
  const blink = pose.blink ?? 0;
  const shock = pose.shock ?? 0;
  const gaze = pose.gaze ?? [0, 0];
  const brows = pose.brows ?? 0;
  const worry = pose.worry ?? 0;
  const lower = clamp(0.25 + 0.5 * Math.max(smile, 0) - 0.3 * shock);
  const iris = look.iris ?? '#5a3a22';
  const lash = look.female ? '#1a1210' : shade(skin, 0.42);
  const browCol = look.style === 'wig' || look.style === 'bald' ? '#6b5444' : shade(look.hair, 0.92);
  /* visage d'enfant (child > 0) : grands yeux un peu plus bas, petit nez, petite bouche plus haute (menton court),
   * joues roses ; sans cela un enfant n'était qu'un adulte à grosse tête */
  const c = clamp(look.child ?? 0, 0, 1.25);
  const eyeS = 1 + 0.24 * c;
  const dyE = 0.006 * c;
  const dyM = 0.006 * c;
  const around = (cx: number, cy: number, sc: number, dy: number, node: React.ReactNode) => {
    if (c <= 0) return node;
    const cz = faceZ(cx, cy);
    return (
      <group position={[cx, cy + dy, cz]} scale={sc}>
        <group position={[-cx, -cy, -cz]}>{node}</group>
      </group>
    );
  };
  const by = EYE_Y - dyE + (0.023 + 0.006 * brows + 0.005 * shock) * (1 + 0.12 * c);
  const brow = (sx: number) =>
    (
      [
        [0.013, by - 0.001 + 0.007 * worry - 0.005 * Math.max(-brows, 0)],
        [0.036, by + 0.004 + 0.002 * worry],
        [0.056, by - 0.003 - 0.002 * worry],
      ] as Pt[]
    ).map(([x, y]) => new THREE.Vector3(sx * x, y, faceZ(sx * x, y) + 0.0004));
  return (
    <group>
      <mesh geometry={headGeo(lite)} material={mat(skin, { rough: 0.55 })} />
      {[-1, 1].map((sx) => (
        <mesh key={`e${sx}`} geometry={earGeo()} material={mat(shade(skin, 0.96), { rough: 0.55 })} position={[sx * 0.084, -0.012, -0.014]} rotation={[0, -sx * 0.2, sx * 0.06]} scale={0.9} />
      ))}
      {around(-EYE_X, EYE_Y, eyeS, -dyE, <Eye x={-EYE_X} open={1 - blink} lower={lower} gaze={gaze} iris={iris} shock={shock} lash={lash} skin={skin} lite={lite} />)}
      {around(EYE_X, EYE_Y, eyeS, -dyE, <Eye x={EYE_X} open={1 - Math.max(blink, pose.wink ?? 0)} lower={lower} gaze={gaze} iris={iris} shock={shock} lash={lash} skin={skin} lite={lite} />)}
      {c > 0
        ? [-1, 1].map((sx) => (
            <mesh key={`j${sx}`} geometry={G.sphereLo} material={mat(tint(skin, '#ff7a8a', 0.42), { rough: 0.6 })} position={[sx * 0.05, -0.036, faceZ(sx * 0.05, -0.036) - 0.002]} scale={[0.017, 0.011, 0.006]} />
          ))
        : null}
      {[-1, 1].map((sx) => {
        const p = brow(sx);
        return lite ? (
          <Seg key={`b${sx}`} a={p[0]} b={p[2]} r={0.0034} color={browCol} />
        ) : (
          <group key={`b${sx}`}>
            <Seg a={p[0]} b={p[1]} r={0.0034} color={browCol} />
            <Seg a={p[1]} b={p[2]} r={0.0026} color={browCol} />
          </group>
        );
      })}
      {around(0, -0.029, 1 - 0.38 * c, 0, <mesh geometry={noseGeo()} material={mat(skin, { rough: 0.55 })} position={[0, -0.029, faceZ(0, -0.029) - 0.002]} />)}
      {around(0, MOUTH_Y, 1 - 0.18 * c, dyM, <Mouth smile={smile} open={clamp(pose.mouth ?? 0)} lip={lip} lite={lite} />)}
      {look.mustache
        ? [-1, 1].map((sx) => (
            <Seg key={`m${sx}`} a={new THREE.Vector3(0, -0.058, faceZ(0, -0.058) + 0.002)} b={new THREE.Vector3(sx * 0.023, -0.066, faceZ(sx * 0.023, -0.066) + 0.002)} r={0.0045} color={look.mustache!} />
          ))
        : null}
      {look.beard ? <mesh geometry={G.sphere} material={mat(look.beard)} position={[0, -0.1, 0.04]} scale={[0.066, 0.045, 0.06]} /> : null}
      {look.crumbs
        ? [0, 1, 2, 3, 4, 5].map((k) => {
            const x = -0.022 + k * 0.009;
            const y = MOUTH_Y + dyM - 0.009 - 0.004 * (k % 2);
            return <mesh key={`c${k}`} geometry={G.sphereLo} material={mat('#8a5228')} position={[x, y, faceZ(x, y) + 0.002]} scale={0.0028 + 0.001 * (k % 2)} />;
          })
        : null}
      <Hair look={look} lite={lite} />
      {look.specs ? (
        <group position={[0, EYE_Y, faceZ(EYE_X, EYE_Y) + 0.016]}>
          {[-1, 1].map((sx) => (
            <mesh key={sx} geometry={G.torus} material={mat(look.specs!)} position={[sx * 0.031, 0, 0]} scale={[0.021, 0.017, 0.021]} />
          ))}
          <mesh geometry={G.box} material={mat(look.specs)} position={[0, 0.004, 0]} scale={[0.02, 0.003, 0.003]} />
        </group>
      ) : null}
      {look.shades ? <Shades mode={look.shades} /> : null}
      {look.headset ? (
        <group>
          {/* arceau d'une oreille à l'autre, par-dessus la tête (demi-tore dans le plan du visage) */}
          <mesh geometry={G.smile} material={mat('#26232f')} position={[0, -0.006, -0.012]} scale={[0.104, 0.122, 0.07]} />
          {[-1, 1].map((sx) => (
            <mesh key={sx} geometry={G.cyl} material={mat('#26232f')} position={[sx * 0.09, -0.012, -0.01]} rotation={[0, 0, Math.PI / 2]} scale={[0.033, 0.022, 0.033]} />
          ))}
        </group>
      ) : null}
      {look.hat === 'fedora' ? <Fedora color={look.hatColor} /> : null}
      {look.hat === 'nightcap' ? (
        <group position={[0, 0.075, -0.012]} rotation={[-0.45, 0, 0.35]}>
          <mesh geometry={G.cone} material={mat(look.hatColor ?? '#7cc8ff')} position={[0, 0.075, 0]} scale={[0.097, 0.17, 0.097]} />
          <mesh geometry={G.sphereLo} material={mat('#fbf8f2')} position={[0, 0.165, 0]} scale={0.02} />
          <mesh geometry={G.torus} material={mat('#fbf8f2')} position={[0, -0.008, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.097, 0.097, 0.06]} />
        </group>
      ) : null}
      {look.hat === 'cap' ? (
        <group position={[0, 0.062, -0.006]}>
          <mesh geometry={G.sphere} material={mat(look.hatColor ?? '#ff3347')} scale={[0.098, 0.06, 0.1]} />
          <mesh geometry={G.cyl} material={mat(look.hatColor ?? '#ff3347')} position={[0, -0.006, 0.095]} scale={[0.065, 0.007, 0.06]} />
        </group>
      ) : null}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Corps                                                                        */
/* -------------------------------------------------------------------------- */

const HIP = 0.95;

export type HumanProps = {
  size: number;
  look: HLook;
  pose?: HPose;
  position?: V3;
  rotY?: number;
  lite?: boolean;
  handR?: React.ReactNode;
  handL?: React.ReactNode;
  visible?: boolean;
};

/* Tête d'enfant plus ronde : un peu plus large, moins haute. */
const kidSY = (child: number) => 1 - 0.07 * clamp(child, 0, 1);
const kidSX = (child: number) => 1 + 0.05 * clamp(child, 0, 1);

/* Centre de la tête (repère du monde) d'un personnage : pour viser les caméras et placer les objets. */
export const headOf = (size: number, look: HLook, position: V3 = [0, 0, 0], rotY = 0, pose: HPose = {}): V3 => {
  const child = look.child ?? 0;
  const legK = 1 - 0.45 * child;
  const headK = 1 + 0.6 * child;
  const headY = (look.female ? 0.665 : 0.675) + 0.065 * child;
  const nominal = HIP * legK + headY + 0.119 * HEAD_SCALE * headK * kidSY(child);
  const k = size / nominal;
  const sit = pose.sit ?? 0;
  const seat = pose.seat ?? 0.46;
  const hipY = mix(HIP * legK, seat + 0.07, sit) - (pose.drop ?? 0) + (pose.hop ?? 0);
  const lean = (pose.lean ?? 0) - 0.08 * sit;
  const sq = pose.sq ?? 1;
  const y = k * sq * (hipY + headY * Math.cos(lean));
  const z = k * (0.012 + headY * Math.sin(lean));
  return [position[0] + Math.sin(rotY) * z, position[1] + y, position[2] + Math.cos(rotY) * z];
};

/* Taille de la tête (rayon vertical, m) pour un personnage de cette taille. */
export const headR = (size: number, look: HLook) => {
  const child = look.child ?? 0;
  const legK = 1 - 0.45 * child;
  const headK = 1 + 0.6 * child;
  const headY = (look.female ? 0.665 : 0.675) + 0.065 * child;
  const nominal = HIP * legK + headY + 0.119 * HEAD_SCALE * headK * kidSY(child);
  return (size / nominal) * 0.112 * HEAD_SCALE * headK * kidSY(child);
};

export const Human: React.FC<HumanProps> = ({ size, look, pose = {}, position = [0, 0, 0], rotY = 0, lite = false, handR, handL, visible = true }) => {
  if (!visible || size <= 0.0005) return null;
  const female = !!look.female;
  const jacket = !!look.jacket && !look.robe;
  const shape = jacket ? SHAPES.j : female ? SHAPES.f : SHAPES.m;
  const child = look.child ?? 0;
  const legK = 1 - 0.45 * child;
  const armK = 1 - 0.3 * child;
  const footK = 1 - 0.3 * child;
  const headK = 1 + 0.6 * child;
  const headY = (female ? 0.665 : 0.675) + 0.065 * child;
  const nominal = HIP * legK + headY + 0.119 * HEAD_SCALE * headK * kidSY(child);
  const k = size / nominal;
  const sq = pose.sq ?? 1;
  const xz = 1 / Math.sqrt(Math.max(sq, 0.2));

  /* Matières : vêtements peints sauf pour les foules (couleurs unies) */
  const skinM = mat(look.skin, { rough: 0.55 });
  const torsoM = look.robe
    ? mat(look.robe)
    : jacket
      ? lite
        ? mat(look.jacket!)
        : clothMat(`j|${look.jacket}|${look.top}|${look.tie}|${look.bottom}`, 1024, 1024, drawJacket(look))
      : lite
        ? mat(look.top)
        : clothMat(`t|${shape.key}|${look.top}|${look.skin}`, 1024, 1024, drawTop(look, shape.prof));
  const torsoG = latheUVGeo(shape.key, shape.prof, shape.dF, shape.dB, lite ? 40 : 128);
  const hipsProf = female ? HIPS_F : HIPS_M;
  const hipsG = latheUVGeo(female ? 'hf' : 'hm', hipsProf, HIPS_D, HIPS_D, lite ? 32 : 72);
  const hipsM = lite ? mat(look.diaper ? '#fdfbf6' : look.bottom) : clothMat(`p|${female}|${look.bottom}|${!!look.jacket}|${!!look.diaper}`, 512, 256, drawPants(look, hipsProf));
  const skirtG = look.skirt ? latheUVGeo('skirt', SKIRT, SKIRT_D, SKIRT_D, lite ? 32 : 72) : null;

  /* Squelette */
  const walking = pose.walk !== undefined;
  const ph = (pose.walk ?? 0) * Math.PI * 2;
  const st = pose.stride ?? 1;
  const sit = pose.sit ?? 0;
  const seat = pose.seat ?? 0.46;
  const hipRest = HIP * legK;
  const bob = walking ? 0.016 * st * Math.abs(Math.cos(ph)) - 0.012 * st : 0;
  const hipY = mix(hipRest, seat + 0.07, sit) - (pose.drop ?? 0) + bob + (pose.hop ?? 0) + 0.004 * (pose.breathe ?? 0);
  const H = new THREE.Vector3(0, hipY, 0);
  const lean = (pose.lean ?? 0) + (walking ? 0.05 * st : 0) - 0.08 * sit;
  const euler = new THREE.Euler(lean, pose.twist ?? (walking ? 0.07 * Math.sin(ph) : 0), pose.side ?? 0, 'YXZ');
  const up = (p: V3) => vv(p).applyEuler(euler).add(H);
  const shX = jacket ? 0.185 : female ? 0.158 : 0.18;
  const shY = female ? 0.43 : jacket ? 0.432 : 0.44;
  const shoulderL = up([-shX, shY, 0]);
  const shoulderR = up([shX, shY, 0]);

  /* Jambes : presque tendues debout (genoux à peine fléchis) */
  const footY = 0.075 * footK;
  const legLen = (hipRest - 0.04 - footY) / 2 + 0.001;
  const sw = Math.sin(ph);
  const lift = (s: number) => Math.max(0, Math.sin(ph + s)) * 0.085 * st * legK;
  const restL: V3 = walking ? [-0.095, footY + lift(Math.PI / 2), 0.2 * st * sw * legK] : sit > 0 ? [-0.11, footY, mix(0.03, 0.4 * legK, sit)] : [-0.095, footY, 0.02];
  const restR: V3 = walking ? [0.095, footY + lift(-Math.PI / 2), -0.2 * st * sw * legK] : sit > 0 ? [0.11, footY, mix(0.03, 0.4 * legK, sit)] : [0.095, footY, 0.02];
  const hipL = H.clone().add(new THREE.Vector3(-0.09, -0.04, 0));
  const hipR = H.clone().add(new THREE.Vector3(0.09, -0.04, 0));
  const legL = solve(hipL, vv(pose.lFoot ?? restL), new THREE.Vector3(0, 0, 1), legLen, legLen);
  const legR = solve(hipR, vv(pose.rFoot ?? restR), new THREE.Vector3(0, 0, 1), legLen, legLen);

  /* Bras */
  const UA = 0.3 * armK;
  const FA = 0.27 * armK;
  const armSw = walking ? 0.15 * st * sw : 0;
  const handY = hipY - 0.11 * armK;
  const lHand = vv(pose.lHand ?? [-0.215, handY, 0.04 - armSw]);
  const rHand = vv(pose.rHand ?? [0.215, handY, 0.04 + armSw]);
  const armL = solve(shoulderL, lHand, new THREE.Vector3(-0.25, -0.15, -1), UA, FA);
  const armR = solve(shoulderR, rHand, new THREE.Vector3(0.25, -0.15, -1), UA, FA);

  const sleeve = look.robe ?? look.jacket ?? look.top;
  const shortSl = look.sleeves === 'short' && !look.robe && !look.jacket;
  const rU = jacket ? 0.05 : female ? 0.043 : 0.048;
  const rE = jacket ? 0.044 : female ? 0.032 : 0.039;
  const rC = jacket ? 0.041 : female ? 0.026 : 0.036;
  const wristL = armL.end.clone().lerp(armL.joint, 0.1);
  const wristR = armR.end.clone().lerp(armR.joint, 0.1);
  const handCol = look.gloves ?? look.skin;
  const bareLegs = !!(look.skirt || look.diaper);
  const zf = (x: number, y: number) => frontZ(shape, x, y);
  const handK = 1 - 0.25 * child;

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <group scale={[k * xz, k * sq, k * xz]}>
        {/* Jambes et chaussures */}
        {[
          [hipL, legL],
          [hipR, legR],
        ].map(([hp, lg], i) => {
          const L = lg as { joint: THREE.Vector3; end: THREE.Vector3 };
          return (
            <group key={i}>
              <Limb a={hp as THREE.Vector3} b={L.joint} r0={bareLegs ? 0.06 : 0.07} r1={bareLegs ? 0.04 : 0.055} color={bareLegs ? look.skin : look.bottom} bulge={bareLegs ? 0.004 : 0} />
              <Limb a={L.joint} b={L.end} r0={bareLegs ? 0.04 : 0.055} r1={bareLegs ? 0.025 : 0.048} color={bareLegs ? look.skin : look.bottom} bulge={bareLegs ? 0.012 : 0} at={0.3} />
              <group position={[L.end.x, L.end.y - 0.038 * footK, L.end.z + 0.045 * footK]} scale={footK}>
                <mesh geometry={G.sphere} material={mat(look.shoes, { rough: 0.42 })} scale={[0.047, 0.037, 0.128]} />
                <mesh geometry={G.sphere} material={mat('#ece6dc', { rough: 0.7 })} position={[0, -0.02, 0.002]} scale={[0.049, 0.014, 0.13]} />
              </group>
            </group>
          );
        })}
        {/* Bassin (pantalon) ou jupe */}
        {!look.skirt ? <mesh geometry={hipsG} material={hipsM} position={H} rotation={[lean * 0.35, 0, 0]} scale={jacket ? [0.95, 1, 0.85] : 1} /> : null}
        {skirtG ? <mesh geometry={skirtG} material={mat(look.bottom)} position={H} rotation={[lean * 0.35, 0, 0]} /> : null}

        {/* Buste, cou, tête */}
        <group position={H} rotation={euler}>
          <mesh geometry={torsoG} material={torsoM} />
          <Limb a={new THREE.Vector3(0, 0.45, 0.004)} b={new THREE.Vector3(0, 0.6, 0.01)} r0={female ? 0.05 : 0.06} r1={female ? 0.043 : 0.053} m={skinM} />
          {(jacket || look.tie || look.bowtie) && !female ? (
            <mesh geometry={collarGeo()} material={matDS(look.top, 0.7)} />
          ) : !female && !look.robe ? (
            <mesh geometry={G.torus} material={mat(shade(look.top, 0.9))} position={[0, 0.506, 0.004]} rotation={[Math.PI / 2 + 0.15, 0, 0]} scale={[0.058, 0.054, 0.05]} />
          ) : null}
          {look.tie ? <mesh geometry={G.rbox} material={mat(look.tie)} position={[0, 0.513, 0.061]} rotation={[-0.2, 0, 0]} scale={[0.03, 0.026, 0.014]} /> : null}
          {look.bowtie ? (
            <group position={[0, 0.513, 0.062]}>
              {[-1, 1].map((sx) => (
                <mesh key={sx} geometry={G.cone} material={mat(look.bowtie!)} position={[sx * 0.016, 0, 0]} rotation={[0, 0, (sx * Math.PI) / 2]} scale={[0.015, 0.028, 0.008]} />
              ))}
            </group>
          ) : null}
          {look.apron ? (
            <group>
              <mesh geometry={G.rbox} material={mat(look.apron)} position={[0, 0.2, zf(0, 0.2) + 0.006]} rotation={[0.05, 0, 0]} scale={[0.22, 0.38, 0.012]} />
              <mesh geometry={G.rbox} material={mat(shade(look.apron, 0.85))} position={[0, 0.07, zf(0, 0.1) + 0.016]} scale={[0.13, 0.075, 0.012]} />
            </group>
          ) : null}
          {look.bib ? <mesh geometry={G.rbox} material={mat(look.bib)} position={[0, 0.42, zf(0, 0.42) + 0.004]} rotation={[-0.25, 0, 0]} scale={[0.15, 0.13, 0.01]} /> : null}
          {look.robe ? (
            <mesh geometry={latheUVGeo('robe', ROBE, ROBE_D, ROBE_D, 64)} material={mat(look.robe)} />
          ) : null}
          {look.sash ? <Sash /> : null}
          <group position={[0, headY, 0.012]} rotation={new THREE.Euler((pose.pitch ?? 0) - lean * 0.6, pose.yaw ?? 0, pose.roll ?? 0, 'YXZ')} scale={[HEAD_SCALE * headK * kidSX(child), HEAD_SCALE * headK * kidSY(child), HEAD_SCALE * headK * (1 + 0.03 * clamp(child, 0, 1))]}>
            <Head look={look} pose={pose} lite={lite} />
          </group>
        </group>

        {/* Bras (manches) et mains */}
        {[
          [shoulderL, armL, wristL],
          [shoulderR, armR, wristR],
        ].map(([sh, arm, wr], i) => {
          const S = sh as THREE.Vector3;
          const A = arm as { joint: THREE.Vector3; end: THREE.Vector3 };
          const W = wr as THREE.Vector3;
          return shortSl ? (
            <group key={i}>
              <Limb a={S} b={A.joint} r0={0.041} r1={0.031} color={look.skin} m={skinM} />
              <Limb a={S} b={S.clone().lerp(A.joint, 0.42)} r0={0.047} r1={0.043} color={sleeve} />
              <Limb a={A.joint} b={A.end} r0={0.031} r1={0.023} color={look.skin} m={skinM} bulge={0.004} at={0.3} />
            </group>
          ) : (
            <group key={i}>
              <Limb a={S} b={A.joint} r0={rU} r1={rE} color={sleeve} />
              <Limb a={A.joint} b={W} r0={rE} r1={rC} color={sleeve} />
              {!lite ? <Limb a={W} b={A.end} r0={female ? 0.023 : 0.026} r1={female ? 0.022 : 0.025} color={handCol} m={look.gloves ? undefined : skinM} /> : null}
            </group>
          );
        })}
        <Hand at={armL.end} from={armL.joint} side={-1} color={handCol} fist={pose.lFist ?? 0.3} palm={pose.lPalm ?? 0} thumbUp={pose.lThumb} point={pose.lPoint} lite={lite} k={handK * (female ? 0.92 : 1)} />
        <Hand at={armR.end} from={armR.joint} side={1} color={handCol} fist={pose.rFist ?? 0.3} palm={pose.rPalm ?? 0} thumbUp={pose.rThumb} point={pose.rPoint} lite={lite} k={handK * (female ? 0.92 : 1)} />
        {handR ? <group position={armR.end} quaternion={new THREE.Quaternion().setFromUnitVectors(UP, armR.end.clone().sub(armR.joint).normalize())}>{handR}</group> : null}
        {handL ? <group position={armL.end} quaternion={new THREE.Quaternion().setFromUnitVectors(UP, armL.end.clone().sub(armL.joint).normalize())}>{handL}</group> : null}
      </group>
    </group>
  );
};

/* Robe de juge (du cou aux chevilles). */
const ROBE: Profile = [
  [-0.77, 0.0],
  [-0.75, 0.31],
  [-0.2, 0.25],
  [0.2, 0.2],
  [0.44, 0.205],
  [0.5, 0.15],
  [0.53, 0.0],
];
const ROBE_D = () => 0.7;

/* Écharpe tricolore (bleu, blanc, rouge) en bandoulière, dans le repère du buste. */
const useTricolor = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 8;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    ['#2450d8', '#ffffff', '#e8283a'].forEach((cc, i) => {
      g.fillStyle = cc;
      g.fillRect(i * 32, 0, 32, 8);
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
  }, []);

export const Sash: React.FC = () => {
  const m = useTricolor();
  return (
    <group position={[0, 0.3, 0.004]} rotation={[0, 0, 0.75]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.25, 0.13, 0.2]} material={m}>
        <torusGeometry args={[1, 0.15, 8, 40]} />
      </mesh>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Gérard : 2,15 m, long trench beige, chapeau, lunettes noires, gants noirs.   */
/*  Dedans : Kévin (1,1 m) debout sur une pile de minis. Sa tête = celle de      */
/*  Kévin, à son échelle, le col relevé cache le menton.                         */
/* -------------------------------------------------------------------------- */

/* Kévin (1,45 m après ses mensonges) est dans le trench, debout sur une pile de minis : sa tête à son échelle. */
export const GERARD_HEAD = (1.45 / 1.765) * HEAD_SCALE;
export type GerardPose = { walk?: number; lHand?: V3; rHand?: V3; yaw?: number; pitch?: number; mouth?: number; smile?: number; sq?: number; open?: number; blink?: number };

export const Gerard: React.FC<{ position?: V3; rotY?: number; pose?: GerardPose; stone?: string; scale?: number; sash?: boolean }> = ({ position = [0, 0, 0], rotY = 0, pose = {}, stone, scale = 1, sash = false }) => {
  const d = () => 0.7;
  const coatG = latheUVGeo('trench', TRENCH, d, d, 96);
  const coatM = stone ? mat(stone, { rough: 0.85 }) : clothMat('trench', 1024, 2048, drawTrench, 0.8);
  const walking = pose.walk !== undefined;
  const ph = (pose.walk ?? 0) * Math.PI * 2;
  const bob = walking ? 0.025 * Math.abs(Math.cos(ph)) : 0;
  const sway = walking ? 0.03 * Math.sin(ph) : 0;
  const sq = pose.sq ?? 1;
  const c = (x: string) => stone ?? x;
  const shx = 0.225;
  const shy = 1.735;
  const lH = vv(pose.lHand ?? [-0.28, 1.02 - 0.05 * Math.sin(ph), 0.05 + 0.12 * Math.sin(ph)]);
  const rH = vv(pose.rHand ?? [0.28, 1.02 + 0.05 * Math.sin(ph), 0.05 - 0.12 * Math.sin(ph)]);
  const sL = new THREE.Vector3(-shx, shy, 0);
  const sR = new THREE.Vector3(shx, shy, 0);
  const armL = solve(sL, lH, new THREE.Vector3(-0.2, 0, -1), 0.36, 0.34);
  const armR = solve(sR, rH, new THREE.Vector3(0.2, 0, -1), 0.36, 0.34);
  const kevinHead: HLook = { ...KEVIN, shades: 1, hat: 'fedora', hatColor: '#5e4a36' };
  const buckleY = 1.183;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={[scale / Math.sqrt(sq), scale * sq, scale / Math.sqrt(sq)]}>
      <group position={[0, bob, 0]} rotation={[0, 0, sway * 0.3]}>
        {[-1, 1].map((sx) => (
          <group key={sx} position={[sx * 0.11, 0, walking ? sx * 0.12 * Math.sin(ph) : 0]}>
            <mesh geometry={G.cylLo} material={mat(c('#3b3a4a'))} position={[0, 0.1, 0.0]} scale={[0.062, 0.14, 0.062]} />
            <mesh geometry={G.sphere} material={mat(c('#2a1d18'), { rough: 0.4 })} position={[0, 0.045, 0.07]} scale={[0.066, 0.048, 0.15]} />
          </group>
        ))}
        <mesh geometry={coatG} material={coatM} position={[0, 0.08, 0]} />
        <mesh geometry={G.rbox} material={mat(c('#5b4630'), { rough: 0.5 })} position={[0, 0.08 + buckleY, 0.7 * radiusAt(TRENCH, buckleY) + 0.006]} scale={[0.065, 0.052, 0.014]} />
        {[-1, 1].map((sx) => (
          <mesh key={`e${sx}`} geometry={G.rbox} material={mat(c(C.trenchDark))} position={[sx * 0.168, 0.08 + 1.797, 0]} rotation={[0, 0, sx * -0.5]} scale={[0.11, 0.014, 0.06]} />
        ))}
        {/* Col relevé (deux cylindres ouverts dos à dos : visible dedans et dehors) */}
        <mesh material={matDS(c(C.trench), 0.8)} position={[0, 1.935, -0.004]}>
          <cylinderGeometry args={[0.112, 0.118, 0.15, 40, 1, true, Math.PI * 0.16, Math.PI * 1.68]} />
        </mesh>
        <Limb a={sL} b={armL.joint} r0={0.07} r1={0.063} color={c(C.trench)} />
        <Limb a={armL.joint} b={armL.end} r0={0.063} r1={0.06} color={c(C.trench)} />
        <Limb a={sR} b={armR.joint} r0={0.07} r1={0.063} color={c(C.trench)} />
        <Limb a={armR.joint} b={armR.end} r0={0.063} r1={0.06} color={c(C.trench)} />
        <Hand at={armL.end} from={armL.joint} side={-1} color={c('#16141c')} fist={0.4} palm={0} k={1.1} />
        <Hand at={armR.end} from={armR.joint} side={1} color={c('#16141c')} fist={0.4} palm={0} k={1.1} />
        {sash ? <GerardSash /> : null}
        <group position={[0, 2.035, 0.02]} rotation={[pose.pitch ?? 0, pose.yaw ?? 0, 0]} scale={GERARD_HEAD}>
          {stone ? (
            <>
              <mesh geometry={headGeo()} material={mat(stone)} />
              <Shades mode={1} />
              <Fedora color={stone} />
            </>
          ) : (
            <Head look={kevinHead} pose={{ mouth: pose.mouth ?? 0, smile: pose.smile ?? -0.05, blink: pose.blink ?? 0 }} />
          )}
        </group>
      </group>
    </group>
  );
};

/* Écharpe tricolore de Gérard (élu) : ruban de 12 cm (bleu en haut, blanc, rouge) qui épouse le trench, en
 * bandoulière de l'épaule droite à la hanche gauche. Boucle dans un plan incliné, projetée sur la surface du manteau
 * (lathe TRENCH posé à y + 0,08, profondeur × 0,7), puis décollée de 1,2 cm. */
const sashGeo = (() => {
  let cache: THREE.BufferGeometry | null = null;
  return () => {
    if (cache) return cache;
    const N = 96;
    const alpha = 0.62;
    const cy = 1.38;
    const a = 0.41 / Math.sin(alpha);
    const D = 0.7;
    const pts: THREE.Vector3[] = [];
    const nrm: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2;
      const u = a * Math.cos(th);
      const Y = cy + u * Math.sin(alpha);
      const r = radiusAt(TRENCH, clamp(Y - 0.08, 0, 1.84)) + 0.012;
      const phi = Math.atan2((0.26 * Math.sin(th)) / D, u * Math.cos(alpha));
      const x = r * Math.cos(phi);
      const z = D * r * Math.sin(phi);
      pts.push(new THREE.Vector3(x, Y, z));
      nrm.push(new THREE.Vector3(x / (r * r), 0, z / (D * D * r * r)).normalize());
    }
    /* largeur : n × tangente ; orientée pour que la bande « monte » vers le col devant */
    const wid: THREE.Vector3[] = pts.map((p, i) => {
      const tg = pts[(i + 1) % N].clone().sub(pts[(i + N - 1) % N]).normalize();
      return nrm[i].clone().cross(tg).normalize();
    });
    const front = pts.reduce((b, p, i) => (p.z > pts[b].z ? i : b), 0);
    if (wid[front].y < 0) wid.forEach((w) => w.negate());
    const cols = ['#2450d8', '#f4f1ec', '#e8283a'].map((c) => new THREE.Color(c));
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const W = 0.04;
    cols.forEach((c, sI) => {
      const o0 = 0.06 - sI * W;
      const base = pos.length / 3;
      for (let i = 0; i < N; i++) {
        for (const o of [o0, o0 - W]) {
          const v = pts[i].clone().addScaledVector(wid[i], o);
          pos.push(v.x, v.y, v.z);
          col.push(c.r, c.g, c.b);
        }
      }
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        const A = base + 2 * i;
        const B = base + 2 * j;
        idx.push(A, A + 1, B, B, A + 1, B + 1);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    cache = g;
    return g;
  };
})();
const SASH_M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
export const GerardSash: React.FC = () => <mesh geometry={sashGeo()} material={SASH_M} />;

/* Le trench seul (sans tête ni corps) qui tombe : fall 0 → 1, le manteau s'affaisse en tas sur le sol, comme un
 * ballon qui se dégonfle (pour la révélation : dedans, Kévin debout sur une pile de minis). */
export const TrenchFall: React.FC<{ position?: V3; rotY?: number; fall: number }> = ({ position = [0, 0, 0], rotY = 0, fall }) => {
  const d = () => 0.7;
  const coatG = latheUVGeo('trench', TRENCH, d, d, 96);
  const coatM = clothMat('trench', 1024, 2048, drawTrench, 0.8);
  const f = clamp(fall);
  const shx = 0.225;
  const shy = 1.735;
  const sL = new THREE.Vector3(-shx, shy, 0);
  const sR = new THREE.Vector3(shx, shy, 0);
  const armL = solve(sL, vv([-0.28, 1.02, 0.05]), new THREE.Vector3(-0.2, 0, -1), 0.36, 0.34);
  const armR = solve(sR, vv([0.28, 1.02, 0.05]), new THREE.Vector3(0.2, 0, -1), 0.36, 0.34);
  const buckleY = 1.183;
  /* Les manches ne sont pas écrasées avec le manteau : elles tombent avec les épaules puis s'étalent sur le sol,
   * vers l'avant, gants noirs au bout (sans elles, le manteau aplati ressemblait à un plateau rond). */
  const SC = new THREE.Vector3(mix(1, 1.55, f), mix(1, 0.07, f), mix(1, 1.4, f));
  const RX = new THREE.Euler(0.12 * f, 0, 0);
  const tf = (p: THREE.Vector3) => p.clone().multiply(SC).applyEuler(RX);
  const spread = f <= 0.45 ? 0 : f >= 1 ? 1 : (() => {
    const u = (f - 0.45) / 0.55;
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  })();
  const flat = mix(1, 0.78, spread);
  const sleeve = (side: number, s: THREE.Vector3, arm: { joint: THREE.Vector3; end: THREE.Vector3 }) => {
    const S = tf(s);
    const J = tf(arm.joint).lerp(new THREE.Vector3(side * 0.47, 0.055, 0.2), spread);
    const E = tf(arm.end).lerp(new THREE.Vector3(side * 0.43, 0.045, 0.5), spread);
    return (
      <group key={`m${side}`}>
        <Limb a={S} b={J} r0={0.07 * flat} r1={0.063 * flat} color={C.trench} />
        <Limb a={J} b={E} r0={0.063 * flat} r1={0.06 * flat} color={C.trench} />
        <Hand at={E} from={J} side={side} color="#16141c" fist={mix(0.4, 0.15, spread)} palm={mix(0, 1.4, spread) * side} k={1.1} />
      </group>
    );
  };
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {sleeve(-1, sL, armL)}
      {sleeve(1, sR, armR)}
      <group rotation={[0.12 * f, 0, 0]} scale={[SC.x, SC.y, SC.z]}>
        <mesh geometry={coatG} material={coatM} position={[0, 0.08, 0]} />
        <mesh geometry={G.rbox} material={mat('#5b4630', { rough: 0.5 })} position={[0, 0.08 + buckleY, 0.7 * radiusAt(TRENCH, buckleY) + 0.006]} scale={[0.065, 0.052, 0.014]} />
        {[-1, 1].map((sx) => (
          <mesh key={`e${sx}`} geometry={G.rbox} material={mat(C.trenchDark)} position={[sx * 0.168, 0.08 + 1.797, 0]} rotation={[0, 0, sx * -0.5]} scale={[0.11, 0.014, 0.06]} />
        ))}
        <mesh material={matDS(C.trench, 0.8)} position={[0, 1.935, -0.004]}>
          <cylinderGeometry args={[0.112, 0.118, 0.15, 40, 1, true, Math.PI * 0.16, Math.PI * 1.68]} />
        </mesh>
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Distribution                                                                 */
/* -------------------------------------------------------------------------- */

export const SKIN = ['#f3cdb0', '#e8b48f', '#d49a72', '#b97a55', '#8d5a3c', '#6a412c'];

export const KEVIN: HLook = { skin: '#e8b48f', hair: '#3b2a20', style: 'quiff', iris: '#4a3020', top: '#f4f6ff', jacket: C.kevin, tie: C.tie, bottom: '#2c46a8', shoes: '#2a1d18' };
export const LEA: HLook = { skin: '#f3cdb0', hair: '#7a3b2a', style: 'ponytail', iris: '#3f6f4a', top: C.lea, bottom: C.lea, skirt: true, sleeves: 'short', shoes: '#fbf8f2', female: true };

const STYLES: HairStyle[] = ['short', 'bob', 'curly', 'ponytail', 'bald', 'long', 'bun', 'quiff'];
const HAIRS = ['#2a1d18', '#5a3a22', '#a86a3a', '#e3c27a', '#1a1414', '#8a8f9a', '#c0502a'];
export const extra = (i: number, o: Partial<HLook> = {}): HLook => {
  const h = (n: number) => {
    const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const style = STYLES[Math.floor(h(1) * STYLES.length)];
  const female = style === 'ponytail' || style === 'bun' || style === 'long' || (style === 'bob' && h(2) > 0.3);
  const skirt = female && h(7) > 0.5;
  const top = C.pastel[Math.floor(h(3) * C.pastel.length)];
  return {
    skin: SKIN[Math.floor(h(4) * SKIN.length)],
    hair: style === 'bald' ? '#6b5444' : HAIRS[Math.floor(h(5) * HAIRS.length)],
    style,
    iris: ['#4a3020', '#3f6f4a', '#3d5f8f', '#2a1d18'][Math.floor(h(6) * 4)],
    top,
    bottom: skirt ? top : ['#2f3d6b', '#4a4560', '#6b5a8a', '#3a5f7a', '#e8dcc8'][Math.floor(h(9) * 5)],
    skirt,
    sleeves: h(11) > 0.5 ? 'short' : 'long',
    shoes: ['#2a1d18', '#fbf8f2', '#3a3647', '#ff6f91'][Math.floor(h(10) * 4)],
    female,
    ...o,
  };
};
