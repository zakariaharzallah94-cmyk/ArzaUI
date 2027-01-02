import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';

/*
 * « L'effet Pygmalion ».
 * L'animation est écrite sur une horloge 0–600 (20 s) ; src/voice.json
 * (align-dyn.py) la cale sur la voix : warp() donne, pour chaque frame vidéo,
 * la frame d'animation correspondante.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

/* Horloge d'animation. */
export const A = { from: 0, to: 120 }; //   l'étiquette rouge « NUL » au-dessus de sa tête
export const B = { from: 120, to: 300 }; // elle s'enfonce dans son dos ; il se recroqueville, devient terne
export const C = { from: 300, to: 450 }; // un ami remplace « NUL » par « CAPABLE » ; il se redresse
export const D = { from: 450, to: 600 }; // regard caméra, boutons + bannière

export const KEY = {
  drop: 140, //       « NUL » commence à descendre (ressort lent)
  sink: 206, //       elle s'enfonce dans son dos
  curl: 190, //       il se recroqueville
  barsDown: 222, //   la motivation tombe (barre après barre)
  friendIn: 300, //   l'ami arrive
  remove: 352, //     il arrache « NUL »
  capableIn: 364, //  il pose « CAPABLE »
  warm: 368, //       lumière chaude
  rise: 378, //       il se redresse
  barsUp: 400, //     la motivation remonte
  lookCam: 452, //    regard caméra
  buttons: 478, //    les boutons
  banner: 520, //     la bannière
};

/* Identité ARZA : rouge et noir ; rim light cyan pour le héros ; « CAPABLE » doré. */
export const BG = '#0D0D0D';
export const BRAND_RED = '#FF2B2B';
export const CYAN = '#29E6FF';
export const GOLD = '#FFC23D';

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
/*  L'état du héros                                                            */
/* -------------------------------------------------------------------------- */

