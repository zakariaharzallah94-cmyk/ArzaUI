import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';
import { PALETTES } from './theme';

/*
 * « L'effet de halo » — première vidéo du style « studio premium » (palette Indigo Pop).
 * Dans un studio indigo : A sourit, sûr de lui ; on lui prête toutes les qualités (cartes), une auréole dorée
 * lui tombe sur la tête, tout devient doré. B donne la même réponse (2 + 2 = 4), sans le sourire : on doute.
 * L'auréole s'envole : même réponse, même note. Fin : « Et toi ? » + 2 boutons + bannière + jauge.
 *
 * Horloge d'animation 0–750 ; src/voice.json (align-dyn.py) la cale sur la voix : warp().
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const P = PALETTES.indigo;
export const GOLD = '#ffd84d';

export const KEY = {
  card1: 30, //      « intelligent » : première carte
  dots: 62, //       « rien dit » : bulle vide « … »
  smile: 98, //      grand sourire + éclat
  pose: 128, //      « l'assurance » : mains sur les hanches
  halo: 160, //      l'auréole tombe (posée sur « auréole »)
  card2: 228, //     « honnête »
  card3: 246, //     « compétent »
  gold: 268, //      « doré » : tout le studio devient doré
  cardsOut: 298, //  les cartes s'en vont
  answerA: 306, //   même réponse : A
  checkA: 314,
  bPop: 333, //      B arrive
  answerB: 340,
  doubt: 372, //     « tu doutes » : point d'interrogation
  aura: 410, //      l'or déteint sur A
  wave: 470, //      « tout le reste »
  lift: 508, //      l'auréole s'envole
  equal: 560, //     « qu'est-ce que je sais vraiment ? » : même réponse, même note
  cta: 606,
};

export const A_POS: [number, number, number] = [-0.4, 0, 0];
export const B_POS: [number, number, number] = [0.42, 0, 0.05];
const AX = A_POS[0];
const BX = B_POS[0];

export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
export const lerp = (frame: number, input: number[], output: number[], easing: ((t: number) => number) | null = EASE): number =>
  interpolate(frame, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing ?? undefined });
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number =>
  Math.min(lerp(frame, [a, b], [0, 1]), lerp(frame, [c, d], [1, 0]));
/** Ressort amorti (damping 200) qui démarre à « at ». */
export const springAt = (frame: number, at: number, frames = 22) => spring({ frame: frame - at, fps: FPS, config: { damping: 200 }, durationInFrames: frames });
/** Ressort avec un léger rebond (apparitions « pop » du motion design). */
export const popAt = (frame: number, at: number, frames = 16) => spring({ frame: frame - at, fps: FPS, config: { damping: 12, stiffness: 170, mass: 0.6 }, durationInFrames: frames });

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

/* Moments « dorés » : le studio entier (« tout devient doré »), puis A seul (l'or déteint). */
export const studioGold = (f: number) => window01(f, KEY.gold - 4, KEY.gold + 10, KEY.cardsOut, KEY.answerA + 4);
export const auraGold = (f: number, delay = 0) => lerp(f, [KEY.aura + delay, KEY.aura + 30 + delay], [0, 1]) * (1 - lerp(f, [KEY.lift + 6, KEY.lift + 34], [0, 1]));
/** Auréole : 0 = absente, 1 = posée sur la tête ; elle s'envole à KEY.lift. */
export const haloIn = (f: number) => springAt(f, KEY.halo, 14);
export const haloLift = (f: number) => lerp(f, [KEY.lift, KEY.lift + 36], [0, 1], Easing.bezier(0.5, 0, 0.75, 0));
export const bScale = (f: number) => popAt(f, KEY.bPop, 18);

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
export const CTA_FROM = S.c7.from;
const chunkAt = (sid: string, needle: string) => CHUNKS.find((c) => c.sentence === sid && c.text.toLowerCase().includes(needle))?.from ?? S[sid].from;

/** Découpage (frames vidéo) : un plan par groupe de mots, une coupe à chaque phrase. */
export type ShotId =
  | 'hookA'
  | 'cardA'
  | 'silent'
  | 'smile'
  | 'pose'
  | 'haloDrop'
  | 'cards1'
  | 'cards3'
  | 'golden'
  | 'answerA'
  | 'answerB'
  | 'doubtB'
  | 'twoShot'
  | 'goldWave'
  | 'wideGold'
  | 'haloLift'
  | 'equal'
  | 'cta'
  | 'cta2'
  | 'cta3';
