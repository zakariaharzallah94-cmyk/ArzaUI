import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';
import { PALETTES } from './theme';

/*
 * « L'effet Zeigarnik » — style « studio premium » (Indigo Pop).
 * Le café : un serveur retient les commandes sans rien noter (anneaux ouverts = boucles pas fermées) ; le client
 * paie, les anneaux se ferment et éclatent : il a tout oublié. La nuit : tes tâches pas finies tournent en boucle
 * au-dessus de toi. L'astuce : écrire la prochaine étape ; les anneaux se posent, l'aube, il s'endort.
 * Fin : « Et toi ? » + 2 boutons + bannière + jauge.
 *
 * Horloge d'animation 0–750 ; src/voice.json (align-dyn.py) la cale sur la voix : warp().
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const P = PALETTES.indigo;

export const KEY = {
  list: 0, //       « deux cafés » : la liste des commandes apparaît (anneaux ouverts + étiquettes)
  croissant: 22,
  jus: 38,
  proud: 48, //     « il retient tout » : fier, plateau levé
  tap: 62, //       « sans rien noter » : l'index sur la tempe
  pay: 96, //       « le client paie » : la carte
  close: 100, //    les boucles se ferment (ding), puis le tampon « PAYÉ »
  poof: 150, //     « pouf » : elles éclatent
  blank: 172, //    « tout oublié » : tête vide
  zeig: 214, //     « effet Zeigarnik » : une boucle fermée, une ouverte
  done: 226, //     la boucle « fini » se ferme…
  fini: 248, //     … « pas fini » : l'ouverte reste et tourne
  open: 266, //     « reste ouvert »
  night: 305, //    la nuit : couché, yeux ouverts
  task1: 326, //    « tes révisions »
  task2: 346, //    « ce message »
  task3: 364, //    « ce dossier »
  loop: 388, //     « tournent en boucle » : de plus en plus vite
  astuce: 436, //   « l'astuce »
  write: 452, //    « note » : il écrit sur le bloc-notes
  quoi: 486, //     « quoi »
  quand: 502, //    « quand »
  release: 552, //  « c'est prévu » : les boucles se posent et se ferment, l'aube
  sleep: 578, //    « dormir »
  cta: 606,
};

/* Décors (le café, la chambre, la fin). */
export const A_CAFE: [number, number, number] = [-0.36, 0, 0];
export const B_CAFE: [number, number, number] = [0.74, 0, -0.1];
export const TABLE: [number, number, number] = [0.44, 0, -0.34];
/** La nuit, assis dans son lit (dos aux oreillers, jambes sous la couette). */
export const BED_SIT: [number, number, number] = [0, -0.26, -0.62];
export const SIT_LEAN = -0.12;
/** Couché pour s'endormir : groupe tourné de −90° autour de x (la tête vers −z, le visage vers le haut). */
export const BED_LIE: [number, number, number] = [0, 0.78, 0.9];
export const A_CTA: [number, number, number] = [0, 0, 0];
const A_HEAD: Vec3 = [A_CAFE[0], 1.64, 0.02];
const SIT_HEAD: Vec3 = [0, 1.37, -0.72];
const LIE_HEAD: Vec3 = [0, 0.8, -0.74];
const B_HEAD: Vec3 = [B_CAFE[0], 1.62, -0.08];
const CTA_HEAD: Vec3 = [0, 1.64, 0.02];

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

/* -------------------------------------------------------------------------- */
/*  Version TikTok « dynamique » : la voix donne le tempo                       */
/* -------------------------------------------------------------------------- */

export const VIDEO_DURATION: number = voice.duration;
export const CHUNKS: { from: number; to: number; text: string; kind: string; sentence: string; kw?: number }[] = voice.chunks;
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

/** Décor visible (change pile sur les coupes de début de phrase). */
export const setAt = (vf: number): 'cafe' | 'bed' | 'cta' => (vf < S.c4.from ? 'cafe' : vf < S.c7.from ? 'bed' : 'cta');
/** Nuit (0..1) : dans la chambre ; aube (0..1) : quand il a écrit la prochaine étape. */
export const nightAt = (vf: number) => (setAt(vf) === 'bed' ? 1 : 0);
export const dawnAt = (vf: number) => (setAt(vf) === 'bed' ? lerp(warp(vf), [KEY.release, KEY.release + 26], [0, 1]) : 0);

