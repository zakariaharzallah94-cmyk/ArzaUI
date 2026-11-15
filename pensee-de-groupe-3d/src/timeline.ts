import { Easing, interpolate } from 'remotion';
import voice from './voice.json';

/* Format TikTok : 1080x1920, 30 fps, 25 s. */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION = 25 * FPS; // 750 frames

/* Les 5 parties du brief (en frames). */
export const S0 = { from: 0, to: 120 }; //    0-4 s   · la foule aveugle crie
export const S1 = { from: 120, to: 300 }; //  4-10 s  · un stickman doute, panique, remet son bandeau
export const S2 = { from: 300, to: 480 }; //  10-16 s · la foule attaque le Héros (ad hominem)
export const S3 = { from: 480, to: 630 }; //  16-21 s · le Héros s'illumine, la foule devient floue
export const S4 = { from: 630, to: 750 }; //  21-25 s · regard caméra, check, CTA
export const SECTION_STARTS = [S0.from, S1.from, S2.from, S3.from, S4.from];

/* Voix off + sous-titres : produits par align-voix.py (frames). */
export const CHUNKS: { from: number; to: number; text: string; sentence: string }[] = voice.chunks;
export const VOICE_PARTS: { file: string; from: number; frames: number }[] = voice.parts;

/* Courbe des mouvements doux. */
export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

/** interpolate() borné des deux côtés. */
export const lerpClamp = (
  frame: number,
  input: number[],
  output: number[],
  easing: ((t: number) => number) | null = EASE,
): number =>
  interpolate(frame, input, output, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: easing ?? undefined,
  });

/** 0 -> 1 -> 0 : un élément qui apparaît puis disparaît. */
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number =>
  Math.min(lerpClamp(frame, [a, b], [0, 1]), lerpClamp(frame, [c, d], [1, 0]));

/* -------------------------------------------------------------------------- */
/*  Mise en place                                                              */
/* -------------------------------------------------------------------------- */

type Vec3 = [number, number, number];

/* Le centre de l'arène : la foule l'entoure en arc de cercle, le Héros y apparaît. */
export const CENTER: Vec3 = [0, 0, 0.9];
export const HERO_HEAD: Vec3 = [CENTER[0], 1.62, CENTER[2]];
export const HERO_CHEST: Vec3 = [CENTER[0], 1.3, CENTER[2]];

export type Member = { x: number; z: number; rotY: number; row: number; seed: number };

/* Deux rangées : 9 devant (rayon 1,7 m), 11 derrière (rayon 2,5 m). */
export const CROWD: Member[] = [
  ...Array.from({ length: 9 }, (_, i) => ({ a: -62 + i * 15.5, r: 1.7, row: 0 })),
  ...Array.from({ length: 11 }, (_, i) => ({ a: -70 + i * 14, r: 2.5, row: 1 })),
].map(({ a, r, row }, i) => {
  const rad = (a * Math.PI) / 180;
  const x = CENTER[0] + Math.sin(rad) * r;
  const z = CENTER[2] - Math.cos(rad) * r;
  return { x, z, rotY: Math.atan2(CENTER[0] - x, CENTER[2] - z), row, seed: i * 1.37 };
});

/* Le stickman qui doute (S1) : rangée de devant, juste à gauche du centre. */
export const DOUBTER = 3;
const D = CROWD[DOUBTER];
export const DOUBTER_HEAD: Vec3 = [D.x, 1.62, D.z];
const FWD: Vec3 = [Math.sin(D.rotY), 0, Math.cos(D.rotY)]; // direction de son regard
const along = (p: Vec3, d: Vec3, k: number, up = 0): Vec3 => [p[0] + d[0] * k, p[1] + up, p[2] + d[2] * k];

/* Moments clés. */
export const KEY = {
  // S1 : le doute
  liftStart: 152,
  liftEnd: 172,
  lookFrom: 180,
  lookTo: 238,
  panic: 230,
  putBackStart: 268,
  putBackEnd: 288,
  // S2 : l'attaque
  heroIn: 300,
  pointStart: 318,
  boltsStart: 336,
  // S3 : l'éveil
  glowStart: 480,
  boltsEnd: 515,
  // S4 : le check
  turnToCam: 634,
  bumpStart: 668,
  bumpHit: 686,
  gauge: 690,
};

/* -------------------------------------------------------------------------- */
/*  Caméra : 19 plans, aucun ne dure plus de 1,7 s                             */
/* -------------------------------------------------------------------------- */

type Shot = {
  at: number;
  pos: Vec3;
  target: Vec3;
  focus: Vec3;
  /** Travelling rapide : la caméra part de « from » et arrive à « pos » en « move » frames. */
  from?: Vec3;
  move?: number;
  /** Plan en orbite autour de « target ». */
  orbit?: { radius: number; y: number; a0: number; a1: number };
  push?: number;
};

const CROWD_MID: Vec3 = [0, 1.6, -0.9];
const FRONT_MID: Vec3 = [0, 1.62, -0.8];
const HANDS: Vec3 = [0.3, 1.45, -0.25];