export const SHOTS: { from: number; id: ShotId }[] = [
  { from: 0, id: 'hookA' },
  { from: chunkAt('c1', 'intelligent'), id: 'cardA' },
  { from: chunkAt('c1', 'encore'), id: 'silent' },
  { from: S.c2.from, id: 'smile' },
  { from: chunkAt('c2', 'assurance'), id: 'pose' },
  { from: chunkAt('c2', 'colle'), id: 'haloDrop' },
  { from: S.c3.from, id: 'cards1' },
  { from: chunkAt('c3', 'comp'), id: 'cards3' },
  { from: chunkAt('c3', 'dor'), id: 'golden' },
  { from: S.c4.from, id: 'answerA' },
  { from: chunkAt('c4', 'sans'), id: 'answerB' },
  { from: chunkAt('c4', 'et l'), id: 'doubtB' },
  { from: S.c5.from, id: 'twoShot' },
  { from: chunkAt('c5', 'seule'), id: 'goldWave' },
  { from: chunkAt('c5', 'sur'), id: 'wideGold' },
  { from: S.c6.from, id: 'haloLift' },
  { from: chunkAt('c6', "qu'est"), id: 'equal' },
  { from: S.c7.from, id: 'cta' },
  { from: S.c7.from + 66, id: 'cta2' },
  { from: S.c7.from + 128, id: 'cta3' },
];
export const CUTS: number[] = SHOTS.map((s) => s.from);
export const shotAt = (vf: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (SHOTS[k].from <= vf) i = k;
  return { i, id: SHOTS[i].id, t: vf - SHOTS[i].from, len: (SHOTS[i + 1]?.from ?? VIDEO_DURATION) - SHOTS[i].from };
};

/* -------------------------------------------------------------------------- */
/*  Caméra                                                                      */
/* -------------------------------------------------------------------------- */

export type Cam = { pos: Vec3; target: Vec3; focus: Vec3; fov: number; range?: number };
const A_HEAD: Vec3 = [A_POS[0], 1.64, 0.02];
const B_HEAD: Vec3 = [B_POS[0], 1.62, 0.07];
const orbit = (c: Vec3, r: number, az: number, h: number): Vec3 => [c[0] + Math.sin(az) * r, h, c[2] + Math.cos(az) * r];

const shotCam = (id: ShotId, t: number, len: number): Cam => {
  const u = Math.min(t / Math.max(len, 1), 1);
  switch (id) {
    case 'hookA': // plan taille, A souriant ; de la place à droite pour la carte
      return { pos: mix3([AX + 0.12, 1.58, 2.35], [AX + 0.1, 1.57, 2.2], u), target: [AX, 1.56, 0], focus: A_HEAD, fov: 40, range: 1.2 };
    case 'cardA': // trois quarts depuis la droite : la carte et son visage
      return { pos: mix3([AX + 0.85, 1.76, 2.6], [AX + 0.82, 1.74, 2.42], u), target: [AX + 0.2, 1.68, 0], focus: A_HEAD, fov: 38, range: 1 };
    case 'silent': // plan rapproché : il n'a rien dit (bulle vide)
      return { pos: mix3([AX + 0.12, 1.72, 2.55], [AX + 0.12, 1.72, 2.38], u), target: [AX + 0.12, 1.72, 0], focus: A_HEAD, fov: 36, range: 0.8 };
    case 'smile': // gros plan : le sourire
      return { pos: mix3([AX + 0.04, 1.62, 1.8], [AX + 0.04, 1.62, 1.72], u), target: [AX, 1.68, 0], focus: A_HEAD, fov: 34, range: 0.5 };
    case 'pose': // contre-plongée, plan en pied : l'assurance
      return { pos: mix3([AX + 0.3, 0.55, 2.95], [AX + 0.34, 0.6, 2.75], u), target: [AX + 0.05, 1.3, 0], focus: A_HEAD, fov: 44, range: 1.5 };
    case 'haloDrop': // l'auréole tombe sur sa tête
      return { pos: mix3([AX - 0.35, 1.9, 2.45], [AX - 0.3, 1.88, 2.3], u), target: [AX + 0.05, 1.82, 0], focus: A_HEAD, fov: 40, range: 1 };
    case 'cards1': {
      // orbite lente autour de lui, les cartes à côté
      const az = mixN(0.45, 0.28, u);
      return { pos: orbit([AX, 0, 0], 3.0, az, 1.7), target: [AX + 0.2, 1.68, 0], focus: A_HEAD, fov: 40, range: 1.2 };
    }
    case 'cards3':
      return { pos: mix3([AX + 0.45, 1.62, 2.75], [AX + 0.43, 1.62, 2.6], u), target: [AX + 0.25, 1.68, 0], focus: A_HEAD, fov: 40, range: 1.2 };
    case 'golden': // plan large : tout le studio devient doré
      return { pos: mix3([AX + 0.05, 1.45, 3.2], [AX + 0.05, 1.45, 3.05], u), target: [AX + 0.15, 1.42, 0], focus: A_HEAD, fov: 44, range: 2 };
    case 'answerA': // même réponse : A (bulle « 2 + 2 = 4 », coche dorée)
      return { pos: mix3([AX + 0.19, 1.7, 2.65], [AX + 0.19, 1.7, 2.5], u), target: [AX + 0.19, 1.72, 0], focus: A_HEAD, fov: 40, range: 1 };
    case 'answerB': // … B, sans le sourire
      return { pos: mix3([BX + 0.2, 1.66, 2.6], [BX + 0.2, 1.66, 2.45], u), target: [BX + 0.2, 1.68, 0.05], focus: B_HEAD, fov: 40, range: 1 };
    case 'doubtB': // plan rapproché sur B : on doute
      return { pos: mix3([BX + 0.05, 1.68, 2.2], [BX + 0.05, 1.68, 2.05], u), target: [BX + 0.07, 1.68, 0.05], focus: B_HEAD, fov: 36, range: 0.8 };
    case 'twoShot': // plan large : les deux, côte à côte
      return { pos: mix3([0.01, 1.48, 3.75], [0.01, 1.47, 3.55], u), target: [0.01, 1.38, 0], focus: [0, 1.5, 0], fov: 44, range: 2.5 };
    case 'goldWave': // l'or déteint sur A
      return { pos: mix3([AX - 0.55, 1.52, 2.75], [AX - 0.5, 1.5, 2.6], u), target: [AX, 1.7, 0], focus: A_HEAD, fov: 42, range: 1.4 };
    case 'wideGold': // plongée large : A doré, B normal
      return { pos: mix3([0.45, 2.85, 3.85], [0.4, 2.75, 3.65], u), target: [0.02, 1.25, 0], focus: [0, 1.4, 0], fov: 44, range: 3 };
    case 'haloLift': // contre-plongée : l'auréole s'envole
      return { pos: mix3([AX + 0.15, 1.25, 2.05], [AX + 0.14, 1.27, 1.95], u), target: [AX, 1.9, 0], focus: A_HEAD, fov: 42, range: 1.2 };
    case 'equal': // même réponse, même note
      return { pos: mix3([0.01, 1.5, 4.0], [0.01, 1.49, 3.85], u), target: [0.01, 1.42, 0], focus: [0, 1.5, 0], fov: 44, range: 2.2 };
    case 'cta':
    case 'cta2':
    case 'cta3': {
      // Trois angles différents (orbite ±0,25 rad, hauteur 1,45 / 1,9 / 1,6), même distance.
      const az = id === 'cta' ? mixN(0.25, 0.2, u) : id === 'cta2' ? mixN(-0.25, -0.3, u) : mixN(0.03, -0.03, u);
      const h = id === 'cta' ? 1.45 : id === 'cta2' ? 1.9 : 1.6;
      return { pos: orbit([0.01, 0, 0], 3.7, az, h), target: [0.01, 1.5, 0], focus: [0, 1.55, 0], fov: 44, range: 2.2 };
    }
  }
};