/* -------------------------------------------------------------------------- */
/*  Les anneaux (une tâche pas finie = une boucle ouverte)                      */
/* -------------------------------------------------------------------------- */

export type Ring = {
  id: string;
  set: 'cafe' | 'bed' | 'cta';
  label: string;
  color: string;
  size: number;
  base: Vec3;
  inAt: number;
  closeAt?: number;
  burstAt?: number;
  /** Anneaux de la nuit : rang sur l'orbite au-dessus de lui. */
  orbit?: number;
};
const YEL = '#ffd84d';
const MINT = '#5ff2c8';
const PINK = '#ff7ab6';
const LIST_X = A_CAFE[0] + 0.42;
export const RINGS: Ring[] = [
  // Le café : la liste des commandes, à droite de sa tête.
  { id: 'o1', set: 'cafe', label: '2 CAFÉS', color: YEL, size: 0.075, base: [LIST_X, 1.82, 0.12], inAt: KEY.list, closeAt: KEY.close, burstAt: KEY.poof },
  { id: 'o2', set: 'cafe', label: '1 CROISSANT', color: MINT, size: 0.075, base: [LIST_X, 1.65, 0.12], inAt: KEY.croissant, closeAt: KEY.close + 2, burstAt: KEY.poof + 2 },
  { id: 'o3', set: 'cafe', label: '1 JUS', color: PINK, size: 0.075, base: [LIST_X, 1.48, 0.12], inAt: KEY.jus, closeAt: KEY.close + 4, burstAt: KEY.poof + 4 },
  // L'effet : une boucle fermée s'efface, une boucle ouverte reste.
  { id: 'fini', set: 'cafe', label: 'FINI', color: MINT, size: 0.11, base: [A_CAFE[0] + 0.42, 1.92, 0.12], inAt: KEY.zeig - 2, closeAt: KEY.done, burstAt: KEY.done + 16 },
  { id: 'pasfini', set: 'cafe', label: 'PAS FINI', color: PINK, size: 0.11, base: [A_CAFE[0] + 0.4, 1.6, 0.12], inAt: KEY.zeig - 2 },
  // La nuit : ses tâches à lui tournent au-dessus de son visage.
  { id: 't1', set: 'bed', label: '📚 RÉVISIONS', color: YEL, size: 0.085, base: [0, 0, 0], inAt: KEY.task1, orbit: 0 },
  { id: 't2', set: 'bed', label: '💬 CE MESSAGE', color: MINT, size: 0.085, base: [0, 0, 0], inAt: KEY.task2, orbit: 1 },
  { id: 't3', set: 'bed', label: '📁 LE DOSSIER', color: PINK, size: 0.085, base: [0, 0, 0], inAt: KEY.task3, orbit: 2 },
];

