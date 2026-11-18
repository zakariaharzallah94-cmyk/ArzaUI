import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';

/*
 * « Le conformisme » (expérience d'Asch).
 * L'animation est écrite sur une horloge 0–600 (20 s) ; src/voice.json
 * (align-dyn.py) la cale sur la voix : warp() donne, pour chaque frame vidéo,
 * la frame d'animation correspondante.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

/* Horloge d'animation. */
export const A = { from: 0, to: 120 }; //   le hook : seul sur sa chaise
export const B = { from: 120, to: 300 }; // le test : l'écran, le groupe pointe la A
export const C = { from: 300, to: 450 }; // la chute : sueur, aura rouge, il cède
export const D = { from: 450, to: 600 }; // l'interaction : regard caméra, boutons

export const KEY = {
  screenIn: 128,
  modelLine: 136,
  lines: 150,
  groupPoints: 196,
  zoomFace: 305,
  lookHands: 335,
  lookGroup: 372,
  aura: 386,
  turnRed: 410,
  heroPoints: 428,
  lookCam: 456,
  buttons: 470,
};

/* Identité : rouge et noir ; le héros en cyan tant qu'il doute. */
export const BG = '#0D0D0D';
export const BRAND_RED = '#FF2B2B';
export const HERO_CYAN = '#29E6FF';
export const GROUP_GREY = '#7d8088';

export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
export const lerp = (frame: number, input: number[], output: number[], easing: ((t: number) => number) | null = EASE): number =>
  interpolate(frame, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing ?? undefined });
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number =>
  Math.min(lerp(frame, [a, b], [0, 1]), lerp(frame, [c, d], [1, 0]));
/** Ressort amorti (damping 200) qui démarre à « at ». */
export const springAt = (frame: number, at: number, frames = 22) => spring({ frame: frame - at, fps: FPS, config: { damping: 200 }, durationInFrames: frames });

/** Doute (cyan) -> soumission (rouge) : 0 = cyan, 1 = rouge. */
export const submission = (f: number) => lerp(f, [KEY.turnRed, KEY.turnRed + 24], [0, 1]);

export type Vec3 = [number, number, number];

/* Mise en place : le héros assis au centre, le groupe en arc derrière lui, l'écran sur sa droite. */
export const HERO: Vec3 = [0, 0, 0];
export const HERO_HEAD: Vec3 = [0, 1.36, 0.02];
export const SCREEN: Vec3 = [1.35, 1.95, -0.85];
export const SCREEN_ROT = -0.85; // l'écran regarde vers le héros et la caméra
/* Position (monde) de la ligne A sur l'écran : c'est elle que tout le monde pointe. */
export const LINE_A: Vec3 = [1.3, 1.7, -0.8];

export type Member = { x: number; z: number; rotY: number; skin: string; shirt: string; seed: number };
const SKINS = ['#e9c6a5', '#c99c7a', '#8d5f45', '#f0d2b8'];
const SHIRTS = ['#555960', '#4a4d55', '#60636b', '#3f4249', '#575a63', '#4d5058'];
export const GROUP: Member[] = [
  [-1.25, -1.0], [-0.65, -1.55], [0.05, -1.75], [0.75, -1.55], [-1.75, -1.85], [-0.2, -2.6], [1.15, -2.35],
].map(([x, z], i) => ({ x, z, rotY: Math.atan2(SCREEN[0] - x, SCREEN[2] - z) * 0.85, skin: SKINS[i % 4], shirt: SHIRTS[i % 6], seed: i * 1.9 }));

/* -------------------------------------------------------------------------- */
/*  Caméra de base (horloge d'animation) — mouvements au ressort damping 200    */
/* -------------------------------------------------------------------------- */

const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const cameraAt = (f: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const face: Vec3 = [0.02, 1.36, 0.05];
  if (f < B.from) {
    // Hook : face au héros, les silhouettes devinées derrière lui.
    const t = lerp(f, [0, A.to], [0, 1], null);
    return { pos: mix3([-0.3, 1.55, 3.1], [-0.2, 1.5, 2.6], t), target: [0, 1.3, -0.4], focus: face, fov: 40 };
  }
  if (f < C.from) {
    // Le test : plan large qui montre l'écran, le groupe et le héros.
    const s = springAt(f, B.from, 26);
    return { pos: mix3([-0.2, 1.5, 2.6], [-1.0, 1.95, 3.7], s), target: mix3([0, 1.3, -0.4], [0.55, 1.55, -0.75], s), focus: [0.6, 1.5, -0.7], fov: 40 };
  }
  if (f < D.from) {
    // La chute : zoom sur son visage (ressort), qui se resserre encore quand il cède.
    const s = springAt(f, C.from, 20);
    const s2 = springAt(f, KEY.turnRed, 30);
    const pos = mix3(mix3([-1.0, 1.95, 3.7], [-0.4, 1.5, 1.55], s), [-0.3, 1.46, 1.3], s2);
    return { pos, target: mix3([0.55, 1.55, -0.75], [0.05, 1.45, 0], s), focus: face, fov: 38 };
  }
  // Interaction : face caméra, assez large pour les deux boutons.
  const s = springAt(f, D.from, 22);
  return { pos: mix3([-0.3, 1.46, 1.3], [0, 1.35, 2.5], s), target: [0, 1.12, 0], focus: face, fov: 40 };
};

export const dofAt = (f: number) => {
  const wide = window01(f, B.from, B.from + 20, C.from, C.from + 10);
  return { range: 1.0 + wide * 4, bokeh: 4.5 - wide * 2.5 };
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
const VARIANTS: Variant[] = [{}, { dolly: 0.16 }, { orbit: 0.42, dolly: 0.04 }, { dolly: -0.14, up: 0.14 }, { orbit: -0.4, dolly: 0.08 }];

/** Caméra en temps vidéo : plan de base + nouvel angle à chaque coupe + coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const base = cameraAt(warp(videoFrame));
  let idx = 0;
  for (let i = 0; i < CUTS.length; i++) if (CUTS[i] <= videoFrame) idx = i;
  // Plans « purs » : l'écran qui apparaît, et les boutons (on doit tout lire).
  // Plans « purs » : l'écran qui s'allume, le geste « accepté » (le doigt vers la ligne A), et la fin.
  const accept = CHUNKS.find((c) => c.sentence === 'c6' && c.text.toLowerCase().includes('accept'))?.from ?? SENTENCES.c6.to;
  const pure =
    (videoFrame >= SENTENCES.c2.from && videoFrame < SENTENCES.c2.from + 30) ||
    (videoFrame >= accept && videoFrame < SENTENCES.c8.from) ||
    videoFrame >= SENTENCES.c8.from;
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
  const k = (vr.dolly ?? 0) - snap + punch * (pure ? 0.3 : 1);
  pos = [pos[0] + (tx - pos[0]) * k, pos[1] + (ty - pos[1]) * k, pos[2] + (tz - pos[2]) * k];
  return { pos, target: base.target, focus: base.focus, fov: base.fov };
};
