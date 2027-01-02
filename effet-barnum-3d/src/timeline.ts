import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';
import { PALETTES } from './theme';

/*
 * « L'effet Barnum » — studio premium, palette Indigo Pop, ~22 s, situation vécue à la 2e personne.
 * Hook : une machine à portraits fait jaillir un ticket (comme un grille-pain) ; il l'attrape et lit
 * « TU VEUX QU'ON T'AIME… MAIS TU DOUTES DE TOI » (les mots du ticket s'allument avec la voix).
 * « Normal : tout le monde a reçu le même » : la machine crache des dizaines de tickets identiques, deux voisins
 * apparaissent avec le même. Forer (1948) : noté plus de 4 sur 5. Effet Barnum : des phrases si vagues (le texte
 * ondule) qu'elles collent à tout le monde. Métacognition : « ça marcherait aussi pour mon voisin ? ».
 * Fin : « Et toi ? Ton horoscope tombe juste ? ».
 *
 * L'animation suit directement les frames vidéo (warp = identité) : les temps forts sont lus mot à mot
 * dans src/voice.json (align-dyn.py) avec W("c3", "forer").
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
  decrit: W('c1', 'décrit'),
  parfait: W('c1', 'parfait'),
  veux: W('c1', 'veux'),
  doutes: W('c1', 'doutes'),
  toi: W('c1', 'toi'),
  ressemble: W('c2', 'ressemble'),
  normal: W('c2', 'normal'),
  monde: W('c2', 'monde'),
  meme: W('c2', 'même'),
  c3: S.c3.from,
  forer: W('c3', 'forer'),
  etudiants: W('c3', 'étudiants'),
  note: W('c3', 'noté'),
  plus: W('c3', 'plus'),
  c4: S.c4.from,
  barnum: W('c4', 'barnum'),
  c5: S.c5.from,
  vagues: W('c5', 'vagues'),
  collent: W('c5', 'collent'),
  tout: W('c5', 'tout'),
  c6: S.c6.from,
  croire: W('c6', 'croire'),
  demande: W('c6', 'demande'),
  marcherait: W('c6', 'marcherait'),
  aussi: W('c6', 'aussi'),
  voisin: W('c6', 'voisin'),
  cta: CTA_FROM,
};

/** Décor : le studio (héros, machine, voisins) puis la fin (le héros au centre, la machine derrière). */
export type SetId = 'studio' | 'cta';
export const setAt = (vf: number): SetId => (vf < S.c7.from ? 'studio' : 'cta');

/* -------------------------------------------------------------------------- */
/*  Décor                                                                       */
/* -------------------------------------------------------------------------- */

export const HERO_AT: Vec3 = [-0.35, 0, 0.35];
/** Il fait face, un peu tourné vers la machine (à sa gauche, +x) ; il se tourne vers son voisin en c6. */
export const heroRot = (f: number) => 0.28 + 0.62 * window01(f, KEY.aussi - 4, KEY.aussi + 8, 99998, 99999);
export const HERO_HEAD: Vec3 = [-0.35, 1.64, 0.35];

/** La machine à portraits (derrière, à droite du héros), un peu tournée vers lui. */
export const MACHINE_AT: Vec3 = [0.42, 0, -0.32];
export const MACHINE_ROT = -0.32;
/** Fente d'où jaillit le ticket (sur la corniche, devant le dôme). */
export const SLOT_LOCAL: Vec3 = [0, 1.012, 0.17];
const toW = (at: Vec3, rot: number, p: Vec3): Vec3 => [at[0] + p[0] * Math.cos(rot) + p[2] * Math.sin(rot), at[1] + p[1], at[2] - p[0] * Math.sin(rot) + p[2] * Math.cos(rot)];
export const SLOT: Vec3 = toW(MACHINE_AT, MACHINE_ROT, SLOT_LOCAL);
export const MACHINE_MID: Vec3 = toW(MACHINE_AT, MACHINE_ROT, [0, 0.95, 0]);

/** Les 9 mots du ticket (« TU VEUX QU'ON T'AIME… MAIS TU DOUTES DE TOI ») : ils s'allument quand la voix les dit. */
export const TICKET_WORDS = [W('c1', 'tu'), W('c1', 'veux'), W('c1', "qu'on"), W('c1', "t'aime"), W('c1', 'mais'), W('c1', 'tu', 1), W('c1', 'doutes'), W('c1', 'de'), W('c1', 'toi')];
/** Le ticket : 0,32 × 0,44 m. */
export const TICKET_W = 0.32;
export const TICKET_H = 0.44;

