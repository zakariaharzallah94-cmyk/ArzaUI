import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';

/*
 * « Ton cerveau te ment » — l'illusion du contrôle (court-métrage, 25 s).
 * L'animation est écrite sur une horloge 0–750 qui suit le découpage du brief
 * (intro 0–30, plan 1 30–180, plan 2 180–390, plan 3 390–570, plan 4 570–750) ;
 * src/voice.json (align-dyn.py) la cale sur la voix : warp() donne, pour chaque
 * frame vidéo, la frame d'animation correspondante.
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

export const PLAN = {
  intro: { from: 0, to: 30 },
  p1: { from: 30, to: 180 }, //  l'illusion : plan large, de dos, la ville sous la pluie
  p2: { from: 180, to: 390 }, // la panique : il appuie frénétiquement
  p3: { from: 390, to: 570 }, // la révélation : macro, silence, on recule d'un coup
  p4: { from: 570, to: 750 }, // l'acceptation : à la fenêtre, le matin
};

/** Pressions sur le bouton (horloge d'animation) : de plus en plus rapprochées. */
export const PRESSES: number[] = (() => {
  const out: number[] = [];
  let f = 198;
  let gap = 17;
  while (f < 386) {
    out.push(Math.round(f));
    f += gap;
    gap = Math.max(6.5, gap * 0.9);
  }
  return out;
})();

export const KEY = {
  ui: 228, //       les lignes rouges d'interface apparaissent
  uiOff: 392,
  freeze: 440, //   silence total
  whip: 470, //     on recule d'un coup
  sigh: 588, //     il soupire
  drop: 606, //     il lâche le bouton
  look: 622, //     il regarde la ville
  banner: 652, //   la bannière
};

/* Identité ARZA. */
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

/* -------------------------------------------------------------------------- */
/*  Le décor                                                                    */
/* -------------------------------------------------------------------------- */

export const GLASS_Z = -3.2;
export const DESK: Vec3 = [0, 0, -2.0];
export const DESK_TOP = 0.76;
export const PEDESTAL: Vec3 = [0.05, DESK_TOP, -1.85];
export const PED_H = 0.22;
export const BUTTON_TOP = DESK_TOP + PED_H + 0.035 + 0.06;
export const BUTTON_AT: Vec3 = [PEDESTAL[0], BUTTON_TOP, PEDESTAL[2]];
export const SEATED: Vec3 = [0, 0, -1.4];
export const SEAT_HIP = 0.55;
export const PLUG: Vec3 = [1.92, 0.035, -2.78];
export const SOCKET: Vec3 = [2.3, 0.26, GLASS_Z + 0.075];
/** Plan 4 : debout à la fenêtre, de trois quarts vers la vitre. */
export const STAND: Vec3 = [0.3, 0, -2.6];
export const STAND_ROT = Math.atan2(-0.8, -0.6);

/** Matin (plan 4) : la pluie s'est arrêtée, lumière chaude. */
export const isMorning = (f: number) => f >= PLAN.p4.from;

/** Enfoncement du bouton (0 = haut, 1 = enfoncé). */
export const pressDepth = (f: number) => {
  let d = 0;
  for (const p of PRESSES) d = Math.max(d, springAt(f, p - 2, 3) * (1 - springAt(f, p + 2, 5)));
  return d;
};
/** Main droite au-dessus du bouton : elle frappe à chaque pression. */
export const handLift = (f: number) => {
  let near = 1;
  for (const p of PRESSES) {
    const d = f - p;
    if (d > -7 && d < 9) near = Math.min(near, d < 0 ? -d / 7 : d / 9);
  }
  return near;
};
/** Rythme de la panique (0 → 1 pendant le plan 2). */
export const panic = (f: number) => lerp(f, [PLAN.p2.from, 300, 380], [0, 0.7, 1]) * (1 - springAt(f, KEY.freeze, 20));

