import { Easing, interpolate } from 'remotion';
import voice from './voice.json';

/* Format TikTok : 1080x1920, 30 fps, 18 s. */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION = 18 * FPS; // 540 frames

/* Les 4 parties du brief (en frames). */
export const S0 = { from: 0, to: 90 }; //     0-3 s   · la sphère-souvenir dans ses mains
export const S1 = { from: 90, to: 210 }; //   3-7 s   · coupe brutale : il la touche, elle se brise et se reforme
export const S2 = { from: 210, to: 390 }; //  7-13 s  · travelling arrière : une dizaine de souvenirs flottants
export const S3 = { from: 390, to: 540 }; //  13-18 s · regard caméra + CTA
export const SECTION_STARTS = [S0.from, S1.from, S2.from, S3.from];

/* Voix off + sous-titres : produits par align-voix.py (frames). */
export const CHUNKS: { from: number; to: number; text: string; sentence: string }[] = voice.chunks;
export const VOICE_PARTS: { file: string; from: number; frames: number }[] = voice.parts;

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

export const HERO_HEAD: Vec3 = [0, 1.62, 0];
/* La sphère-souvenir, tenue à hauteur de poitrine. */
export const ORB: Vec3 = [0, 1.34, 0.31];
export const ORB_R = 0.13;

/* Moments clés. */
export const KEY = {
  touchStart: 100, //   l'index s'approche
  touch: 116, //        il touche
  shatter: 118, //      la sphère explose en particules
  burstEnd: 136, //     les particules sont au plus loin
  reform: 156, //       elles se sont rassemblées : forme déformée
  orbsIn: 214, //       les autres souvenirs apparaissent
  release: 222, //      il lâche sa sphère, qui rejoint les autres
  lookCam: 396, //      il regarde la caméra
  gauge: 444, //        jauge ROAD TO 1000
};

/* -------------------------------------------------------------------------- */
/*  Caméra                                                                     */
/* -------------------------------------------------------------------------- */

type Shot = {
  at: number;
  pos: Vec3;
  target: Vec3;
  focus: Vec3;
  /** Mouvement interpolé : la caméra part de « from » et arrive à « pos » en « move » frames. */
  from?: Vec3;
  move?: number;
  ease?: (t: number) => number;
  push?: number;
};

const SHOTS: Shot[] = [
  // S0 · le personnage et sa sphère lumineuse
  { at: 0, from: [0.9, 1.75, 3.6], pos: [0.55, 1.6, 2.7], move: 45, target: [0, 1.42, 0.15], focus: ORB },
  { at: 46, pos: [0.18, 1.55, 1.45], target: [0, 1.46, 0.2], focus: ORB, push: 0.05 },
  // S1 · coupe brutale + zoom sur la sphère
  { at: 90, from: [0.05, 1.42, 1.15], pos: [0.03, 1.37, 0.82], move: 12, ease: Easing.out(Easing.exp), target: ORB, focus: ORB },
  { at: 117, from: [0.02, 1.36, 1.0], pos: [0.02, 1.4, 1.75], move: 22, ease: Easing.out(Easing.cubic), target: ORB, focus: ORB },
  { at: 160, from: [-0.4, 1.52, 1.3], pos: [-0.32, 1.48, 1.12], move: 50, target: ORB, focus: ORB },
  // S2 · travelling arrière : la caméra recule et révèle les souvenirs flottants
  { at: 210, from: [0.0, 1.45, 1.25], pos: [0.0, 1.95, 4.6], move: 178, ease: Easing.inOut(Easing.cubic), target: [0, 1.5, 0], focus: HERO_HEAD },
  // S3 · regard caméra
  { at: 390, from: [0, 1.7, 2.6], pos: [0, 1.68, 2.15], move: 55, target: [0, 1.58, 0], focus: HERO_HEAD },
  { at: 446, pos: [0, 1.66, 2.75], target: [0, 1.42, 0], focus: HERO_HEAD, push: 0.04 },
];

export const CUTS = SHOTS.map((s) => s.at);

/* Coups de zoom brefs. */
const PUNCHES = [KEY.shatter];

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const cameraAt = (frame: number): { pos: Vec3; target: Vec3; focus: Vec3 } => {
  let shot = SHOTS[0];
  for (const s of SHOTS) if (s.at <= frame) shot = s;
  const t = frame - shot.at;
  let pos: Vec3 = shot.pos;
  if (shot.from && shot.move) {
    // Zooms et travellings : interpolate sur la position de la caméra.
    pos = lerp3(shot.from, shot.pos, lerpClamp(t, [0, shot.move], [0, 1], shot.ease ?? Easing.out(Easing.cubic)));
  }
  // Pendant le travelling arrière, la caméra tourne doucement autour du personnage.
  if (shot.at === 210) {
    const a = lerpClamp(frame, [210, 388], [0, -0.5], Easing.inOut(Easing.cubic));
    const r = Math.hypot(pos[0], pos[2]);
    pos = [Math.sin(a) * r, pos[1], Math.cos(a) * r];
  }
  const push = (shot.push ?? 0.02) * (t / FPS);
  let punch = 0;
  for (const p of PUNCHES) {
    const d = frame - p;
    if (d >= 0 && d < 16) punch -= 0.12 * Math.exp(-d / 3); // recul brusque à l'explosion
  }
  pos = lerp3(pos, shot.target, push + punch);
  const shake = 0.004 + 0.01 * window01(frame, KEY.shatter, KEY.shatter + 2, KEY.shatter + 8, KEY.shatter + 20);
  return {
    pos: [pos[0] + Math.sin(frame * 0.9) * shake, pos[1] + Math.sin(frame * 1.3 + 1) * shake, pos[2]],
    target: shot.target,
    focus: shot.focus,
  };
};

/* Profondeur de champ : très serrée sur la sphère en gros plan, plus large ensuite. */
export const dofAt = (frame: number): { range: number; bokeh: number } => ({
  range: frame < S2.from ? 0.6 : lerpClamp(frame, [S2.from, S2.from + 90], [0.6, 1.6]),
  bokeh: frame < S2.from ? 5 : lerpClamp(frame, [S2.from, S2.from + 90], [5, 3.5]),
});
