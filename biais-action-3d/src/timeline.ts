import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';

/*
 * « Le biais de l'action ».
 * L'animation est écrite sur une horloge 0–600 (20 s) ; src/voice.json
 * (align-dyn.py) la cale sur la voix : warp() donne, pour chaque frame vidéo,
 * la frame d'animation correspondante.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

/* Horloge d'animation. */
export const A = { from: 0, to: 120 }; //   le ballon arrive au ralenti vers le gardien
export const B = { from: 120, to: 300 }; // panique (aura rouge), il plonge ; le ballon passe là où il était
export const C = { from: 300, to: 450 }; // le temps se fige ; zoom sur lui au sol ; l'aura devient cyan
export const D = { from: 450, to: 600 }; // il se relève, calme ; boutons + bannière

export const KEY = {
  panic: 138, //    il panique
  dive: 196, //     il plonge (ressort rapide)
  wideDive: 214, // plan large : on voit le ballon passer
  freeze: 300, //   le temps se fige (ressort)
  zoom: 356, //     zoom sur lui au sol
  calm: 360, //     l'aura passe du rouge au cyan
  label: 372, //    « JE SUIS RESTÉ AU CENTRE »
  resume: 452, //   le temps reprend
  getUp: 454, //    il se relève
  buttons: 486, //  les boutons
  banner: 520, //   la bannière
};

/* Identité ARZA : rouge et noir ; rouge = stress, cyan = calme. */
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

/* -------------------------------------------------------------------------- */
/*  Le temps du monde : il ralentit jusqu'à l'arrêt (ressort), puis reprend     */
/* -------------------------------------------------------------------------- */

/** Vitesse du temps : 1, puis 0 pendant l'arrêt (ressort damping 200), puis 1. */
export const timeSpeed = (f: number) => (1 - springAt(f, KEY.freeze, 10)) + springAt(f, KEY.resume, 16);
const TABLE: number[] = (() => {
  const t = [0];
  for (let f = 1; f <= 700; f++) t.push(t[f - 1] + timeSpeed(f - 0.5));
  return t;
})();
/** Temps intégré du monde (continu). */
export const worldTime = (f: number) => {
  const i = Math.max(0, Math.min(699, Math.floor(f)));
  return TABLE[i] + (TABLE[i + 1] - TABLE[i]) * (f - i);
};
/** 1 = temps figé. */
export const frozen = (f: number) => springAt(f, KEY.freeze, 10) * (1 - springAt(f, KEY.resume, 16));

/* -------------------------------------------------------------------------- */
/*  Le ballon (au ralenti), le gardien                                          */
/* -------------------------------------------------------------------------- */

export const KEEPER_Z = 0.35;
/** Le ballon : du point de penalty jusqu'au centre du but, là où le gardien se tenait ; puis dans le filet. */
export const ballPos = (f: number): Vec3 => {
  const T = worldTime(f);
  // Arrive au centre (z = KEEPER_Z) au moment où le temps se fige.
  const z = mixN(8.5, KEEPER_Z, Math.min(T / 300, 1)) - Math.max(0, T - 300) * 0.05;
  const zz = Math.max(z, -0.3);
  const drop = Math.max(0, T - 300 - (KEEPER_Z + 0.3) / 0.05);
  const y = mixN(1.45, 1.22, Math.min(T / 300, 1)) - Math.min(drop * drop * 0.0018, 1.06);
  return [mixN(0.25, 0, Math.min(T / 300, 1)), y, zz];
};
export const ballSpin = (f: number) => worldTime(f) * 0.05;
/** Gonflement du filet quand le ballon le touche (après la reprise du temps). */
export const netBulge = (f: number) => {
  const T = worldTime(f);
  const hit = 300 + (KEEPER_Z + 0.3) / 0.05;
  return T < hit ? 0 : Math.sin(Math.min((T - hit) / 10, 1) * Math.PI * 0.5) * Math.exp(-Math.max(0, T - hit - 10) / 18);
};

/** La plongée (ressort rapide) puis il se relève (ressort lent). */
export const dive = (f: number) => springAt(f, KEY.dive, 14) * (1 - springAt(f, KEY.getUp, 34));
/** Transform du groupe du gardien : position et roulis (il plonge sur le côté). */
export const keeperTransform = (f: number): { pos: Vec3; roll: number } => {
  const d = springAt(f, KEY.dive, 14);
  const up = springAt(f, KEY.getUp, 34);
  const lying = d * (1 - up);
  const x = -0.35 * d - 0.05 * up;
  const y = 0.24 * lying + 0.32 * Math.sin(Math.PI * Math.min(d, 1)) * (1 - up) - 0.14 * Math.sin(Math.PI * up);
  return { pos: [x, Math.max(y, 0), KEEPER_Z], roll: (Math.PI / 2) * 0.96 * lying };
};
/** Position monde d'un point du repère local du gardien (sur le plan x/y). */
export const keeperLocal = (f: number, p: Vec3): Vec3 => {
  const { pos, roll } = keeperTransform(f);
  return [pos[0] + p[0] * Math.cos(roll) - p[1] * Math.sin(roll), pos[1] + p[0] * Math.sin(roll) + p[1] * Math.cos(roll), pos[2] + p[2]];
};
export const keeperHead = (f: number): Vec3 => keeperLocal(f, [0, 1.72, 0]);