/** Orbite des anneaux de la nuit : lente, puis de plus en plus vite (« en boucle »), puis calme quand c'est noté. */
const orbitSpeed = (f: number) => 0.02 + 0.07 * lerp(f, [KEY.loop - 6, KEY.loop + 10], [0, 1]) * (1 - lerp(f, [KEY.quoi, KEY.quand + 14], [0, 1]));
const orbitAngle = (f: number, k: number) => {
  let a = 0;
  for (let x = 0; x < Math.floor(f); x++) a += orbitSpeed(x);
  a += (f - Math.floor(f)) * orbitSpeed(Math.floor(f));
  return k * ((Math.PI * 2) / 3) + a;
};
/** Le bloc-notes qu'il tient au-dessus de lui (repère monde). */
export const PAD_AT: Vec3 = [-0.06, 1.01, -0.2];
const SLOTS: Vec3[] = [
  [0.42, 1.62, -0.6],
  [0.42, 1.44, -0.6],
  [0.42, 1.26, -0.6],
];
export const ringState = (r: Ring, f: number, vf: number) => {
  let s = popAt(f, r.inAt, 14);
  const close = r.closeAt !== undefined ? springAt(f, r.closeAt, 8) : 0;
  const burst = r.burstAt !== undefined ? lerp(f, [r.burstAt, r.burstAt + 10], [0, 1], null) : 0;
  let at: Vec3 = [r.base[0], r.base[1] + 0.025 * Math.sin(f * 0.07 + r.size * 40 + r.base[1] * 9), r.base[2]];
  let closeN = close;
  let go = 0;
  if (r.orbit !== undefined) {
    const k = r.orbit;
    const a = orbitAngle(f, k);
    // Orbite inclinée : devant lui, elle passe AU-DESSUS de sa tête (jamais devant le visage).
    const low = 0.12 * lerp(f, [KEY.astuce, KEY.write], [0, 1]);
    const o: Vec3 = [SIT_HEAD[0] + Math.cos(a) * 0.38, SIT_HEAD[1] + 0.2 - low + 0.22 * Math.sin(a), SIT_HEAD[2] + Math.sin(a) * 0.26];
    const slot: Vec3 = [SLOTS[k][0], SLOTS[k][1] + 0.02 * Math.sin(f * 0.07 + k * 2), SLOTS[k][2]];
    // En colonne tant qu'il les « liste », puis en orbite autour de sa tête.
    go = lerp(f, [KEY.loop - 4 + k * 2, KEY.loop + 10 + k * 2], [0, 1]);
    at = mix3(slot, o, go);
    // Pendant qu'il écrit la prochaine étape, les boucles se calment : plus petites.
    s *= 1 - 0.4 * lerp(f, [KEY.write, KEY.quand + 10], [0, 1]);
    // « C'est prévu » : chaque boucle se ferme sur place, puis s'efface doucement.
    const done = springAt(f, KEY.release + k * 4, 8);
    closeN = Math.max(closeN, done);
    s *= 1 - lerp(f, [KEY.release + 18 + k * 4, KEY.release + 30 + k * 4], [0, 1]);
  }
  const spinSpeed = r.orbit !== undefined ? 0.11 + 0.12 * lerp(f, [KEY.loop - 6, KEY.loop + 10], [0, 1]) * (1 - lerp(f, [KEY.quoi, KEY.quand + 14], [0, 1])) : 0.11;
  void vf;
  const trail = r.orbit !== undefined ? lerp(f, [KEY.loop - 6, KEY.loop + 10], [0, 1]) * (1 - lerp(f, [KEY.quoi, KEY.quand + 14], [0, 1])) : 0;
  return { at, s, close: closeN, burst, spin: -f * spinSpeed * (1 - closeN), go, trail };
};

/* -------------------------------------------------------------------------- */
/*  Découpage (frames vidéo) : un plan par groupe de mots, une coupe à chaque phrase */
/* -------------------------------------------------------------------------- */

export type ShotId =
  | 'hook'
  | 'list'
  | 'proud'
  | 'tap'
  | 'pay'
  | 'poof'
  | 'blank'
  | 'zeig'
  | 'zeigOpen'
  | 'zeigClose'
  | 'nightWide'
  | 'nightMoon'
  | 'nightTask1'
  | 'nightTask2'
  | 'nightTask3'
  | 'loop'
  | 'astuce'
  | 'write'
  | 'writeClose'
  | 'quoi'
  | 'release'
  | 'prevu'
  | 'sleep'
  | 'cta'
  | 'cta2'
  | 'cta3';
