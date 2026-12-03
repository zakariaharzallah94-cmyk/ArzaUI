import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';
import { PALETTES } from './theme';

/*
 * « L'aversion à la perte » — studio premium, palette Indigo Pop, ~25 s, mini-test interactif.
 * Hook : une pièce géante tourne en l'air au-dessus de sa main (PILE +15 € / FACE −10 €, écrits dans la texture 3D).
 * Il refuse le pari alors qu'il est gagnant (+2,50 € en moyenne). La balance à plateaux géante : +10 € à gauche,
 * −10 € à droite… et elle s'écrase côté perte (une perte pèse double). Kahneman & Tversky (1979) : il faut une
 * 2e pièce +10 € pour que la balance s'équilibre. Métacognition : « c'est mauvais, ou j'ai peur de perdre ? ».
 * Fin : « Et toi ? Tu joues ou pas ? ».
 *
 * L'animation suit directement les frames vidéo (warp = identité) : les temps forts sont lus mot à mot
 * dans src/voice.json (align-dyn.py) avec W("c3", "perte").
 */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const P = PALETTES.indigo;

export type Vec3 = [number, number, number];
export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
export const lerp = (frame: number, input: number[], output: number[], easing: ((t: number) => number) | null = EASE): number =>
  interpolate(frame, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing ?? undefined });
export const window01 = (frame: number, a: number, b: number, c: number, d: number): number => Math.min(lerp(frame, [a, b], [0, 1]), lerp(frame, [c, d], [1, 0]));
/** Ressort amorti (damping 200) qui démarre à « at ». */
export const springAt = (frame: number, at: number, frames = 22) => spring({ frame: frame - at, fps: FPS, config: { damping: 200 }, durationInFrames: frames });
/** Ressort avec un léger rebond (apparitions « pop » du motion design). */
export const popAt = (frame: number, at: number, frames = 16) => spring({ frame: frame - at, fps: FPS, config: { damping: 12, stiffness: 170, mass: 0.6 }, durationInFrames: frames });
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
/*  La voix donne le tempo                                                       */
/* -------------------------------------------------------------------------- */

export const VIDEO_DURATION: number = voice.duration;
export const CHUNKS: { from: number; to: number; text: string; kind: string; sentence: string; kw?: number }[] = voice.chunks;
export const SENTENCES = voice.sentences as Record<string, { from: number; to: number }>;
export const PUNCHES: number[] = voice.punches;
const WORDS = voice.words as { s: string; t: string; f: number }[];
/** Frame vidéo du premier mot de la phrase sid qui contient needle. */
export const W = (sid: string, needle: string, nth = 0): number => {
  const hits = WORDS.filter((w) => w.s === sid && w.t.toLowerCase().includes(needle));
  return hits[Math.min(nth, hits.length - 1)]?.f ?? SENTENCES[sid].from;
};
export const warp = (vf: number) => vf;
export const unwarp = (f: number) => Math.round(f);
const S = SENTENCES;
export const CTA_FROM = S.c7.from;

export const KEY = {
  hook: 0,
  pile: W('c1', 'pile'),
  quinze: W('c1', '15'),
  face: W('c1', 'face'),
  dix: W('c1', '10'),
  joues: W('c1', 'joues'),
  euros: W('c1', 'euros'),
  refusent: W('c2', 'refus'),
  gagnant: W('c2', 'gagnant'),
  c3: S.c3.from,
  perte: W('c3', 'perte'),
  deux: W('c3', 'deux'),
  gain: W('c3', 'gain'),
  aversion: W('c4', 'aversion'),
  kahneman: W('c5', 'kahneman'),
  mesure: W('c5', 'mesur'),
  risquer: W('c5', 'risquer'),
  vingt: W('c5', '20'),
  c6: S.c6.from,
  demande: W('c6', 'demande'),
  mauvais: W('c6', 'mauvais'),
  peur: W('c6', 'peur'),
  cta: CTA_FROM,
};

