import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';
import { PALETTES } from './theme';

/*
 * « L'effet de cadrage » — studio premium, palette Indigo Pop, ~22,5 s, mini-test à deux boutons.
 * Hook : derrière un pupitre, deux gros boutons : « 90 % SURVIE » (menthe) et « 10 % MORTALITÉ » (rouge). Il hésite,
 * tape sur la survie, comme presque tout le monde. Twist : un panneau tombe du plafond : 100 patients en pictogrammes
 * dans un cadre doré « 90 % SURVIE » ; le cadre pivote AUTOUR de la grille, qui ne bouge pas : face noire
 * « 10 % MORTALITÉ », les 10 de la dernière rangée passent au rouge. Même chiffres, autre cadre. Médecins piégés aussi
 * (McNeil et al., 1982). Métacognition : « retourne la phrase » — il fait tourner le cadre lui-même.
 *
 * L'animation suit directement les frames vidéo (warp = identité) : les temps forts sont lus mot à mot
 * dans src/voice.json (align-dyn.py) avec W("c4", "même").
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
export const CTA_FROM = S.c8.from;

export const KEY = {
  hook: 0,
  p90: W('c1', '90%'),
  survie1: W('c1', 'survie'),
  ou: W('c1', 'ou'),
  p10: W('c1', '10%'),
  mortalite: W('c1', 'mortalit'),
  c2: S.c2.from,
  lequel: W('c2', 'lequel'),
  c3: S.c3.from,
  monde: W('c3', 'monde'),
  choisit: W('c3', 'choisit'),
  survie2: W('c3', 'survie'),
  c4: S.c4.from,
  exactement: W('c4', 'exactement'),
  meme: W('c4', 'même'),
  c5: S.c5.from,
  cent: W('c5', '100'),
  n90: W('c5', '90'),
  dans: W('c5', 'dans'),
  deux: W('c5', 'deux'),
  c6: S.c6.from,
  effet: W('c6', "l'effet"),
  medecins: W('c6', 'médecins'),
  prendre: W('c6', 'prendre'),
  c7: S.c7.from,
  choisir: W('c7', 'choisir'),
  retourne: W('c7', 'retourne'),
  phrase: W('c7', 'phrase'),
  cta: CTA_FROM,
};

/** Un seul décor : le studio (héros derrière son pupitre, panneau tournant à sa gauche) ; « cta » = la fin. */
export type SetId = 'studio' | 'cta';
export const setAt = (vf: number): SetId => (vf < CTA_FROM ? 'studio' : 'cta');

/* -------------------------------------------------------------------------- */
/*  Décor                                                                       */
/* -------------------------------------------------------------------------- */

/** Le héros, au centre, face à nous, derrière son pupitre. */
export const HERO_AT: Vec3 = [0, 0, 0.35];
export const HERO_HEAD: Vec3 = [0, 1.64, 0.35];
export const CTA_HEAD = HERO_HEAD;
/** Le pupitre : boutons à x = ±0,245, à 0,38 m devant lui (ses mains les atteignent). */
export const CONSOLE_AT: Vec3 = [0, 0, 0.73];
export const BTN_L: Vec3 = [-0.245, 1.02, 0.73];
export const BTN_R: Vec3 = [0.245, 1.02, 0.73];

/** Il tape sur « SURVIE » (bouton menthe, main gauche) sur « la survie ». */
export const PRESS = KEY.survie2 - 4;

/** Le panneau tournant, à sa gauche (à l'écran : à gauche, loin des icônes TikTok), tourné vers le centre. */
export const BOARD_AT: Vec3 = [-1.0, 0, 0.28];
export const BOARD_ROT = 0.34;
export const BOARD_Y = 1.5; // centre de la grille (panneau suspendu à un câble)
/** Il tombe du plafond pendant « Sauf que… » (gravité « dessin animé ») et s'arrête au bout de son câble en rebondissant. */
export const DROP = KEY.c4 + 3;
export const LAND = DROP + 12;
export const boardVisible = (vf: number) => vf >= DROP && vf < KEY.cta + 22;
export const LIFT = KEY.cta + 4;
export const boardDrop = (f: number): number => {
  if (f < DROP) return 4;
  if (f >= LIFT) {
    const t = Math.min((f - LIFT) / 16, 1);
    return 4 * t * t * t;
  }
  if (f < LAND) {
    const t = (f - DROP) / (LAND - DROP);
    return 3.6 * (1 - t * t);
  }
  const d = f - LAND;
  return d < 30 ? -0.09 * Math.sin((Math.PI * d) / 7) * Math.exp(-d / 6) : 0;
};
/** Écrasement à l'impact (squash & stretch). */
export const boardSquash = (f: number) => {
  const d = f - LAND;
  return d >= 0 && d < 10 ? 0.06 * Math.sin((Math.PI * d) / 10) * Math.exp(-d / 6) : 0;
};
/** Le cadre pivote : sur « dans les deux cas » (face noire), puis il le fait tourner lui-même (1,5 tour, retour face dorée),
 *  et à la fin il tourne lentement (on voit les deux faces). */