/** Panique (aura rouge), puis calme (aura cyan) : transition fluide. */
export const panic = (f: number) => springAt(f, KEY.panic, 24);
export const calm = (f: number) => interpolate(f, [KEY.calm, KEY.calm + 60], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });

/* -------------------------------------------------------------------------- */
/*  Caméra de base (horloge d'animation), au ressort damping 200                */
/* -------------------------------------------------------------------------- */

export const cameraAt = (f: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  if (f < B.from) {
    // Hook : derrière le ballon, au ras du sol ; on le suit au ralenti vers le gardien.
    const b = ballPos(f);
    return { pos: [b[0] + 0.32, b[1] + 0.2, b[2] + 2.0], target: [0, 1.25, KEEPER_Z], focus: b, fov: 50 };
  }
  if (f < KEY.wideDive) {
    // Panique : plan serré sur lui, l'aura rouge monte ; il plonge.
    const s = springAt(f, B.from, 30);
    // Pendant la plongée, la caméra le suit.
    const kb = keeperLocal(f, [0, 1.0, 0]);
    const p0 = mix3([0.7, 1.55, 3.2], [0.55, 1.5, 2.6], s);
    return { pos: [p0[0] + kb[0] * 0.7, p0[1] - 0.4 * springAt(f, KEY.dive, 14), p0[2] + 0.4 * springAt(f, KEY.dive, 14)], target: [kb[0] * 0.85 - 0.05, mixN(1.3, 0.6, springAt(f, KEY.dive, 14)), KEEPER_Z], focus: keeperHead(f), fov: 42 };
  }
  if (f < C.from) {
    // Plan large : il est au sol, le ballon passe pile là où il était.
    const s = springAt(f, KEY.wideDive, 40);
    return { pos: mix3([0.5, 1.75, 6.2], [0.3, 1.6, 5.4], s), target: [-0.65, 0.85, 0.3], focus: ballPos(f), fov: 48 };
  }
  if (f < KEY.zoom) {
    // Le temps est figé : la caméra tourne autour du ballon immobile.
    const s = springAt(f, C.from, 50);
    const az = mixN(0.5, 1.05, s);
    const r = 2.9;
    return { pos: [Math.sin(az) * r - 0.4, 1.3, KEEPER_Z + Math.cos(az) * r], target: [-0.55, 0.95, KEEPER_Z], focus: ballPos(f), fov: 46 };
  }
  if (f < KEY.resume) {
    // Zoom sur lui au sol ; l'aura passe au cyan ; la phrase au-dessus de sa tête.
    const s = springAt(f, KEY.zoom, 50);
    const h = keeperHead(f);
    return { pos: mix3([h[0] + 0.8, 1.05, h[2] + 2.4], [h[0] + 0.45, 0.95, h[2] + 1.75], s), target: [h[0] + 0.08, h[1] + 0.28, h[2]], focus: h, fov: 42 };
  }
  // Il se relève ; plan de face pour lire boutons et bannière.
  const s = springAt(f, KEY.resume, 40);
  const h = keeperHead(KEY.resume);
  return { pos: mix3([h[0] + 0.45, 0.95, h[2] + 1.75], [-0.4, 1.62, 3.6], s), target: mix3([h[0] + 0.08, h[1] + 0.28, h[2]], [-0.4, 1.42, KEEPER_Z], s), focus: [-0.4, 1.6, KEEPER_Z], fov: 44 };
};

export const dofAt = (f: number) => {
  const close = window01(f, KEY.zoom, KEY.zoom + 10, KEY.resume - 1, KEY.resume);
  return { range: 1.8 - close * 0.8, bokeh: 2.6 + close * 1.2 };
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
export const CTA_FROM = SENTENCES.c6.from;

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
const VARIANTS: Variant[] = [{}, { dolly: 0.16 }, { orbit: 0.36, dolly: 0.04 }, { dolly: -0.12, up: 0.12 }, { orbit: -0.34, dolly: 0.08 }];

/** Caméra en temps vidéo : plan de base + nouvel angle à chaque coupe + coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const base = cameraAt(warp(videoFrame));
  let idx = 0;
  for (let i = 0; i < CUTS.length; i++) if (CUTS[i] <= videoFrame) idx = i;
  // Plans « purs » : la plongée, le temps figé (mouvement continu), et la fin.
  const pure =
    (videoFrame >= unwarp(KEY.dive) - 2 && videoFrame < unwarp(KEY.dive + 16)) ||
    (videoFrame >= unwarp(C.from) && videoFrame < unwarp(KEY.resume)) ||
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
  const k = (vr.dolly ?? 0) - snap + punch * (videoFrame >= CTA_FROM ? 0.15 : pure ? 0.4 : 1);
  pos = [pos[0] + (tx - pos[0]) * k, pos[1] + (ty - pos[1]) * k, pos[2] + (tz - pos[2]) * k];
  return { pos, target: base.target, focus: base.focus, fov: base.fov };
};