/** Caméra en temps vidéo : petit « snap » d'entrée de plan et coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): Cam => {
  const { id, t, len } = shotAt(videoFrame);
  const base = shotCam(id, t, len);
  const soft = ['silent', 'answerA', 'answerB', 'doubtB', 'equal', 'cta', 'cta2', 'cta3', 'cards1', 'cards3', 'cardA', 'golden'].includes(id) ? 0.2 : 1;
  let punch = 0;
  for (const p of PUNCHES) {
    const d = videoFrame - p;
    if (d >= 0 && d < 16) punch += 0.035 * Math.sin(Math.min(d / 4, 1) * Math.PI * 0.5) * Math.exp(-Math.max(d - 4, 0) / 5);
  }
  const snap = videoFrame === 0 ? 0 : 0.03 * Math.exp(-t / 4);
  const k = (punch + snap) * soft;
  const [tx, ty, tz] = base.target;
  const pos: Vec3 = [base.pos[0] + (tx - base.pos[0]) * k, base.pos[1] + (ty - base.pos[1]) * k, base.pos[2] + (tz - base.pos[2]) * k];
  return { ...base, pos };
};

/**
 * Projette un point 3D à l'écran (pixels) pour la caméra de la frame vidéo : les éléments 2D du motion design
 * (cartes, bulles, pastilles) suivent ainsi les personnages. depth = distance à la caméra (pour l'échelle).
 */
export const project = (p: Vec3, videoFrame: number): { x: number; y: number; depth: number; visible: boolean } => {
  const { pos, target, fov } = cameraVideo(videoFrame);
  const f = [target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]];
  const fl = Math.hypot(f[0], f[1], f[2]);
  const fw = [f[0] / fl, f[1] / fl, f[2] / fl];
  // droite = avant × haut(0,1,0) ; haut = droite × avant
  let r = [-fw[2], 0, fw[0]];
  const rl = Math.hypot(r[0], r[2]) || 1;
  r = [r[0] / rl, 0, r[2] / rl];
  const up = [r[1] * fw[2] - r[2] * fw[1], r[2] * fw[0] - r[0] * fw[2], r[0] * fw[1] - r[1] * fw[0]];
  const d = [p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]];
  const xc = d[0] * r[0] + d[1] * r[1] + d[2] * r[2];
  const yc = d[0] * up[0] + d[1] * up[1] + d[2] * up[2];
  const zc = d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2];
  const ty = Math.tan(((fov * Math.PI) / 180) / 2);
  const tx = ty * (WIDTH / HEIGHT);
  const xn = xc / (zc * tx);
  const yn = yc / (zc * ty);
  return { x: (xn * 0.5 + 0.5) * WIDTH, y: (0.5 - yn * 0.5) * HEIGHT, depth: zc, visible: zc > 0.1 };
};
