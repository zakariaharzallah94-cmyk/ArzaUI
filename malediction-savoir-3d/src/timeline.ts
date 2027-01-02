import { Easing, interpolate, random, spring } from 'remotion';
import voice from './voice.json';

/*
 * « La malédiction du savoir ».
 * L'animation est écrite sur une horloge 0–600 (20 s) ; src/voice.json
 * (align-dyn.py) la cale sur la voix : warp() donne, pour chaque frame vidéo,
 * la frame d'animation correspondante.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

/* Horloge d'animation. */
export const A = { from: 0, to: 120 }; //   face à face : son cerveau brille (cyan), celui de l'ami pulse faiblement
export const B = { from: 120, to: 300 }; // il explique : équations et mots compliqués volent vers l'ami, qui recule
export const C = { from: 300, to: 450 }; // zoom sur son cerveau, l'aura blanche l'isole
export const D = { from: 450, to: 600 }; // il baisse les bras, les symboles disparaissent ; boutons + bannière

export const KEY = {
  talk: 132, //       il ouvre la bouche
  emit: 148, //       les symboles commencent à sortir
  emitEnd: 292, //    dernier symbole
  confused: 176, //   points d'interrogation
  recoil1: 186, //    l'ami recule (ressort)
  reverse: 214, //    contrechamp sur l'ami
  recoil2: 238, //    il recule encore, submergé
  zoom: 300, //       zoom sur le cerveau
  aura: 356, //       l'aura blanche monte
  wide: 366, //       plan large : il est isolé, l'ami est paumé
  realize: 452, //    il baisse les bras, comprend
  vanish: 458, //     les symboles disparaissent
  buttons: 480, //    les boutons
  banner: 520, //     la bannière
};

/* Identité ARZA : rouge et noir ; rim light cyan pour le héros ; savoir = blanc aveuglant. */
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
/*  Personnages                                                                */
/* -------------------------------------------------------------------------- */

export const HERO_X = -0.4;
export const HEAD_Y = 1.7;
/** Ils se font face ; à la fin, ils se tournent un peu vers la caméra. */
export const heroRot = (f: number) => mixN(Math.PI / 2, 0.5, springAt(f, KEY.realize + 16, 26));
/** L'ami recule deux fois (ressort damping 200). */
export const friendPos = (f: number): Vec3 => [0.44 + 0.2 * springAt(f, KEY.recoil1, 16) + 0.18 * springAt(f, KEY.recoil2, 16), 0, 0.04 * springAt(f, KEY.recoil2, 16)];
export const friendRot = (f: number) => mixN(-Math.PI / 2, -0.75, springAt(f, KEY.realize + 24, 26));
/** Il se penche en arrière quand il recule. */
export const friendLean = (f: number) => -0.16 * springAt(f, KEY.recoil1, 12) * (1 - springAt(f, KEY.recoil1 + 18, 20)) - 0.2 * springAt(f, KEY.recoil2, 12) * (1 - springAt(f, KEY.wide, 30)) - 0.05;
export const friendHead = (f: number): Vec3 => {
  const p = friendPos(f);
  const l = friendLean(f);
  // Le personnage regarde vers −x : se pencher en arrière l'éloigne (+x).
  return [p[0] - Math.sin(l) * 0.8 * Math.sign(-Math.sin(friendRot(f))), 0.9 + Math.cos(l) * 0.8, p[2]];
};
export const MOUTH: Vec3 = [HERO_X + 0.2, 1.62, 0];

/** Éclat de son cerveau : brillant, aveuglant pendant l'explication et l'aura, puis il redescend. */
export const brainGlow = (f: number) =>
  (3.2 + 0.5 * Math.sin(f * 0.25)) * (1 + 0.5 * window01(f, KEY.talk, KEY.talk + 14, KEY.zoom, KEY.zoom + 10) + 1.1 * window01(f, KEY.zoom, KEY.zoom + 16, KEY.realize, KEY.realize + 14)) * (1 - 0.7 * springAt(f, KEY.realize, 22));
/** L'aura blanche qui l'isole. */
export const aura = (f: number) => springAt(f, KEY.aura, 34) * (1 - springAt(f, KEY.realize, 18));
/** Il parle (la bouche s'ouvre en rythme). */
export const talking = (f: number) => window01(f, KEY.talk, KEY.talk + 4, KEY.realize - 6, KEY.realize);

/* -------------------------------------------------------------------------- */
/*  Les symboles qui sortent de sa bouche                                      */
/* -------------------------------------------------------------------------- */

export const SYMBOLS = [
  'E=mc²', '∑', '∫f(x)dx', 'ÉPISTÉMOLOGIE', 'π', '√x', '∂f/∂x', 'PARADIGME', '∞', 'Δt', 'HEURISTIQUE', 'λ',
  'x²+y²', 'ASYMPTOTE', '∇·E', 'log n', 'ENTROPIE', 'θ', 'O(n log n)', 'ISOMORPHISME', 'Ω', 'e^iπ', 'MÉTA-ANALYSE', 'σ²',
];
const SYM_STEP = (KEY.emitEnd - KEY.emit) / (SYMBOLS.length - 1);

