import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';

/*
 * « L'effet Mandela ».
 * L'animation est écrite sur une horloge 0–600 (20 s) ; src/voice.json
 * (align-dyn.py) la cale sur la voix : warp() donne, pour chaque frame vidéo,
 * la frame d'animation correspondante.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

/* Horloge d'animation. */
export const A = { from: 0, to: 120 }; //   assis devant une télé rétro qui grésille, un câble le relie à l'écran
export const B = { from: 120, to: 300 }; // deux bulles : « LUKE, JE SUIS TON PÈRE » / « NON, JE SUIS TON PÈRE »
export const C = { from: 300, to: 450 }; // zoom : son cerveau (hologramme) bogue ; des fils se reconnectent
export const D = { from: 450, to: 600 }; // il regarde la caméra ; boutons + bannière

export const KEY = {
  side: 82, //        plan de profil (câble)
  bubbleL: 126, //    bulle de gauche (ressort)
  lookL: 128, //      il la regarde
  bubbleR: 182, //    bulle de droite (ressort)
  lookR: 184, //      il la regarde, choqué
  wrong: 242, //      la bulle de gauche est barrée
  brain: 304, //      hologramme du cerveau
  rewire: 372, //     les fils se reconnectent
  stable: 410, //     tout est reconnecté
  turn: 452, //       il se tourne vers la caméra
  buttons: 486, //    les boutons
  banner: 520, //     la bannière
};
/** Bouffées de « bug » (début, fin) : courtes, propres. */
export const GLITCHES: [number, number][] = [
  [310, 322],
  [332, 338],
  [348, 360],
  [366, 371],
  [382, 386],
];

/* Identité ARZA : rouge et noir ; rim light cyan pour le héros. */
export const BG = '#0D0D0D';
export const BRAND_RED = '#FF2B2B';
export const CYAN = '#29E6FF';

export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
export const lerp = (frame: number, input: number[], output: number[], easing: ((t: number) => number) | null = EASE): number =>
  interpolate(frame, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing ?? undefined });
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number =>
  Math.min(lerp(frame, [a, b], [0, 1]), lerp(frame, [c, d], [1, 0]));
/** Ressort amorti (damping 200) qui démarre à « at ». */
export const springAt = (frame: number, at: number, frames = 22) => spring({ frame: frame - at, fps: FPS, config: { damping: 200 }, durationInFrames: frames });

export type Vec3 = [number, number, number];
export const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;