/** Les voisins : ils surgissent sur « tout le monde » avec le même ticket ; ils restent jusqu'à la fin de c6. */
export const N1_AT: Vec3 = [-1.1, 0, 0.15];
export const N2_AT: Vec3 = [0.4, 0, 0.6];
export const N1_HEAD: Vec3 = [-1.1, 1.64, 0.15];
export const N2_HEAD: Vec3 = [0.4, 1.64, 0.6];
export const NEIGH_IN = KEY.monde - 1;
export const neighRot = (k: 1 | 2, f: number) => (k === 1 ? 0.35 : -0.35 - 0.75 * window01(f, KEY.aussi - 2, KEY.aussi + 8, 99998, 99999));
export const neighVisible = (vf: number) => vf >= NEIGH_IN && setAt(vf) === 'studio';

/** Le ticket du hook jaillit de la fente (grille-pain) et vole jusque dans ses mains. */
export const POP_T = 6; // il quitte la fente
export const CATCH_T = 20; // il est dans ses mains
/** Fin : la machine refait jaillir un ticket (boucle avec l'ouverture). */
export const TOSS = VIDEO_DURATION - 24;
/** Pluie de tickets identiques (« Normal : tout le monde a reçu le même ») puis un de plus (« Forer l'a testé »). */
export const RAIN_FROM = KEY.normal - 2;
export const RAIN_N = 26;
export const rainLaunch = (i: number) => (i < RAIN_N - 1 ? RAIN_FROM + i * 1.15 : KEY.forer - 8);

/** Fin : debout au centre, face à nous, son ticket dans la main ; la machine derrière lui. */
export const A_CTA: Vec3 = [-0.2, 0, 0.45];
export const CTA_HEAD: Vec3 = [-0.2, 1.64, 0.47];

/* -------------------------------------------------------------------------- */
/*  Découpage : un plan par groupe de mots, une coupe à chaque phrase             */
/* -------------------------------------------------------------------------- */

const C = (sid: string, needle: string) => CHUNKS.find((c) => c.sentence === sid && c.text.toLowerCase().includes(needle))?.from ?? S[sid].from;

export type ShotId =
  | 'hook' | 'read' | 'ticket' | 'touched' | 'resemble' | 'normal' | 'same'
  | 'machine' | 'forer' | 'students' | 'rating' | 'title' | 'vague' | 'collent'
  | 'stop' | 'tempe' | 'voisin' | 'cta' | 'cta2';