export const symbolState = (f: number, i: number): { pos: Vec3; s: number; spin: number } => {
  const at = KEY.emit + i * SYM_STEP;
  // Sortie de la bouche au ressort (damping 200), vers un nuage autour de la tête de l'ami.
  const p = springAt(f, at, 16);
  const fh = friendHead(f);
  const r = (k: string) => random(`sym-${i}-${k}`);
  const word = SYMBOLS[i].length > 6;
  const end: Vec3 = [fh[0] - 0.25 + r('x') * 0.45, fh[1] - 0.28 + r('y') * 0.78, fh[2] - 0.45 + r('z') * 0.85];
  const arc = Math.sin(Math.PI * p) * (0.12 + r('a') * 0.15);
  let pos = mix3(MOUTH, end, p);
  pos = [pos[0], pos[1] + arc, pos[2] + (r('b') - 0.5) * arc];
  // Une fois arrivés, ils tournent lentement autour de lui.
  const t = f - at;
  const drift = p * 0.05;
  pos = [pos[0] + Math.sin(t * 0.05 + i) * drift, pos[1] + Math.sin(t * 0.07 + i * 2) * drift, pos[2] + Math.cos(t * 0.05 + i) * drift];
  const born = lerp(f, [at, at + 4], [0, 1]);
  const gone = 1 - springAt(f, KEY.vanish + i * 0.8, 10);
  return { pos, s: born * gone * (word ? 0.9 : 1), spin: (r('s') - 0.5) * 0.5 + Math.sin(t * 0.04 + i) * 0.15 };
};

/** Points d'interrogation au-dessus de l'ami. */
export const questionState = (f: number, k: number): { pos: Vec3; s: number } => {
  const fh = friendHead(f);
  const s = springAt(f, KEY.confused + k * 9, 12) * (1 - springAt(f, KEY.vanish + 6, 12));
  const bob = Math.sin(f * 0.16 + k * 2) * 0.03;
  return { pos: [fh[0] + (k - 1) * 0.2, fh[1] + 0.42 + (k === 1 ? 0.1 : 0) + bob, fh[2] + 0.05], s };
};

/* -------------------------------------------------------------------------- */
/*  Caméra de base (horloge d'animation), au ressort damping 200                */
/* -------------------------------------------------------------------------- */

const BRAIN: Vec3 = [HERO_X, 1.9, 0];

export const cameraAt = (f: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  if (f < B.from) {
    // Hook : face à face, de profil ; on avance doucement.
    const t = lerp(f, [0, A.to], [0, 1], null);
    return { pos: mix3([0.06, 1.55, 3.5], [0.02, 1.6, 3.05], t), target: [0.02, 1.6, 0], focus: [0, 1.7, 0], fov: 44 };
  }
  if (f < KEY.reverse) {
    // Par-dessus l'épaule de l'ami : on voit le héros parler, les symboles foncent vers nous.
    const s = springAt(f, B.from, 30);
    return { pos: mix3([2.0, 1.76, 1.95], [1.7, 1.76, 1.6], s), target: [-0.2, 1.64, 0], focus: [HERO_X + 0.1, 1.68, 0], fov: 38 };
  }
  if (f < C.from) {
    // Contrechamp : l'ami submergé, qui recule.
    const s = springAt(f, KEY.reverse, 30);
    const fh = friendHead(f);
    return { pos: mix3([-1.45, 1.72, 1.75], [-1.2, 1.74, 1.5], s), target: [fh[0] - 0.12, 1.66, 0], focus: fh, fov: 40 };
  }
  if (f < KEY.wide) {
    // Zoom sur le cerveau lumineux.
    const s = springAt(f, C.from, 40);
    return { pos: mix3([0.8, 2.0, 1.0], [0.45, 1.98, 0.72], s), target: [BRAIN[0] + 0.05, BRAIN[1] - 0.06, 0], focus: BRAIN, fov: 40 };
  }
  if (f < KEY.realize) {
    // Plan large : l'aura l'isole, l'ami est paumé dans le noir.
    const s = springAt(f, KEY.wide, 40);
    return { pos: mix3([0.75, 1.4, 4.7], [0.45, 1.45, 4.3], s), target: [0.22, 1.42, 0], focus: [HERO_X, 1.6, 0], fov: 46 };
  }
  // Il comprend : plan de face, de quoi lire boutons et bannière.
  const s = springAt(f, D.from, 24);
  return { pos: mix3([0.45, 1.45, 4.3], [0.12, 1.52, 3.6], s), target: mix3([0.22, 1.42, 0], [0.16, 1.36, 0], s), focus: [0.1, 1.65, 0], fov: 44 };
};

export const dofAt = (f: number) => {
  const close = window01(f, C.from, C.from + 10, KEY.wide - 1, KEY.wide);
  return { range: 1.6 - close * 0.6, bokeh: 2.6 + close * 1.2 };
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
const VARIANTS: Variant[] = [{}, { dolly: 0.16 }, { orbit: 0.38, dolly: 0.04 }, { dolly: -0.12, up: 0.12 }, { orbit: -0.36, dolly: 0.08 }];

/** Caméra en temps vidéo : plan de base + nouvel angle à chaque coupe + coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): { pos: Vec3; target: Vec3; focus: Vec3; fov: number } => {
  const base = cameraAt(warp(videoFrame));
  let idx = 0;
  for (let i = 0; i < CUTS.length; i++) if (CUTS[i] <= videoFrame) idx = i;
  // Plans « purs » : le zoom sur le cerveau, et la fin (boutons et bannière à lire).
  const pure = (videoFrame >= unwarp(C.from) && videoFrame < unwarp(KEY.wide)) || videoFrame >= SENTENCES.c7.from;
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
  const k = (vr.dolly ?? 0) - snap + punch * (videoFrame >= SENTENCES.c7.from ? 0.15 : 1);
  pos = [pos[0] + (tx - pos[0]) * k, pos[1] + (ty - pos[1]) * k, pos[2] + (tz - pos[2]) * k];
  return { pos, target: base.target, focus: base.focus, fov: base.fov };
};
