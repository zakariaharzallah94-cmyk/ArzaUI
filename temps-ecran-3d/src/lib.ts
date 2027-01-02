import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three-stdlib';

/* -------------------------------------------------------------------------- */
/*  Maths d'animation (tout est déterministe : fonctions du temps)              */
/* -------------------------------------------------------------------------- */

export type V3 = [number, number, number];

export const clamp = (x: number, a = 0, b = 1) => Math.min(Math.max(x, a), b);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/* 0 → 1 entre a et b (borné). */
export const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/* Interpolation bornée, comme interpolate() de Remotion. */
export const lerp = (x: number, [a, b]: [number, number], [c, d]: [number, number]) => c + (d - c) * win(x, a, b);

export const ease = {
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  in: (t: number) => t * t * t,
  sine: (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t),
  /* Dépasse un peu puis revient (entrée « pop »). */
  back: (t: number) => {
    const c1 = 1.9;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  /* Ressort amorti (damping « 200 » façon Remotion, sans rebond visible). */
  spring: (t: number) => 1 - Math.exp(-7 * t) * (1 + 7 * t),
};

/* Entrée animée 0 → 1 qui démarre à t0 et dure d (courbe au choix). */
export const pop = (t: number, t0: number, d = 0.25, e: (x: number) => number = ease.back) => (t <= t0 ? 0 : e(clamp((t - t0) / d)));
/* Monte de 0 à 1 puis redescend (fenêtre douce). */
export const bump = (t: number, a: number, b: number, c: number, d: number) => (t < b ? ease.sine(win(t, a, b)) : 1 - ease.sine(win(t, c, d)));

/* Oscillation amortie (rebond d'écrasement après un impact) : 0 avant t0. */
export const wobble = (t: number, t0: number, amp = 0.25, freq = 9, decay = 7) =>
  t < t0 ? 0 : amp * Math.exp(-decay * (t - t0)) * Math.sin(2 * Math.PI * freq * (t - t0));

/* Pseudo-hasard entier → [0, 1[ (jamais Math.random). */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};
/* Bruit lisse (somme de sinus) pour les petits mouvements « vivants ». */
export const noise = (t: number, seed = 0) =>
  0.5 * Math.sin(t * 1.7 + seed * 3.1) + 0.3 * Math.sin(t * 2.9 + seed * 1.3) + 0.2 * Math.sin(t * 5.3 + seed * 0.7);

export const vmix = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const vadd = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const vscale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];

/* -------------------------------------------------------------------------- */
/*  Caméra                                                                      */
/* -------------------------------------------------------------------------- */

export type Cam = { pos: V3; target: V3; fov: number; roll?: number };

/* Position sur une sphère autour d'une cible (azimut 0 = devant, +z ; élévation en radians). */
export const orbit = (target: V3, dist: number, az: number, el: number): V3 => [
  target[0] + dist * Math.cos(el) * Math.sin(az),
  target[1] + dist * Math.sin(el),
  target[2] + dist * Math.cos(el) * Math.cos(az),
];

/* Mouvement de A vers B (positions, cibles, focale), avec une courbe. */
export const camMove = (u: number, a: Cam, b: Cam, e: (x: number) => number = ease.inOut): Cam => {
  const k = e(clamp(u));
  return { pos: vmix(a.pos, b.pos, k), target: vmix(a.target, b.target, k), fov: mix(a.fov, b.fov, k), roll: mix(a.roll ?? 0, b.roll ?? 0, k) };
};

/* Orbite animée : azimut, élévation, distance et focale interpolés (le sujet reste au centre). */
export const camOrbit = (
  u: number,
  target: V3,
  [d0, d1]: [number, number],
  [az0, az1]: [number, number],
  [el0, el1]: [number, number],
  [f0, f1]: [number, number],
  e: (x: number) => number = ease.inOut,
  target1?: V3,
): Cam => {
  const k = e(clamp(u));
  const tg = target1 ? vmix(target, target1, k) : target;
  return { pos: orbit(tg, mix(d0, d1, k), mix(az0, az1, k), mix(el0, el1, k)), target: tg, fov: mix(f0, f1, k) };
};