/** Plan 4 : main droite (repère monde) qui tient le bouton, puis sa chute (rebonds amortis). */
export const heldButton = (f: number): { pos: Vec3; rot: number } => {
  const c = Math.cos(STAND_ROT);
  const s = Math.sin(STAND_ROT);
  const local: Vec3 = [0.27, 0.86 - 0.04 * springAt(f, KEY.sigh, 14) * (1 - springAt(f, KEY.sigh + 14, 14)), 0.12];
  const hand: Vec3 = [STAND[0] + local[0] * c + local[2] * s, local[1], STAND[2] - local[0] * s + local[2] * c];
  if (f < KEY.drop) return { pos: [hand[0], hand[1] - 0.06, hand[2]], rot: 0 };
  const t = (f - KEY.drop) / FPS;
  // Chute libre puis deux petits rebonds, posé au sol.
  const g = 9.8;
  const y0 = hand[1] - 0.06;
  const tFall = Math.sqrt((2 * (y0 - 0.06)) / g);
  let y: number;
  if (t < tFall) y = y0 - 0.5 * g * t * t;
  else {
    const v0 = g * tFall * 0.3;
    const t2 = t - tFall;
    const tb = (2 * v0) / g;
    if (t2 < tb) y = 0.06 + v0 * t2 - 0.5 * g * t2 * t2;
    else {
      const v1 = v0 * 0.3;
      const t3 = t2 - tb;
      y = t3 < (2 * v1) / g ? 0.06 + v1 * t3 - 0.5 * g * t3 * t3 : 0.06;
    }
  }
  return { pos: [hand[0] + 0.12 * Math.min(t, 0.6), y, hand[2] + 0.05 * Math.min(t, 0.6)], rot: 0.6 * Math.min(t / 0.5, 1) };
};

/* -------------------------------------------------------------------------- */
/*  Version TikTok « dynamique » : la voix donne le tempo                       */
/* -------------------------------------------------------------------------- */

export const VIDEO_DURATION: number = voice.duration;
export const CHUNKS: { from: number; to: number; text: string; kind: string; sentence: string }[] = voice.chunks;
export const SENTENCES = voice.sentences as Record<string, { from: number; to: number }>;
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

const S = SENTENCES;
const chunkAt = (sid: string, needle: string) => CHUNKS.find((c) => c.sentence === sid && c.text.toLowerCase().includes(needle))?.from ?? S[sid].from;

/** Découpage (frames vidéo) : chaque plan commence sur une phrase ou un groupe de mots. */
export type ShotId = 'intro' | 'wideBack' | 'windowDrops' | 'wideHigh' | 'travelButton' | 'face' | 'outside' | 'insertPress' | 'macroTop' | 'whipOut' | 'plug' | 'frozenFront' | 'window' | 'windowCta';
export const SHOTS: { from: number; id: ShotId }[] = [
  { from: 0, id: 'intro' },
  { from: S.c2.from, id: 'wideBack' },
  { from: S.c3.from, id: 'windowDrops' },
  { from: chunkAt('c3', 'rien'), id: 'wideHigh' },
  { from: S.c4.from, id: 'travelButton' },
  { from: chunkAt('c4', 'encore'), id: 'face' },
  { from: S.c5.from, id: 'outside' },
  { from: chunkAt('c5', 'contr'), id: 'insertPress' },
  { from: S.c6.from, id: 'macroTop' },
  { from: S.c7.from, id: 'whipOut' },
  { from: S.c8.from, id: 'plug' },
  { from: chunkAt('c8', 'faire'), id: 'frozenFront' },
  { from: S.c9.from, id: 'window' },
  { from: S.c10.from, id: 'windowCta' },
];
export const CUTS: number[] = SHOTS.map((s) => s.from);
export const shotAt = (vf: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (SHOTS[k].from <= vf) i = k;
  return { i, id: SHOTS[i].id, t: vf - SHOTS[i].from, len: (SHOTS[i + 1]?.from ?? VIDEO_DURATION) - SHOTS[i].from };
};
/** Début vidéo de chaque plan du brief. */
export const PLAN_VIDEO = { p1: S.c2.from, p2: S.c4.from, p3: S.c6.from, p4: S.c9.from };

/* -------------------------------------------------------------------------- */
/*  Caméra : travellings lents, plans fixes, mises au point                      */
/* -------------------------------------------------------------------------- */

type Cam = { pos: Vec3; target: Vec3; focus: Vec3; fov: number; range?: number; bokeh?: number };
/** Tête du personnage assis, penché vers le bouton. */
const FACE: Vec3 = [SEATED[0], 1.33, SEATED[2] - 0.22];