/** Décor : le studio (héros, balance) puis la fin (le héros au centre, la balance derrière). */
export type SetId = 'studio' | 'cta';
export const setAt = (vf: number): SetId => (vf < S.c7.from ? 'studio' : 'cta');

/* -------------------------------------------------------------------------- */
/*  Décor                                                                       */
/* -------------------------------------------------------------------------- */

export const HERO_AT: Vec3 = [-0.8, 0, 0.3];
/** Il fait face, un peu tourné vers la balance (à sa gauche) ; il la regarde pendant c3–c5. */
export const heroRot = (f: number) => 0.32 - 0.5 * window01(f, KEY.c3 - 6, KEY.c3 + 6, KEY.c6 - 6, KEY.c6 + 4);
export const HERO_HEAD: Vec3 = [-0.8, 1.64, 0.3];

/* La pièce du pari (hook) : PILE +15 € / FACE −10 €. Elle tourne en l'air, il la rattrape (c2). */
export const COIN_R = 0.2;
export const COIN_AIR: Vec3 = [HERO_AT[0] + 0.44, 1.88, 0.5];
/** Position de la pièce du pari : en l'air (ralenti) au hook, puis dans sa main droite. */
export const coinInHand = (f: number) => f >= KEY.refusent - 4;
/** Fin : il relance la pièce (boucle avec l'ouverture). */
export const TOSS = VIDEO_DURATION - 26;
export const coinFall = (f: number) => lerp(f, [KEY.joues + 4, KEY.refusent - 4], [0, 1], Easing.in(Easing.quad));
export const coinAir = (f: number): Vec3 => {
  const bob = 0.03 * Math.sin(f * 0.12);
  const up = lerp(f, [0, 10], [-0.12, 0], Easing.out(Easing.quad)); // elle monte encore à la 1re image
  // « Tu joues ? » : il la relance plus haut (elle sort du gros plan, il la suit des yeux), puis elle retombe
  const toss = 0.85 * lerp(f, [KEY.dix - 3, KEY.dix + 9], [0, 1], Easing.out(Easing.quad));
  return [COIN_AIR[0], COIN_AIR[1] + bob + up + toss, COIN_AIR[2]];
};
/** Angle de retournement : 0 = PILE (+15 €) face à la caméra, π = FACE (−10 €). Calé sur les mots. */
export const coinFlip = (f: number) => {
  const a = lerp(f, [0, KEY.quinze - 4], [-0.7, 0], Easing.out(Easing.cubic));
  const b = lerp(f, [KEY.face - 4, KEY.dix - 2], [0, Math.PI], Easing.inOut(Easing.cubic));
  const c = lerp(f, [KEY.joues - 2, KEY.refusent - 4], [0, Math.PI * 3], Easing.in(Easing.quad));
  return a + b + c + 0.08 * Math.sin(f * 0.2);
};

/* La balance à plateaux géante (derrière, à droite du héros). Gauche = gains (+10 €), droite = pertes (−10 €). */
export const BAL_AT: Vec3 = [0.5, 0, -0.6];
export const BAL_ARM = 0.5;
export const BAL_PIVOT = 2.0;
export const BAL_HANG = 0.62;
export const BAL_RIM = 0.28;
export const BAL_TOP: Vec3 = [BAL_AT[0], BAL_PIVOT, BAL_AT[2]];