/* Caméra à l'épaule : petits mouvements lents (amplitude en mètres, à l'échelle du plan). */
export const handheld = (c: Cam, t: number, amp: number, seed = 1): Cam => ({
  ...c,
  pos: [c.pos[0] + amp * noise(t * 2.2, seed), c.pos[1] + amp * 0.7 * noise(t * 2.6, seed + 4), c.pos[2] + amp * 0.5 * noise(t * 1.9, seed + 9)],
  target: [c.target[0] + amp * 0.5 * noise(t * 2.4, seed + 2), c.target[1] + amp * 0.4 * noise(t * 2.1, seed + 7), c.target[2]],
});

/* « Snap » d'entrée de plan : la focale part un peu plus large et se resserre vite. */
export const snap = (c: Cam, t: number, k = 0.08): Cam => ({ ...c, fov: c.fov * (1 + k * Math.exp(-14 * t)) });

/* -------------------------------------------------------------------------- */
/*  Géométries et matières partagées (rendu plus rapide sans GPU)               */
/* -------------------------------------------------------------------------- */

export const G = {
  sphere: new THREE.SphereGeometry(1, 32, 22),
  sphereLo: new THREE.SphereGeometry(1, 14, 10),
  box: new THREE.BoxGeometry(1, 1, 1),
  rbox: new RoundedBoxGeometry(1, 1, 1, 3, 0.12),
  rboxSoft: new RoundedBoxGeometry(1, 1, 1, 4, 0.3),
  /* Boîtier de téléphone : arrondi uniforme de 2,8 % (rboxSoft, étiré, arrondissait les coins bien plus que l'écran). */
  rboxPhone: new RoundedBoxGeometry(0.49, 1, 0.06, 4, 0.028),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 32),
  cylLo: new THREE.CylinderGeometry(1, 1, 1, 12),
  cone: new THREE.ConeGeometry(1, 1, 28),
  plane: new THREE.PlaneGeometry(1, 1),
  circle: new THREE.CircleGeometry(1, 40),
  torus: new THREE.TorusGeometry(1, 0.25, 14, 40),
  smile: new THREE.TorusGeometry(1, 0.22, 10, 24, Math.PI),
};

const capsules = new Map<string, THREE.CapsuleGeometry>();
/* Capsule (rayon, longueur de la partie droite), centrée. */
export const capsule = (r: number, l: number) => {
  const k = `${r}:${l}`;
  let g = capsules.get(k);
  if (!g) {
    g = new THREE.CapsuleGeometry(r, l, 8, 20);
    capsules.set(k, g);
  }
  return g;
};

const mats = new Map<string, THREE.MeshStandardMaterial>();
/* Matière mate « jouet / pâte à modeler » (partagée par couleur). */
export const mat = (color: string, o: { rough?: number; metal?: number; emissive?: string; ei?: number } = {}) => {
  const k = `${color}|${o.rough ?? 0.62}|${o.metal ?? 0}|${o.emissive ?? ''}|${o.ei ?? 0}`;
  let m = mats.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      roughness: o.rough ?? 0.62,
      metalness: o.metal ?? 0,
      emissive: new THREE.Color(o.emissive ?? '#000000'),
      emissiveIntensity: o.ei ?? 0,
    });
    mats.set(k, m);
  }
  return m;
};

/* Couleurs pastel saturées. */
export const C = {
  kevin: '#3f7bff',
  kevinHead: '#5a8fff',
  tie: '#ff3347',
  lea: '#ff7eb6',
  leaHead: '#ff94c4',
  leaHair: '#e8559a',
  trench: '#d9b98a',
  trenchDark: '#b8955f',
  ink: '#191427',
  white: '#fbf8f2',
  pastel: ['#7fe0c4', '#ffd166', '#b79cff', '#ffb38a', '#7cc8ff', '#b8e06a', '#ff8a8a', '#d0a8ff', '#5fd3d0', '#ffa6d6', '#9ad7ff', '#ffe08a'],
};
export const pastel = (i: number) => C.pastel[((i % C.pastel.length) + C.pastel.length) % C.pastel.length];