export const SHOTS: { from: number; id: ShotId }[] = [
  { from: 0, id: 'hook' },
  { from: chunkAt('c1', 'croissant'), id: 'list' },
  { from: chunkAt('c1', 'retient'), id: 'proud' },
  { from: chunkAt('c1', 'noter'), id: 'tap' },
  { from: S.c2.from, id: 'pay' },
  { from: chunkAt('c2', 'pouf'), id: 'poof' },
  { from: Math.max(chunkAt('c2', 'oubli'), chunkAt('c2', 'pouf') + 22), id: 'blank' },
  { from: S.c3.from, id: 'zeig' },
  { from: chunkAt('c3', "n'est"), id: 'zeigOpen' },
  { from: chunkAt('c3', 'ouvert'), id: 'zeigClose' },
  { from: S.c4.from, id: 'nightWide' },
  { from: chunkAt('c4', 'nuit'), id: 'nightMoon' },
  { from: chunkAt('c4', 'révisions'), id: 'nightTask1' },
  { from: chunkAt('c4', 'message'), id: 'nightTask2' },
  { from: chunkAt('c4', 'dossier'), id: 'nightTask3' },
  { from: chunkAt('c4', 'boucle'), id: 'loop' },
  { from: S.c5.from, id: 'astuce' },
  { from: chunkAt('c5', 'note'), id: 'write' },
  { from: chunkAt('c5', 'étape'), id: 'writeClose' },
  { from: chunkAt('c5', 'quoi'), id: 'quoi' },
  { from: S.c6.from, id: 'release' },
  { from: chunkAt('c6', 'prévu'), id: 'prevu' },
  { from: chunkAt('c6', 'dormir'), id: 'sleep' },
  { from: S.c7.from, id: 'cta' },
  { from: S.c7.from + 42, id: 'cta2' },
  { from: S.c7.from + 84, id: 'cta3' },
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
const orbit = (c: Vec3, r: number, az: number, h: number): Vec3 => [c[0] + Math.sin(az) * r, h, c[2] + Math.cos(az) * r];
const AX = A_CAFE[0];

const shotCam = (id: ShotId, t: number, len: number): Cam => {
  const u = Math.min(t / Math.max(len, 1), 1);
  switch (id) {
    case 'hook': // plan poitrine du serveur, la liste des commandes à droite de sa tête
      return { pos: mix3([AX + 0.17, 1.72, 2.5], [AX + 0.17, 1.72, 2.35], u), target: [AX + 0.17, 1.68, 0], focus: A_HEAD, fov: 40, range: 1.2 };
    case 'list': // trois quarts depuis la droite : la liste et son visage
      return { pos: mix3([AX + 0.95, 1.8, 2.3], [AX + 0.9, 1.79, 2.15], u), target: [AX + 0.2, 1.7, 0], focus: A_HEAD, fov: 40, range: 1.2 };
    case 'proud': // contre-plongée : fier, le plateau levé
      return { pos: mix3([AX + 0.05, 1.0, 2.5], [AX + 0.06, 1.04, 2.35], u), target: [AX + 0.18, 1.58, 0], focus: A_HEAD, fov: 44, range: 1.4 };
    case 'tap': // gros plan : l'index sur la tempe
      return { pos: mix3([AX + 0.6, 1.72, 1.85], [AX + 0.56, 1.72, 1.75], u), target: [AX + 0.1, 1.68, 0], focus: A_HEAD, fov: 38, range: 0.8 };
    case 'pay': // plan large : le client tend sa carte, « PAYÉ », les boucles se ferment
      return { pos: mix3([0.19, 1.7, 3.9], [0.19, 1.68, 3.72], u), target: [0.19, 1.5, 0], focus: [0.1, 1.6, 0], fov: 44, range: 2.4 };
    case 'poof': // les boucles éclatent
      return { pos: mix3([AX + 0.3, 1.8, 2.3], [AX + 0.3, 1.8, 2.2], u), target: [AX + 0.22, 1.72, 0], focus: [LIST_X, 1.7, 0.12], fov: 44, range: 1.2 };
    case 'blank': // gros plan : tête vide
      return { pos: mix3([AX + 0.1, 1.66, 1.78], [AX + 0.1, 1.66, 1.68], u), target: [AX + 0.12, 1.72, 0], focus: A_HEAD, fov: 36, range: 0.6 };
    case 'zeig': // l'effet : une boucle fermée (qui s'efface), une ouverte
      return { pos: orbit([AX + 0.17, 0, 0], 2.5, mixN(0.32, 0.22, u), 1.76), target: [AX + 0.17, 1.74, 0], focus: A_HEAD, fov: 40, range: 1.2 };
    case 'zeigOpen': // trois quarts depuis la gauche : il regarde la boucle ouverte
      return { pos: mix3([AX - 0.7, 1.7, 2.0], [AX - 0.65, 1.7, 1.9], u), target: [AX + 0.3, 1.68, 0], focus: [AX + 0.2, 1.66, 0.06], fov: 38, range: 1.1 };
    case 'zeigClose': // la boucle ouverte, de près, qui tourne à côté de sa tête
      return { pos: mix3([AX + 0.3, 1.66, 2.0], [AX + 0.3, 1.66, 1.9], u), target: [AX + 0.2, 1.66, 0], focus: [AX + 0.4, 1.6, 0.12], fov: 40, range: 0.9 };
    case 'nightWide': // la chambre, la nuit : assis dans son lit, yeux grands ouverts
      return { pos: mix3([0.22, 1.6, 1.4], [0.21, 1.58, 1.28], u), target: [0.08, 1.26, -0.6], focus: SIT_HEAD, fov: 44, range: 1.6 };
    case 'nightMoon': // gros plan, légère contre-plongée : il n'arrive pas à dormir
      return { pos: mix3([-0.32, 1.3, 0.55], [-0.3, 1.31, 0.47], u), target: [0.02, 1.42, -0.72], focus: SIT_HEAD, fov: 38, range: 0.8 };
    case 'nightTask1': // ses tâches apparaissent en colonne à droite de sa tête
      return { pos: mix3([0.2, 1.5, 1.45], [0.2, 1.5, 1.35], u), target: [0.18, 1.42, -0.62], focus: SIT_HEAD, fov: 40, range: 1.2 };
    case 'nightTask2':
      return { pos: mix3([-0.45, 1.56, 1.3], [-0.42, 1.55, 1.2], u), target: [0.2, 1.42, -0.62], focus: SIT_HEAD, fov: 40, range: 1.2 };
    case 'nightTask3':
      return { pos: mix3([0.3, 1.74, 1.38], [0.29, 1.73, 1.28], u), target: [0.2, 1.42, -0.62], focus: SIT_HEAD, fov: 40, range: 1.2 };
    case 'loop': // un peu au-dessus : les boucles tournent autour de sa tête, de plus en plus vite
      return { pos: mix3([0.05, 2.08, 1.75], [0.05, 2.05, 1.65], u), target: [0, 1.42, -0.7], focus: SIT_HEAD, fov: 42, range: 1.4 };
    case 'astuce': // l'astuce : il attrape le bloc-notes
      return { pos: mix3([-0.35, 1.5, 1.25], [-0.33, 1.49, 1.15], u), target: [0.0, 1.26, -0.5], focus: SIT_HEAD, fov: 42, range: 1.2 };
    case 'write': // il écrit
      return { pos: mix3([0.55, 1.62, 1.7], [0.53, 1.61, 1.6], u), target: [0, 1.3, -0.5], focus: [0, 1.25, -0.45], fov: 27, range: 1.1 };
    case 'writeClose': // de face : le post-it devant lui
      return { pos: mix3([0.06, 1.62, 1.75], [0.06, 1.61, 1.65], u), target: [0, 1.31, -0.5], focus: [0, 1.25, -0.45], fov: 26, range: 1 };
    case 'quoi':
      return { pos: mix3([-0.5, 1.62, 1.7], [-0.48, 1.61, 1.6], u), target: [0, 1.3, -0.5], focus: [0, 1.25, -0.45], fov: 27, range: 1.1 };
    case 'release': // « c'est prévu » : les boucles se ferment
      return { pos: mix3([0.3, 1.6, 1.3], [0.29, 1.59, 1.2], u), target: [0.02, 1.32, -0.55], focus: SIT_HEAD, fov: 42, range: 1.4 };
    case 'prevu': // plan large : le jour se lève, tout est calme
      return { pos: mix3([0.25, 1.62, 1.65], [0.24, 1.6, 1.52], u), target: [0.06, 1.26, -0.6], focus: SIT_HEAD, fov: 44, range: 1.8 };
    case 'sleep': // vu du dessus : il dort, apaisé
      return { pos: mix3([0.0, 2.5, -0.44], [0.0, 2.42, -0.46], u), target: [0, 0.8, -0.76], focus: LIE_HEAD, fov: 36, range: 0.8 };
    case 'cta':
    case 'cta2':
    case 'cta3': {
      // Trois angles différents (orbite ±0,25 rad, hauteur 1,45 / 1,85 / 1,6), même distance.
      const az = id === 'cta' ? mixN(0.25, 0.2, u) : id === 'cta2' ? mixN(-0.25, -0.3, u) : mixN(0.03, -0.03, u);
      const h = id === 'cta' ? 1.45 : id === 'cta2' ? 1.85 : 1.6;
      return { pos: orbit([0, 0, 0], 3.3, az, h), target: [0, 1.4, 0], focus: CTA_HEAD, fov: 44, range: 1.6 };
    }
  }
};
void B_HEAD;

/** Caméra en temps vidéo : petit « snap » d'entrée de plan et coups de zoom sur les mots-clés. */
export const cameraVideo = (videoFrame: number): Cam => {
  const { id, t, len } = shotAt(videoFrame);
  const base = shotCam(id, t, len);
  const soft = ['hook', 'list', 'pay', 'zeig', 'zeigOpen', 'zeigClose', 'nightTask1', 'nightTask2', 'nightTask3', 'write', 'writeClose', 'quoi', 'cta', 'cta2', 'cta3'].includes(id) ? 0.2 : 1;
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
 * (étiquettes, bulles, pastilles) suivent ainsi les personnages. depth = distance à la caméra (pour l'échelle).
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
