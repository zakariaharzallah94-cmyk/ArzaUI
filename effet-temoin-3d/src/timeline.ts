import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';

/*
 * « L'effet témoin ».
 * L'animation est écrite sur une horloge 0–720 (24 s) ; src/voice.json
 * (align-dyn.py) la cale sur la voix : warp() donne, pour chaque frame vidéo,
 * la frame d'animation correspondante.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

/* Horloge d'animation. */
export const A = { from: 0, to: 120 }; //   le hook : vue de dessus, il est au sol
export const B = { from: 120, to: 300 }; // la caméra pivote : la foule immobile en cercle
export const C = { from: 300, to: 450 }; // le cerveau d'un témoin (hologramme) et ses pensées
export const D = { from: 450, to: 600 }; // il lève la main, la foule recule
export const E = { from: 600, to: 720 }; // le remède, puis la caméra se fige : les boutons

export const KEY = {
  pivot: 124, //      la caméra pivote
  brainZoom: 302, //  zoom sur le cerveau d'un témoin
  brainOn: 310, //    l'hologramme s'allume
  thoughts: 326, //   les pensées flottent
  hand: 470, //       il lève la main
  recoil: 500, //     la foule recule d'un pas
  point: 604, //      le remède : il désigne une personne
  calls: 622, //      « Toi, appelle les secours ! » : elle appelle
  freeze: 652, //     la caméra se fige
  buttons: 664, //    les boutons
};

/* Identité ARZA : rouge et noir. L'hologramme du cerveau en cyan. */
export const BG = '#0D0D0D';
export const BRAND_RED = '#FF2B2B';
export const HOLO = '#29E6FF';

export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
export const lerp = (frame: number, input: number[], output: number[], easing: ((t: number) => number) | null = EASE): number =>
  interpolate(frame, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing ?? undefined });
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number =>
  Math.min(lerp(frame, [a, b], [0, 1]), lerp(frame, [c, d], [1, 0]));
/** Ressort amorti (damping 200) qui démarre à « at ». */
export const springAt = (frame: number, at: number, frames = 22) => spring({ frame: frame - at, fps: FPS, config: { damping: 200 }, durationInFrames: frames });

export type Vec3 = [number, number, number];
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* -------------------------------------------------------------------------- */
/*  Mise en place                                                              */
/* -------------------------------------------------------------------------- */

/* Le héros est allongé sur le dos, au milieu de la rue : tête vers −z, pieds vers +z. */
export const HERO_POS: Vec3 = [0, 0.17, 0.85];
export const HERO_HEAD: Vec3 = [0, 0.2, -0.8];

/* La foule : 10 témoins en cercle autour de lui. */
export type Witness = { angle: number; phone: boolean; turn: number; seed: number; skin: string; shirt: string };
const SKINS = ['#e9c6a5', '#c99c7a', '#8d5f45', '#f0d2b8', '#b98a6a'];
const SHIRTS = ['#3b4252', '#5a3b3b', '#2f4a43', '#4a4a52', '#5b5140', '#334155', '#463a55', '#3d4a3a', '#52463d', '#2e3440'];
export const WITNESSES: Witness[] = Array.from({ length: 10 }, (_, i) => ({
  angle: (i / 10) * Math.PI * 2 + 0.31,
  phone: i % 2 === 0,
  // Ceux qui n'ont pas de téléphone regardent franchement ailleurs.
  turn: i % 2 === 0 ? (i % 4 === 0 ? 0.35 : -0.3) : (i % 3 === 0 ? 1.9 : -1.7),
  seed: i,
  skin: SKINS[i % SKINS.length],
  shirt: SHIRTS[i],
}));
/** Le témoin dont on voit le cerveau, et celui que le héros désigne. */
export const THINKER = 4;
export const CHOSEN = 0;
const RING = 1.65;
/** Recul d'un pas quand il lève la main. */
export const ringRadius = (f: number) => RING + 0.42 * springAt(f, KEY.recoil, 18);
export const witnessPos = (w: Witness, f: number): Vec3 => {
  const r = ringRadius(f) + (w.seed % 3) * 0.08;
  return [Math.sin(w.angle) * r, 0, Math.cos(w.angle) * r - 0.05];
};
/** Orientation : face au héros, puis détournée (ou tête baissée sur le téléphone). */
export const witnessRot = (w: Witness) => Math.atan2(-Math.sin(w.angle), -Math.cos(w.angle)) + w.turn;

/* -------------------------------------------------------------------------- */
/*  Caméra de base (horloge d'animation) — mouvements au ressort damping 200    */
/* -------------------------------------------------------------------------- */