const SHOTS: Shot[] = [
  // S0 · plan large sur la foule qui crie
  { at: 0, from: [0, 4.6, 8.2], pos: [0, 3.0, 5.6], move: 34, target: [0, 1.25, -0.7], focus: CROWD_MID },
  { at: 38, from: [-2.8, 0.85, 2.4], pos: [-1.3, 0.95, 2.8], move: 40, target: [0, 1.75, -0.9], focus: FRONT_MID },
  { at: 78, from: [0.55, 1.85, 1.75], pos: [0.3, 1.78, 1.15], move: 40, target: [-0.05, 1.62, -0.8], focus: FRONT_MID },
  // S1 · zoom rapide sur le stickman qui doute
  { at: 120, from: [0, 2.7, 6.2], pos: along(DOUBTER_HEAD, FWD, 1.65, 0.06), move: 18, target: DOUBTER_HEAD, focus: DOUBTER_HEAD },
  { at: 150, pos: along(DOUBTER_HEAD, FWD, 1.5, 0.05), target: DOUBTER_HEAD, focus: DOUBTER_HEAD, push: 0.08 },
  { at: 198, pos: [D.x + 0.05, 2.32, D.z - 0.22], target: [1.1, 1.35, -0.3], focus: [1.0, 1.6, -0.5] },
  { at: 240, pos: along(DOUBTER_HEAD, FWD, 1.08, 0.03), target: DOUBTER_HEAD, focus: DOUBTER_HEAD, push: 0.1 },
  { at: 272, from: along(DOUBTER_HEAD, FWD, 1.15, 0.03), pos: along(DOUBTER_HEAD, FWD, 2.9, 0.5), move: 26, target: [D.x, 1.5, D.z], focus: DOUBTER_HEAD },
  // S2 · la foule pointe le Héros, éclairs rouges
  { at: 300, from: [0, 6.2, 5.4], pos: [0, 4.0, 4.1], move: 30, target: [0, 1.0, 0.6], focus: HERO_HEAD },
  { at: 338, from: [0.6, 1.25, 2.6], pos: [0.35, 1.35, 2.25], move: 36, target: [0, 1.55, -0.5], focus: FRONT_MID },
  { at: 376, from: [1.2, 1.6, 0.45], pos: [0.95, 1.55, 0.2], move: 40, target: [0.15, 1.45, 0.1], focus: HANDS },
  { at: 418, pos: [0.22, 1.7, 2.12], target: HERO_HEAD, focus: HERO_HEAD, push: 0.08 },
  { at: 452, from: [-1.7, 1.6, 2.7], pos: [-2.1, 1.85, 1.3], move: 28, target: HERO_HEAD, focus: HERO_HEAD },
  // S3 · le Héros s'illumine, la foule devient floue
  { at: 480, from: [0, 1.66, 2.75], pos: [0, 1.66, 2.2], move: 48, target: HERO_HEAD, focus: HERO_HEAD },
  { at: 528, pos: [0, 0, 0], target: HERO_HEAD, focus: HERO_HEAD, orbit: { radius: 1.45, y: 1.8, a0: 0.75, a1: -0.55 } },
  { at: 578, from: [0.12, 0.65, 2.05], pos: [0.12, 0.9, 1.85], move: 52, target: [0, 1.85, 0.9], focus: HERO_HEAD },
  // S4 · regard caméra, check, CTA
  { at: 630, pos: [0, 1.66, 2.35], target: HERO_HEAD, focus: HERO_HEAD, push: 0.06 },
  { at: 668, from: [0, 1.62, 2.2], pos: [0, 1.6, 1.95], move: 18, target: [0, 1.52, 0.9], focus: [0, 1.5, 1.4] },
  { at: 708, from: [0, 1.7, 2.6], pos: [0, 1.76, 3.15], move: 30, target: [0, 1.48, 0.9], focus: HERO_HEAD },
];

/** Frames des coupes (pour les flashs et les sons). */
export const CUTS = SHOTS.map((s) => s.at);

/* Coups de zoom brefs sur les temps forts. */
const PUNCHES = [KEY.liftEnd, KEY.panic, KEY.boltsStart, KEY.bumpHit];

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const cameraAt = (frame: number): { pos: Vec3; target: Vec3; focus: Vec3 } => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (SHOTS[k].at <= frame) i = k;
  const shot = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].at : DURATION;
  const t = frame - shot.at;

  let pos: Vec3 = shot.pos;
  if (shot.orbit) {
    const o = shot.orbit;
    const a = lerpClamp(frame, [shot.at, end], [o.a0, o.a1], null);
    pos = [shot.target[0] + Math.sin(a) * o.radius, o.y, shot.target[2] + Math.cos(a) * o.radius];
  } else if (shot.from && shot.move) {
    // Zoom / travelling rapide : interpolate + sortie en douceur.
    pos = lerp3(shot.from, shot.pos, lerpClamp(t, [0, shot.move], [0, 1], Easing.out(Easing.cubic)));
  }
  const push = (shot.push ?? 0.03) * (t / FPS);
  let punch = 0;
  for (const p of PUNCHES) {
    const d = frame - p;
    if (d >= 0 && d < 20) punch += 0.1 * Math.exp(-d / 4);
  }
  pos = lerp3(pos, shot.target, push + punch);
  // Caméra à l'épaule : léger tremblement, plus fort pendant l'attaque.
  const shake = 0.008 + 0.014 * window01(frame, KEY.boltsStart, KEY.boltsStart + 6, 470, 480);
  return {
    pos: [pos[0] + Math.sin(frame * 0.9) * shake, pos[1] + Math.sin(frame * 1.3 + 1) * shake, pos[2]],
    target: shot.target,
    focus: shot.focus,
  };
};

/* Profondeur de champ : la foule devient floue quand le Héros s'illumine (S3). */
export const dofAt = (frame: number): { range: number; bokeh: number } => ({
  range: lerpClamp(frame, [S3.from, S3.from + 40], [1.4, 0.7]),
  bokeh: lerpClamp(frame, [S3.from, S3.from + 40], [3.5, 8]),
});
