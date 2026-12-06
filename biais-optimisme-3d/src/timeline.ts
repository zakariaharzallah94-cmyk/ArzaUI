import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';
import { PALETTES } from './theme';

/*
 * « Le biais d'optimisme » — studio premium, palette Indigo Pop, ~23 s, situation vécue à la 2e personne.
 * Hook : un nuage de pluie en pâte à modeler (badge « 90 % ») bruine juste à côté de lui ; on lui tend un parapluie,
 * il le repousse : « ça n'arrive qu'aux autres ». Ses voisins ouvrent le leur. Titre. « 8 personnes sur 10 » : le
 * nuage passe de voisin en voisin. Le cerveau garde les bonnes nouvelles (bulle « 10 % de soleil ») et zappe les
 * mauvaises (« 90 % de pluie » barré). Twist : le nuage s'arrête au-dessus de LUI, il est le seul trempé.
 * Métacognition : « Reste optimiste… mais prends le parapluie » (il l'ouvre, la pluie rebondit dessus).
 *
 * L'animation suit directement les frames vidéo (warp = identité) : les temps forts sont lus mot à mot
 * dans src/voice.json (align-dyn.py) avec W("c4", "galères").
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
  pluie: W('c1', 'pluie'),
  toi1: W('c1', 'toi'),
  dis: W('c1', 'dis'),
  arrive: W('c1', "n'arrive"),
  quaux: W('c1', "qu'aux"),
  autres1: W('c1', 'autres'),
  c2: S.c2.from,
  seul: W('c2', 'seul'),
  trempe: W('c2', 'trempé'),
  toi2: W('c2', 'toi'),
  c3: S.c3.from,
  maries: W('c3', 'mariés'),
  couple: W('c3', 'couple'),
  divorce: W('c3', 'divorce'),
  eux: W('c3', 'eux'),
  zero: W('c3', '0%'),
  c4: S.c4.from,
  biais: W('c4', 'biais'),
  c5: S.c5.from,
  gobe: W('c5', 'gobe'),
  bonnes: W('c5', 'bonnes'),
  minimise: W('c5', 'minimise'),
  mauvaises: W('c5', 'mauvaises'),
  c6: S.c6.from,
  optimiste: W('c6', 'optimiste'),
  prends: W('c6', 'prends'),
  parapluie: W('c6', 'parapluie'),
  cta: CTA_FROM,
};

/** Décor : le studio (héros, voisins, nuage) puis la fin (le héros seul, parapluie ouvert sur l'épaule). */
export type SetId = 'studio' | 'cta';
export const setAt = (vf: number): SetId => (vf < CTA_FROM ? 'studio' : 'cta');

/* -------------------------------------------------------------------------- */
/*  Décor                                                                       */
/* -------------------------------------------------------------------------- */

/** Le héros, devant au centre, face à nous. */
export const HERO_AT: Vec3 = [0, 0, 0.35];
export const heroRot = (_f: number) => 0;
export const HERO_HEAD: Vec3 = [0, 1.64, 0.35];
/** Les voisins, un peu en retrait de chaque côté (corail à gauche, jaune à droite), chacun son parapluie. */
export const N1_AT: Vec3 = [-0.8, 0, -0.2];
export const N2_AT: Vec3 = [0.8, 0, -0.15];
export const N1_HEAD: Vec3 = [-0.8, 1.64, -0.2];
export const N2_HEAD: Vec3 = [0.8, 1.64, -0.15];
export const N1_ROT = 0.22;
export const N2_ROT = -0.22;
/** Ils surgissent sur « ça n'arrive » et ouvrent leur parapluie (pop, pop). */
export const NEIGH_IN = KEY.arrive - 6;
export const neighVisible = (vf: number) => vf >= NEIGH_IN && setAt(vf) === 'studio';
export const neighOpen = (k: 1 | 2, f: number) => springAt(f, NEIGH_IN + 6 + (k - 1) * 5, 10);

/** Le parapluie du héros : tendu (il flotte devant lui), repoussé, puis revenu dans sa main et ouvert. */
export const OFFER = KEY.dis - 4;
export const PUSH = KEY.quaux - 3;
export const REPOP = KEY.optimiste - 2;
export const OPEN = KEY.parapluie - 3;
/** Fin : la pluie reprend doucement (boucle avec l'ouverture). */
export const TOSS = VIDEO_DURATION - 26;

/* -------------------------------------------------------------------------- */
/*  Le nuage et la pluie                                                        */
/* -------------------------------------------------------------------------- */

