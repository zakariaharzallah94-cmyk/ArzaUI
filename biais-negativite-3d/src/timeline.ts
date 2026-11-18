import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';

/*
 * « Le biais de négativité ».
 * L'animation est écrite sur une horloge 0–600 (20 s) ; src/voice.json
 * (align-dyn.py) la cale sur la voix : warp() donne, pour chaque frame vidéo,
 * la frame d'animation correspondante.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

/* Horloge d'animation. */
export const A = { from: 0, to: 120 }; //   les 10 compliments flottent autour de lui
export const B = { from: 120, to: 300 }; // la critique (sphère rouge) ; les vertes s'estompent
export const C = { from: 300, to: 450 }; // elle grossit et l'écrase ; les vertes disparaissent
export const D = { from: 450, to: 600 }; // il se protège, la caméra recule, les boutons

export const KEY = {
  pulse: 108, //      « dix compliments » : les vertes pulsent
  redIn: 128, //      la sphère rouge apparaît
  stare: 156, //      il la fixe
  fadeFrom: 170, //   les vertes commencent à s'estomper
  grow: 300, //       elle grossit
  crush: 352, //      elle l'écrase
  heavier: 424, //    « 5 fois plus lourd » : elle appuie encore
  protect: 450, //    il se protège, la caméra recule
  buttons: 482, //    les boutons
};

/* Identité ARZA : rouge et noir. Les compliments en vert. */
export const BG = '#0D0D0D';
export const BRAND_RED = '#FF2B2B';
export const GREEN = '#35FF86';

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
/*  Les sphères                                                                */
/* -------------------------------------------------------------------------- */

/** Opacité des compliments : pleins, puis s'estompent (critique), puis disparaissent. */
export const greenOpacity = (f: number) => (1 - 0.7 * lerp(f, [KEY.fadeFrom, KEY.grow - 4], [0, 1])) * (1 - lerp(f, [KEY.grow, KEY.crush + 20], [0, 1]));

/** La critique : apparition puis grossissement, tous au ressort damping 200. */
export const redState = (f: number): { pos: Vec3; r: number; on: number; crush: number } => {
  const on = springAt(f, KEY.redIn, 20);
  const g1 = springAt(f, KEY.grow, 44);
  const g2 = springAt(f, KEY.crush, 16);
  const g3 = springAt(f, KEY.heavier, 14);
  const lift = springAt(f, KEY.protect, 24);
  const r = 0.2 * on + 0.38 * g1 + 0.42 * g2 + 0.07 * g3;
  // Elle apparaît devant lui, en hauteur ; elle se rapproche en grossissant ; puis elle s'abat sur lui.
  let pos = mix3([0.45, 2.0, 0.65], [0.25, 2.4, 0.3], g1);
  pos = mix3(pos, [0, 1.52 + r, 0.05], g2);
  pos = [pos[0], pos[1] - 0.07 * g3 + 0.16 * lift, pos[2]];
  return { pos, r, on, crush: g2 };
};

/* -------------------------------------------------------------------------- */
/*  Caméra de base (horloge d'animation) — mouvements au ressort damping 200    */
/* -------------------------------------------------------------------------- */

export const FACE: Vec3 = [0, 1.66, 0.12];

export const cameraAt = (f: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  if (f < B.from) {
    // Hook : de face, les compliments qui tournent autour de lui, léger push-in.
    const t = lerp(f, [0, A.to], [0, 1], null);
    return { pos: mix3([0.0, 1.5, 3.5], [0.18, 1.45, 2.9], t), target: [0, 1.2, 0], focus: FACE, fov: 40 };
  }
  if (f < C.from) {
    // La critique : contre-plongée de trois quarts, on voit le héros lever les yeux vers elle.
    const s = springAt(f, B.from, 24);
    const t = lerp(f, [B.from + 30, C.from], [0, 1], null);
    const pos = mix3(mix3([0.18, 1.45, 2.9], [-0.9, 1.05, 2.95], s), [-0.75, 1.1, 2.45], t);
    return { pos, target: mix3([0, 1.2, 0], [0.22, 1.82, 0.25], s), focus: FACE, fov: 42 };
  }
  if (f < D.from) {
    // Elle grossit : caméra basse, tout près, qui regarde vers le haut ; elle s'abat sur lui.
    const s = springAt(f, C.from, 30);
    const s2 = springAt(f, KEY.crush, 16);
    const pos = mix3(mix3([-0.75, 1.1, 2.45], [0.4, 0.7, 2.2], s), [0.05, 0.85, 2.75], s2);
    const target = mix3(mix3([0.22, 1.82, 0.25], [0.05, 1.85, 0], s), [0, 1.65, 0], s2);
    return { pos, target, focus: mix3(FACE, [0, 1.35, 0.15], s2), fov: 40 + 4 * s };
  }
  // Il se protège ; la caméra recule pour tout montrer (et les deux boutons).
  const s = springAt(f, D.from, 26);
  return { pos: mix3([0.05, 0.85, 2.75], [0, 1.15, 4.5], s), target: mix3([0, 1.65, 0], [0, 0.95, 0], s), focus: [0, 1.2, 0.15], fov: 44 + 2 * s };
};

export const dofAt = (f: number) => {
  const wide = lerp(f, [D.from, D.from + 20], [0, 1]);
  return { range: 1.2 + wide * 4, bokeh: 4 - wide * 2.5 };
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
  // Plans « purs » (mouvement de base, sans variante) : la critique qui apparaît,
  // le moment où elle l'écrase, le recul de la caméra, et les boutons.
  const redIn = unwarp(KEY.redIn);
  const crush = unwarp(KEY.crush);
  const pure =
    (videoFrame >= redIn - 2 && videoFrame < redIn + 26) ||
    (videoFrame >= crush - 2 && videoFrame < crush + 22) ||
    (videoFrame >= SENTENCES.c7.from && videoFrame < SENTENCES.c7.from + 30) ||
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
