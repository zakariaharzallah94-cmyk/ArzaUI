import { Easing, interpolate, spring } from 'remotion';
import voice from './voice.json';
import { PALETTES } from './theme';

/*
 * « L'effet d'ancrage » — studio premium, palette Indigo Pop, ~28 s, mini-test interactif.
 * Une ancre dorée géante gravée « 1 299 » tombe dans le studio ; sa chaîne s'accroche à l'étiquette de prix du
 * t-shirt (le jugement du héros) et la tire vers le haut : 25 € -> 129 €, puis il tire et ne descend qu'à 99 €.
 * Tversky & Kahneman (1974) : la roue de loterie truquée (65). Le prix barré : la plaque de l'ancre se retourne
 * (199 € barré) et 79 € paraît donné. Fin : « Et toi ? Tu avais dit combien ? ».
 *
 * Ici l'animation suit directement les frames vidéo (warp = identité) : les temps forts sont lus mot à mot
 * dans src/voice.json (align-dyn.py) avec W("c4", "ailes").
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
  plant: 4,
  n1299: W('c1', '1'),
  tshirt: W('c2', 't-shirt'),
  combien: W('c2', 'combien'),
  reponds: W('c2', 'réponds'),
  tete: W('c2', 'tête'),
  chiffre3: W('c3', 'chiffre'),
  aucun: W('c3', 'aucun'),
  cerveau: W('c3', 'cerveau'),
  accroche: W('c3', 'accroché'),
  hookOn: W('c3', 'accroché') - 9,
  effet: W('c4', 'effet'),
  premier: W('c4', 'premier'),
  eloignes: W('c4', 'éloignes'),
  trop: W('c4', 'trop'),
  tversky: W('c5', 'tversky'),
  montre: W('c5', 'montré'),
  roue: W('c5', 'roue'),
  prix: W('c6', 'prix'),
  ancre: W('c6', 'ancre'),
  n199: W('c6', '199'),
  n79: W('c6', '79'),
  donne: W('c6', 'donné'),
  cta: CTA_FROM,
};

/** Décor : le studio (portant, ancre, roue) puis la fin (le héros au centre, le portant caché). */
export type SetId = 'shop' | 'cta';
export const setAt = (vf: number): SetId => (vf < S.c7.from ? 'shop' : 'cta');

/* -------------------------------------------------------------------------- */
/*  Décor                                                                       */
/* -------------------------------------------------------------------------- */

export const HERO_AT: Vec3 = [-0.6, 0, 0.12];
/** Il fait face, un peu tourné vers le portant ; pendant la roue (c5) il se tourne vers elle. */
export const heroRot = (f: number) => 0.5 - 1.15 * window01(f, KEY.tversky - 10, KEY.tversky + 2, KEY.prix - 8, KEY.prix + 4);
export const HERO_HEAD: Vec3 = [-0.6, 1.64, 0.12];
export const RACK_AT: Vec3 = [0.28, 0, -0.12];
export const TEE_CENTER: Vec3 = [0.28, 1.22, -0.12];
export const ANCHOR_AT: Vec3 = [1.0, 0, -0.78];
export const ANCHOR_SCALE = 2.3;
/** L'ancre tombe (déjà en chute à la frame 0) et se plante à la frame 4. */
export const anchorDrop = (f: number) => (f >= KEY.plant ? 0 : 0.55 * Math.pow(1 - f / KEY.plant, 1.6));
export const ANCHOR_TOP = 1.92; // anneau (repère de l'ancre : anneau à y = 0)
export const PLATE_AT: Vec3 = [ANCHOR_AT[0], ANCHOR_TOP - 0.14 * ANCHOR_SCALE, ANCHOR_AT[2] + 0.07];
export const RING_AT: Vec3 = [ANCHOR_AT[0], ANCHOR_TOP, ANCHOR_AT[2]];
/** La plaque se retourne (« ancre ») : face « 1 299 » -> dos « 199 € » barré. */
export const plateFlip = (f: number) => lerp(f, [KEY.ancre - 6, KEY.ancre + 10], [0, Math.PI]);
/** Impact : poussière, le portant tremble, le t-shirt se balance. */
export const impact = (f: number) => (f < KEY.plant ? 0 : Math.exp(-(f - KEY.plant) / 9));
export const rackShake = (f: number) => 0.05 * Math.sin((f - KEY.plant) * 1.4) * impact(f);
export const teeSwing = (f: number) => 0.12 * Math.sin((f - KEY.plant) * 0.32) * Math.exp(-Math.max(f - KEY.plant, 0) / 40);