export const SPIN = KEY.dans - 2;
export const TURN = KEY.retourne + 2; // la poussée tombe dans le plan large (avant, elle était dans le gros plan)
export const spinAt = (f: number): number => {
  const flip = popAt(f, SPIN, 16);
  const turn = f >= TURN ? 3 * Math.PI * (1 - Math.exp(-(f - TURN) / 7)) * Math.min((f - TURN) / 3, 1) : 0;
  const slow = f >= CTA_FROM + 20 ? (f - CTA_FROM - 20) * 0.045 : 0;
  return Math.PI * flip + turn + slow;
};
/** 0 = face dorée (on met en lumière les 90), 1 = face noire (les 10 en rouge) : suit l'angle du cadre. */
export const lostAt = (f: number) => 0.5 - 0.5 * Math.cos(spinAt(f));
/** Les 90 s'allument (vague) sur « 90 s'en sortent » ; neutres avant. */
export const litAt = (f: number) => lerp(f, [KEY.n90 - 4, KEY.n90 + 10], [0, 1]);
/** Les 100 patients apparaissent rangée par rangée sur « Sur cent patients ». */
export const appearAt = (f: number) => lerp(f, [KEY.cent - 6, KEY.cent + 16], [0, 1], null);
/** Repère du panneau → monde (point local relatif au centre de la grille). */
export const boardWorld = (p: Vec3, f: number): Vec3 => {
  const y = BOARD_Y + boardDrop(f);
  const c = Math.cos(BOARD_ROT);
  const sn = Math.sin(BOARD_ROT);
  return [BOARD_AT[0] + p[0] * c + p[2] * sn, y + p[1], BOARD_AT[2] - p[0] * sn + p[2] * c];
};
export const BOARD_C: Vec3 = [BOARD_AT[0], BOARD_Y, BOARD_AT[2]];
/** Fin : la boucle repart (le cadre retourne vers la face dorée, fondu dans l'accent). */
export const TOSS = VIDEO_DURATION - 26;

/* -------------------------------------------------------------------------- */
/*  Découpage : un plan par groupe de mots, une coupe à chaque phrase             */
/* -------------------------------------------------------------------------- */

const C = (sid: string, needle: string) => CHUNKS.find((c) => c.sentence === sid && c.text.toLowerCase().includes(needle))?.from ?? S[sid].from;

export type ShotId =
  | 'hook' | 'survie' | 'mortalite' | 'question' | 'monde' | 'presse' | 'chute' | 'meme' | 'cent' | 'sortent' | 'deux'
  | 'title' | 'medecins' | 'prendre' | 'avant' | 'retourne' | 'cta' | 'cta2' | 'cta3';