const shotCam = (id: ShotId, t: number, len: number, f: number): Cam => {
  const u = Math.min(t / Math.max(len, 1), 1);
  switch (id) {
    case 'intro':
      return { pos: [0, 1.5, 4], target: [0, 1.5, 0], focus: [0, 1.5, 0], fov: 40 };
    case 'wideBack': // plan large, statique : de dos, le bouton, la ville sous la pluie
      return { pos: [0.95, 1.6, 1.15], target: [0.05, 1.1, -2.5], focus: [0.05, 1.2, -1.6], fov: 42, range: 3.5 };
    case 'windowDrops': // gouttes sur la vitre, la ville floue derrière
      return { pos: [-2.1, 1.42, -1.0], target: [0.2, 1.1, -2.2], focus: [0, 1.3, -1.6], fov: 42, range: 1.2 };
    case 'wideHigh': // plan large en hauteur, statique
      return { pos: [-1.55, 2.35, 0.25], target: [0.1, 0.95, -2.1], focus: [0, 1.1, -1.6], fov: 44, range: 3 };
    case 'travelButton': // travelling avant lent : net sur le bouton, son visage flou derrière
      return { pos: mix3([0.68, 1.2, -2.9], [0.55, 1.18, -2.62], u), target: [0.0, 1.2, -1.6], focus: BUTTON_AT, fov: 40, range: 0.35 };
    case 'face': // gros plan sur son visage paniqué (mise au point qui passe du bouton au visage)
      return { pos: mix3([0.46, 1.42, -2.85], [0.4, 1.41, -2.7], u), target: [FACE[0] + 0.03, FACE[1] - 0.02, FACE[2]], focus: mix3(BUTTON_AT, FACE, lerp(t, [0, 12], [0, 1])), fov: 38, range: 0.4 };
    case 'outside': // à travers la vitre : les gouttes au premier plan
      return { pos: mix3([0.7, 1.38, -3.75], [0.6, 1.35, -3.6], u), target: [0.05, 1.2, -1.6], focus: [0.05, 1.2, -1.6], fov: 38, range: 1.2 };
    case 'insertPress': // insert : la main qui frappe le bouton
      return { pos: mix3([0.6, 1.07, -2.2], [0.54, 1.07, -2.14], u), target: [0.05, 1.12, -1.85], focus: BUTTON_AT, fov: 36, range: 0.35 };
    case 'macroTop': {
      // macro extrême, vue du dessus : micro-rayures sur le métal
      const h = mixN(1.42, 1.36, lerp(f, [390, 440], [0, 1]));
      return { pos: [BUTTON_AT[0] + 0.01, h, BUTTON_AT[2] - 0.03], target: BUTTON_AT, focus: BUTTON_AT, fov: 40, range: 0.25 };
    }
    case 'whipOut': {
      // on recule d'un coup (ressort rapide) : le câble ne mène nulle part
      const s = springAt(f, KEY.whip, 10);
      return {
        pos: mix3([BUTTON_AT[0] + 0.01, 1.36, BUTTON_AT[2] - 0.03], [0.75, 2.95, 0.05], s),
        target: mix3(BUTTON_AT, [1.2, 0.25, -2.45], s),
        focus: mix3(BUTTON_AT, [1.1, 0.3, -2.35], s),
        bokeh: 2,
        fov: mixN(40, 52, s),
        range: mixN(0.12, 4, s),
      };
    }
    case 'plug': // au ras du sol : la prise, posée à côté de la prise murale
      return { pos: mix3([1.3, 0.2, -2.15], [1.38, 0.19, -2.25], u), target: [PLUG[0] + 0.1, 0.08, PLUG[2] - 0.1], focus: PLUG, fov: 40, range: 0.6 };
    case 'frozenFront': // face à lui : il fixe le bouton, figé
      return { pos: [-0.5, 1.78, -3.05], target: [0, 1.2, -1.6], focus: FACE, fov: 46, range: 0.8 };
    case 'window':
    case 'windowCta': {
      // plan moyen, fixe : debout à la fenêtre, la lumière du matin sur le visage
      const d: Vec3 = [-0.95, 0, 0.3];
      const dist = id === 'window' ? 2.45 : 2.6;
      return { pos: [STAND[0] + d[0] * dist, 1.58, STAND[2] + d[2] * dist], target: [STAND[0] - 0.05, 1.33, STAND[2]], focus: [STAND[0], 1.6, STAND[2]], fov: 44, range: 1.2 };
    }
  }
};

/** Caméra en temps vidéo, avec de légers coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): Cam => {
  const { id, t, len } = shotAt(videoFrame);
  const base = shotCam(id, t, len, warp(videoFrame));
  let punch = 0;
  for (const p of PUNCHES) {
    const d = videoFrame - p;
    if (d >= 0 && d < 16) punch += 0.035 * Math.sin(Math.min(d / 4, 1) * Math.PI * 0.5) * Math.exp(-Math.max(d - 4, 0) / 5);
  }
  if (id === 'macroTop' || id === 'whipOut' || id === 'windowCta') punch = 0;
  const [tx, ty, tz] = base.target;
  const pos: Vec3 = [base.pos[0] + (tx - base.pos[0]) * punch, base.pos[1] + (ty - base.pos[1]) * punch, base.pos[2] + (tz - base.pos[2]) * punch];
  return { ...base, pos };
};