/** Hachage entier déterministe -> [0, 1). */
export const hash = (n: number) => {
  let x = (Math.floor(n) | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};
/** Intensité du bug à cette frame (0 = calme). */
export const glitch = (f: number) => {
  for (const [a, b] of GLITCHES) if (f >= a && f <= b) return 0.6 + 0.4 * hash(Math.floor(f / 2) * 7 + a);
  return 0;
};

/* -------------------------------------------------------------------------- */
/*  Décor : le héros sur un pouf, la télé devant lui                            */
/* -------------------------------------------------------------------------- */

export const HIP = 0.52;
export const TV_Z = -1.6;
/** Il fait face à la télé (−z), puis pivote vers la caméra de fin. */
export const heroRot = (f: number) => mixN(Math.PI, 2.25, springAt(f, KEY.turn, 26));
export const HEAD: Vec3 = [0, HIP + 0.8, 0];
export const BUBBLE_L: Vec3 = [0.48, 1.68, -0.38];
export const BUBBLE_R: Vec3 = [-0.48, 1.68, -0.38];
export const BRAIN_AT: Vec3 = [0, HEAD[1] + 0.42, 0];

/* -------------------------------------------------------------------------- */
/*  Caméra de base (horloge d'animation), au ressort damping 200                */
/* -------------------------------------------------------------------------- */

export const cameraAt = (f: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  if (f < KEY.side) {
    // Hook : par-dessus son épaule, la télé qui grésille ; on avance.
    const t = lerp(f, [0, KEY.side], [0, 1], null);
    return { pos: mix3([0.85, 1.6, 2.15], [0.68, 1.52, 1.8], t), target: [-0.12, 0.9, TV_Z], focus: [0, 0.8, TV_Z], fov: 44 };
  }
  if (f < B.from) {
    // De profil : le câble qui va de sa tête à l'écran.
    const s = springAt(f, KEY.side, 40);
    return { pos: mix3([1.75, 1.4, -1.45], [1.5, 1.36, -1.25], s), target: [0, 1.0, -0.35], focus: HEAD, fov: 46 };
  }
  if (f < C.from) {
    // Les bulles : de face (au-dessus de la télé), on le voit regarder à gauche puis à droite.
    const s = springAt(f, B.from, 40);
    return { pos: mix3([0.1, 2.05, -4.5], [0.05, 2.0, -4.15], s), target: [0, 1.4, 0], focus: HEAD, fov: 46 };
  }
  if (f < KEY.turn) {
    // Zoom sur sa tête ; l'hologramme du cerveau bogue, puis se répare.
    const s = springAt(f, C.from, 50);
    return { pos: mix3([0.55, 1.75, -1.9], [0.32, 1.72, -1.25], s), target: [0, BRAIN_AT[1] - 0.12, 0], focus: BRAIN_AT, fov: 42 };
  }
  // Il regarde la caméra (de trois quarts, à côté de la télé) : boutons et bannière à lire.
  const s = springAt(f, KEY.turn, 34);
  const dir: Vec3 = [Math.sin(2.25), 0, Math.cos(2.25)];
  return {
    pos: mix3([0.32, 1.72, -1.25], [dir[0] * 2.9, 1.5, dir[2] * 2.9], s),
    target: mix3([0, BRAIN_AT[1] - 0.12, 0], [dir[0] * 0.3, 1.12, dir[2] * 0.3], s),
    focus: HEAD,
    fov: 44,
  };
};

export const dofAt = (f: number) => {
  const close = window01(f, C.from, C.from + 10, KEY.turn - 1, KEY.turn);
  return { range: 1.5 - close * 0.6, bokeh: 2.6 + close * 1.2 };
};

/* -------------------------------------------------------------------------- */
/*  Version TikTok « dynamique » : la voix donne le tempo                       */
/* -------------------------------------------------------------------------- */

export const VIDEO_DURATION: number = voice.duration;
export const CHUNKS: { from: number; to: number; text: string; kind: string; sentence: string }[] = voice.chunks;
export const SENTENCES = voice.sentences as Record<string, { from: number; to: number }>;
export const CUTS: number[] = voice.cuts;
export const PUNCHES: number[] = voice.punches;
const ANCHORS = voice.anchors as [number, number][];
/** Début de l'appel à l'action (« Et toi ? »). */
export const CTA_FROM = SENTENCES.c7.from;

const remap = (x: number, from: 0 | 1, to: 0 | 1): number => {
  if (x <= ANCHORS[0][from]) return ANCHORS[0][to];
  for (let i = 1; i < ANCHORS.length; i++) {
    if (x <= ANCHORS[i][from]) {
      const a = ANCHORS[i - 1];
      const b = ANCHORS[i];
      return a[to] + ((x - a[from]) / Math.max(b[from] - a[from], 1e-6)) * (b[to] - a[to]);
    }
  }
  return ANCHORS[ANCHORS.length - 1][to];
};
/** Frame vidéo -> frame d'animation. */
export const warp = (videoFrame: number): number => remap(videoFrame, 0, 1);
/** Frame d'animation -> frame vidéo. */
export const unwarp = (animFrame: number): number => Math.round(remap(animFrame, 1, 0));

type Variant = { orbit?: number; dolly?: number; up?: number };
const VARIANTS: Variant[] = [{}, { dolly: 0.14 }, { orbit: 0.3, dolly: 0.04 }, { dolly: -0.1, up: 0.1 }, { orbit: -0.3, dolly: 0.08 }];

/** Caméra en temps vidéo : plan de base + nouvel angle à chaque coupe + coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const base = cameraAt(warp(videoFrame));
  let idx = 0;
  for (let i = 0; i < CUTS.length; i++) if (CUTS[i] <= videoFrame) idx = i;
  // Plans « purs » : les bulles (à lire), le zoom sur le cerveau, et la fin.
  const pure =
    (videoFrame >= unwarp(B.from) && videoFrame < unwarp(C.from)) ||
    (videoFrame >= unwarp(C.from) && videoFrame < unwarp(KEY.turn)) ||
    videoFrame >= Math.max(...CUTS.filter((c) => c <= CTA_FROM));
  const vr = pure ? {} : VARIANTS[idx % VARIANTS.length];
  const [tx, ty, tz] = base.target;
  let dx = base.pos[0] - tx;
  let dz = base.pos[2] - tz;
  const a = vr.orbit ?? 0;
  [dx, dz] = [dx * Math.cos(a) + dz * Math.sin(a), -dx * Math.sin(a) + dz * Math.cos(a)];
  let pos: Vec3 = [tx + dx, base.pos[1] + (vr.up ?? 0), tz + dz];
  const t = videoFrame - CUTS[idx];
  const snap = idx > 0 && !pure ? 0.04 * Math.exp(-t / 2.5) : 0;
  let punch = 0;
  for (const p of PUNCHES) {
    const d = videoFrame - p;
    if (d >= 0 && d < 16) punch += 0.07 * Math.sin(Math.min(d / 4, 1) * Math.PI * 0.5) * Math.exp(-Math.max(d - 4, 0) / 5);
  }
  const k = (vr.dolly ?? 0) - snap + punch * (videoFrame >= CTA_FROM ? 0.15 : pure ? 0.25 : 1);
  pos = [pos[0] + (tx - pos[0]) * k, pos[1] + (ty - pos[1]) * k, pos[2] + (tz - pos[2]) * k];
  return { pos, target: base.target, focus: base.focus, fov: base.fov };
};