/** Coupes : à chaque phrase et à chaque groupe de mots, jamais à moins de 22 images d'écart. */
export const SHOTS: { from: number; id: ShotId }[] = [
  { from: 0, id: 'hook' },
  { from: C('c1', '90%'), id: 'survie' },
  { from: C('c1', 'ou'), id: 'mortalite' },
  { from: S.c2.from, id: 'question' },
  { from: S.c3.from, id: 'monde' },
  { from: C('c3', 'la '), id: 'presse' },
  { from: S.c4.from, id: 'chute' },
  { from: C('c4', 'même'), id: 'meme' },
  { from: S.c5.from, id: 'cent' },
  { from: C('c5', '90'), id: 'sortent' },
  { from: C('c5', 'dans'), id: 'deux' },
  { from: S.c6.from, id: 'title' },
  { from: C('c6', 'médecins'), id: 'medecins' },
  { from: C('c6', 'prendre'), id: 'prendre' },
  { from: S.c7.from, id: 'avant' },
  { from: C('c7', 'retourne'), id: 'retourne' },
  { from: S.c8.from, id: 'cta' },
  { from: S.c8.from + 44, id: 'cta2' },
  { from: TOSS, id: 'cta3' },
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
/** Caméra devant le panneau : azimut az autour de sa normale, distance d, hauteur h. */
const boardCam = (az: number, d: number, h: number, vf: number): Vec3 => {
  const c = boardWorld([0, 0, 0], vf);
  return [c[0] + Math.sin(BOARD_ROT + az) * d, h, c[2] + Math.cos(BOARD_ROT + az) * d];
};

const shotCam = (id: ShotId, t: number, len: number, vf: number): Cam => {
  const u = Math.min(t / Math.max(len, 1), 1);
  const H = HERO_HEAD;
  const B = boardWorld([0, 0, 0], vf);
  const PL: Vec3 = [-0.245, 0.83, 0.885];
  const PR: Vec3 = [0.245, 0.83, 0.885];
  switch (id) {
    case 'hook': // de face, caméra basse et reculée : son visage hésitant ET les deux plaques lisibles dès la 1re image
      return shot([0.0, 1.2, 4.15], [0.0, 1.2, 4.0], H, u, 44, 0.41, 0.5, H, 1.6);
    case 'survie': // insert bas, trois-quarts gauche : la plaque menthe « 90 % SURVIE » et son bouton
      return shot([-0.72, 0.9, 2.25], [-0.67, 0.9, 2.15], PL, u, 32, 0.56, 0.5, PL, 0.9);
    case 'mortalite': // gros plan : la lueur rouge du bouton « MORTALITÉ » sur son visage inquiet
      return face(H, 0, 2.45, 0.24, -0.04, 33, u, 0.52);
    case 'question': // plan taille de trois-quarts droit, bas : ses mains hésitent au-dessus des deux boutons
      return shot([1.05, 1.08, 4.0], [1.0, 1.08, 3.86], H, u, 44, 0.41, 0.5, H, 1.6);
    case 'monde': // gros plan de trois-quarts gauche : sûr de lui, il regarde le bouton menthe
      return face(H, 0, 2.45, -0.3, 0.06, 33, u, 0.52);
    case 'presse': // plan taille de trois-quarts gauche, caméra basse : il tape sur « SURVIE »
      return shot([-1.4, 1.25, 3.75], [-1.33, 1.25, 3.58], [-0.12, 1.34, 0.55], u, 42, 0.52, 0.5, BTN_L, 1.4);
    case 'chute': // plan large de face : le panneau tombe du plafond à côté de lui, au bout de son câble
      return shot([-0.75, 1.35, 5.2], [-0.75, 1.36, 5.05], [-0.5, 1.35, 0.3], u, 46, 0.5, 0.5, B, 2.0);
    case 'meme': // de face, légèrement à gauche : le panneau entier, cartel doré « 90 % SURVIE » (le héros hors champ)
      return { ...shot(boardCam(-0.22, 2.95, 1.38, vf), boardCam(-0.2, 2.85, 1.38, vf), boardWorld([0, -0.2, 0], vf), u, 46, 0.53, 0.47), focus: B, range: 1.4 };
    case 'cent': // plus près, un peu en plongée : les 100 patients apparaissent rangée par rangée
      return { ...shot(boardCam(0.1, 2.55, 1.75, vf), boardCam(0.1, 2.45, 1.75, vf), boardWorld([0, 0.02, 0], vf), u, 42, 0.5, 0.45), focus: B, range: 1.0 };
    case 'sortent': // contre-plongée depuis la gauche : les 90 s'allument
      return { ...shot(boardCam(-0.4, 3.25, 1.0, vf), boardCam(-0.38, 3.15, 1.02, vf), boardWorld([0, -0.2, 0], vf), u, 42, 0.54, 0.47), focus: B, range: 1.2 };
    case 'deux': // en plongée, depuis la gauche (de la droite, on voyait un bout de son visage au bord) : le cadre pivote, face noire « 10 % MORTALITÉ », les 10 passent au rouge
      return { ...shot(boardCam(-0.1, 2.95, 1.95, vf), boardCam(-0.09, 2.85, 1.93, vf), boardWorld([0, -0.2, 0], vf), u, 46, 0.565, 0.47), focus: B, range: 1.3 };
    case 'title': // plan large en contre-plongée : lui et le panneau noir (titre en haut)
      return shot([-0.25, 0.85, 5.3], [-0.25, 0.87, 5.15], [-0.48, 1.42, 0.3], u, 46, 0.56, 0.5, H, 2.0);
    case 'medecins': // plan taille de trois-quarts droit (le polaroïd des médecins à droite)
      return face(H, 0, 3.0, 0.42, 0.02, 40, u, 0.46, 0.38);
    case 'prendre': // gros plan, légère contre-plongée : il grimace, piégé lui aussi
      return face(H, 0, 2.5, -0.12, -0.1, 33, u, 0.52);
    case 'avant': // gros plan de trois-quarts gauche : il se tourne vers le panneau
      return face(H, 0, 2.5, -0.32, -0.04, 33, u, 0.52);
    case 'retourne': // large, en plongée (caméra haute : le pupitre passe sous le cartel au lieu de le couper) :
      // il pousse le cadre, qui fait un tour et demi
      return shot([0.55, 2.6, 4.9], [0.52, 2.55, 4.75], [-0.5, 1.22, 0.3], u, 46, 0.52, 0.5, B, 2.0);
    case 'cta': // le panneau remonte dans les cintres : on retrouve le pupitre du début (boucle)
      return shot([0.42, 1.22, 4.05], [0.38, 1.22, 3.92], H, u, 44, 0.41, 0.5, H, 1.6);
    case 'cta2':
      return shot([-0.4, 1.3, 4.0], [-0.37, 1.3, 3.88], H, u, 44, 0.41, 0.5, H, 1.6);
    case 'cta3': // même cadrage que la 1re image : la boucle se referme
      return shot([0.0, 1.2, 4.15], [0.0, 1.2, 4.08], H, u, 44, 0.41, 0.5, H, 1.6);
  }
  return { pos: [0, 1.5, 4], target: H, focus: H, fov: 44 };
};

/** Plans « à lire » (plans larges, fin) : coups de zoom atténués. */
const SOFT: ShotId[] = ['hook', 'survie', 'mortalite', 'presse', 'cent', 'sortent', 'deux', 'retourne', 'cta', 'cta2', 'cta3'];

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