/** L'étiquette (son jugement) : au t-shirt, puis arrachée vers l'ancre (« accroché »), il tire : elle ne descend qu'un peu. */
const TAG_REST: Vec3 = [0.6, 1.1, -0.05];
const TAG_UP: Vec3 = [0.74, 1.3, -0.36];
export const TAG_MID: Vec3 = [0.68, 1.15, -0.24];
export const tagPos = (f: number): Vec3 => {
  const up = lerp(f, [KEY.accroche - 2, KEY.accroche + 14], [0, 1], Easing.bezier(0.3, 1.4, 0.5, 1));
  const down = lerp(f, [KEY.eloignes - 4, KEY.trop - 2], [0, 1]);
  const p = mix3(mix3(TAG_REST, TAG_UP, up), TAG_MID, down);
  const sway = 0.012 * Math.sin(f * 0.18) * (1 - up) + teeSwing(f) * 0.25;
  const jolt = KEY.trop <= f ? 0.02 * Math.sin((f - KEY.trop) * 1.2) * Math.exp(-(f - KEY.trop) / 6) : 0;
  return [p[0] + sway, p[1] + jolt, p[2]];
};
export const tagHooked = (f: number) => f >= KEY.hookOn;
/** La chaîne jaillit de l'anneau vers l'étiquette (« cerveau » -> « accroché »). */
export const chainReach = (f: number) => lerp(f, [KEY.cerveau - 10, KEY.hookOn], [0, 1], Easing.bezier(0.6, 0, 0.9, 0.6));

/** Prix lu sur l'étiquette (texte 2D) et son état. */
export const tagPrice = (f: number): { text: string; hand: boolean; strike: number } => {
  if (f < KEY.tshirt) return { text: '', hand: false, strike: 0 };
  if (f < KEY.tete) return { text: '? €', hand: false, strike: 0 };
  if (f < KEY.accroche + 2) return { text: '25 €', hand: true, strike: 0 };
  if (f < KEY.effet - 4) {
    const steps = [25, 59, 99, 129];
    const k = Math.min(3, Math.floor((f - KEY.accroche - 2) / 4));
    return { text: `${steps[k]} €`, hand: false, strike: 0 };
  }
  if (f < KEY.eloignes) return { text: '129 €', hand: false, strike: 0 };
  if (f < KEY.prix) {
    const steps = [129, 118, 109, 99];
    const k = Math.min(3, Math.max(0, Math.floor((f - KEY.eloignes) / 4)));
    return { text: `${steps[k]} €`, hand: false, strike: 0 };
  }
  return { text: '199 €', hand: false, strike: lerp(f, [KEY.prix + 4, KEY.prix + 14], [0, 1]) };
};

/** La roue de loterie (Tversky & Kahneman, 1974) : 20 cases de 0 à 95 ; truquée, elle s'arrête sur 65. */
export const WHEEL_AT: Vec3 = [-1.35, 0, -0.3];
export const WHEEL_CENTER: Vec3 = [-1.35, 1.22, -0.26];
export const WHEEL_R = 0.34;
export const wheelAngle = (f: number) => {
  // Case k (valeur 5k) centrée à l'angle k·18° ; on veut la case 13 (65) en haut à l'arrêt.
  const stop = -(13 * Math.PI * 2) / 20 + Math.PI * 2 * 4;
  const u = lerp(f, [KEY.tversky + 4, KEY.roue + 2], [0, 1], Easing.bezier(0.2, 0.7, 0.3, 1));
  return stop * u;
};
export const wheelStopped = (f: number) => f >= KEY.roue + 2;

