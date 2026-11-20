import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';

/*
 * « L'erreur fondamentale d'attribution ».
 * L'animation est écrite sur une horloge 0–600 (20 s) ; src/voice.json
 * (align-dyn.py) la cale sur la voix : warp() donne, pour chaque frame vidéo,
 * la frame d'animation correspondante.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

/* Horloge d'animation. */
export const A = { from: 0, to: 120 }; //   le miroir : son reflet a l'air plus sympa que lui
export const B = { from: 120, to: 300 }; // écran partagé : lui dans les bouchons | son pote en retard
export const C = { from: 300, to: 450 }; // zoom sur son cerveau : les deux étiquettes
export const D = { from: 450, to: 600 }; // regard caméra, boutons + bannière

export const KEY = {
  reflectSmile: 64, // le reflet sourit, rayonnant
  split: 122, //       les deux panneaux arrivent
  eyeRoll: 146, //     il lève les yeux au ciel, l'air innocent
  tagLeft: 170, //     étiquette bleue au-dessus de lui
  friendIn: 206, //    le pote arrive en courant
  point: 248, //       il le pointe du doigt
  tagRight: 252, //    étiquette rouge au-dessus du pote
  splitOut: 298, //    les panneaux repartent
  zoomBrain: 302, //   zoom sur son cerveau
  labelMe: 330, //     « MOI = CIRCONSTANCES »
  labelOthers: 372, // « LES AUTRES = PERSONNALITÉ »
  lookCam: 452, //     il regarde la caméra
  buttons: 478, //     les boutons
  banner: 520, //      la bannière
};

/* Identité ARZA : rouge et noir ; « moi » en bleu, « les autres » en rouge. */
export const BG = '#0D0D0D';
export const BRAND_RED = '#FF2B2B';
export const ME_BLUE = '#3E9BFF';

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

/** Écran partagé : 0 = plein écran, 1 = les deux panneaux en place (transitions au ressort). */
export const splitAt = (f: number) => springAt(f, KEY.split, 14) * (1 - springAt(f, KEY.splitOut, 14));

/* -------------------------------------------------------------------------- */
/*  Le miroir                                                                  */
/* -------------------------------------------------------------------------- */

/* Le miroir est dans le mur, sur sa droite : plan x = MIRROR_X. */
export const MIRROR_X = 0.82;
/** Orientation du héros : face au miroir (+x), puis de trois quarts, puis face caméra. */
export const heroRotY = (f: number) => mixN(Math.PI / 2, 0.42, springAt(f, KEY.zoomBrain - 8, 24)) * (1 - springAt(f, KEY.lookCam, 20));

export const HEAD: Vec3 = [0, 1.7, 0];
export const BRAIN_UP = 0.62;

/* -------------------------------------------------------------------------- */
/*  Caméra de la scène principale (horloge d'animation), au ressort damping 200 */
/* -------------------------------------------------------------------------- */

export const cameraAt = (f: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const reflectFace: Vec3 = [2 * MIRROR_X, 1.68, 0];
  if (f < C.from) {
    // Par-dessus son épaule, dans l'axe du miroir : sa nuque floue au premier plan,
    // son reflet (rayonnant) net dans le cadre.
    const t = lerp(f, [0, KEY.split], [0, 1], null);
    const s = springAt(f, KEY.reflectSmile, 22);
    const pos = mix3(mix3([-1.95, 1.8, 0.85], [-1.72, 1.78, 0.76], t), [-1.35, 1.76, 0.6], s);
    return { pos, target: reflectFace, focus: reflectFace, fov: mixN(36, 32, s) };
  }
  if (f < D.from) {
    // Zoom sur son cerveau (hologramme au-dessus de sa tête), les deux étiquettes.
    const s = springAt(f, KEY.zoomBrain, 26);
    const t = lerp(f, [KEY.zoomBrain + 26, D.from], [0, 1], null);
    const brain: Vec3 = [HEAD[0], HEAD[1] + BRAIN_UP - 0.1, HEAD[2]];
    return { pos: mix3([0.55, 2.4, 3.2], [0.3 - 0.1 * t, 2.1, 2.75 - 0.3 * t], s), target: mix3([0, 1.6, 0], [brain[0], brain[1] + 0.12, brain[2]], s), focus: brain, fov: 40 };
  }
  // Regard caméra : plan poitrine, de quoi lire boutons et bannière.
  const s = springAt(f, KEY.lookCam, 24);
  const brain: Vec3 = [HEAD[0], HEAD[1] + BRAIN_UP - 0.1, HEAD[2]];
  return { pos: mix3([0.2, 2.1, 2.45], [0, 1.48, 3.0], s), target: mix3([brain[0], brain[1] + 0.12, brain[2]], [0, 1.12, 0], s), focus: [0, 1.62, 0.12], fov: mixN(40, 42, s) };
};

export const dofAt = (f: number) => {
  const close = window01(f, KEY.zoomBrain, KEY.zoomBrain + 20, D.from, D.from + 20);
  return { range: 1.4 - close * 0.4, bokeh: 3 + close * 1.5 };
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
  // Plans « purs » : l'écran partagé (les panneaux ont leur propre caméra),
  // l'arrivée sur le cerveau, et la fin (boutons et bannière à lire).
  const zoom = unwarp(KEY.zoomBrain);
  const pure =
    (videoFrame >= unwarp(KEY.split) - 2 && videoFrame < unwarp(KEY.splitOut) + 4) ||
    (videoFrame >= zoom - 2 && videoFrame < zoom + 24) ||
    videoFrame >= SENTENCES.c7.from;
  // Devant le miroir, la caméra doit rester dans l'axe (sinon le mur cache le reflet) :
  // à chaque coupe, seulement un rapprochement ou un recul, sans rotation.
  const mirrorShot = videoFrame < unwarp(KEY.split);
  const vr = pure ? {} : mirrorShot ? { dolly: [0, 0.14, -0.06, 0.2][idx % 4] } : VARIANTS[idx % VARIANTS.length];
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
  const k = (vr.dolly ?? 0) - snap + punch * (videoFrame >= SENTENCES.c7.from ? 0.15 : pure ? 0.3 : 1);
  pos = [pos[0] + (tx - pos[0]) * k, pos[1] + (ty - pos[1]) * k, pos[2] + (tz - pos[2]) * k];
  return { pos, target: base.target, focus: base.focus, fov: base.fov };
};
