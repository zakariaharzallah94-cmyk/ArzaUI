import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';

/*
 * « Coûts irrécupérables » — court-métrage 3D, 25 s.
 * La nuit, dans un parc d'attractions abandonné : il monte en courant un escalator qui descend,
 * un ticket déchiré à la main. Plus il court, plus il s'enfonce. Silence, « ding » : une sortie éclairée
 * d'une lumière chaude était juste à côté. Il lâche le ticket et passe de l'autre côté.
 *
 * L'animation est écrite sur une horloge 0–750 (intro 0–30, plan 1 30–200, plan 2 200–420,
 * plan 3 420–560, plan 4 560–750) ; src/voice.json (align-dyn.py) la cale sur la voix : warp().
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

export const PLAN = {
  intro: { from: 0, to: 30 },
  p1: { from: 30, to: 200 }, //  il monte l'escalator qui descend
  p2: { from: 200, to: 420 }, // la panique : il s'enfonce
  p3: { from: 420, to: 560 }, // silence, ding : la sortie juste à côté
  p4: { from: 560, to: 750 }, // il lâche prise et passe de l'autre côté
};

export const KEY = {
  grab: 296, //     la main droite agrippe la rampe
  freeze: 420, //   il s'arrête, à bout de souffle
  ding: 438, //     la sortie s'allume
  gate: 446, //     le portillon s'ouvre
  look: 452, //     il tourne la tête vers la sortie
  release: 560, //  il lâche la rampe
  drop: 566, //     il lâche le ticket
  turn: 600, //     il se tourne vers la sortie
  walk: 612, //     il passe le portillon
  arrive: 668, //   arrivé sur le palier, dans la lumière chaude
  banner: 652, //   la bannière
};

/* Identité ARZA. */
export const BG = '#0D0D0D';
export const BRAND_RED = '#FF2B2B';
export const CYAN = '#29E6FF';
export const WARM = '#ffb36b';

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
/*  L'escalator (il monte vers −z)                                              */
/* -------------------------------------------------------------------------- */

export const THETA = Math.PI / 6; // 30°
export const SIN = Math.sin(THETA);
export const COS = Math.cos(THETA);
export const ESC_L = 7.2; //            longueur de la pente
export const RUN = 0.4; //              profondeur d'une marche
export const RISE = RUN * Math.tan(THETA);
export const STEP_L = RUN / COS; //     pas le long de la pente
export const ESC_W = 1.0; //            largeur des marches
export const SIDE_X = 0.62; //          flancs (balustrades)
/** Vitesse de l'escalator (m le long de la pente par frame d'animation). */
export const ESC_SPEED = 0.017;
/** Point de la pente à l'abscisse s (nez des marches). */
export const slope = (s: number): Vec3 => [0, s * SIN, -s * COS];
/** Décalage des marches (elles descendent en continu). */
export const stepOffset = (f: number) => (f * ESC_SPEED) / STEP_L;

/** Position du héros le long de la pente : il court sur place, puis s'enfonce, puis il est emporté. */
export const S_GATE = 1.45;
export const heroS = (f: number) => {
  if (f < KEY.freeze) return lerp(f, [PLAN.p2.from, 300, KEY.freeze], [2.55, 2.25, 1.85], null);
  // Il s'arrête de courir : l'escalator l'emporte, puis il tient sa place en montant lentement.
  return lerp(f, [KEY.freeze, KEY.freeze + 22], [1.85, S_GATE]);
};
/** Palier de la sortie (côté +x), à hauteur de la marche du portillon. */
export const GATE_Z = slope(S_GATE)[2];
export const PLAT_Y = S_GATE * SIN + RISE / 2;
export const DOOR_X = 5.9;
/** Arrivée du héros sur le palier (plan 4). */
export const ARRIVE_X = 2.1;

/** Course : période d'une foulée (frames), de plus en plus rapide. */
export const strideT = (f: number) => lerp(f, [PLAN.p1.from, PLAN.p2.from, 330, KEY.freeze], [24, 20, 13, 11], null);
/** Phase de course (radians), intégrée frame par frame pour rester continue. */
export const runPhase = (f: number) => {
  let ph = 0;
  const end = Math.min(f, KEY.freeze);
  for (let k = 0; k < end; k++) ph += (2 * Math.PI) / strideT(k);
  if (f > end) ph += (f - end) * (2 * Math.PI) * 0.035 * lerp(f, [KEY.freeze, KEY.freeze + 30], [0, 1]);
  return ph;
};
/** Intensité de la course (1 = il court, 0 = il marche lentement). */
export const running = (f: number) => (f < KEY.freeze ? 1 : 1 - springAt(f, KEY.freeze, 10));
/** Panique (0 → 1 pendant le plan 2), retombe au silence. */
export const panic = (f: number) => lerp(f, [PLAN.p2.from, 300, 400], [0.1, 0.7, 1]) * (1 - springAt(f, KEY.freeze, 20));
/** Lumière chaude de la sortie (0 → 1 au « ding »). */
export const exitLight = (f: number) => lerp(f, [KEY.ding, KEY.ding + 16], [0, 1]);
/** Le portillon s'ouvre (0 → 1). */
export const gateOpen = (f: number) => springAt(f, KEY.gate, 26);