/** Caméra en orbite autour d'une cible : azimut, élévation (radians), distance. */
const orbit = (target: Vec3, az: number, el: number, d: number): Vec3 => [
  target[0] + Math.sin(az) * Math.cos(el) * d,
  target[1] + Math.sin(el) * d,
  target[2] + Math.cos(az) * Math.cos(el) * d,
];
const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;

export const thinkerHead = (f: number): Vec3 => {
  const p = witnessPos(WITNESSES[THINKER], f);
  return [p[0], 1.72, p[2]];
};
export const BRAIN_UP = 0.62;

export const cameraAt = (f: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  if (f < B.from) {
    // Hook : plongée verticale sur lui, au sol, dans le cercle de lumière ; léger push-in.
    const t = lerp(f, [0, A.to], [0, 1], null);
    return { pos: orbit([0, 0.1, -0.05], 0.05, 1.18, lerpN(3.9, 3.1, t)), target: [0, 0.1, -0.05], focus: [0, 0.2, 0], fov: 40 };
  }
  if (f < C.from) {
    // La caméra pivote (ressort) : on découvre la foule immobile, en cercle autour de lui.
    const s = springAt(f, KEY.pivot, 34);
    const t = lerp(f, [KEY.pivot + 34, C.from], [0, 1], null);
    const tgt: Vec3 = [0, lerpN(0.1, 0.5, s), lerpN(-0.05, 0.05, s)];
    return { pos: orbit(tgt, lerpN(0.05, 0.6, s) + 0.25 * t, lerpN(1.18, 0.8, s), lerpN(3.1, 6.6, s) - 0.4 * t), target: tgt, focus: [0, 0.8, 0], fov: 44 };
  }
  if (f < D.from) {
    // Zoom sur le cerveau d'un témoin : un hologramme cyan au-dessus de sa tête.
    const s = springAt(f, KEY.brainZoom, 26);
    const head = thinkerHead(f);
    const brain: Vec3 = [head[0], head[1] + BRAIN_UP * 0.6, head[2]];
    const t = lerp(f, [KEY.brainZoom + 26, D.from], [0, 1], null);
    const look: Vec3 = [head[0], head[1] + 0.5, head[2]];
    const from = orbit([0, 0.5, 0.05], 0.85, 0.8, 6.2);
    const to = orbit(look, 0.25 + 0.2 * t, 0.16, 3.0 - 0.4 * t);
    return { pos: mix3(from, to, s), target: mix3([0, 0.5, 0.05], look, s), focus: brain, fov: 40 };
  }
  if (f < E.from) {
    // Il lève la main ; la foule recule : plan bas, à hauteur d'homme, derrière sa tête.
    const s = springAt(f, D.from, 24);
    const head = thinkerHead(f);
    const from = orbit([head[0], head[1] + 0.3, head[2]], 0.45, 0.16, 2.6);
    const tgt: Vec3 = [0, 0.75, 0.25];
    const t = lerp(f, [D.from + 24, E.from], [0, 1], null);
    return { pos: mix3(from, orbit(tgt, -0.55 - 0.15 * t, 0.42, 5.2), s), target: mix3([head[0], head[1] + 0.3, head[2]], tgt, s), focus: [0, 0.4, 0.2], fov: 46 };
  }
  // Le remède, puis la caméra se fige : plan large en plongée, de quoi lire les boutons.
  const s = springAt(f, E.from, 30);
  const from = orbit([0, 0.75, 0.25], -0.7, 0.42, 5.2);
  const tgt: Vec3 = [0, 0.1, 0.45];
  return { pos: mix3(from, orbit(tgt, -0.25, 0.78, 6.6), s), target: mix3([0, 0.75, 0.25], tgt, s), focus: [0, 0.3, 0.3], fov: 46 };
};

export const dofAt = (f: number) => {
  const close = window01(f, KEY.brainZoom, KEY.brainZoom + 20, D.from, D.from + 16);
  return { range: 2.4 - close * 1.4, bokeh: 2.2 + close * 2.5 };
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
  // Plans « purs » (mouvement de base, sans variante) : la caméra qui pivote,
  // l'arrivée sur le cerveau, et la fin où la caméra se fige sur les boutons.
  const pivot = unwarp(KEY.pivot);
  const brain = unwarp(KEY.brainZoom);
  const pure =
    (videoFrame >= pivot - 2 && videoFrame < pivot + 30) ||
    (videoFrame >= brain - 2 && videoFrame < brain + 26) ||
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
  const k = (vr.dolly ?? 0) - snap + punch * (videoFrame >= SENTENCES.c8.from ? 0 : pure ? 0.3 : 1); // la caméra se fige à la fin
  pos = [pos[0] + (tx - pos[0]) * k, pos[1] + (ty - pos[1]) * k, pos[2] + (tz - pos[2]) * k];
  return { pos, target: base.target, focus: base.focus, fov: base.fov };
};