/** Coupes : à chaque phrase et à chaque groupe de mots, jamais à moins de 22 images d'écart. */
export const SHOTS: { from: number; id: ShotId }[] = [
  { from: 0, id: 'hook' },
  { from: C('c1', 'parfait'), id: 'read' },
  { from: C('c1', 'veux'), id: 'ticket' },
  { from: C('c1', 'toi'), id: 'touched' },
  { from: S.c2.from, id: 'resemble' },
  { from: C('c2', 'normal'), id: 'normal' },
  { from: C('c2', 'reçu'), id: 'same' },
  { from: S.c3.from, id: 'machine' },
  { from: C('c3', 'forer'), id: 'forer' },
  { from: C('c3', 'étudiants'), id: 'students' },
  { from: C('c3', 'plus'), id: 'rating' },
  { from: S.c4.from, id: 'title' },
  { from: S.c5.from, id: 'vague' },
  { from: C('c5', "qu'elles"), id: 'collent' },
  { from: S.c6.from, id: 'stop' },
  { from: C('c6', 'demande'), id: 'tempe' },
  { from: C('c6', 'aussi'), id: 'voisin' },
  { from: S.c7.from, id: 'cta' },
  { from: S.c7.from + 44, id: 'cta2' },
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

/** Le ticket du héros, dans son repère : lu à deux mains, puis tenu contre sa poitrine, puis montré à son voisin. */
export const TICKET_READ: Vec3 = [0.02, 1.19, 0.42];
export const TICKET_HOLD: Vec3 = [-0.24, 1.2, 0.34];
export const TICKET_SHOW: Vec3 = [0.16, 1.43, 0.42];
export const heroTicketLocal = (f: number): { p: Vec3; tilt: number } => {
  let p = mix3(TICKET_READ, TICKET_HOLD, lerp(f, [KEY.toi + 2, KEY.toi + 12], [0, 1]));
  p = mix3(p, TICKET_SHOW, window01(f, KEY.aussi + 2, KEY.aussi + 12, 99998, 99999));
  const tilt = -0.42 + 0.26 * lerp(f, [KEY.toi + 2, KEY.toi + 12], [0, 1]);
  return { p, tilt };
};
export const heroTicketWorld = (f: number): Vec3 => toW(HERO_AT, heroRot(f), heroTicketLocal(f).p);

const shotCam = (id: ShotId, t: number, len: number, vf: number): Cam => {
  const u = Math.min(t / Math.max(len, 1), 1);
  const H = HERO_HEAD;
  const rot = heroRot(vf);
  switch (id) {
    case 'hook': { // de face, assez large : son visage et la machine qui fait jaillir le ticket, dès la 1re image
      const m: Vec3 = [-0.03, 1.36, 0.1];
      return shot([0.12, 1.3, 3.5], [0.1, 1.31, 3.34], m, u, 46, 0.55, 0.5, H, 1.4);
    }
    case 'read': // il lit son ticket (plan serré, le ticket en bas du cadre)
      return face(H, rot, 2.7, 0.22, -0.04, 34, u, 0.49);
    case 'ticket': { // insert : le texte du ticket, les mots s'allument avec la voix (vu d'en haut : son visage hors champ)
      const p = heroTicketWorld(vf);
      return obj(p, 1.25, rot + 0.62, 0.36, 30, u, 0.5, 0.06, 0.5);
    }
    case 'touched': // la main sur le cœur (de face)
      return face(H, rot, 2.7, 0.12, 0.02, 34, u, 0.49);
    case 'resemble': // plus près, légère contre-plongée, de l'autre côté
      return face(H, rot, 2.6, -0.35, -0.12, 34, u, 0.5);
    case 'normal': // plan large en hauteur : la machine crache des dizaines de tickets, les voisins surgissent
      return shot([0.2, 2.45, 5.6], [0.17, 2.4, 5.42], [-0.35, 1.15, 0.2], u, 46, 0.52);
    case 'same': // les trois, de face, chacun son ticket : le même
      return shot([-0.38, 1.45, 5.75], [-0.38, 1.45, 5.6], [-0.33, 1.42, 0.3], u, 46, 0.5);
    case 'machine': // la machine de trois-quarts droit : elle en refait un
      return obj(MACHINE_MID, 2.5, 0.95, 0.1, 40, u, 0.5, 0.1);
    case 'forer': // plongée sur les trois (le polaroïd de Forer en haut à gauche)
      return shot([-0.32, 3.6, 5.45], [-0.32, 3.55, 5.3], [-0.33, 1.0, 0.3], u, 48, 0.64);
    case 'students': // les trois, de trois-quarts gauche, à hauteur d'yeux
      return shot([-2.5, 1.5, 4.9], [-2.4, 1.5, 4.78], [-0.3, 1.35, 0.3], u, 48, 0.6);
    case 'rating': { // lui et son voisin de gauche hochent la tête (la note 2D au-dessus)
      const m: Vec3 = [(H[0] + N1_HEAD[0]) / 2, 1.5, (H[2] + N1_HEAD[2]) / 2];
      return shot([m[0] + 0.2, 1.42, m[2] + 3.85], [m[0] + 0.19, 1.43, m[2] + 3.7], m, u, 44, 0.62);
    }
    case 'title': // plan taille : son regard entendu (titre 2D en bas)
      return face(H, rot, 2.9, 0.35, -0.12, 38, u, 0.52);
    case 'vague': { // le texte du ticket ondule (des phrases « vagues »)
      const p = heroTicketWorld(vf);
      return obj(p, 1.3, rot + 0.25, 0.36, 30, u, 0.52, 0.06);
    }
    case 'collent': // plongée de trois-quarts gauche : les trois avec le même ticket, le sol couvert de tickets
      return shot([-2.9, 3.1, 4.3], [-2.82, 3.05, 4.2], [-0.35, 0.95, 0.25], u, 48, 0.52);
    case 'stop': // gros plan : la paume levée, « avant d'y croire »
      return face(H, rot, 2.7, -0.12, -0.04, 34, u, 0.49);
    case 'tempe': // il se tapote la tempe (autre angle)
      return face(H, rot, 2.8, 0.38, 0.02, 34, u, 0.5);
    case 'voisin': { // lui et son voisin comparent leurs tickets : les mêmes
      const m: Vec3 = [(H[0] + N2_HEAD[0]) / 2, 1.5, (H[2] + N2_HEAD[2]) / 2];
      return shot([m[0] - 0.1, 1.5, m[2] + 3.9], [m[0] - 0.09, 1.5, m[2] + 3.75], m, u, 44, 0.5);
    }
    case 'cta':
    case 'cta2': {
      const az = id === 'cta' ? mixN(0.25, 0.2, u) : mixN(-0.22, -0.27, u);
      const h = id === 'cta' ? 1.45 : 1.75;
      return { pos: orbit([A_CTA[0], 0, A_CTA[2]], 3.3, az, h), target: [A_CTA[0] + (id === 'cta' ? 0.12 : 0.25), 1.36, A_CTA[2]], focus: CTA_HEAD, fov: 44, range: 1.6 };
    }
  }
};

/** Plans « à lire » (ticket, plans larges, fin) : coups de zoom atténués. */
const SOFT: ShotId[] = ['hook', 'ticket', 'vague', 'normal', 'same', 'collent', 'cta', 'cta2'];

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