/** Instants où les pièces tombent dans les plateaux (contact). */
export const DROP = {
  gain1: KEY.c3 + 12,
  loss: KEY.perte + 2,
  x2: KEY.deux + 2,
  gain2: KEY.vingt + 3,
  /** la peur repérée : le poids « ×2 » s'envole */
  lift: KEY.peur + 6,
};
const FALL = 9;
/** Réponse amortie à un échelon (rebond sec si zeta petit). */
const step = (f: number, at: number, tau: number, w: number) => (f < at ? 0 : 1 - Math.exp(-(f - at) / tau) * Math.cos((f - at) * w));
/** Inclinaison du fléau (rad) : > 0 = le plateau des pertes (droite) descend. */
export const balanceTilt = (f: number) =>
  -0.14 * step(f, DROP.gain1, 7, 0.3) +
  0.14 * step(f, DROP.loss, 7, 0.3) +
  0.34 * step(f, DROP.x2, 5, 0.45) -
  0.34 * step(f, DROP.gain2, 9, 0.28) -
  0.15 * step(f, DROP.lift + 6, 10, 0.2) +
  (f >= KEY.mauvais && f < DROP.lift ? 0.012 * Math.sin(f * 1.9) * lerp(f, [KEY.mauvais, KEY.mauvais + 10], [0, 1]) : 0);
/** Le poids « ×2 » : il tombe sur la pièce −10 € (« deux fois »), puis s'envole quand la peur est repérée. */
export const weightLift = (f: number) => lerp(f, [DROP.lift, DROP.lift + 26], [0, 1], Easing.inOut(Easing.cubic));
export const WEIGHT_S = 0.2;
/** Centre du rebord d'un plateau (côté -1 = gains, 1 = pertes). */
export const panAt = (side: 1 | -1, f: number): Vec3 => {
  const t = balanceTilt(f);
  return [BAL_AT[0] + side * BAL_ARM * Math.cos(t), BAL_PIVOT - side * BAL_ARM * Math.sin(t) - BAL_HANG, BAL_AT[2]];
};
/** Pièce qui tombe dans un plateau : décalage vertical au-dessus du plateau (0 = posée). */
export const dropOffset = (f: number, at: number) => {
  if (f >= at) return f < at + 6 ? 0.025 * Math.sin(((f - at) / 6) * Math.PI) * Math.exp(-(f - at) / 6) : 0;
  const u = (at - f) / FALL;
  return 1.3 * u * u;
};
export const dropVisible = (f: number, at: number) => f >= at - FALL;
/** Révélation : la balance (cachée au hook) tombe du plafond juste avant « Parce qu'une perte… » et rebondit. */
export const BAL_IN = KEY.c3 - 8;
const BAL_H = 3.6;
const BAL_G = 45; // gravité « dessin animé » : chute en 12 images, petit rebond
export const BAL_LAND = BAL_IN + Math.sqrt((2 * BAL_H) / BAL_G) * FPS;
export const balanceDrop = (f: number) => {
  const t = (f - BAL_IN) / FPS;
  if (t < 0) return BAL_H;
  const T = Math.sqrt((2 * BAL_H) / BAL_G);
  if (t < T) return BAL_H - 0.5 * BAL_G * t * t;
  const v = 0.16 * BAL_G * T;
  const tb = t - T;
  return tb < (2 * v) / BAL_G ? v * tb - 0.5 * BAL_G * tb * tb : 0;
};
/** Pièces dans les plateaux (repère du plateau : rebord à y = 0). */
export const COIN_IN_PAN = 0.07;
export const SMALL_R = 0.14;

/** Fin : debout au centre, face à nous ; il refait tourner la pièce. */
export const A_CTA: Vec3 = [0, 0, 0.35];
export const CTA_HEAD: Vec3 = [0, 1.64, 0.37];

/* -------------------------------------------------------------------------- */
/*  Découpage : un plan par groupe de mots, une coupe à chaque phrase             */
/* -------------------------------------------------------------------------- */

const C = (sid: string, needle: string) => CHUNKS.find((c) => c.sentence === sid && c.text.toLowerCase().includes(needle))?.from ?? S[sid].from;

export type ShotId =
  | 'hook' | 'flip' | 'joues' | 'catch' | 'refuse' | 'math'
  | 'balWide' | 'slam' | 'flinch' | 'title' | 'aversion' | 'polaroid' | 'measure' | 'risk' | 'level'
  | 'think' | 'demande' | 'fear' | 'lift' | 'cta' | 'cta2';