/** Éclat de ses couleurs (interpolate, fluide) : 1 = éclatant, 0 = terne. */
export const vivid = (f: number) =>
  interpolate(f, [150, 270], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) +
  interpolate(f, [KEY.rise, KEY.rise + 70], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
/** Recroquevillé (ressort) : 0 droit, 1 recroquevillé ; il se redresse lentement (ressort). */
export const curled = (f: number) => springAt(f, KEY.curl, 40) * (1 - springAt(f, KEY.rise, 60));

/** L'étiquette « NUL » : au-dessus de sa tête, puis descente lente (ressort) jusque dans son dos. */
export const nulState = (f: number): { pos: Vec3; s: number } => {
  const d = springAt(f, KEY.drop, 70);
  const back: Vec3 = [0, 1.32, -0.3];
  let pos = mix3([0, 2.08, 0.02], [0, 1.92, -0.34], Math.min(d * 1.6, 1));
  pos = mix3(pos, back, Math.max(0, (d - 0.625) / 0.375));
  // Elle s'enfonce : elle rétrécit et s'efface dans le dos.
  const inside = lerp(f, [KEY.sink, KEY.sink + 14], [0, 1]);
  // Arrachée par l'ami : elle ressort, puis s'envole et disparaît.
  const out = springAt(f, KEY.remove, 12);
  const away = springAt(f, KEY.remove + 8, 20);
  const s = (1 - inside) + out * (1 - away);
  if (out > 0.001) pos = mix3(mix3(back, [0.55, 1.5, -0.35], out), [1.6, 2.3, -0.8], away);
  return { pos, s: Math.max(0, Math.min(1, s)) };
};
/** La marque rouge que « NUL » laisse dans son dos. */
export const scar = (f: number) => lerp(f, [KEY.sink + 4, KEY.sink + 18], [0, 1]) * (1 - lerp(f, [KEY.remove, KEY.remove + 6], [0, 1]));
/** L'étiquette dorée « CAPABLE » : posée par l'ami, elle monte au-dessus de sa tête. */
export const capableState = (f: number): { pos: Vec3; s: number } => {
  const s = springAt(f, KEY.capableIn, 14);
  const up = springAt(f, KEY.capableIn + 6, 30);
  return { pos: mix3([0.6, 1.55, 0.2], [0, 2.06, 0.02], up), s };
};
/** Motivation (3 barres) : pleine, tombe à zéro, puis remonte. */
export const bars = (f: number) => [0, 1, 2].map((k) => 1 - springAt(f, KEY.barsDown + k * 8, 18) + springAt(f, KEY.barsUp + k * 6, 22) * (k === 2 ? 0.95 : 1));

/** L'ami : il arrive de la droite, s'arrête derrière lui. */
export const friendPos = (f: number): Vec3 => mix3([2.6, 0, 0.6], [0.95, 0, -0.35], springAt(f, KEY.friendIn, 34));

/* -------------------------------------------------------------------------- */
/*  Caméra de base (horloge d'animation), au ressort damping 200                */
/* -------------------------------------------------------------------------- */

export const FACE: Vec3 = [0, 1.66, 0.14];

export const cameraAt = (f: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  if (f < B.from) {
    // Hook : de face, légère contre-plongée ; l'étiquette « NUL » et la motivation au-dessus de lui.
    const t = lerp(f, [0, A.to], [0, 1], null);
    return { pos: mix3([0.25, 1.62, 3.3], [0.15, 1.64, 2.95], t), target: [0, 1.82, 0], focus: FACE, fov: 40 };
  }
  if (f < C.from) {
    // La chute : la caméra tourne autour de lui (sans le traverser) jusqu'à trois quarts dos,
    // pour voir l'étiquette s'enfoncer ; puis plan bas, de face, sur lui recroquevillé.
    const s = springAt(f, B.from + 4, 30);
    const s2 = springAt(f, KEY.barsDown - 6, 28);
    const az = mixN(mixN(0.05, -2.35, s), 0.55, s2);
    const r = mixN(mixN(2.95, 2.5, s), 2.35, s2);
    const y = mixN(mixN(1.64, 1.95, s), 1.05, s2);
    const tgt = mix3(mix3([0, 1.82, 0], [0, 1.62, -0.15], s), [0, 1.2, 0], s2);
    const pos: Vec3 = [tgt[0] + Math.sin(az) * r, y, tgt[2] + Math.cos(az) * r];
    return { pos, target: tgt, focus: mix3([0, 1.5, -0.25], FACE, s2), fov: 40 };
  }
  if (f < D.from) {
    // Le twist : plan large de trois quarts (l'ami arrive derrière lui), puis on se rapproche quand il se redresse.
    const s = springAt(f, KEY.friendIn, 26);
    const s2 = springAt(f, KEY.rise, 40);
    const from: Vec3 = [Math.sin(0.55) * 2.35, 1.05, Math.cos(0.55) * 2.35];
    const pos = mix3(mix3(from, [-0.9, 1.6, 3.4], s), [-0.45, 1.6, 2.6], s2);
    return { pos, target: mix3([0, 1.2, 0], [0.35, 1.45, -0.1], s), focus: mix3([0.4, 1.4, -0.1], FACE, s2), fov: 42 };
  }
  // Regard caméra : plan poitrine, de quoi lire boutons et bannière (et « CAPABLE » au-dessus de lui).
  const s = springAt(f, KEY.lookCam, 24);
  return { pos: mix3([-0.45, 1.6, 2.6], [0, 1.62, 3.25], s), target: mix3([0.35, 1.45, -0.1], [0, 1.42, 0], s), focus: FACE, fov: mixN(42, 44, s) };
};

export const dofAt = (f: number) => {
  const wide = window01(f, KEY.friendIn, KEY.friendIn + 20, D.from, D.from + 20);
  return { range: 1.4 + wide * 1.6, bokeh: 3 - wide * 1 };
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
  // Plans « purs » : l'étiquette qui s'enfonce dans son dos, l'échange d'étiquettes,
  // et la fin (boutons et bannière à lire).
  const sink = unwarp(KEY.sink);
  const swap = unwarp(KEY.remove);
  const pure =
    (videoFrame >= sink - 20 && videoFrame < sink + 16) ||
    (videoFrame >= swap - 4 && videoFrame < unwarp(KEY.capableIn) + 26) ||
    videoFrame >= SENTENCES.c7.from;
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
  const k = (vr.dolly ?? 0) - snap + punch * (videoFrame >= SENTENCES.c7.from ? 0.15 : pure ? 0.3 : 1);
  pos = [pos[0] + (tx - pos[0]) * k, pos[1] + (ty - pos[1]) * k, pos[2] + (tz - pos[2]) * k];
  return { pos, target: base.target, focus: base.focus, fov: base.fov };
};