/** Le nuage : à droite au hook (il bruine à côté de lui, puis sur le voisin jaune), puis au-dessus de LUI. */
export const CLOUD_HOOK: Vec3 = [0.66, 2.55, -0.3];
export const CLOUD_C: Vec3 = [0.03, 2.86, 0.32];
const smooth = (t: number) => t * t * (3 - 2 * t);
const hop = (f: number, a: number, len: number) => smooth(Math.min(Math.max((f - a) / len, 0), 1));
export const HOP_C = KEY.c2 - 4; // « Résultat : » il glisse au-dessus de lui
/** Plans serrés où le nuage serait coupé par le haut du cadre, dans la zone des sous-titres : on le monte hors champ
 *  (la pluie continue d'entrer par le haut). */
const CLOUD_LIFT: Partial<Record<string, number>> = { shrug: 0.6, maries: 0.6, divorce: 0.6, title: 0.6, optimiste: 0.6, parapluie: 0.8 };
export const cloudPos = (f: number): Vec3 => {
  if (setAt(f) === 'cta') return [CLOUD_C[0] + 0.25, 3.6, CLOUD_C[2] - 0.45];
  const c = hop(f, HOP_C, 14);
  const p = mix3(CLOUD_HOOK, CLOUD_C, c);
  const lift = CLOUD_LIFT[shotAt(f).id] ?? 0;
  return [p[0], p[1] + lift + 0.12 * Math.sin(Math.PI * c) + 0.04 * Math.sin(f * 0.07), p[2]];
};
/** Pluie : bruine à côté de lui, coupée pendant le glissement, averse sur lui, bruine qui continue, reprise douce à la fin. */
export const rainIntensity = (f: number): number => {
  if (setAt(f) === 'cta') return 0.45 * lerp(f, [TOSS, TOSS + 10], [0, 1]);
  if (f < HOP_C + 12) return 0.5 * (1 - window01(f, HOP_C - 1, HOP_C + 2, 999, 1000));
  const pour = lerp(f, [HOP_C + 12, KEY.seul], [0.3, 1]);
  const calm = lerp(f, [KEY.c3 - 4, KEY.c3 + 10], [1, 0.38]);
  const umb = lerp(f, [OPEN, OPEN + 8], [0, 0.35]);
  return Math.min(pour, calm) + umb;
};
export const cloudDark = (f: number) => (setAt(f) === 'cta' ? 0.15 : 0.15 + 0.65 * lerp(f, [HOP_C, KEY.seul], [0, 1]) - 0.3 * lerp(f, [KEY.c3, KEY.c3 + 20], [0, 1]));
/** Il est trempé (sweat plus sombre, flaque) : dès que l'averse lui tombe dessus. */
export const wetAt = (f: number) => lerp(f, [KEY.seul - 4, KEY.trempe + 10], [0, 1]);

/* -------------------------------------------------------------------------- */
/*  Découpage : un plan par groupe de mots, une coupe à chaque phrase             */
/* -------------------------------------------------------------------------- */

const C = (sid: string, needle: string) => CHUNKS.find((c) => c.sentence === sid && c.text.toLowerCase().includes(needle))?.from ?? S[sid].from;

export type ShotId =
  | 'hook' | 'shrug' | 'voisins' | 'resultat' | 'toi' | 'maries' | 'divorce' | 'zero' | 'title' | 'title2'
  | 'cerveau' | 'minimise' | 'mauvaises' | 'optimiste' | 'parapluie' | 'cta' | 'cta2' | 'cta3';