/** Coupes : à chaque phrase et à chaque groupe de mots, jamais à moins de 22 images d'écart. */
export const SHOTS: { from: number; id: ShotId }[] = [
  { from: 0, id: 'hook' },
  { from: C('c1', 'face'), id: 'flip' },
  { from: C('c1', '10'), id: 'joues' },
  { from: S.c2.from, id: 'catch' },
  { from: C('c2', 'alors'), id: 'refuse' },
  { from: C('c2', 'gagnant'), id: 'math' },
  { from: S.c3.from, id: 'balWide' },
  { from: C('c3', 'deux'), id: 'slam' },
  { from: C('c3', 'gain'), id: 'flinch' },
  { from: S.c4.from, id: 'title' },
  { from: S.c4.from + 30, id: 'aversion' },
  { from: S.c5.from, id: 'polaroid' },
  { from: C('c5', "l'ont"), id: 'measure' },
  { from: C('c5', 'pour'), id: 'risk' },
  { from: C('c5', 'on en'), id: 'level' },
  { from: S.c6.from, id: 'think' },
  { from: C('c6', 'demande'), id: 'demande' },
  { from: C('c6', 'ou j'), id: 'fear' },
  { from: DROP.lift, id: 'lift' },
  { from: S.c7.from, id: 'cta' },
  { from: S.c7.from + 42, id: 'cta2' },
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

/**
 * Vise un sujet : renvoie la cible de la caméra placée en pos pour que le point p tombe à (xFrac, yFrac) de l'écran
 * (yFrac 0,4 = tête sous les sous-titres ; 0,56 = objet un peu sous le centre).
 */
const aim = (pos: Vec3, p: Vec3, yFrac: number, fov: number, xFrac = 0.5): Vec3 => {
  const dx = p[0] - pos[0];
  const dy = p[1] - pos[1];
  const dz = p[2] - pos[2];
  const dh = Math.hypot(dx, dz);
  const D = Math.hypot(dh, dy);
  const t = Math.tan((fov * Math.PI) / 360);
  const e = Math.atan2(dy, dh) - Math.atan((0.5 - yFrac) * 2 * t);
  const th = Math.atan2(dx, dz) + Math.atan((xFrac - 0.5) * 2 * t * (WIDTH / HEIGHT));
  return [pos[0] + D * Math.sin(th) * Math.cos(e), pos[1] + D * Math.sin(e), pos[2] + D * Math.cos(th) * Math.cos(e)];
};
const shot = (a: Vec3, b: Vec3, p: Vec3, u: number, fov: number, yFrac: number, xFrac = 0.5, focus: Vec3 = p, range = 1.2): Cam => {
  const pos = mix3(a, b, u);
  return { pos, target: aim(pos, p, yFrac, fov, xFrac), focus, fov, range };
};
const face = (head: Vec3, rot: number, dist: number, az: number, dh: number, fov: number, u: number, yFrac = 0.42, xFrac = 0.5): Cam => {
  const at = (d: number): Vec3 => [head[0] + Math.sin(rot + az) * d, head[1] + dh, head[2] + Math.cos(rot + az) * d];
  return shot(at(dist), at(dist - 0.1), head, u, fov, yFrac, xFrac, head, 0.9);
};
const obj = (p: Vec3, dist: number, az: number, el: number, fov: number, u: number, yFrac = 0.56, drift = 0.08, xFrac = 0.5): Cam => {
  const at = (d: number): Vec3 => [p[0] + Math.sin(az) * Math.cos(el) * d, p[1] + Math.sin(el) * d, p[2] + Math.cos(az) * Math.cos(el) * d];
  return shot(at(dist), at(dist - drift), p, u, fov, yFrac, xFrac, p, Math.max(0.5, dist * 0.6));
};

/** Milieu du fléau un peu sous le pivot : cadre les deux plateaux. */
const BAL_MID: Vec3 = [BAL_AT[0], 1.62, BAL_AT[2]];
/** Plateaux à l'équilibre (repères fixes : la caméra ne suit pas le plateau qui tombe, on le voit chuter). */
const LOSS0: Vec3 = [BAL_AT[0] + BAL_ARM, BAL_PIVOT - BAL_HANG, BAL_AT[2]];
const GAIN0: Vec3 = [BAL_AT[0] - BAL_ARM, BAL_PIVOT - BAL_HANG, BAL_AT[2]];

const shotCam = (id: ShotId, t: number, len: number, vf: number): Cam => {
  const u = Math.min(t / Math.max(len, 1), 1);
  const H = HERO_HEAD;
  const rot = heroRot(vf);
  const coin = COIN_AIR;
  switch (id) {
    case 'hook': { // de face, un peu en contre-plongée : la pièce (+15 €) à côté de son visage, dès la 1re image
      const m = mix3(coin, H, 0.5);
      return shot([m[0] + 0.3, m[1] - 0.12, m[2] + 2.5], [m[0] + 0.28, m[1] - 0.1, m[2] + 2.36], m, u, 44, 0.5, 0.47, coin, 1.1);
    }
    case 'flip': // plus près, de l'autre côté : la pièce se retourne sur −10 €
      return obj(coin, 1.6, -0.38, 0.04, 32, u, 0.46);
    case 'joues': // son visage, la pièce qui tourne au-dessus : il hésite
      return face(H, rot, 2.5, 0.35, 0.0, 34, u, 0.5);
    case 'catch': // il la rattrape et refuse (plan taille, de face)
      return face(H, rot, 2.8, -0.1, -0.12, 40, u, 0.45, 0.34);
    case 'refuse': // non de la main, autre angle
      return face(H, rot, 2.4, 0.15, 0.04, 40, u, 0.475);
    case 'math': // la pièce dans sa main, le calcul +2,50 € à côté (lui à droite du cadre)
      return face(H, rot, 2.9, 0.35, -0.2, 40, u, 0.45, 0.64);
    case 'balWide': // la balance géante de face : +10 € tombe à gauche, −10 € à droite
      return shot([0.5, 1.45, 3.3], [0.5, 1.47, 3.16], BAL_MID, u, 46, 0.48, 0.47);
    case 'slam': // contre-plongée sur le plateau des pertes : le poids « ×2 » s'abat, tout bascule
      return obj([LOSS0[0], LOSS0[1] - 0.05, LOSS0[2]], 2.1, 0.42, -0.06, 32, u, 0.5, 0.05);
    case 'flinch': // il grimace (plan serré)
      return face(H, rot, 2.4, -0.22, 0, 32, u, 0.52);
    case 'title': // plan taille, côté balance : son regard entendu (la balance écrasée est dans le plan suivant)
      return face(H, rot, 2.5, 0.45, -0.08, 36, u, 0.49);
    case 'aversion': // la balance penchée, lueur rouge côté perte
      return obj(BAL_MID, 3.8, 0.15, 0.05, 44, u, 0.5);
    case 'polaroid': // la balance de face, plus bas
      return obj([BAL_MID[0], BAL_MID[1] - 0.1, BAL_MID[2]], 3.7, 0.8, -0.1, 46, u, 0.46);
    case 'measure': // trois-quarts en hauteur côté gains
      return obj([GAIN0[0], GAIN0[1] + 0.05, GAIN0[2]], 2.15, 0.55, 0.22, 30, u, 0.52);
    case 'risk': // gros plan : la pièce −10 € et son poids « ×2 »
      return obj([LOSS0[0], LOSS0[1] - 0.12, LOSS0[2]], 1.8, -0.25, 0.1, 30, u, 0.5);
    case 'level': // la 2e pièce +10 € tombe : la balance remonte à l'équilibre
      return shot([0.45, 2.25, 3.25], [0.46, 2.23, 3.11], BAL_MID, u, 46, 0.5);
    case 'think': // il réfléchit
      return face(H, rot, 2.5, 0.3, 0.02, 32, u, 0.51);
    case 'demande': // il se tapote la tempe (autre angle)
      return face(H, rot, 2.7, -0.1, -0.04, 34, u, 0.49);
    case 'fear': // serré sur le poids « ×2 » qui tremble, rouge : la peur (de trois-quarts, autre angle que « risk »)
      return obj([LOSS0[0] + 0.01, LOSS0[1] + 0.05, LOSS0[2]], 1.7, 0.6, 0.08, 32, u, 0.5);
    case 'lift': // la peur repérée : le poids s'envole, la balance penche côté gain
      return obj(BAL_MID, 3.5, 0.55, 0.12, 44, u, 0.52);
    case 'cta':
    case 'cta2': {
      const az = id === 'cta' ? mixN(0.25, 0.2, u) : mixN(-0.22, -0.27, u);
      const h = id === 'cta' ? 1.45 : 1.75;
      return { pos: orbit([0, 0, 0.35], 3.3, az, h), target: [0.15, 1.4, 0.35], focus: CTA_HEAD, fov: 44, range: 1.6 };
    }
  }
};

/** Plans « à lire » (pièces, plateaux) : coups de zoom atténués. */
const SOFT: ShotId[] = ['hook', 'flip', 'slam', 'risk', 'level', 'fear', 'lift', 'cta', 'cta2'];

/** Secousse : la pièce −10 € s'abat sur le plateau. */
export const impact = (f: number) => (f < DROP.x2 ? 0 : Math.exp(-(f - DROP.x2) / 8));

/** Caméra en temps vidéo : petit « snap » d'entrée de plan, coups de zoom sur les mots-clés, secousse à l'impact. */
export const cameraVideo = (videoFrame: number): Cam => {
  const { id, t, len } = shotAt(videoFrame);
  const base = shotCam(id, t, len, videoFrame);
  const soft = SOFT.includes(id) ? 0.2 : 1;
  let punch = 0;
  for (const p of PUNCHES) {
    const d = videoFrame - p;
    if (d >= 0 && d < 16) punch += 0.035 * Math.sin(Math.min(d / 4, 1) * Math.PI * 0.5) * Math.exp(-Math.max(d - 4, 0) / 5);
  }
  const snap = videoFrame === 0 ? 0 : 0.03 * Math.exp(-t / 4);
  const k = (punch + snap) * soft;
  const [tx, ty, tz] = base.target;
  const shake = 0.03 * impact(videoFrame) * Math.sin(videoFrame * 2.3);
  const pos: Vec3 = [base.pos[0] + (tx - base.pos[0]) * k, base.pos[1] + (ty - base.pos[1]) * k + shake, base.pos[2] + (tz - base.pos[2]) * k];
  return { ...base, pos };
};

/**
 * Projette un point 3D à l'écran (pixels) pour la caméra de la frame vidéo : les éléments 2D du motion design
 * (étiquettes, bulles, pastilles) suivent ainsi le décor. depth = distance à la caméra (pour l'échelle).
 */
export const project = (p: Vec3, videoFrame: number): { x: number; y: number; depth: number; visible: boolean } => {
  const { pos, target, fov } = cameraVideo(videoFrame);
  const f = [target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]];
  const fl = Math.hypot(f[0], f[1], f[2]);
  const fw = [f[0] / fl, f[1] / fl, f[2] / fl];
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
  return { x: ((xc / (zc * tx)) * 0.5 + 0.5) * WIDTH, y: (0.5 - (yc / (zc * ty)) * 0.5) * HEIGHT, depth: zc, visible: zc > 0.1 };
};