/* Plan 4 : il se tourne et passe sur le palier. */
export const heroPlacement = (f: number): { pos: Vec3; rotY: number } => {
  const s = heroS(f);
  const on = slope(s);
  const y = on[1] + RISE / 2;
  if (f < KEY.turn) return { pos: [0, y, on[2]], rotY: Math.PI };
  const turn = springAt(f, KEY.turn, 14);
  const walk = lerp(f, [KEY.walk, KEY.arrive], [0, 1], Easing.bezier(0.4, 0, 0.3, 1));
  return { pos: [walk * ARRIVE_X, y, on[2]], rotY: mixN(Math.PI, Math.PI / 2, turn) };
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

/** Découpage (frames vidéo) : un plan par groupe de mots, une coupe à chaque phrase. */
export type ShotId =
  | 'intro'
  | 'wideFront'
  | 'ticket'
  | 'sideRun'
  | 'feet'
  | 'highWide'
  | 'backTrack'
  | 'sink'
  | 'faceClose'
  | 'orbitWide'
  | 'macroHand'
  | 'faceFront'
  | 'behindLow'
  | 'still'
  | 'reveal'
  | 'overShoulder'
  | 'faceWarm'
  | 'drop'
  | 'stepOut'
  | 'cta'
  | 'cta2';
export const SHOTS: { from: number; id: ShotId }[] = [
  { from: 0, id: 'intro' },
  { from: S.c2.from, id: 'wideFront' },
  { from: chunkAt('c2', 'investi'), id: 'ticket' },
  { from: chunkAt('c2', 'alors'), id: 'sideRun' },
  { from: S.c3.from, id: 'feet' },
  { from: chunkAt('c3', 'puises'), id: 'highWide' },
  { from: S.c4.from, id: 'backTrack' },
  { from: chunkAt('c4', 'mais'), id: 'sink' },
  { from: S.c5.from, id: 'faceClose' },
  { from: chunkAt('c5', 'des'), id: 'orbitWide' },
  { from: S.c6.from, id: 'macroHand' },
  { from: chunkAt('c6', 'enfoncer'), id: 'faceFront' },
  { from: chunkAt('c6', 'admettre'), id: 'behindLow' },
  { from: S.c6.to, id: 'still' },
  { from: S.c7.from, id: 'reveal' },
  { from: chunkAt('c7', 'sortie'), id: 'overShoulder' },
  { from: chunkAt('c7', 'juste'), id: 'faceWarm' },
  { from: S.c8.from, id: 'drop' },
  { from: S.c9.from, id: 'stepOut' },
  { from: chunkAt('c9', 'che'), id: 'cta' },
  { from: chunkAt('c9', 'che') + 50, id: 'cta2' },
];
export const CUTS: number[] = SHOTS.map((s) => s.from);
export const shotAt = (vf: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (SHOTS[k].from <= vf) i = k;
  return { i, id: SHOTS[i].id, t: vf - SHOTS[i].from, len: (SHOTS[i + 1]?.from ?? VIDEO_DURATION) - SHOTS[i].from };
};
/** Début vidéo de chaque plan du brief. */
export const PLAN_VIDEO = { p1: S.c2.from, p2: S.c4.from, p3: S.c6.to, p4: S.c8.from };

/* -------------------------------------------------------------------------- */
/*  Caméra                                                                      */
/* -------------------------------------------------------------------------- */

type Cam = { pos: Vec3; target: Vec3; focus: Vec3; fov: number; range?: number; bokeh?: number };

/** Tête, main gauche (ticket) et main droite (rampe) du héros, en repère monde. */
export const heroHead = (f: number): Vec3 => {
  const { pos, rotY } = heroPlacement(f);
  const fwd = 0.18 * running(f);
  return [pos[0] + Math.sin(rotY) * fwd, pos[1] + 1.66, pos[2] + Math.cos(rotY) * fwd];
};
const orbit = (c: Vec3, r: number, az: number, h: number): Vec3 => [c[0] + Math.sin(az) * r, h, c[2] + Math.cos(az) * r];

const shotCam = (id: ShotId, t: number, len: number, f: number): Cam => {
  const u = Math.min(t / Math.max(len, 1), 1);
  const head = heroHead(f);
  const { pos: hp } = heroPlacement(f);
  const chest: Vec3 = [hp[0], hp[1] + 1.25, hp[2]];
  switch (id) {
    case 'intro':
      return { pos: [0, 2, 6], target: [0, 1.5, 0], focus: [0, 1.5, 0], fov: 40 };
    case 'wideFront': {
      // Plan d'ensemble, en contre-plongée depuis le bas : l'escalator immense, lui au milieu, l'enseigne en haut.
      const c = slope(heroS(f) + 2.6);
      return { pos: mix3([0.8, c[1] + 1.55, c[2]], [0.65, c[1] + 1.45, c[2] + 0.15], u), target: [0, hp[1] + 1.45, hp[2] + 0.5], focus: head, fov: 50, range: 2.2 };
    }
    case 'ticket': {
      // Insert : la main gauche qui serre le ticket déchiré.
      const hand: Vec3 = [hp[0] + 0.24, hp[1] + 1.08, hp[2] - 0.16];
      return { pos: mix3([hand[0] + 0.78, hand[1] + 0.22, hand[2] - 0.72], [hand[0] + 0.72, hand[1] + 0.2, hand[2] - 0.66], u), target: [hand[0], hand[1] + 0.05, hand[2] + 0.05], focus: hand, fov: 36, range: 0.5 };
    }
    case 'sideRun':
      // De profil, à travers la vitre de la balustrade : il court, les marches défilent vers le bas.
      return { pos: mix3([2.7, hp[1] + 1.15, hp[2] + 0.2], [2.55, hp[1] + 1.1, hp[2] + 0.05], u), target: [0, hp[1] + 0.95, hp[2] - 0.1], focus: chest, fov: 46, range: 1.6 };
    case 'feet':
      // Au ras des marches : ses pieds, les marches qui descendent.
      return { pos: mix3([0.35, hp[1] + 0.34, hp[2] + 1.15], [0.3, hp[1] + 0.32, hp[2] + 1.0], u), target: [0, hp[1] + 0.3, hp[2] - 0.15], focus: [0, hp[1] + 0.2, hp[2]], fov: 48, range: 0.8 };
    case 'highWide':
      // Plongée, très large : il est minuscule dans le parc abandonné.
      return { pos: mix3([-4.6, 7.2, 3.2], [-4.3, 7.0, 2.9], u), target: [0.2, 1.2, -1.6], focus: chest, fov: 46, range: 6 };
    case 'backTrack': {
      // Travelling arrière : la caméra recule devant lui (en haut de la pente), son visage paniqué.
      const back = mixN(1.25, 2.15, u);
      const cs = heroS(f) + back;
      const p = slope(cs);
      return { pos: [0.18, p[1] + 1.55, p[2]], target: [0, head[1] - 0.12, head[2]], focus: head, fov: 42, range: 1.2 };
    }
    case 'sink':
      // De côté, plus bas : il recule malgré lui par rapport à la balustrade.
      return { pos: mix3([-2.7, hp[1] + 1.15, hp[2] - 0.7], [-2.6, hp[1] + 1.1, hp[2] - 0.55], u), target: [0, hp[1] + 1.05, hp[2] + 0.1], focus: chest, fov: 48, range: 1.5 };
    case 'faceClose': {
      // Gros plan : sueur, lumière rouge de l'enseigne.
      const c = slope(heroS(f) + 1.55);
      return { pos: [0.28, c[1] + 1.3, c[2]], target: [head[0], head[1] + 0.02, head[2]], focus: head, fov: 36, range: 0.5 };
    }
    case 'orbitWide': {
      // Orbite lente de trois quarts : l'escalator, l'enseigne « ENCORE UN TOUR ».
      const az = mixN(-0.5, -0.32, u);
      return { pos: orbit([0, 0, hp[2]], 5.0, az, hp[1] + 2.4), target: [0.3, hp[1] + 1.9, hp[2] - 2.8], focus: chest, fov: 50, range: 3 };
    }
    case 'macroHand': {
      // Macro : la main droite crispée sur la rampe en caoutchouc qui glisse.
      const hand: Vec3 = [-0.56, hp[1] + 1.02, hp[2] - 0.06];
      return { pos: mix3([hand[0] - 0.95, hand[1] + 0.3, hand[2] - 0.55], [hand[0] - 0.9, hand[1] + 0.28, hand[2] - 0.5], u), target: [hand[0] + 0.05, hand[1] + 0.02, hand[2]], focus: hand, fov: 34, range: 0.45 };
    }
    case 'faceFront': {
      const c = slope(heroS(f) + 2.0);
      return { pos: [-0.45, c[1] + 1.25, c[2]], target: [head[0], head[1] + 0.08, head[2]], focus: head, fov: 40, range: 0.8 };
    }
    case 'behindLow':
      // Depuis le bas, derrière lui : la pente interminable devant lui.
      return { pos: mix3([0.15, hp[1] + 0.75, hp[2] + 2.0], [0.12, hp[1] + 0.72, hp[2] + 1.8], u), target: [0, hp[1] + 1.8, hp[2] - 3.0], focus: chest, fov: 50, range: 2.5 };
    case 'still':
      // Silence : de profil, il s'arrête, essoufflé ; la sortie encore dans le noir.
      return { pos: [3.6, PLAT_Y + 1.45, GATE_Z + 1.2], target: [0.4, PLAT_Y + 1.1, GATE_Z - 0.2], focus: chest, fov: 46, range: 1.6 };
    case 'reveal':
      // La sortie s'allume : plan large côté palier, la lumière chaude, le portillon qui s'ouvre.
      // Plongée dans son dos, le long du palier : lui en bas, le portillon qui s'ouvre, la porte éclairée en haut.
      return { pos: mix3([-1.35, hp[1] + 3.2, GATE_Z + 0.4], [-1.2, hp[1] + 3.0, GATE_Z + 0.35], u), target: [2.7, PLAT_Y + 0.45, GATE_Z], focus: [1.2, PLAT_Y + 0.6, GATE_Z], fov: 50, range: 3.5 };
    case 'overShoulder':
      // Contre-plongée depuis le palier : lui, encadré par le portillon ouvert, dans la lumière chaude.
      return { pos: mix3([1.75, PLAT_Y + 0.5, GATE_Z - 1.1], [1.65, PLAT_Y + 0.52, GATE_Z - 1.0], u), target: [0.05, PLAT_Y + 1.3, GATE_Z + 0.05], focus: chest, fov: 48, range: 1.5 };
    case 'faceWarm':
      // Son visage éclairé par la lumière chaude : il comprend.
      return { pos: [head[0] + 0.85, head[1] + 0.02, head[2] - 0.72], target: [head[0], head[1] + 0.02, head[2]], focus: head, fov: 38, range: 0.6 };
    case 'drop': {
      // La main gauche s'ouvre : le ticket tombe sur les marches et repart vers le bas.
      const hand: Vec3 = [hp[0] + 0.24, hp[1] + 1.0, hp[2] - 0.16];
      return { pos: mix3([1.55, hp[1] + 1.6, hp[2] + 0.75], [1.5, hp[1] + 1.56, hp[2] + 0.8], u), target: [0.2, hp[1] + 0.62, hp[2] - 0.05], focus: [hand[0], hand[1] - 0.3, hand[2] + 0.05], fov: 40, range: 1.0 };
    }
    case 'stepOut':
      // Il passe le portillon : plan moyen depuis le palier.
      return { pos: mix3([3.4, PLAT_Y + 1.5, GATE_Z - 1.6], [3.3, PLAT_Y + 1.48, GATE_Z - 1.4], u), target: [0.9, PLAT_Y + 1.05, GATE_Z], focus: chest, fov: 46, range: 1.6 };
    case 'cta':
    case 'cta2': {
      // Fin : face à lui, dans la lumière chaude ; derrière lui, l'escalator rouge qu'il a quitté.
      const az = id === 'cta' ? mixN(1.32, 1.4, u) : mixN(1.75, 1.82, u);
      return { pos: orbit([ARRIVE_X, 0, GATE_Z], 3.3, az, PLAT_Y + 1.55), target: [ARRIVE_X, PLAT_Y + 1.25, GATE_Z], focus: [ARRIVE_X, PLAT_Y + 1.5, GATE_Z], fov: 44, range: 1.4 };
    }
  }
};

/** Caméra en temps vidéo, avec un petit « snap » d'entrée de plan et des coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): Cam => {
  const { id, t, len } = shotAt(videoFrame);
  const base = shotCam(id, t, len, warp(videoFrame));
  const soft = id === 'cta' || id === 'cta2' || id === 'ticket' || id === 'macroHand' || id === 'drop' ? 0.2 : 1;
  let punch = 0;
  for (const p of PUNCHES) {
    const d = videoFrame - p;
    if (d >= 0 && d < 16) punch += 0.035 * Math.sin(Math.min(d / 4, 1) * Math.PI * 0.5) * Math.exp(-Math.max(d - 4, 0) / 5);
  }
  const snap = id === 'intro' ? 0 : 0.03 * Math.exp(-t / 4);
  const k = (punch + snap) * soft;
  const [tx, ty, tz] = base.target;
  const pos: Vec3 = [base.pos[0] + (tx - base.pos[0]) * k, base.pos[1] + (ty - base.pos[1]) * k, base.pos[2] + (tz - base.pos[2]) * k];
  return { ...base, pos };
};