/** Fin : debout au centre, face à nous ; le portant est caché, l'ancre reste derrière. */
export const A_CTA: Vec3 = [0, 0, 0.35];
export const CTA_HEAD: Vec3 = [0, 1.64, 0.37];

/* -------------------------------------------------------------------------- */
/*  Découpage : un plan par groupe de mots, une coupe à chaque phrase             */
/* -------------------------------------------------------------------------- */

const C = (sid: string, needle: string) => CHUNKS.find((c) => c.sentence === sid && c.text.toLowerCase().includes(needle))?.from ?? S[sid].from;

export type ShotId =
  | 'hook' | 'startle' | 'tee' | 'think' | 'tag' | 'side' | 'shrug' | 'hookup' | 'yank'
  | 'wide4' | 'vertical' | 'tug' | 'stuck' | 'wheel' | 'wheelClose' | 'wheelStop'
  | 'rack2' | 'flip' | 'seventy' | 'seventy2' | 'happy' | 'cta' | 'cta2' | 'cta3';

export const SHOTS: { from: number; id: ShotId }[] = [
  { from: 0, id: 'hook' },
  { from: C('c1', '1'), id: 'startle' },
  { from: S.c2.from, id: 'tee' },
  { from: C('c2', 'combien'), id: 'think' },
  { from: C('c2', 'dans'), id: 'tag' },
  { from: S.c3.from, id: 'side' },
  { from: C('c3', 'aucun'), id: 'shrug' },
  { from: C('c3', "s'y"), id: 'hookup' },
  { from: C('c3', 'accroché'), id: 'yank' },
  { from: S.c4.from, id: 'wide4' },
  { from: C('c4', 'tu pars'), id: 'vertical' },
  { from: C('c4', 'éloignes'), id: 'tug' },
  { from: C('c4', 'trop'), id: 'stuck' },
  { from: S.c5.from, id: 'wheel' },
  { from: C('c5', 'montré'), id: 'wheelClose' },
  { from: C('c5', 'roue'), id: 'wheelStop' },
  { from: S.c6.from, id: 'rack2' },
  { from: C('c6', 'ancre'), id: 'flip' },
  { from: C('c6', '199'), id: 'seventy' },
  { from: KEY.n79, id: 'seventy2' },
  { from: C('c6', 'donné'), id: 'happy' },
  { from: S.c7.from, id: 'cta' },
  { from: S.c7.from + 44, id: 'cta2' },
  { from: S.c7.from + 88, id: 'cta3' },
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

const shotCam = (id: ShotId, t: number, len: number, vf: number): Cam => {
  const u = Math.min(t / Math.max(len, 1), 1);
  const tag = tagPos(vf);
  const H = HERO_HEAD;
  const rot = heroRot(vf);
  switch (id) {
    case 'hook': // contre-plongée : l'ancre s'abat, la plaque « 1 299 » en grand dès la 1re image
      return obj(PLATE_AT, 1.9, 0.42, -0.12, 40, u, 0.5, 0.1);
    case 'startle': // il sursaute et lève les yeux vers l'ancre (à sa gauche)
      return face(HERO_HEAD, heroRot(vf), 2.4, -0.42, 0.04, 36, u, 0.46);
    case 'tee': // le t-shirt qui se balance, l'étiquette « ? € », l'ancre en flou derrière
      return obj([TEE_CENTER[0] + 0.14, 1.18, TEE_CENTER[2]], 2.1, 0.2, 0.08, 36, u, 0.58);
    case 'think': // il réfléchit (main au menton)
      return face(H, rot, 2.4, -0.32, -0.02, 34, u, 0.46);
    case 'tag': // l'étiquette, depuis la gauche, légère plongée
      return obj(tag, 1.4, -0.62, 0.32, 30, u, 0.5);
    case 'side': // la plaque et le t-shirt côte à côte (aucun rapport)
      return shot([-1.2, 2.3, 2.35], [-1.12, 2.3, 2.25], [0.62, 1.38, -0.4], u, 40, 0.48);
    case 'shrug': // il hausse les épaules
      return face(H, rot, 2.4, -0.12, -0.08, 36, u, 0.46);
    case 'hookup': // macro latérale : la chaîne jaillit et se ferme sur l'étiquette
      return obj(TAG_REST, 1.2, 0.42, 0.1, 30, u, 0.55);
    case 'yank': // contre-plongée : l'étiquette arrachée monte vers l'ancre, il tend le bras
      return shot([-0.3, 0.8, 2.2], [-0.28, 0.82, 2.08], [0.45, 1.45, -0.35], u, 46, 0.4);
    case 'wide4': // plan large : l'ancre brille, la chaîne tendue jusqu'à l'étiquette « 129 € »
      return shot([0.05, 1.0, 3.8], [0.06, 1.02, 3.65], [0.3, 1.45, -0.35], u, 46, 0.42);
    case 'vertical': // plan vertical serré : la plaque en haut, la chaîne, l'étiquette en bas
      return obj(mix3(PLATE_AT, tag, 0.55), 2.05, 0.34, 0.02, 32, u, 0.45);
    case 'tug': // il tire de tout son poids
      return obj(TAG_MID, 1.8, -0.25, 0.1, 34, u, 0.52);
    case 'stuck': // bloqué à 99 € : dépité
      return face(H, rot, 2.4, -0.2, 0, 34, u, 0.46);
    case 'wheel': // il lance la roue d'une pichenette
      return shot([-0.95, 1.35, 3.4], [-1.0, 1.35, 3.3], mix3(WHEEL_CENTER, H, 0.5), u, 46, 0.5);
    case 'wheelClose': // la roue tourne
      return obj(WHEEL_CENTER, 1.35, 0.05, 0.04, 30, u, 0.5);
    case 'wheelStop': // arrêt sur 65
      return obj([WHEEL_CENTER[0], WHEEL_CENTER[1] + WHEEL_R * 0.78, WHEEL_CENTER[2]], 1.35, 0.28, 0.06, 26, u, 0.56);
    case 'rack2': // retour au portant, depuis la droite : l'étiquette affiche 199 € barré
      return obj(tag, 1.5, 0.22, 0.1, 34, u, 0.5);
    case 'flip': // la plaque de l'ancre se retourne : 199 € barré
      return obj(PLATE_AT, 1.3, 0.22, -0.04, 30, u, 0.45);
    case 'seventy': // 199 € barré
      return obj(tag, 1.15, -0.28, 0.08, 30, u, 0.5);
    case 'seventy2': // 79 € sur une pastille : une affaire (2e angle)
      return obj(tag, 1.0, -0.45, 0.2, 30, u, 0.5);
    case 'happy': // yeux brillants
      return face(H, rot, 2.6, -0.28, 0, 32, u, 0.46);
    case 'cta':
    case 'cta2':
    case 'cta3': {
      const az = id === 'cta' ? mixN(0.25, 0.2, u) : id === 'cta2' ? mixN(-0.25, -0.3, u) : mixN(0.03, -0.03, u);
      const h = id === 'cta' ? 1.45 : id === 'cta2' ? 1.85 : 1.6;
      return { pos: orbit([0, 0, 0.35], 3.3, az, h), target: [0, 1.4, 0.35], focus: CTA_HEAD, fov: 44, range: 1.6 };
    }
  }
};

/** Plans « à lire » (étiquettes, plaque, roue) : coups de zoom atténués. */
const SOFT: ShotId[] = ['hook', 'tee', 'tag', 'hookup', 'vertical', 'wheelClose', 'wheelStop', 'rack2', 'flip', 'seventy', 'seventy2', 'cta', 'cta2', 'cta3'];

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
  const shake = 0.035 * impact(videoFrame) * Math.sin(videoFrame * 2.3);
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