/** Coupes : à chaque phrase et à chaque groupe de mots, jamais à moins de 22 images d'écart. */
export const SHOTS: { from: number; id: ShotId }[] = [
  { from: 0, id: 'hook' },
  { from: C('c1', 'et toi'), id: 'shrug' },
  { from: C('c1', "n'arrive"), id: 'voisins' },
  { from: S.c2.from, id: 'resultat' },
  { from: W('c2', 'trempé'), id: 'toi' },
  { from: S.c3.from, id: 'maries' },
  { from: C('c3', "qu'un"), id: 'divorce' },
  { from: C('c3', 'et eux'), id: 'zero' },
  { from: S.c4.from, id: 'title' },
  { from: C('c4', 'biais'), id: 'title2' },
  { from: S.c5.from, id: 'cerveau' },
  { from: C('c5', 'minimise'), id: 'minimise' },
  { from: C('c5', 'mauvaises'), id: 'mauvaises' },
  { from: S.c6.from, id: 'optimiste' },
  { from: C('c6', 'prends'), id: 'parapluie' },
  { from: S.c7.from, id: 'cta' },
  { from: S.c7.from + 44, id: 'cta2' },
  { from: TOSS, id: 'cta3' }, // la pluie reprend : nouvel angle (la fin ne reste pas 2,5 s sur le même plan)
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

/** Fin : debout au centre, face à nous, le parapluie ouvert posé sur l'épaule. */
export const A_CTA: Vec3 = [0, 0, 0.35];
export const CTA_HEAD: Vec3 = [0, 1.64, 0.37];

const shotCam = (id: ShotId, t: number, len: number, vf: number): Cam => {
  const u = Math.min(t / Math.max(len, 1), 1);
  const H = HERO_HEAD;
  const cl = cloudPos(vf);
  switch (id) {
    case 'hook': { // de face, un peu à droite : son visage et le nuage « 90 % » qui bruine à côté de lui, dès la 1re image
      const m: Vec3 = [0.3, 1.98, 0.05];
      return shot([0.42, 1.62, 3.55], [0.4, 1.63, 3.4], m, u, 46, 0.46, 0.5, H, 1.4);
    }
    case 'shrug': // gros plan de trois-quarts gauche : il hausse les épaules (bulle « 0 % » à gauche), on lui tend un parapluie
      return face(H, 0, 2.5, -0.32, -0.04, 34, u, 0.5, 0.6);
    case 'voisins': // plan large de face : les voisins surgissent, ouvrent leur parapluie ; il repousse le sien
      return shot([0.0, 1.95, 6.3], [0.0, 1.93, 6.12], [0, 1.5, -0.02], u, 46, 0.5);
    case 'resultat': // plan large frontal : le nuage glisse au-dessus de lui et se vide ; les voisins restent au sec
      return shot([0.06, 1.6, 5.55], [0.06, 1.62, 5.4], [0.03, 1.64, 0.35], u, 46, 0.6);
    case 'toi': // gros plan, légère plongée : trempé, la mine déconfite
      return face(H, 0, 2.6, -0.18, 0.14, 34, u, 0.51);
    case 'maries': // plan taille de trois-quarts droit (le polaroïd des futurs mariés à gauche)
      return face(H, 0, 3.0, 0.45, 0.0, 40, u, 0.52, 0.64);
    case 'divorce': // contre-plongée de trois-quarts gauche (la carte « 1 couple sur 2 » en haut)
      return face(H, 0, 2.9, -0.42, -0.2, 38, u, 0.56);
    case 'zero': // de face : pouce levé, sûr de lui, toujours trempé (« EUX : 0 % »)
      return face(H, 0, 2.75, 0.08, 0.02, 36, u, 0.56);
    case 'title': // contre-plongée : sous la bruine, bras croisés
      return shot([-0.55, 0.78, 2.75], [-0.52, 0.8, 2.62], H, u, 44, 0.56, 0.42);
    case 'title2': // plan large en hauteur, de trois-quarts droit (titre en haut)
      return shot([1.6, 2.35, 4.6], [1.55, 2.33, 4.48], [0.0, 1.45, 0.25], u, 44, 0.56);
    case 'cerveau': // gros plan : il rêvasse (bulle de pensée : le soleil grossit)
      return face(H, 0, 2.6, 0.3, -0.06, 34, u, 0.52, 0.6);
    case 'minimise': // autre angle, légère contre-plongée : il chasse la mauvaise nouvelle d'un revers de main
      return face(H, 0, 2.65, -0.28, -0.12, 34, u, 0.51, 0.6);
    case 'mauvaises': // contre-plongée : le grand nuage au-dessus de lui pleut toujours
      return shot([0.6, 0.85, 3.8], [0.58, 0.87, 3.66], [0.03, 2.25, 0.35], u, 50, 0.46);
    case 'optimiste': // plan taille de trois-quarts droit : le parapluie revient dans sa main
      return face(H, 0, 3.0, 0.42, -0.12, 40, u, 0.54);
    case 'parapluie': // contre-plongée de face : il l'ouvre, la pluie rebondit dessus
      return shot([-0.5, 0.95, 3.25], [-0.48, 0.97, 3.1], [0.05, 1.86, 0.35], u, 44, 0.5);
    case 'cta3':
      return { pos: orbit([A_CTA[0], 0, A_CTA[2]], 3.3, 0, 1.3), target: [A_CTA[0] + 0.05, 1.45, A_CTA[2]], focus: CTA_HEAD, fov: 44, range: 1.6 };
    case 'cta':
    case 'cta2': {
      const az = id === 'cta' ? mixN(0.25, 0.2, u) : mixN(-0.22, -0.27, u);
      const h = id === 'cta' ? 1.45 : 1.75;
      return { pos: orbit([A_CTA[0], 0, A_CTA[2]], 3.3, az, h), target: [A_CTA[0] + (id === 'cta' ? 0.12 : 0.25), 1.36, A_CTA[2]], focus: CTA_HEAD, fov: 44, range: 1.6 };
    }
  }
  return { pos: [0, 1.5, 4], target: cl, focus: H, fov: 44 };
};

/** Plans « à lire » (plans larges, fin) : coups de zoom atténués. */
const SOFT: ShotId[] = ['hook', 'voisins', 'resultat', 'title2', 'cta', 'cta2', 'cta3'];

/** (pas de secousse dans cette vidéo) */
export const impact = (_f: number) => 0;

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
